/**
 * Token cost of the lookups an agent makes through `@ghostvue/mcp`, measured
 * offline from real server responses. No model is called.
 *
 * Each fixed lookup is a name search, the full component contract, and example
 * source. The source is read two ways: every example for the component, and
 * the one example by id that docs/tooling/ai-agents.md recommends. Both must
 * hand over the same source, so the difference is retrieval cost alone.
 *
 * Two channels are counted, because hosts differ in what they forward:
 * - `wire`: the JSON-RPC response frame as the server wrote it.
 * - `visible`: what this harness gives the model, which is the structured
 *   result for a call and name, description, and input schema for a tool. The
 *   harness drops output schemas, so they count on the wire only.
 *
 * These are response tokens. Prompts, history, generated code, and repairs are
 * not included, so this is not the cost of a whole task.
 */
import { countTokens as countCl100k } from 'gpt-tokenizer/encoding/cl100k_base'
import { countTokens as countO200k } from 'gpt-tokenizer/encoding/o200k_base'

/** Special-token text inside a source file is ordinary text here. */
const AS_TEXT = { disallowedSpecial: new Set() }

/**
 * The eight lookups of the 0.8.0 audit. The set is fixed so counts stay
 * comparable between releases; the catalog pass covers every other example.
 *
 * @type {readonly import('./lookup-tokens.d.ts').LookupTask[]}
 */
export const LOOKUP_TASKS = Object.freeze([
  { exampleId: 'button/loading', name: 'GhostButton' },
  { exampleId: 'collapsible/release-notes', name: 'GhostCollapsible' },
  { exampleId: 'dialog/edit-profile', name: 'GhostDialog' },
  { exampleId: 'combobox/assignee-search', name: 'GhostCombobox' },
  { exampleId: 'date-picker/validation', name: 'GhostDatePicker' },
  { exampleId: 'command-palette/async', name: 'GhostCommandPalette' },
  { exampleId: 'data-table/select-all-matching', name: 'GhostDataTable' },
  {
    exampleId: 'query-builder/themed-saved-filters',
    name: 'GhostQueryBuilder',
    // Themed by an opt-in recipe, so the component has no themed export.
    package: '@ghostvue/vue',
  },
])

/**
 * @param {string} text
 * @returns {import('./lookup-tokens.d.ts').EncodingCounts}
 */
function count(text) {
  return {
    o200k_base: countO200k(text, AS_TEXT),
    cl100k_base: countCl100k(text, AS_TEXT),
  }
}

/**
 * @param {readonly import('./lookup-tokens.d.ts').ChannelCounts[]} parts
 * @returns {import('./lookup-tokens.d.ts').ChannelCounts}
 */
function sum(parts) {
  const total = {
    wire: { o200k_base: 0, cl100k_base: 0 },
    visible: { o200k_base: 0, cl100k_base: 0 },
  }
  for (const part of parts) {
    for (const channel of /** @type {const} */ (['wire', 'visible'])) {
      total[channel].o200k_base += part[channel].o200k_base
      total[channel].cl100k_base += part[channel].cl100k_base
    }
  }
  return total
}

/** @param {readonly number[]} values */
function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1
    ? (sorted[middle] ?? 0)
    : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
}

/**
 * Runs the fixed lookups and the whole example catalog against one server.
 *
 * @param {import('./lookup-tokens.d.ts').ConnectLookupServer} connect
 * @returns {Promise<import('./lookup-tokens.d.ts').LookupTokenMeasurement>}
 */
export async function measureLookupTokens(connect) {
  /** @type {Map<string, string>} last response frame per JSON-RPC method */
  const frames = new Map()
  const environment = await connect((response) => {
    frames.set(response.method, response.frame)
  })
  try {
    const toolSchemas = {
      wire: count(frames.get('tools/list') ?? ''),
      visible: count(JSON.stringify(environment.tools)),
    }

    /**
     * @param {string} name
     * @param {Record<string, unknown>} args
     */
    const call = async (name, args) => {
      const result = await environment.callTool(name, args)
      if (!result.ok) {
        throw new Error(
          `${name} ${JSON.stringify(args)} failed: ${result.content}`,
        )
      }
      return {
        tokens: {
          wire: count(frames.get('tools/call') ?? ''),
          visible: count(result.content),
        },
        body: JSON.parse(result.content),
      }
    }

    /**
     * Every page for a component, since one response holds at most 100.
     *
     * @param {Record<string, unknown>} args
     */
    const callExamples = async (args) => {
      const pages = []
      /** @type {string | null} */
      let cursor = null
      do {
        const page = await call('get_examples', {
          ...args,
          ...(cursor === null ? {} : { cursor }),
        })
        pages.push(page)
        cursor = page.body.nextCursor
      } while (cursor !== null)
      return {
        tokens: sum(pages.map((page) => page.tokens)),
        examples:
          /** @type {{ id: string, source?: string }[]} */
          (pages.flatMap((page) => page.body.examples)),
      }
    }

    /** @type {Map<string, Awaited<ReturnType<typeof callExamples>>>} */
    const families = new Map()
    /** @param {string} component */
    const family = async (component) => {
      const known = families.get(component)
      if (known) return known
      const loaded = await callExamples({ component })
      families.set(component, loaded)
      return loaded
    }

    /** @param {string} id */
    const compare = async (id) => {
      const all = await family(id.slice(0, id.indexOf('/')))
      const one = await callExamples({ id })
      const source = one.examples[0]?.source
      if (
        one.examples.length !== 1 ||
        source === undefined ||
        source !== all.examples.find((example) => example.id === id)?.source
      ) {
        throw new Error(`${id} does not return the same source both ways`)
      }
      return { all: all.tokens, one: one.tokens }
    }

    /** @type {Record<string, import('./lookup-tokens.d.ts').LookupCounts>} */
    const lookups = {}
    for (const task of LOOKUP_TASKS) {
      const search = await call('list_components', {
        query: task.name.replace(/^Ghost/u, ''),
      })
      const contract = await call('get_component', {
        name: task.name,
        package: task.package ?? '@ghostvue/themes',
      })
      const { all, one } = await compare(task.exampleId)
      lookups[task.exampleId] = {
        oneExample: sum([search.tokens, contract.tokens, one]),
        allExamples: sum([search.tokens, contract.tokens, all]),
      }
    }

    const catalogIds = (await callExamples({ limit: 100 })).examples.map(
      (example) => example.id,
    )
    /** @type {Map<string, number>} */
    const metadata = new Map()
    const reductions = []
    for (const id of catalogIds) {
      const component = id.slice(0, id.indexOf('/'))
      let listed = metadata.get(component)
      if (listed === undefined) {
        listed = (await callExamples({ component, includeSource: false }))
          .tokens.visible.o200k_base
        metadata.set(component, listed)
      }
      const { all, one } = await compare(id)
      reductions.push(
        100 * (1 - (listed + one.visible.o200k_base) / all.visible.o200k_base),
      )
    }

    return {
      ghostvueVersion: environment.mcpStamp?.version ?? 'unknown',
      toolSchemas,
      lookups,
      catalog: {
        examples: catalogIds.length,
        listThenOneIsSmaller: reductions.filter((value) => value > 0).length,
        medianReductionPercent: Number(median(reductions).toFixed(1)),
      },
    }
  } finally {
    await environment.close()
  }
}
