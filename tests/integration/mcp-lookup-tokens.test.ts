/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { pathToFileURL } from 'node:url'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { builtInTools } from '../../packages/mcp/src/cli'
import { loadGhostvueStamp } from '../../packages/mcp/src/identity'
import { serveStdio } from '../../packages/mcp/src/server'
import {
  findLookupTokenOverruns,
  LOOKUP_TOKEN_OVERRUN_HELP,
} from '../../scripts/lib/eval/budget.js'
import {
  LOOKUP_TASKS,
  measureLookupTokens,
} from '../../scripts/lib/eval/lookup-tokens.js'
import type {
  ConnectLookupServer,
  LookupTokenBaseline,
  LookupTokenMeasurement,
} from '../../scripts/lib/eval/lookup-tokens.d.ts'
import { connectMcpToolEnvironment } from '../../scripts/lib/eval/mcp-client.js'
import {
  createRepositoryMcpBundle,
  type RepositoryMcpBundle,
} from '../support/mcp-bundle'

/*
 * Holds the MCP lookups the agent guide recommends to a committed token
 * budget. The source server answers over real stdio frames, so the wire counts
 * are the bytes a host receives, and no package build is needed.
 */

const repositoryRoot = process.cwd()
const baseline = JSON.parse(
  await readFile(
    join(repositoryRoot, 'scripts/lib/eval/lookup-token-baseline.json'),
    'utf8',
  ),
) as LookupTokenBaseline

let bundle: RepositoryMcpBundle
let measured: LookupTokenMeasurement

const connect: ConnectLookupServer = async (onResponse) => {
  const toServer = new PassThrough()
  const fromServer = new PassThrough()
  // The three lookup tools read the fixture bundle. The others only have to be
  // listed, because their schemas are part of what a host loads.
  const tools = builtInTools.map(
    (tool) => bundle.tools.find(({ name }) => name === tool.name) ?? tool,
  )
  void serveStdio({
    tools,
    stamp: await loadGhostvueStamp({
      assetsDirectory: bundle.assetsDirectory,
      packageJson: pathToFileURL(
        join(repositoryRoot, 'packages/mcp/package.json'),
      ),
    }),
    log: (line) => {
      throw new Error(line)
    },
    stdin: toServer,
    stdout: fromServer,
  })
  return connectMcpToolEnvironment({
    input: fromServer,
    output: toServer,
    onResponse,
  })
}

beforeAll(async () => {
  bundle = await createRepositoryMcpBundle(repositoryRoot)
  // Also proves both reads return identical source for every example id:
  // measureLookupTokens throws when they differ.
  measured = await measureLookupTokens(connect)
}, 120_000)

afterAll(async () => {
  await bundle.dispose()
})

describe('MCP lookup token baseline', () => {
  it('stays within the recorded budget', () => {
    expect(
      findLookupTokenOverruns(measured, baseline),
      LOOKUP_TOKEN_OVERRUN_HELP,
    ).toEqual([])
  })

  it('covers the fixed lookups and records which tokenizer counted them', async () => {
    const ids = LOOKUP_TASKS.map((task) => task.exampleId)
    expect(Object.keys(measured.lookups)).toEqual(ids)
    expect(Object.keys(baseline.lookups)).toEqual(ids)

    const { version } = JSON.parse(
      await readFile(
        join(repositoryRoot, 'node_modules/gpt-tokenizer/package.json'),
        'utf8',
      ),
    ) as { version: string }
    expect(baseline.tokenizer).toEqual({ package: 'gpt-tokenizer', version })
  })

  it('keeps reading one example well below reading them all', () => {
    let one = 0
    let all = 0
    for (const [id, counts] of Object.entries(measured.lookups)) {
      expect(counts.oneExample.visible.o200k_base, `${id} by id`).toBeLessThan(
        counts.allExamples.visible.o200k_base,
      )
      one += counts.oneExample.visible.o200k_base
      all += counts.allExamples.visible.o200k_base
    }
    expect(one / all).toBeLessThan(0.5)

    const { examples, listThenOneIsSmaller, medianReductionPercent } =
      measured.catalog
    expect(examples).toBeGreaterThanOrEqual(baseline.catalog.examples)
    expect(listThenOneIsSmaller / examples).toBeGreaterThan(0.9)
    expect(medianReductionPercent).toBeGreaterThan(60)
  })

  it('counts output schemas on the wire only', () => {
    // The harness gives models no output schema, so charging it per turn would
    // overstate what this host spends.
    expect(measured.toolSchemas.wire.o200k_base).toBeGreaterThan(
      1.5 * measured.toolSchemas.visible.o200k_base,
    )
  })

  it('measures the same counts on a second run', async () => {
    expect(await measureLookupTokens(connect)).toEqual(measured)
  }, 60_000)

  it('reports a lookup that outgrew the limit, and one without a baseline', () => {
    const grown = structuredClone(measured) as {
      lookups: Record<string, unknown>
    } & LookupTokenMeasurement
    // The regression this guards against: loading every example again.
    const table = measured.lookups['data-table/select-all-matching']
    if (!table) throw new Error('data-table lookup is missing')
    grown.lookups['data-table/select-all-matching'] = {
      ...table,
      oneExample: table.allExamples,
    }
    grown.lookups['button/new'] = table

    const overruns = findLookupTokenOverruns(grown, baseline)
    expect(overruns).toHaveLength(5)
    expect(overruns[0]).toMatch(
      /^data-table\/select-all-matching: \d+ wire o200k_base tokens, over the limit/,
    )
    expect(overruns[4]).toBe('button/new: no recorded baseline')
  })
})
