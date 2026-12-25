#!/usr/bin/env node
/**
 * Writes a duration-balanced Playwright `--test-list` for one CI
 * `browser-shard` job, or refreshes the committed timing table (GHO-254).
 *
 *   node scripts/e2e-shard-plan.mjs --shard=1/3 --out=<file> -- <playwright filters>
 *   node scripts/e2e-shard-plan.mjs --shard=1/3 --out=<file> --docs-scope -- <playwright filters>
 *   node scripts/e2e-shard-plan.mjs --write-timings=<playwright-results.json>[,<more>]
 *   node scripts/e2e-shard-plan.mjs --drift=<playwright-results.json> --shards=3
 *
 * Planning lists the tests that `playwright test --list <filters>` selects,
 * so the union of all shards is exactly that selection. `--docs-scope` adds
 * the specs a docs-only PR must run (see `isDocsScopedSpec`) as file filters. See
 * scripts/lib/e2e-shards.js for the balancing rules and
 * docs/contributing/ci.md for when to refresh the timings.
 *
 * `--drift` compares the table with a finished full run and prints a Markdown
 * summary. When the table is out of date it also writes a warning and the
 * refreshed table to stderr. It never fails the run: an old table only makes
 * the shards uneven.
 */
import { execFileSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

import {
  buildTimingTable,
  buildUnits,
  collectReportTests,
  formatTestList,
  isDocsScopedSpec,
  measureTimingDrift,
  parseShardArg,
  planShards,
} from './lib/e2e-shards.js'

const TIMINGS_PATH = resolve(process.cwd(), 'scripts/e2e-shard-timings.json')

const separator = process.argv.indexOf('--')
const ownArgs =
  separator === -1 ? process.argv.slice(2) : process.argv.slice(2, separator)
const playwrightArgs = separator === -1 ? [] : process.argv.slice(separator + 1)

/** @param {string} name */
function option(name) {
  const prefix = `--${name}=`
  return ownArgs.find((arg) => arg.startsWith(prefix))?.slice(prefix.length)
}

/**
 * The Chromium projects `browser-shard` splits. Firefox and WebKit run
 * unsharded, so the table leaves them out.
 */
const SHARDED_PROJECTS = ['chromium', 'chromium-e2e']

/** @param {string} path */
function readReport(path) {
  return JSON.parse(readFileSync(resolve(path), 'utf8'))
}

/** @param {unknown[]} reports */
function timingTableJson(reports) {
  const table = Object.fromEntries(
    Object.entries(buildTimingTable(...reports)).filter(([key]) =>
      SHARDED_PROJECTS.some((project) => key.startsWith(`[${project}]`)),
    ),
  )
  return `${JSON.stringify(table, null, 2)}\n`
}

const writeTimingsFrom = option('write-timings')
if (writeTimingsFrom) {
  const json = timingTableJson(writeTimingsFrom.split(',').map(readReport))
  writeFileSync(TIMINGS_PATH, json)
  console.log(
    `Wrote ${Object.keys(JSON.parse(json)).length} shard timings to scripts/e2e-shard-timings.json`,
  )
  process.exit(0)
}

const driftFrom = option('drift')
if (driftFrom) {
  const report = readReport(driftFrom)
  const drift = measureTimingDrift(
    report,
    JSON.parse(readFileSync(TIMINGS_PATH, 'utf8')),
    { total: Number(option('shards') ?? 3), projects: SHARDED_PROJECTS },
  )
  /** @param {number} ms */
  const seconds = (ms) => `${Math.round(ms / 1000)}s`
  /** @param {number} share */
  const percent = (share) => `${Math.round(share * 100)}%`
  console.log(
    [
      '### Chromium shard balance',
      '',
      '| Shard | Planned test time | Measured test time |',
      '| --- | --- | --- |',
      ...drift.shards.map(
        (shard, index) =>
          `| ${index + 1} | ${seconds(shard.plannedMs)} | ${seconds(shard.measuredMs)} |`,
      ),
      '',
      `The slowest and fastest shard differ by ${percent(drift.spread)}. ` +
        `${drift.unmatched.length} of ${drift.units} project and spec pairs have no recorded timing (${percent(drift.unmatchedShare)} of measured test time), ` +
        `and ${drift.stale.length} recorded timing(s) match no test.`,
      ...drift.unmatched
        .slice(0, 5)
        .map(
          (unit) => `- No timing: ${unit.key} (${seconds(unit.measuredMs)})`,
        ),
      '',
    ].join('\n'),
  )
  if (drift.drifted) {
    console.error(
      '::warning title=Chromium shards are out of balance::Refresh scripts/e2e-shard-timings.json from the table in this step. See docs/contributing/ci.md#browser-shard-balancing.',
    )
    console.error(
      `::group::Refreshed scripts/e2e-shard-timings.json\n${timingTableJson([report])}::endgroup::`,
    )
  }
  process.exit(0)
}

const shardArg = option('shard')
const out = option('out')
if (!shardArg || !out) {
  throw new Error(
    'Usage: node scripts/e2e-shard-plan.mjs --shard=<current>/<total> --out=<file> -- <playwright filters>\n' +
      '   or: node scripts/e2e-shard-plan.mjs --write-timings=<playwright-results.json>[,<more>]\n' +
      '   or: node scripts/e2e-shard-plan.mjs --drift=<playwright-results.json> --shards=<total>',
  )
}
const { current, total } = parseShardArg(shardArg)

if (ownArgs.includes('--docs-scope')) {
  const specs = readdirSync(resolve(process.cwd(), 'tests/e2e'))
    .filter((name) => name.endsWith('.spec.ts'))
    .map((name) => `tests/e2e/${name}`)
    .filter((file) =>
      isDocsScopedSpec(
        file,
        readFileSync(resolve(process.cwd(), file), 'utf8'),
      ),
    )
    .sort()
  console.log(`Docs scope: ${specs.length} spec files`)
  playwrightArgs.push(...specs)
}

// Read the list from a file rather than stdout so nothing else a wrapper
// prints can corrupt the JSON.
const listDir = mkdtempSync(join(tmpdir(), 'e2e-shard-plan-'))
const listFile = join(listDir, 'list.json')
try {
  const cli = createRequire(import.meta.url).resolve('@playwright/test/cli')
  execFileSync(
    process.execPath,
    [cli, 'test', '--list', '--reporter=json', ...playwrightArgs],
    {
      env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_FILE: listFile },
      stdio: ['ignore', 'ignore', 'inherit'],
    },
  )
  const listed = collectReportTests(JSON.parse(readFileSync(listFile, 'utf8')))
  // One shard may be empty, and CI runs it with --pass-with-no-tests. An empty
  // selection would leave every shard green without running a test.
  if (listed.length === 0) {
    throw new Error('Playwright listed no tests for this shard plan')
  }
  const timings = JSON.parse(readFileSync(TIMINGS_PATH, 'utf8'))
  const shards = planShards(buildUnits(listed, timings), total)

  for (const [index, shard] of shards.entries()) {
    console.log(
      `${index + 1 === current ? '>' : ' '} shard ${index + 1}/${total}: ` +
        `${shard.tests} tests in ${shard.units.length} units, ` +
        `~${Math.round(shard.estimatedMs / 1000)}s of worker time`,
    )
  }

  const shard = shards[current - 1]
  mkdirSync(dirname(resolve(out)), { recursive: true })
  writeFileSync(resolve(out), formatTestList(shard))
} finally {
  rmSync(listDir, { recursive: true, force: true })
}
