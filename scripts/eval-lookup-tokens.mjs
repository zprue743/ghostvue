#!/usr/bin/env node
/**
 * Token cost of the fixed MCP lookups (`pnpm eval:lookups`), measured from the
 * built server's responses. Offline and free: no model is called.
 *
 *   pnpm eval:lookups            compare with the committed baseline
 *   pnpm eval:lookups --write    record the current counts as the baseline
 *
 * `tests/integration/mcp-lookup-tokens.test.ts` runs the same comparison in
 * CI. See docs/tooling/eval-harness.md#lookup-token-baseline.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

import {
  findLookupTokenOverruns,
  LOOKUP_TOKEN_OVERRUN_HELP,
} from './lib/eval/budget.js'
import { measureLookupTokens } from './lib/eval/lookup-tokens.js'
import { createMcpToolEnvironment } from './lib/eval/mcp-client.js'

const DEFAULT_GROWTH_LIMIT_PERCENT = 10

const args = process.argv.slice(2)
const unknown = args.filter((argument) => argument !== '--write')
if (unknown.length > 0) {
  console.error(`Unknown option ${unknown.join(', ')}. Supported: --write.`)
  process.exit(1)
}

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))
const baselineFile = new URL(
  './lib/eval/lookup-token-baseline.json',
  import.meta.url,
)
const measured = await measureLookupTokens((onResponse) =>
  createMcpToolEnvironment({ repositoryRoot, onResponse }),
)

/** @type {import('./lib/eval/lookup-tokens.d.ts').LookupTokenBaseline | null} */
const baseline = await readFile(baselineFile, 'utf8').then(
  JSON.parse,
  (error) => {
    if (args.includes('--write') && error.code === 'ENOENT') return null
    throw error
  },
)

const totals = { one: 0, all: 0 }
for (const [id, counts] of Object.entries(measured.lookups)) {
  const one = counts.oneExample.visible.o200k_base
  const all = counts.allExamples.visible.o200k_base
  totals.one += one
  totals.all += all
  const recorded = baseline?.lookups[id]?.oneExample.visible.o200k_base
  console.log(
    `${id}: ${one} tokens by id (baseline ${recorded ?? 'none'}), ${all} with every example`,
  )
}
console.log(
  `Total: ${totals.one} by id, ${totals.all} with every example, ${Math.round(100 * (1 - totals.one / totals.all))}% fewer (visible, o200k_base)`,
)
const { examples, listThenOneIsSmaller, medianReductionPercent } =
  measured.catalog
console.log(
  `Catalog: listing without source, then fetching one, is smaller for ${listThenOneIsSmaller} of ${examples} examples (median ${medianReductionPercent}% fewer)`,
)

if (args.includes('--write')) {
  const { version } = createRequire(import.meta.url)(
    'gpt-tokenizer/package.json',
  )
  const { ghostvueVersion, ...counts } = measured
  await writeFile(
    baselineFile,
    `${JSON.stringify(
      {
        ghostvueVersion,
        tokenizer: { package: 'gpt-tokenizer', version },
        growthLimitPercent:
          baseline?.growthLimitPercent ?? DEFAULT_GROWTH_LIMIT_PERCENT,
        ...counts,
      },
      null,
      2,
    )}\n`,
  )
  console.log(`Wrote ${fileURLToPath(baselineFile)}`)
} else if (baseline) {
  const overruns = findLookupTokenOverruns(measured, baseline)
  for (const overrun of overruns) console.error(overrun)
  if (overruns.length > 0) {
    console.error(LOOKUP_TOKEN_OVERRUN_HELP)
    process.exitCode = 1
  }
}
