#!/usr/bin/env node
/**
 * Mount cost of many hover card or tooltip triggers
 * (docs/components/hover-card-spec.md, "Mount cost"). Run as
 * `pnpm bench:hover-triggers`.
 *
 * Builds the playground (skip with --skip-build), serves its
 * `hover-triggers-bench.html` fixture page, and mounts 286 links in Playwright
 * Chromium five ways: a root per trigger and one shared root, for the hover
 * card and the tooltip, and plain links. The cases take turns, so a slow moment
 * on the machine falls on all of them, and each throttling rate gets one full
 * table.
 *
 * Exits non-zero when a shared root takes more than 60% of the time of a root
 * per trigger. That compares two medians from one run, so it holds on any
 * machine; the milliseconds do not. Not a required CI job, like
 * `pnpm bench:line-chart`.
 *
 * Options: --skip-build, --runs <n> (default 20, after one warm-up).
 */
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/* global window -- page.evaluate callbacks run in the fixture page. */
import { chromium } from '@playwright/test'

import { serveStatic } from './lib/bench-server.js'

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))
const distRoot = resolve(repositoryRoot, 'apps/playground/dist')

const MAX_SHARE = 0.6
const THROTTLING_RATES = [1, 4]
const CASES = [
  'cardPerTrigger',
  'cardShared',
  'tooltipPerTrigger',
  'tooltipShared',
  'links',
]

const args = process.argv.slice(2)
const runsIndex = args.indexOf('--runs')
const runs = runsIndex === -1 ? 20 : Number(args[runsIndex + 1])

function median(samples) {
  const sorted = samples.toSorted((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2
}

if (!args.includes('--skip-build')) {
  const build = spawnSync(
    'pnpm',
    ['--filter', '@ghostvue/playground', 'build'],
    { cwd: repositoryRoot, stdio: 'inherit' },
  )
  if (build.status !== 0) process.exit(build.status ?? 1)
}
if (!existsSync(join(distRoot, 'hover-triggers-bench.html'))) {
  console.error(
    'Missing apps/playground/dist/hover-triggers-bench.html. Build the playground first.',
  )
  process.exit(1)
}

const server = await serveStatic(distRoot)
const browser = await chromium.launch()
let failed = false
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.goto(`${server.url}/hover-triggers-bench.html`)
  await page.waitForFunction(() => window.hoverTriggersBench !== undefined)
  const cdp = await page.context().newCDPSession(page)

  console.log(
    `\nMounting 286 links (median of ${String(runs)} runs after a warm-up, Chromium ${browser.version()})\n`,
  )
  console.log('| Case | Card | Tooltip | Plain links |')
  console.log('| --- | --- | --- | --- |')
  for (const rate of THROTTLING_RATES) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate })
    const samples = Object.fromEntries(CASES.map((name) => [name, []]))
    for (let run = 0; run <= runs; run++) {
      for (const name of CASES) {
        const duration = await page.evaluate(
          (benchCase) => window.hoverTriggersBench.mount(benchCase),
          name,
        )
        if (run > 0) samples[name].push(duration)
      }
    }

    const result = Object.fromEntries(
      CASES.map((name) => [name, median(samples[name])]),
    )
    const suffix = rate === 1 ? '' : `, ${String(rate)}x CPU slowdown`
    const format = (value) => `${value.toFixed(1)} ms`
    const row = (label, cardTime, tooltipTime) => {
      console.log(
        `| ${label}${suffix} | ${format(cardTime)} | ${format(tooltipTime)} | ${format(result.links)} |`,
      )
    }
    row('One root per trigger', result.cardPerTrigger, result.tooltipPerTrigger)
    row('Shared', result.cardShared, result.tooltipShared)

    const shares = [
      result.cardShared / result.cardPerTrigger,
      result.tooltipShared / result.tooltipPerTrigger,
    ]
    const percent = (share) => `${(share * 100).toFixed(0)}%`
    console.log(
      `| Shared of per trigger${suffix} | ${percent(shares[0])} | ${percent(shares[1])} | |`,
    )
    if (shares.some((share) => share > MAX_SHARE)) failed = true
  }
} finally {
  await browser.close()
  await server.close()
}

if (failed) {
  console.error(
    `\nA shared root takes more than ${String(MAX_SHARE * 100)}% of the time of one root per trigger.`,
  )
  process.exitCode = 1
}
