#!/usr/bin/env node
/**
 * GhostLineChart measurements (docs/components/line-chart-spec.md,
 * "Measurements and budgets"). Run as `pnpm bench:line-chart`.
 *
 * Builds the playground (skip with --skip-build), serves its
 * `line-chart-bench.html` fixture page (the two-series, 52-week fixture in a
 * 960-pixel container), loads it in Playwright Chromium with 4× CPU
 * throttling through the DevTools protocol, takes 105 runs of each timing,
 * drops the first 5 as warm-up, and reports the median and 95th percentile.
 * Element counts and, after `pnpm build`, the gzip size of a fixture that
 * imports only GhostLineChart from built @ghostvue/vue are reported too.
 *
 * A second table has both charts at half their supported size, at it and at
 * double, 12 runs each after 2 warm-up runs: the element count, the time to a
 * measured layout and the time of one arrow key. It has no budget, because
 * the guides state it as what to expect. `--only-sizes` prints only this one.
 *
 * Exits non-zero when a median or p95 is over budget. Timing is not a
 * required CI job because shared runners vary; CI enforces the DOM counts
 * (GhostLineChart.test.ts) and the bundle budget (`pnpm size`).
 *
 * Options: --skip-build, --runs <n> (default 105), --warmup <n> (default 5),
 * --throttle <rate> (default 4), --json <file>,
 * --only-sizes.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/* global window -- page.evaluate callbacks run in the fixture page. */
import { chromium } from '@playwright/test'

import { serveStatic } from './lib/bench-server.js'
import { bundleFixture, collectFixtures } from './lib/bundle-size.js'

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))
const distRoot = resolve(repositoryRoot, 'apps/playground/dist')

const args = process.argv.slice(2)
function option(name, fallback) {
  const index = args.indexOf(name)
  return index === -1 ? fallback : Number(args[index + 1])
}
const runs = option('--runs', 105)
const warmup = option('--warmup', 5)
const throttle = option('--throttle', 4)
const jsonIndex = args.indexOf('--json')
const jsonPath = jsonIndex === -1 ? undefined : args[jsonIndex + 1]

/*
 * Budgets at 4× throttling. Provisional until re-baselined on the reference
 * runner (GitHub-hosted ubuntu-latest); then twice that measurement, rounded
 * up, as the spec's "Re-baseline" section says.
 */
const BUDGETS = {
  render: { median: 35, p95: 55 },
  renderToMeasured: { median: 65, p95: 100 },
  resize: { median: 20, p95: 32 },
  keyboard: { median: 8, p95: 12 },
  keyboardFrames: { p95: 2, max: 3 },
  domClosed: 600,
  domOpen: 1400,
}

/** Series and points at half the supported size, at it and at double. */
const SIZES = {
  line: [130, 260, 520],
  bar: [30, 60, 120],
}
const SIZE_SERIES = 8
const SIZE_RUNS = 12
const SIZE_WARMUP = 2
const onlySizes = args.includes('--only-sizes')

const LABELS = {
  render: 'Render',
  renderToMeasured: 'Render to measured layout',
  resize: 'Resize relayout',
  keyboard: 'Keyboard handler',
}

function percentile(sorted, fraction) {
  // Nearest rank.
  const rank = Math.max(1, Math.ceil(fraction * sorted.length))
  return sorted[rank - 1]
}

function summarize(samples, skipped = warmup) {
  const kept = samples.slice(skipped).sort((a, b) => a - b)
  return {
    median: percentile(kept, 0.5),
    p95: percentile(kept, 0.95),
    max: kept[kept.length - 1],
  }
}

async function bundleBytes() {
  // Needs built packages (`pnpm build`); without them the row says so.
  if (!existsSync(resolve(repositoryRoot, 'packages/vue/dist')))
    return undefined
  try {
    const { aliases, fixtures } = await collectFixtures(repositoryRoot)
    const fixture = fixtures.find(
      (entry) => entry.id === '@ghostvue/vue:GhostLineChart',
    )
    if (!fixture) return undefined
    const measurement = await bundleFixture({ source: fixture.source, aliases })
    return measurement.gzipBytes
  } catch {
    return undefined
  }
}

if (!args.includes('--skip-build')) {
  const build = spawnSync(
    'pnpm',
    ['--filter', '@ghostvue/playground', 'build'],
    { cwd: repositoryRoot, stdio: 'inherit' },
  )
  if (build.status !== 0) process.exit(build.status ?? 1)
}
if (!existsSync(join(distRoot, 'line-chart-bench.html'))) {
  console.error(
    'Missing apps/playground/dist/line-chart-bench.html. Build the playground first.',
  )
  process.exit(1)
}

