/** @vitest-environment node */

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import limits from '../../packages/mcp/test/contract/response-limits.json'
import outputSchemas from '../../packages/mcp/test/contract/output-schemas-1.0.0.json'
import { readDocsPages } from '../../packages/mcp/src/docs-corpus'
import { toErrorResult } from '../../packages/mcp/src/errors'
import {
  COMPACT_TOOLS,
  checkContractMatrix,
  checkResponseLimits,
  type CallMcpTool,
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

beforeAll(async () => {
  bundle = await createRepositoryMcpBundle(process.cwd(), { docs: true })
  docsLinks = (await readDocsPages(bundle.assetsDirectory)).map(
    ({ link }) => link,
  )
}, 60_000)

afterAll(async () => {
  await bundle.dispose()
})

const call: CallMcpTool = async (name, args) => {
  const tool = bundle.tools.find((entry) => entry.name === name)
  if (!tool) throw new Error(`${name} is not in the test bundle`)
  return await tool.call(args, { stamp }, () => undefined)
}

/** The real server, with one answer changed on its way out. */
function changing(
  applies: (name: string, args: Record<string, unknown>) => boolean,
  change: (payload: Record<string, unknown>) => Record<string, unknown>,
): CallMcpTool {
  return async (name, args) => {
    const result = await call(name, args)
    return applies(name, args) && result.structuredContent
      ? { ...result, structuredContent: change(result.structuredContent) }
      : result
  }
}

describe('checkResponseLimits', () => {
  it('finds every answer within its limit', async () => {
    const { problems, measured } = await checkResponseLimits(
      call,
      limits,
      docsLinks,
    )

    expect(problems).toEqual([])
    expect(Object.keys(measured).sort()).toEqual(
      Object.keys(limits.responses).sort(),
    )
    for (const { count } of Object.values(measured)) {
      expect(count).toBeGreaterThan(0)
    }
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
      docsLinks,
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
        const result = await call(name, args)
        return args['component'] === 'GhostSelect'
          ? { ...result, content: [{ type: 'text', text: 'x'.repeat(9300) }] }
          : result
      },
      limits,
      docsLinks,
    )

    expect(problems).toEqual([
      expect.stringMatching(
        /^get_examples \{"component":"GhostSelect"\} is \d+ bytes with its text block, over 9216\.$/,
      ),
    ])
  }, 60_000)

  it('fails for a limit without a measurement', async () => {
    const { problems } = await checkResponseLimits(
      call,
      {
        ...limits,
        responses: { ...limits.responses, 'get_nothing page': 10 },
      },
      docsLinks,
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
