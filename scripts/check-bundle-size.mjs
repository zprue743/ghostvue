#!/usr/bin/env node
/**
 * Bundle size and tree-shaking budgets for built packages (GHO-56).
 *
 * Run after `pnpm build`. Bundles one fixture per package entry and one named
 * import per component against `dist`, fails when a gzip budget is exceeded, a
 * fixture has no budget, a budget has no fixture, or any fixture bundles Vue or
 * leaves a non-Vue import external.
 *
 *   pnpm size          check budgets
 *   pnpm size:write --for <family>
 *                      update the limits a change to one component needs
 *   pnpm size:write    fix only entries that fail; shared totals need --for
 *   pnpm size:write --tighten
 *                      lower every loose limit (edits many files)
 *
 * Limits live in scripts/bundle-size-budgets/, one file per component family.
 * scripts/lib/bundle-size-budgets.js explains the layout and the rules.
 *
 * Set BUNDLE_SIZE_REPORT=<file> (or pass --report <file>) to also write the
 * Markdown report used for the CI step summary and PR comment.
 */
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  SHARED_STYLESHEET,
  bundleFixture,
  chargedSize,
  collectFixtures,
  evaluateBudgets,
  findExternalViolations,
  formatBytes,
  renderMarkdownReport,
} from './lib/bundle-size.js'
import {
  SHARED_BUDGETS,
  combineBudgets,
  readBudgetFiles,
  readExportFamilies,
  recordedSizes,
  updateBudgetFiles,
  writeBudgetFiles,
} from './lib/bundle-size-budgets.js'

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))

/** Smaller unrecorded growth is not worth a warning on every run. */
const UNRECORDED_GROWTH_NOTICE_BYTES = 100

const args = process.argv.slice(2)
const write = args.includes('--write')
const reportFlag = args.indexOf('--report')
const reportPath =
  reportFlag >= 0 ? args[reportFlag + 1] : process.env.BUNDLE_SIZE_REPORT
const tighten = args.includes('--tighten')
const familyFlag = args.indexOf('--for')
const family = familyFlag >= 0 ? args[familyFlag + 1] : undefined

if ((tighten || familyFlag >= 0) && !write) {
  console.error('--for and --tighten only apply to `pnpm size:write`.')
  process.exit(1)
}
const exportFamilies = await readExportFamilies(repositoryRoot)
// A typo would otherwise create a file no component owns.
const knownFamilies = new Set([
  ...exportFamilies.values(),
  ...Object.keys(await readBudgetFiles(repositoryRoot)),
])
knownFamilies.delete(SHARED_BUDGETS)
if (familyFlag >= 0 && !knownFamilies.has(family ?? '')) {
  console.error(
    `Unknown component family "${family ?? ''}". Use a slug from packages/vue/registry, such as "button".`,
  )
  process.exit(1)
}

const { aliases, fixtures } = await collectFixtures(repositoryRoot)

const missingBuilds = Object.entries(aliases).filter(
  ([, file]) => !existsSync(file),
)
if (missingBuilds.length > 0) {
  console.error(
    `Missing build output for ${missingBuilds.map(([specifier]) => specifier).join(', ')}. Run \`pnpm build\` first.`,
  )
  process.exit(1)
}

const stylesheet = fixtures.find(({ id }) => id === SHARED_STYLESHEET)
const sharedCss = stylesheet
  ? (await bundleFixture({ source: stylesheet.source, aliases })).css
  : undefined

const results = []
for (const fixture of fixtures) {
  let measurement
  try {
    measurement = await bundleFixture({ source: fixture.source, aliases })
  } catch (error) {
    // A missing named export or unresolved entry is a broken public import,
    // which is reported like any other invalid fixture instead of crashing.
    const message = error instanceof Error ? error.message : String(error)
    results.push({
      id: fixture.id,
      group: fixture.group,
      minifiedBytes: 0,
      gzipBytes: 0,
      problems: [`bundle failed: ${message.split('\n')[0]}`],
    })
    continue
  }
  results.push({
    id: fixture.id,
    group: fixture.group,
    ...chargedSize(fixture.id, measurement, sharedCss),
    problems: findExternalViolations(measurement),
  })
}

if (write) {
  const invalid = results.filter((result) => result.problems.length > 0)
  if (invalid.length > 0) {
    for (const result of invalid) {
      console.error(`${result.id}: ${result.problems.join('; ')}`)
    }
    console.error('Refusing to write budgets for invalid fixtures.')
    process.exit(1)
  }
  const changed = await writeBudgetFiles(
    repositoryRoot,
    updateBudgetFiles({
      files: await readBudgetFiles(repositoryRoot),
      results,
      exportFamilies,
      family,
      tighten,
    }),
  )
  console.log(
    changed.length > 0
      ? `Updated ${changed.join(', ')}.`
      : 'Every limit already follows the rules; nothing to write.',
  )
}

const budgetFiles = await readBudgetFiles(repositoryRoot)
const budgets = combineBudgets(budgetFiles)
const evaluation = evaluateBudgets(results, budgets)

for (const row of evaluation.rows) {
  const budget = row.budget === undefined ? 'none' : formatBytes(row.budget)
  const detail = row.problems.length > 0 ? ` (${row.problems.join('; ')})` : ''
  const line = `${row.status.padEnd(7)} ${row.id}  ${formatBytes(row.gzipBytes)} gzip / ${budget}${detail}`
  if (row.status === 'ok') console.log(line)
  else console.error(line)
}
for (const id of evaluation.stale) {
  console.error(`stale   ${id}  budget has no fixture`)
}

const sizes = recordedSizes(budgetFiles)
const grown = evaluation.rows.filter(
  (row) =>
    row.gzipBytes >
    (sizes[row.id] ?? row.gzipBytes) + UNRECORDED_GROWTH_NOTICE_BYTES,
)
if (grown.length > 0) {
  console.warn(
    `\n${grown.map((row) => row.id).join(', ')} grew beyond the recorded size. If this change adds to them, run \`pnpm size:write --for <family>\` so it still fits after other pull requests merge.`,
  )
}

if (reportPath) {
  const target = resolve(process.cwd(), reportPath)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, renderMarkdownReport(evaluation))
}

if (evaluation.failed) {
  console.error(
    '\nBundle size check failed. Fix the regression, or run `pnpm size:write --for <family>` and justify the budget change in review.',
  )
  process.exit(1)
}
console.log(
  `\nAll ${evaluation.rows.length} bundle fixtures are within budget.`,
)
