/**
 * Checks of the `@ghostvue/mcp` tool contract against a running server
 * (docs/plans/mcp-compact-protocol.md, sections 7 and 8).
 *
 * Both take a `call` function, so `pnpm mcp:packed` runs them over stdio
 * against the installed package while the unit tests run them in process. They
 * return problems instead of throwing, so one run names every one.
 */
import Ajv from 'ajv'

/** Tools that answer compactly by default and take `detail`. */
export const COMPACT_TOOLS = Object.freeze([
  'get_examples',
  'get_tokens',
  'search_docs',
])

/** Largest page `list_components` returns. */
const LIST_LIMIT = 500

/** @param {unknown} value UTF-8 bytes of a value as JSON. */
export function jsonBytes(value) {
  return Buffer.byteLength(JSON.stringify(value), 'utf8')
}

/**
 * Measures answers for every public component, example and docs page, not a
 * sample.
 *
 * @param {import('./mcp-contract.d.ts').CallMcpTool} call
 * @param {import('./mcp-contract.d.ts').McpResponseLimits} limits
 * @param {readonly string[]} docsLinks Every bundled docs page, which no tool lists.
 * @returns {Promise<import('./mcp-contract.d.ts').ResponseLimitReport>}
 */
export async function checkResponseLimits(call, limits, docsLinks) {
  /** @type {string[]} */
  const problems = []
  /** @type {Record<string, { largest: number, count: number, request: string }>} */
  const measured = {}

  /**
   * Calls a tool and checks its size. `extra` is what the answer may hold on
   * top of the limit, such as the source a client asked for.
   *
   * @param {string} limitName
   * @param {string} name
   * @param {Record<string, unknown>} args
   * @param {(payload: Record<string, any>) => { bytes: number, times?: number }} [extra]
   */
  const measure = async (limitName, name, args, extra) => {
    const request = `${name} ${JSON.stringify(args)}`
    const base = limits.responses[limitName]
    if (base === undefined) {
      throw new Error(`response-limits.json has no "${limitName}"`)
    }
    const result = await call(name, args)
    const isError = limitName === 'error'
    if ((result.isError === true) !== isError) {
      throw new Error(
        `${request} ${isError ? 'did not fail' : `failed: ${JSON.stringify(result.content)}`}`,
      )
    }
    const payload = result.structuredContent ?? {}
    const { bytes: extraBytes, times = 1 } = extra?.(payload) ?? { bytes: 0 }
    const limit = base * times + extraBytes
    // An error has no structured result; its envelope is the text.
    const bytes = isError
      ? Buffer.byteLength(result.content[0]?.text ?? '', 'utf8')
      : jsonBytes(payload)

    const known = measured[limitName]
    if (known === undefined || bytes - extraBytes > known.largest) {
      measured[limitName] = {
        largest: bytes - extraBytes,
        count: (known?.count ?? 0) + 1,
        request,
      }
    } else {
      known.count += 1
    }

    if (bytes > limit) {
      problems.push(
        `${request} is ${String(bytes)} bytes, over the ${String(limit)} of "${limitName}".`,
      )
      return payload
    }
    const whole = jsonBytes(result)
    const wholeLimit = Math.floor(limit * limits.wholeResultFactor)
    if (whole > wholeLimit) {
      problems.push(
        `${request} is ${String(whole)} bytes with its text block, over ${String(wholeLimit)}.`,
      )
    }
    return payload
  }

  // Source counts as the client receives it: a JSON string.
  const sources = (/** @type {Record<string, any>} */ payload) => ({
    bytes: payload.examples.reduce(
      (/** @type {number} */ total, /** @type {{ source: string }} */ entry) =>
        total + jsonBytes(entry.source),
      0,
    ),
    times: payload.examples.length,
  })

  /** @type {string[]} */
  const exampleIds = []
  let page = await measure('get_examples catalog page', 'get_examples', {})
  exampleIds.push(...page.examples.map((/** @type {any} */ e) => e.id))
  while (page.nextCursor) {
    page = await measure('get_examples catalog page', 'get_examples', {
      cursor: page.nextCursor,
    })
    exampleIds.push(...page.examples.map((/** @type {any} */ e) => e.id))
  }
  for (const id of exampleIds) {
    await measure(
      'get_examples source allowance',
      'get_examples',
      { id },
      sources,
    )
  }

  const components = await componentNames(call)
  for (const component of components) {
    for (const audience of ['consumer', 'contributor']) {
      await measure('search_docs default page', 'search_docs', {
        query: component,
        audience,
      })
    }
    const args = { component }
    let listed = await measure(
      'get_examples by component',
      'get_examples',
      args,
    )
    if (listed.examples.length === 0) continue
    while (listed.nextCursor) {
      listed = await measure('get_examples by component', 'get_examples', {
        ...args,
        cursor: listed.nextCursor,
      })
    }
    await measure(
      'get_examples source allowance',
      'get_examples',
      { ...args, includeSource: true },
      sources,
    )
  }

  const { prefixes } = await measure('get_tokens header', 'get_tokens', {})
  for (const prefix of Object.keys(prefixes)) {
    await measure('get_tokens by prefix', 'get_tokens', { prefix })
  }

  // Every page to its end.
  for (const link of docsLinks) {
    /** @type {string | undefined} */
    let cursor
    do {
      const part = await measure('get_doc', 'get_doc', {
        link,
        ...(cursor === undefined ? {} : { cursor }),
      })
      cursor = part.nextCursor
    } while (cursor !== undefined)
  }

  await measure('error', 'get_doc', { link: `/${'x'.repeat(5000)}` })
  await measure('error', 'get_examples', { id: 'unknown/example' })
  await measure('error', 'get_examples', { component: 'a/b', limit: 0 })

  for (const name of Object.keys(limits.responses)) {
    if (!(name in measured)) {
      problems.push(`"${name}" has a limit but no request.`)
    }
  }
  return { problems, measured }
}

