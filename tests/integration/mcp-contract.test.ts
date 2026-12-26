/** @vitest-environment node */

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import limits from '../../packages/mcp/test/contract/response-limits.json'
import outputSchemas from '../../packages/mcp/test/contract/output-schemas-1.0.0.json'
import { readDocsPages } from '../../packages/mcp/src/docs-corpus'
import { toErrorResult } from '../../packages/mcp/src/errors'
import {
  COMPACT_TOOLS,
  checkContractMatrix,
  checkOlderHosts,
  checkResponseLimits,
  type CallMcpTool,
  type OpenMcpSession,
  type ResponseLimitSources,
} from '../../scripts/lib/mcp-contract.js'
import {
  createRepositoryMcpBundle,
  type RepositoryMcpBundle,
} from '../support/mcp-bundle'

/*
 * The checks behind `pnpm mcp:packed`, run in process over this repository's
 * bundle. The packed run measures the installed server over stdio. Here every
 * check also has to notice one deliberately broken answer.
 */

const stamp = {
  version: '0.9.0',
  assetBundleId: `sha256:${'0'.repeat(64)}`,
  manifestSchemaId: 'https://ghostvue.dev/schemas/v1/manifest.schema.json',
}

let bundle: RepositoryMcpBundle
let docsLinks: readonly string[]

/** Enough to reach every limit, for the tests that break one answer. */
let few: ResponseLimitSources

beforeAll(async () => {
  bundle = await createRepositoryMcpBundle(process.cwd(), { docs: true })
  docsLinks = (await readDocsPages(bundle.assetsDirectory)).map(
    ({ link }) => link,
  )
  few = {
    tools: bundle.tools.slice(0, 1).map(({ descriptor }) => descriptor),
    docsLinks: docsLinks.slice(0, 1),
  }
}, 60_000)

afterAll(async () => {
  await bundle.dispose()
})

const call: CallMcpTool = async (name, args) => {
  const tool = bundle.tools.find((entry) => entry.name === name)
  if (!tool) throw new Error(`${name} is not in the test bundle`)
  return await tool.call(args, { stamp }, () => undefined)
}

function toResult(payload: Record<string, unknown>) {
  return {
    structuredContent: payload,
    content: [{ type: 'text', text: JSON.stringify(payload) }],
  }
}

const answers = new Map<string, ReturnType<CallMcpTool>>()

/**
 * The same answers, asked for once. The tests that break one answer repeat
 * every request, and nothing they check depends on asking again.
 */
const recall: CallMcpTool = (name, args) => {
  const request = JSON.stringify([name, args])
  const answer = answers.get(request) ?? call(name, args)
  answers.set(request, answer)
  return answer
}

/** The real server, with one answer changed on its way out. */
function changing(
  applies: (name: string, args: Record<string, unknown>) => boolean,
  change: (payload: Record<string, unknown>) => Record<string, unknown>,
): CallMcpTool {
  return async (name, args) => {
    const result = await recall(name, args)
    return applies(name, args) && result.structuredContent
      ? toResult(change(result.structuredContent))
      : result
  }
}