const server = await serveStatic(distRoot)
const browser = await chromium.launch()
const results = {}
let failed = false
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.goto(`${server.url}/line-chart-bench.html`)
  await page.waitForFunction(() => window.lineChartBench !== undefined)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })

  const collect = async (name, run) => {
    const samples = []
    for (let i = 0; i < runs; i++) samples.push(await run(i))
    results[name] = summarize(samples)
  }

  if (!onlySizes) {
    await collect('render', () =>
      page.evaluate(() => window.lineChartBench.render()),
    )
    await collect('renderToMeasured', () =>
      page.evaluate(() => window.lineChartBench.renderToMeasured()),
    )
    await page.evaluate(() => window.lineChartBench.reset())
    await collect('resize', (i) =>
      page.evaluate(
        (width) => window.lineChartBench.resize(width),
        i % 2 === 0 ? 375 : 960,
      ),
    )
    await collect('keyboard', () =>
      page.evaluate(() => window.lineChartBench.keyboard()),
    )
    await collect('keyboardFrames', () =>
      page.evaluate(() => window.lineChartBench.keyboardFrames()),
    )
    results.dom = await page.evaluate(() => window.lineChartBench.domSize())
  }

  results.sizes = []
  for (const [chart, pointCounts] of Object.entries(SIZES)) {
    for (const points of pointCounts) {
      const samples = []
      for (let i = 0; i < SIZE_RUNS + SIZE_WARMUP; i++) {
        samples.push(
          await page.evaluate(
            ([kind, seriesCount, pointCount]) =>
              window.lineChartBench.atSize(kind, seriesCount, pointCount),
            [chart, SIZE_SERIES, points],
          ),
        )
      }
      const timing = (name) =>
        summarize(
          samples.map((sample) => sample[name]),
          SIZE_WARMUP,
        )
      results.sizes.push({
        chart,
        points,
        elements: samples[0].elements,
        render: timing('render'),
        keyboard: timing('keyboard'),
      })
    }
  }
  results.chromium = browser.version()
} finally {
  await browser.close()
  await server.close()
}
const format = (value) => `${value.toFixed(1)} ms`
if (!onlySizes) {
  results.bundleGzip = await bundleBytes()
  console.log(
    `\nGhostLineChart measurements (${String(runs - warmup)} runs after ${String(warmup)} warm-up, ${String(throttle)}× CPU throttling, Chromium ${results.chromium})\n`,
  )
  console.log('| Measurement | Median | p95 | Budget |')
  console.log('| --- | --- | --- | --- |')
  for (const [name, label] of Object.entries(LABELS)) {
    const { median, p95 } = results[name]
    const budget = BUDGETS[name]
    const over = median > budget.median || p95 > budget.p95
    if (over) failed = true
    console.log(
      `| ${label} | ${format(median)} | ${format(p95)} | median ${String(budget.median)} ms, p95 ${String(budget.p95)} ms${over ? ' **over**' : ''} |`,
    )
  }
  {
    const { p95, max } = results.keyboardFrames
    const over =
      p95 > BUDGETS.keyboardFrames.p95 || max > BUDGETS.keyboardFrames.max
    if (over) failed = true
    console.log(
      `| Keyboard frames | p95 ${String(p95)} | max ${String(max)} | p95 ≤ ${String(BUDGETS.keyboardFrames.p95)}, max ≤ ${String(BUDGETS.keyboardFrames.max)}${over ? ' **over**' : ''} |`,
    )
  }
  {
    const { closed, open } = results.dom
    const over = closed > BUDGETS.domClosed || open > BUDGETS.domOpen
    if (over) failed = true
    console.log(
      `| DOM elements (closed / open) | ${String(closed)} / ${String(open)} | — | ${String(BUDGETS.domClosed)} / ${String(BUDGETS.domOpen)}${over ? ' **over**' : ''} |`,
    )
  }
  console.log(
    `| Bundle (gzip) | ${results.bundleGzip === undefined ? 'run pnpm build first' : `${String(results.bundleGzip)} bytes`} | — | review threshold 10,000 bytes |`,
  )
}

console.log(
  `\nCharts by size (${String(SIZE_RUNS)} runs after ${String(SIZE_WARMUP)} warm-up, ${String(throttle)}× CPU throttling, Chromium ${results.chromium}; median and slowest run)\n`,
)
console.log('| Chart | Series × points | Elements | First render | Arrow key |')
console.log('| --- | --- | --- | --- | --- |')
for (const { chart, points, elements, render, keyboard } of results.sizes) {
  console.log(
    `| ${chart} | ${String(SIZE_SERIES)} × ${String(points)} | ${String(elements)} | ${format(render.median)}, ${format(render.max)} | ${format(keyboard.median)}, ${format(keyboard.max)} |`,
  )
}

if (jsonPath) writeFileSync(jsonPath, `${JSON.stringify(results, null, 2)}\n`)
if (failed) {
  console.error('\nA measurement is over budget.')
  process.exitCode = 1
}