/**
 * @param {import('./mcp-contract.d.ts').CallMcpTool} call
 * @returns {Promise<string[]>} Every component name, once.
 */
async function componentNames(call) {
  const { structuredContent } = await call('list_components', {
    limit: LIST_LIMIT,
  })
  const { items, nextCursor } = /** @type {Record<string, any>} */ (
    structuredContent
  )
  if (nextCursor) throw new Error('list_components has more than one page')
  return [
    ...new Set(
      /** @type {{ name: string }[]} */ (items).map((item) => item.name),
    ),
  ]
}

/**
 * Calls as a program written for contract `1.0.0` makes them.
 *
 * @type {Readonly<Record<string, readonly Record<string, unknown>[]>>}
 */
const CONTRACT_1_CALLS = Object.freeze({
  get_examples: [
    {},
    { limit: 5, layer: 'themed' },
    { id: 'button/basic' },
    { component: 'select' },
    { component: 'select', includeSource: false },
  ],
  get_tokens: [
    {},
    { name: 'action.primary.bg' },
    { prefix: 'color', tier: 'primitive', limit: 5 },
    { prefix: 'action', includeValues: false },
    { prefix: 'unknown.prefix' },
  ],
  search_docs: [
    { query: 'button' },
    { query: 'focus trap', section: 'Components', limit: 25 },
  ],
})

/**
 * Runs the compatibility matrix. Each case is one kind of client.
 *
 * @param {import('./mcp-contract.d.ts').CallMcpTool} call
 * @param {import('./mcp-contract.d.ts').ContractMatrixOptions} options
 * @returns {Promise<import('./mcp-contract.d.ts').ContractMatrixReport>}
 */
export async function checkContractMatrix(call, { outputSchemas, tools }) {
  const ajv = new Ajv({ strict: false, allErrors: true })
  const oldCalls = tools.flatMap((name) => {
    const calls = CONTRACT_1_CALLS[name]
    if (calls === undefined) throw new Error(`No 1.0.0 calls for ${name}`)
    return calls.map((args) => ({
      name,
      args,
      request: `${name} ${JSON.stringify(args)}`,
    }))
  })

  /** @type {Record<string, () => Promise<string | undefined>>} */
  const cases = {
    'old calls with detail "full" match the frozen 1.0.0 schemas': async () => {
      for (const { name, args, request } of oldCalls) {
        const result = await call(name, { ...args, detail: 'full' })
        if (result.isError || !result.structuredContent) {
          return `${request} failed: ${JSON.stringify(result.content)}`
        }
        const { detail, ...payload } = result.structuredContent
        if (detail !== 'full') return `${request} says detail ${String(detail)}`
        const validate = ajv.compile(
          /** @type {object} */ (outputSchemas[name]),
        )
        // The contract version is the one value that is meant to differ.
        if (!validate({ ...payload, schemaVersion: '1.0.0' })) {
          return `${request} ${ajv.errorsText(validate.errors)}`
        }
      }
      return undefined
    },

    'old calls unchanged report contract 2 and detail "compact"': async () => {
      for (const { name, args, request } of oldCalls) {
        const { structuredContent } = await call(name, args)
        const version = String(structuredContent?.schemaVersion)
        if (version.split('.')[0] !== '2') {
          return `${request} has schemaVersion ${version}`
        }
        if (structuredContent?.detail !== 'compact') {
          return `${request} says detail ${String(structuredContent?.detail)}`
        }
      }
      return undefined
    },

    'a call pinned to another version fails with VERSION_MISMATCH before any work':
      async () => {
        for (const name of tools) {
          // The unknown input would be reported if validation ran first.
          const result = await call(name, {
            expectedGhostvueVersion: '0.0.1',
            unknownInput: true,
          })
          const text = result.content[0]?.text ?? ''
          if (
            result.isError !== true ||
            JSON.parse(text).code !== 'VERSION_MISMATCH'
          ) {
            return `${name} answered ${text}`
          }
        }
        return undefined
      },
  }

  /** @type {string[]} */
  const problems = []
  /** @type {string[]} */
  const passed = []
  for (const [title, run] of Object.entries(cases)) {
    const problem = await run()
    if (problem === undefined) passed.push(title)
    else problems.push(`${title}: ${problem}`)
  }
  return { problems, passed }
}