describe('checkResponseLimits', () => {
  it('finds every answer within its limit', async () => {
    const { problems, measured } = await checkResponseLimits(recall, limits, {
      tools: bundle.tools.map(({ descriptor }) => descriptor),
      docsLinks,
    })

    expect(problems).toEqual([])
    expect(Object.keys(measured).sort()).toEqual(
      Object.keys(limits.responses).sort(),
    )
    for (const { count } of Object.values(measured)) {
      expect(count).toBeGreaterThan(0)
    }
    // Every component in both packages, and every family in both details.
    expect(measured['get_component component']?.count).toBeGreaterThan(350)
    expect(measured['get_component family']?.count).toBeGreaterThan(90)
    // Every page is read to its end, and every example by id, not a sample.
    expect(measured['get_doc']?.count).toBeGreaterThan(docsLinks.length)
    expect(measured['get_examples source allowance']?.count).toBeGreaterThan(
      400,
    )
  }, 60_000)

  it('names the request, the size, and the limit of a larger answer', async () => {
    const { problems } = await checkResponseLimits(
      changing(
        (name, args) =>
          name === 'get_examples' && args['component'] === 'GhostSelect',
        (payload) => ({ ...payload, note: 'x'.repeat(5000) }),
      ),
      limits,
      few,
    )

    expect(problems).toEqual([
      expect.stringMatching(
        /^get_examples \{"component":"GhostSelect"\} is \d+ bytes, over the 4096 of "get_examples by component"\.$/,
      ),
    ])
  }, 60_000)

  it('measures the whole result with its text block', async () => {
    const { problems } = await checkResponseLimits(
      async (name, args) => {
        const result = await recall(name, args)
        return args['component'] === 'GhostSelect'
          ? Object.assign({}, result, { _meta: { note: 'x'.repeat(9300) } })
          : result
      },
      limits,
      few,
    )

    expect(problems).toEqual([
      expect.stringMatching(
        /^get_examples \{"component":"GhostSelect"\} is \d+ bytes with its text block, over 9216\.$/,
      ),
    ])
  }, 60_000)

  it('reports text that is not the structured result', async () => {
    const { problems } = await checkResponseLimits(
      async (name, args) => {
        const result = await recall(name, args)
        return args['component'] === 'GhostSelect'
          ? { ...result, content: [{ type: 'text', text: '3 examples.' }] }
          : result
      },
      limits,
      few,
    )

    expect(problems).toEqual(
      // Its list, and the same list with source.
      [
        '{"component":"GhostSelect"}',
        '{"component":"GhostSelect","includeSource":true}',
      ].map(
        (args) =>
          `get_examples ${args} has text that is not its structured result.`,
      ),
    )
  }, 60_000)

  it('names a tool that takes too much of the tool list', async () => {
    const { problems } = await checkResponseLimits(recall, limits, {
      ...few,
      tools: [{ name: `chatty${'x'.repeat(1800)}` }],
    })

    expect(problems).toEqual([
      expect.stringMatching(
        /^chattyx+ takes \d+ bytes of the tool list, over 1800\.$/,
      ),
    ])
  }, 60_000)

  it('fails for a limit without a measurement', async () => {
    const { problems } = await checkResponseLimits(
      recall,
      {
        ...limits,
        responses: { ...limits.responses, 'get_nothing page': 10 },
      },
      few,
    )

    expect(problems).toEqual(['"get_nothing page" has a limit but no request.'])
  }, 60_000)
})

describe('checkContractMatrix', () => {
  const options = { outputSchemas, tools: COMPACT_TOOLS }

  it('passes every case', async () => {
    const { problems, passed } = await checkContractMatrix(call, options)

    expect(problems).toEqual([])
    expect(passed).toEqual([
      'old calls with detail "full" match the frozen 1.0.0 schemas',
      'old calls unchanged report contract 2 and detail "compact"',
      'a call pinned to another version fails with VERSION_MISMATCH before any work',
      'one request has a themed dialog and select with every part',
      'a host that reads only text gets the same dialog and select',
      'ten large families arrive once each, however many requests it takes',
    ])
  })

  it.each<[string, (payload: Record<string, unknown>) => unknown, RegExp[]]>([
    [
      'a part missing from a family',
      ({ families }) => ({
        families: (families as { components: unknown[] }[]).map((family) => ({
          ...family,
          components: family.components.slice(1),
        })),
      }),
      [/^one request .* 12 components/],
    ],
    [
      'an answer over the limit',
      () => ({ note: 'x'.repeat(17_000) }),
      [/^one request .* bytes/],
    ],
    [
      'families left out without a word',
      () => ({ omitted: undefined }),
      [/^ten large families .* never answered: /],
    ],
    [
      'names that are already answered',
      ({ omitted }) => ({
        omitted: omitted && ['GhostDataTable', ...(omitted as string[])],
      }),
      [/^ten large families .* GhostDataTable twice/],
    ],
  ])('notices %s', async (_what, change, expected) => {
    const { problems } = await checkContractMatrix(
      changing(
        (name, args) => name === 'get_component' && 'names' in args,
        (payload) => ({ ...payload, ...(change(payload) as object) }),
      ),
      options,
    )

    expect(problems).toEqual(
      expected.map((pattern) => expect.stringMatching(pattern) as unknown),
    )
  })

  it('notices text without the data', async () => {
    const { problems } = await checkContractMatrix(async (name, args) => {
      const result = await call(name, args)
      return 'names' in args
        ? { ...result, content: [{ type: 'text', text: '2 families.' }] }
        : result
    }, options)

    expect(problems).toEqual([
      expect.stringMatching(/^a host that reads only text .*2 families/),
    ])
  })

  it('notices a 1.0.0 field missing from a full answer', async () => {
    const { problems } = await checkContractMatrix(
      changing(
        (name, args) => name === 'get_examples' && args['detail'] === 'full',
        (payload) =>
          Object.fromEntries(
            Object.entries(payload).filter(([key]) => key !== 'nextCursor'),
          ),
      ),
      options,
    )

    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatch(
      /^old calls with detail "full" .*: get_examples .* must have required property 'nextCursor'/,
    )
  })

  it('notices a compact answer that still claims contract 1', async () => {
    const { problems } = await checkContractMatrix(
      changing(
        (name, args) => name === 'get_examples' && args['detail'] === undefined,
        (payload) => ({ ...payload, schemaVersion: '1.1.0' }),
      ),
      options,
    )

    expect(problems).toEqual([
      expect.stringMatching(/^old calls unchanged .* schemaVersion 1\.1\.0/),
    ])
  })

  it('notices a version check that runs after input validation', async () => {
    const { problems } = await checkContractMatrix(async (name, args) => {
      const { expectedGhostvueVersion, ...rest } = args
      return expectedGhostvueVersion === undefined
        ? call(name, args)
        : 'unknownInput' in rest
          ? toErrorResult({
              code: 'INVALID_INPUT',
              message: 'Unrecognized key',
              data: {
                tool: name,
                ghostvueVersion: stamp.version,
                schemaVersion: '2.0.0',
              },
            })
          : call(name, args)
    }, options)

    expect(problems).toEqual([
      expect.stringMatching(
        /^a call pinned to another version .*INVALID_INPUT/,
      ),
    ])
  })
})

describe('checkOlderHosts', () => {
  /** A server that answers as the packed one does, with one thing changed. */
  function hosts(broken: {
    protocolVersion?: string
    text?: string
    firstResponse?: Record<string, unknown>
  }): OpenMcpSession {
    return ({ protocolVersion = '2025-06-18', firstRequest }) =>
      Promise.resolve({
        protocolVersion: broken.protocolVersion ?? protocolVersion,
        ...(firstRequest === undefined
          ? {}
          : {
              firstResponse: broken.firstResponse ?? {
                error: { code: -32601, message: 'Method not found' },
              },
            }),
        request: async (method, params) => {
          if (method === 'tools/list') {
            return { tools: bundle.tools.map(({ descriptor }) => descriptor) }
          }
          const { name, arguments: args } = params as {
            name: string
            arguments: Record<string, unknown>
          }
          const result = await call(name, args)
          return broken.text === undefined
            ? { ...result }
            : { ...result, content: [{ type: 'text', text: broken.text }] }
        },
        close: () => Promise.resolve(),
      })
  }

  it('accepts a server that serves both', async () => {
    const { problems, passed } = await checkOlderHosts(hosts({}))

    expect(problems).toEqual([])
    expect(passed).toHaveLength(2)
  })

  it.each([
    ['another protocol version', { protocolVersion: '2025-06-18' }, 1],
    ['an empty text block', { text: '' }, 2],
    ['an answered server/discover', { firstResponse: { result: {} } }, 1],
  ])('reports %s', async (_what, broken, count) => {
    const { problems } = await checkOlderHosts(hosts(broken))

    expect(problems).toHaveLength(count)
  })
})
