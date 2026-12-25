#!/usr/bin/env node
/* global document, window, requestAnimationFrame -- snapshotInPage and the evaluate callbacks run in the browser page. */
/*
 * Measurement script for docs/plans/shared-row-virtualization.md.
 *
 *   node docs/plans/shared-row-virtualization/measure.mjs
 *
 * It starts two Vite dev servers (the row window prototypes in ./fixture and
 * the playground, which serves the shipped GhostDataTableViewport examples),
 * drives Chromium with real key presses and clicks, and records one snapshot
 * per step. It writes ./traces.json, prints the Markdown tables the note
 * quotes, and exits with status 1 when an expected outcome from the note's
 * evidence list does not hold, so a stale note shows up as a failing run.
 *
 * Exploration tooling only: nothing here is imported by a package or a test.
 */

import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

import * as prettier from 'prettier'
import { createServer } from 'vite'

const here = new URL('.', import.meta.url)
const repoRoot = fileURLToPath(new URL('../../../', here))
const fixtureRoot = fileURLToPath(new URL('fixture/', here))
const tracesPath = fileURLToPath(new URL('traces.json', here))
const pageViewport = { width: 1280, height: 800 }

/*
 * The workspace pins @playwright/test; its browser build may be missing on a
 * machine that has another Playwright install with browsers. Try the
 * workspace copy first, then any `playwright` package Node can resolve.
 */
async function launchChromium() {
  const candidates = [
    async () => (await import('@playwright/test')).chromium,
    () =>
      Promise.resolve(createRequire(import.meta.url)('playwright').chromium),
  ]
  let lastError
  for (const load of candidates) {
    try {
      const chromium = await load()
      return await chromium.launch()
    } catch (error) {
      lastError = error
    }
  }
  throw lastError
}

async function startServers() {
  const fixture = await createServer({
    configFile: false,
    root: fixtureRoot,
    logLevel: 'error',
    server: { port: 5291, fs: { allow: [repoRoot] } },
  })
  await fixture.listen()
  const playground = await createServer({
    configFile: fileURLToPath(
      new URL('apps/playground/vite.config.ts', `file://${repoRoot}`),
    ),
    root: fileURLToPath(new URL('apps/playground/', `file://${repoRoot}`)),
    logLevel: 'error',
    plugins: [],
    server: { port: 5292 },
  })
  await playground.listen()
  const url = (server) => server.resolvedUrls.local[0].replace(/\/$/, '')
  return {
    fixtureUrl: url(fixture),
    playgroundUrl: url(playground),
    close: () => Promise.all([fixture.close(), playground.close()]),
  }
}

// ---- In-page snapshot ----------------------------------------------------

/**
 * Reads one step's state from the DOM only (never from prototype state):
 * visible and mounted row IDs, DOM size, scroll offset, the first visible row
 * as the anchor, and the focused element.
 */
function snapshotInPage(config) {
  const viewport = document.querySelector(config.viewport)
  const rect = viewport.getBoundingClientRect()
  const viewTop = rect.top + viewport.clientTop
  const clipTop = config.clipTop
    ? Math.max(
        viewTop,
        document.querySelector(config.clipTop).getBoundingClientRect().bottom,
      )
    : viewTop
  const clipBottom = viewTop + viewport.clientHeight
  const idOf = (row) =>
    config.idAttr
      ? row.getAttribute(config.idAttr)
      : `${config.idPrefix}${String(Number(row.getAttribute('data-virtual-index')) + 1)}`
  const rows = [...viewport.querySelectorAll(config.rows)]
  const mounted = rows.map(idOf)
  const visible = []
  let anchor
  const heights = new Set()
  for (const row of rows) {
    const box = row.getBoundingClientRect()
    heights.add(Math.round(box.height * 100) / 100)
    if (box.bottom > clipTop + 0.5 && box.top < clipBottom - 0.5) {
      visible.push(idOf(row))
      anchor ??= {
        id: idOf(row),
        offset: Math.round((box.top - clipTop) * 100) / 100,
        height: Math.round(box.height * 100) / 100,
      }
    }
  }
  const active = document.activeElement
  let focused = 'body'
  let focusedRowHeight = null
  if (active && active !== document.body) {
    const row = active.closest(config.rows)
    const name = (
      active.getAttribute('aria-label') ??
      active.dataset.colId ??
      active.textContent ??
      ''
    )
      .trim()
      .slice(0, 40)
    if (row && viewport.contains(row)) {
      focusedRowHeight =
        Math.round(row.getBoundingClientRect().height * 100) / 100
    }
    focused =
      row && viewport.contains(row)
        ? `${idOf(row)} ${active === row ? 'row' : `${active.getAttribute('role') ?? active.tagName.toLowerCase()} "${name}"`}`
        : `${active.getAttribute('role') ?? active.tagName.toLowerCase()} "${name}"`
  }
  const spacers = [...viewport.querySelectorAll('[data-virtual-spacer]')].map(
    (element) => Math.round(element.getBoundingClientRect().height * 100) / 100,
  )
  // ARIA positions as exposed: the advertised total and the largest index
  // on a mounted row, which must never exceed it.
  const countHost =
    viewport.closest('[aria-rowcount]') ??
    viewport.querySelector('[aria-rowcount]')
  const rowIndices = rows
    .map((row) => Number(row.getAttribute('aria-rowindex')))
    .filter((value) => value > 0)
  const focusedRow = active?.closest(config.rows)
  const result = {
    ariaRowCount: countHost
      ? Number(countHost.getAttribute('aria-rowcount'))
      : null,
    maxMountedRowIndex: rowIndices.length > 0 ? Math.max(...rowIndices) : null,
    focusedRowIndex: focusedRow?.hasAttribute('aria-rowindex')
      ? Number(focusedRow.getAttribute('aria-rowindex'))
      : null,
    scrollTop: Math.round(viewport.scrollTop * 100) / 100,
    scrollHeight: viewport.scrollHeight,
    viewport: { width: viewport.clientWidth, height: viewport.clientHeight },
    visible,
    mounted,
    mountedRowCount: mounted.length,
    domCount: viewport.querySelectorAll('*').length,
    spacers,
    anchor: anchor ?? null,
    focused,
    focusedRowHeight,
    rowHeights: [...heights].sort((a, b) => a - b),
  }
  if (config.gantt) {
    // Bar-to-row alignment and connector-to-bar alignment, in CSS pixels.
    let barError = 0
    const centers = new Map()
    for (const row of rows) {
      const box = row.getBoundingClientRect()
      const bar = row.querySelector('.bar').getBoundingClientRect()
      const barCenter = (bar.top + bar.bottom) / 2
      centers.set(row.dataset.rowId, barCenter)
      barError = Math.max(
        barError,
        Math.abs(barCenter - (box.top + box.bottom) / 2),
      )
    }
    let connectorError = 0
    let connectors = 0
    for (const line of viewport.querySelectorAll('.connector')) {
      const from = centers.get(line.dataset.from)
      const to = centers.get(line.dataset.to)
      if (from === undefined || to === undefined) continue
      const box = line.getBoundingClientRect()
      connectors += 1
      connectorError = Math.max(
        connectorError,
        Math.abs(box.top - from),
        Math.abs(box.bottom - to),
      )
    }
    result.alignment = {
      maxBarToRowCenterPx: Math.round(barError * 100) / 100,
      connectors,
      maxConnectorToBarPx: Math.round(connectorError * 100) / 100,
    }
  }
  return result
}

const settle = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setTimeout(resolve, 30)),
        )
      }),
  )

// ---- Scenario helpers ----------------------------------------------------

const checks = []
function check(name, pass, detail) {
  checks.push({ name, pass: Boolean(pass), detail })
}

function range(prefix, from, to) {
  return Array.from(
    { length: to - from + 1 },
    (_, k) => `${prefix}${String(from + k)}`,
  )
}

const same = (left, right) => JSON.stringify(left) === JSON.stringify(right)

function recorder(page, config) {
  const steps = []
  return {
    steps,
    async step(label) {
      await settle(page)
      const snapshot = await page.evaluate(snapshotInPage, config)
      steps.push({ step: steps.length + 1, action: label, ...snapshot })
      return snapshot
    },
  }
}

// ---- DataGrid (fixed height) ---------------------------------------------

async function gridScenario(page, base) {
  const config = {
    viewport: '[data-viewport]',
    rows: '[data-row-id]',
    idAttr: 'data-row-id',
  }
  const open = async (query = '') => {
    await page.goto(`${base}/index.html?view=grid${query}`)
    await page.waitForSelector('html[data-ready]')
  }
  const cell = (row, col) =>
    page.locator(`[data-row-id="${row}"] [data-col-id="${col}"]`)
  const rec = recorder(page, config)

  await open()
  const describe = await page.evaluate(() => window.prototypeFixture.describe)
  await page.evaluate(() => window.prototypeFixture.placeRow('row-41', 0))
  let s = await rec.step('Place row 41 at the viewport top (setup)')
  check(
    'Grid: rows 41-50 visible after setup',
    same(s.visible, range('row-', 41, 50)),
    s.visible,
  )

  await cell('row-50', 'estimate').click()
  s = await rec.step("Click row 50's Estimate cell")
  check(
    'Grid: click focuses row 50 Estimate without scrolling',
    s.focused.startsWith('row-50 gridcell') && s.scrollTop === 1280,
    s.focused,
  )

  await page.keyboard.press('ArrowDown')
  s = await rec.step('ArrowDown')
  check(
    'Grid: Down shows rows 42-51',
    same(s.visible, range('row-', 42, 51)),
    s.visible,
  )
  check(
    'Grid: Down focuses row 51 Estimate',
    s.focused === 'row-51 gridcell "estimate"',
    s.focused,
  )

  // Repeat from row 50, this time scrolling away before pressing Down.
  await open()
  await page.evaluate(() => window.prototypeFixture.placeRow('row-41', 0))
  await cell('row-50', 'estimate').click()
  await rec.step("Reload, place row 41 at the top, click row 50's Estimate")
  await page.evaluate(() => {
    // Same scroll event path as wheel or scrollbar input; a wheel gesture is
    // not used because its distance is not exact in headless Chromium.
    document.querySelector('[data-viewport]').scrollTop = 99 * 32
  })
  s = await rec.step(
    'Scroll the viewport so row 100 is at the top (scrollTop 3168)',
  )
  check(
    'Grid: focus stays in row 50 during the scroll',
    s.focused === 'row-50 gridcell "estimate"',
    s.focused,
  )
  check(
    'Grid: row 50 stays mounted outside the window',
    s.mounted.includes('row-50') && !s.visible.includes('row-50'),
    s.mounted,
  )
  check(
    'Grid: rows 100-109 visible after the scroll',
    same(s.visible, range('row-', 100, 109)),
    s.visible,
  )

  await page.keyboard.press('ArrowDown')
  s = await rec.step('ArrowDown')
  check(
    'Grid: Down after the scroll focuses row 51 Estimate',
    s.focused === 'row-51 gridcell "estimate"',
    s.focused,
  )
  check(
    'Grid: Down after the scroll reveals row 51 with the minimum scroll (row 51 at the top)',
    s.anchor?.id === 'row-51' && s.anchor.offset === 0,
    s.anchor,
  )

  // Insertion above a partially clipped first row.
  await page.evaluate(() => window.prototypeFixture.placeRow('row-41', -12))
  const beforeInsert = await rec.step(
    'Place row 41 with 12px clipped at the top (setup)',
  )
  await page.getByRole('button', { name: 'Insert 3 rows above row 21' }).click()
  s = await rec.step('Click "Insert 3 rows above row 21"')
  check(
    'Grid: insertion keeps row 41 as the anchor',
    s.anchor?.id === 'row-41',
    s.anchor,
  )
  check(
    'Grid: insertion keeps the -12px offset',
    s.anchor?.offset === beforeInsert.anchor?.offset &&
      s.anchor?.offset === -12,
    s.anchor,
  )

  await page.keyboard.press('Tab')
  s = await rec.step('Tab from the Insert button back into the grid')
  check(
    'Grid: Tab re-enters on the remembered (pinned) active cell',
    s.focused === 'row-51 gridcell "estimate"',
    s.focused,
  )

  await page.keyboard.press('Control+End')
  s = await rec.step('Ctrl+End')
  check(
    'Grid: after the insertion, aria-rowcount counts 1,003 data rows and the last row is the last index',
    s.ariaRowCount === 1004 && s.focusedRowIndex === s.ariaRowCount,
    { ariaRowCount: s.ariaRowCount, focusedRowIndex: s.focusedRowIndex },
  )
  check(
    'Grid: Ctrl+End reaches and focuses the unmounted last row',
    s.focused === 'row-1000 gridcell "estimate"',
    s.focused,
  )

  // Control runs.
  await open('&anchor=off')
  await page.evaluate(() => window.prototypeFixture.placeRow('row-41', -12))
  await rec.step('Control (anchor off): place row 41 with 12px clipped (setup)')
  await page.getByRole('button', { name: 'Insert 3 rows above row 21' }).click()
  s = await rec.step('Control (anchor off): click "Insert 3 rows above row 21"')
  check(
    'Grid control: without the ID anchor the first visible row changes',
    s.anchor?.id !== 'row-41',
    s.anchor,
  )

  await open('&window=off')
  const full = await rec.step(
    'Baseline: every row mounted (window off), no scroll',
  )
  return { describe, steps: rec.steps, fullMountDomCount: full.domCount }
}

// ---- Gantt (variable height) ---------------------------------------------

async function ganttScenario(page, base) {
  const config = {
    viewport: '[data-viewport]',
    rows: '[data-row-id]',
    idAttr: 'data-row-id',
    gantt: true,
  }
  const open = async (query = '') => {
    await page.goto(`${base}/index.html?view=gantt${query}`)
    await page.waitForSelector('html[data-ready]')
  }
  const rec = recorder(page, config)

  await open()
  const describe = await page.evaluate(() => window.prototypeFixture.describe)
  await page.evaluate(() => window.prototypeFixture.placeRow('build', -10))
  let s = await rec.step('Place Build with 10px clipped at the top (setup)')
  check(
    'Gantt: Build is the clipped first row',
    s.anchor?.id === 'build' && s.anchor.offset === -10,
    s.anchor,
  )

  // Split the insertion's scroll change into the ID anchor (estimates) and
  // the measurement correction that follows when the new rows mount.
  await page.evaluate(() => window.prototypeFixture.rowWindow.takeAnchorDelta())
  await page
    .getByRole('button', { name: 'Insert five tasks above Build' })
    .click()
  s = await rec.step('Click "Insert five tasks above Build"')
  const insertSplit = await page.evaluate(() => ({
    idAnchor: window.lastInsert,
    measurementCorrectionPx:
      window.prototypeFixture.rowWindow.takeAnchorDelta(),
  }))
  check(
    'Gantt: insertion keeps Build at -10px',
    s.anchor?.id === 'build' && s.anchor.offset === -10,
    s.anchor,
  )
  check(
    'Gantt: bars stay centered on their rows',
    s.alignment.maxBarToRowCenterPx <= 0.5,
    s.alignment,
  )
  check(
    'Gantt: connectors from the size index meet the bars',
    s.alignment.maxConnectorToBarPx <= 0.5,
    s.alignment,
  )

  // Pointer on the visible part of the clipped Build row.
  const box = await page.locator('[data-viewport]').boundingBox()
  await page.mouse.click(box.x + 40, box.y + 6)
  s = await rec.step("Click the visible part of Build's row")
  check(
    'Gantt: pointer focus reveals Build with a 10px scroll',
    s.focused === 'build row' &&
      s.anchor?.id === 'build' &&
      s.anchor.offset === 0,
    s,
  )

  const beforeUp = s.scrollTop
  await page.keyboard.press('ArrowUp')
  s = await rec.step('ArrowUp (to the inserted task directly above Build)')
  const newFive = s.rowHeights
  check('Gantt: ArrowUp focuses new-5', s.focused === 'new-5 row', s.focused)
  check(
    'Gantt: ArrowUp scrolls only far enough to put new-5 at the top',
    s.anchor?.id === 'new-5' && s.anchor.offset === 0,
    { anchor: s.anchor, scrolled: beforeUp - s.scrollTop, newFive },
  )
  check(
    'Gantt: bars aligned after measuring new-5',
    s.alignment.maxBarToRowCenterPx <= 0.5 &&
      s.alignment.maxConnectorToBarPx <= 0.5,
    s.alignment,
  )

  await page.keyboard.press('End')
  s = await rec.step('End')
  check(
    'Gantt: End focuses the last task',
    s.focused === 'task-299 row',
    s.focused,
  )
  check(
    'Gantt: End scrolls to the end of the content',
    Math.abs(s.scrollTop - (s.scrollHeight - s.viewport.height)) <= 1,
    s.scrollTop,
  )

  await open('&anchor=off')
  await page.evaluate(() => window.prototypeFixture.placeRow('build', -10))
  await rec.step('Control (anchor off): place Build with 10px clipped (setup)')
  await page
    .getByRole('button', { name: 'Insert five tasks above Build' })
    .click()
  s = await rec.step(
    'Control (anchor off): click "Insert five tasks above Build"',
  )
  check(
    'Gantt control: without the ID anchor Build moves',
    !(s.anchor?.id === 'build' && s.anchor.offset === -10),
    s.anchor,
  )

  await open('&window=off')
  const full = await rec.step(
    'Baseline: every row mounted (window off), no scroll',
  )
  const fullHeights = await page.evaluate(() => {
    const counts = {}
    for (const row of document.querySelectorAll('[data-row-id]')) {
      const height = String(
        Math.round(row.getBoundingClientRect().height * 100) / 100,
      )
      counts[height] = (counts[height] ?? 0) + 1
    }
    return counts
  })
  return {
    describe,
    steps: rec.steps,
    fullMountDomCount: full.domCount,
    fullMountScrollHeight: full.scrollHeight,
    insertSplit,
    rowHeightDistribution: fullHeights,
  }
}

// ---- Row-set changes and resizing (proposed shared contract) -------------

async function rowSetScenario(page, base) {
  const config = {
    viewport: '[data-viewport]',
    rows: '[data-row-id]',
    idAttr: 'data-row-id',
  }
  const open = async (view, query = '') => {
    await page.goto(`${base}/index.html?view=${view}${query}`)
    await page.waitForSelector('html[data-ready]')
  }
  // The change itself comes from the application, not from the reader, so it
  // is a call on the fixture. Focus and keys are real input.
  const call = (method, ...args) =>
    page.evaluate(
      ([name, values]) => window.prototypeFixture[name](...values),
      [method, args],
    )
  const cell = (row) =>
    page.locator(`[data-row-id="${row}"] [data-col-id="owner"]`)
  const rec = recorder(page, config)
  const focusRow50 = async (query) => {
    await open('grid', query)
    await call('placeRow', 'row-41', -12)
    await cell('row-50').click()
  }
  let s

  await focusRow50()
  await call('removeRows', ['row-10', 'row-11', 'row-12'])
  s = await rec.step(
    'Row 41 clipped by 12px, focus in row 50; remove rows 10 to 12',
  )
  check(
    'Removal above: row 41 keeps -12px and row 50 keeps focus',
    s.anchor?.id === 'row-41' &&
      s.anchor.offset === -12 &&
      s.focused === 'row-50 gridcell "owner"',
    s,
  )

  await call('removeRows', ['row-41'])
  s = await rec.step('Remove row 41, the anchor')
  check(
    'Anchor removed: row 42 keeps the offset it had (20px), row 40 fills the gap',
    s.anchor?.id === 'row-40' &&
      s.anchor.offset === -12 &&
      s.visible[1] === 'row-42',
    s.anchor,
  )

  await call('removeRows', ['row-50', 'row-51'])
  s = await rec.step('Remove rows 50 (active, focused) and 51')
  check(
    'Active removed: focus moves to row 52, the next survivor',
    s.focused === 'row-52 gridcell "owner"',
    s.focused,
  )
  await page.keyboard.press('ArrowDown')
  s = await rec.step('ArrowDown')
  check(
    'Active removed: the next key starts from the recovered row',
    s.focused === 'row-53 gridcell "owner"',
    s.focused,
  )

  await focusRow50()
  await page.evaluate(() => {
    document.querySelector('[data-viewport]').scrollTop = 300 * 32
  })
  await rec.step('Reload, focus row 50, scroll row 301 to the top')
  await call('removeRows', ['row-50'])
  s = await rec.step('Remove row 50 while it is focused but not visible')
  check(
    'Active removed off screen: row 51 has focus and row 301 stays in place',
    s.focused === 'row-51 gridcell "owner"' &&
      s.anchor?.id === 'row-301' &&
      s.anchor.offset === 0,
    s,
  )

  await focusRow50()
  await page.getByRole('button', { name: 'After the grid' }).focus()
  await call('removeRows', ['row-50'])
  s = await rec.step(
    'Reload, activate row 50, focus the button after the grid, remove row 50',
  )
  check(
    'Active removed without focus: focus stays outside',
    s.focused === 'button "After the grid"',
    s.focused,
  )
  await page.keyboard.press('Shift+Tab')
  s = await rec.step('Shift+Tab')
  check(
    'Active removed without focus: Tab enters on row 51',
    s.focused === 'row-51 gridcell "owner"',
    s.focused,
  )

  await focusRow50()
  await call('filterByOwner', 'Bo')
  s = await rec.step('Reload, focus row 50 (Bo), filter to owner Bo')
  check(
    'Filter: the first visible survivor (row 42) keeps its 20px and row 50 keeps focus',
    s.visible.includes('row-42') &&
      s.focused === 'row-50 gridcell "owner"' &&
      s.ariaRowCount === 251,
    s,
  )
  check(
    'Filter: the focused row is still visible',
    s.visible.includes('row-50'),
    s.visible,
  )
  await call('filterByOwner', 'nobody')
  s = await rec.step('Filter to an owner without rows')
  check(
    'Filter to nothing: the empty grid has focus and a row count of 1',
    s.focused === 'grid "Estimates"' && s.ariaRowCount === 1,
    s,
  )

  await focusRow50()
  await call('replaceAll', 200)
  s = await rec.step(
    'Reload, focus row 50, replace every row with 200 new ones',
  )
  check(
    'New page: the list is at the start and its first row has focus',
    s.scrollTop === 0 &&
      s.focused === 'page-1 gridcell "owner"' &&
      s.ariaRowCount === 201,
    s,
  )
  await page.keyboard.press('ArrowDown')
  s = await rec.step('ArrowDown')
  check(
    'New page: the next key starts from the first new row',
    s.focused === 'page-2 gridcell "owner"',
    s.focused,
  )

  await focusRow50()
  await call('resizeViewport', 480)
  s = await rec.step('Reload, focus row 50, make the viewport 480px tall')
  check(
    'Taller viewport: row 41 keeps -12px, more rows mount, focus stays',
    s.anchor?.id === 'row-41' &&
      s.anchor.offset === -12 &&
      s.visible.length === 16 &&
      s.focused === 'row-50 gridcell "owner"',
    s,
  )
  await call('resizeViewport', 160)
  s = await rec.step('Make it 160px tall')
  check(
    'Shorter viewport: row 50 is out of view, mounted and focused',
    s.anchor?.id === 'row-41' &&
      !s.visible.includes('row-50') &&
      s.focused === 'row-50 gridcell "owner"',
    s,
  )

  // Rows of 32px, overscan 5 on both sides, one clipped row, one pinned row.
  const over = rec.steps.filter(
    (step) =>
      step.mountedRowCount > Math.ceil(step.viewport.height / 32) + 1 + 10 + 1,
  )
  check(
    'Bounds: mounted rows never exceed visible + 2 x overscan + 1 pinned',
    over.length === 0,
    over.map((step) => step.step),
  )

  await open('gantt')
  await call('placeRow', 'build', -30)
  await page
    .locator('[data-row-id="task-152"]')
    .click({ position: { x: 20, y: 10 } })
  await call('placeRow', 'build', -30)
  await rec.step('Gantt: Build clipped by 30px, focus on task 152')
  await call('resizeTitles', 360)
  s = await rec.step('Double the width of the Task column')
  check(
    'New width: Build is still the first visible row and task 152 keeps focus',
    s.anchor?.id === 'build' && s.focused === 'task-152 row',
    s,
  )
  await call('resizeTitles', 120)
  s = await rec.step('Narrow the Task column to 120px')
  check(
    'New width: Build stays first when rows grow',
    s.anchor?.id === 'build' && s.focused === 'task-152 row',
    s,
  )

  // Controls: the same changes with one rule left out.
  await focusRow50('&anchor=off')
  await call('removeRows', ['row-10', 'row-11', 'row-12'])
  s = await rec.step('Control (anchor off): remove rows 10 to 12')
  check(
    'Control: without the ID anchor the reader loses row 41',
    s.anchor?.id === 'row-44',
    s.anchor,
  )
  await focusRow50('&recover=off')
  await call('removeRows', ['row-50'])
  s = await rec.step('Control (recovery off): remove row 50')
  check(
    'Control: without recovery focus falls to the page and no Tab stop is left',
    s.focused === 'body' &&
      (await page.locator('[data-viewport] [tabindex="0"]').count()) === 0,
    s.focused,
  )
  return rec.steps
}

// ---- Native DataTable (shipped GhostDataTableViewport) --------------------

async function dataTableScenario(page, base) {
  const open = async (id) => {
    await page.goto(
      `${base}/examples.html?id=${encodeURIComponent(`data-table/${id}`)}`,
    )
    await page.waitForSelector(
      '[data-part="viewport"] tr[data-virtual-spacer]',
      { state: 'attached' },
    )
  }
  const ledger = {
    viewport: '[data-part="viewport"]',
    rows: 'tbody tr[data-virtual-index]:not([data-detail-row])',
    idPrefix: 'entry-',
    clipTop: '[data-part="viewport"] thead',
  }
  const audit = { ...ledger, idPrefix: 'event-' }
  const checkbox = (n) =>
    page.getByRole('checkbox', {
      name: `Select entry-${String(n)}`,
      exact: true,
    })
  const retry = (n) =>
    page.getByRole('button', { name: `Retry event-${String(n)}`, exact: true })

  const ledgerRec = recorder(page, ledger)
  await open('virtual-ledger')
  let s = await ledgerRec.step('Load virtual-ledger')
  const lastMounted = Number(s.mounted.at(-1).slice('entry-'.length))
  await checkbox(lastMounted - 1).focus()
  await ledgerRec.step(
    `Focus entry-${String(lastMounted - 1)}'s checkbox (second-to-last mounted row)`,
  )
  await page.keyboard.press('Tab')
  s = await ledgerRec.step('Tab')
  check(
    `DataTable: Tab reaches entry-${String(lastMounted)}`,
    s.focused.startsWith(`entry-${String(lastMounted)} `),
    s.focused,
  )
  await page.keyboard.press('Tab')
  s = await ledgerRec.step('Tab (first row past the initial window)')
  check(
    `DataTable: Tab reaches entry-${String(lastMounted + 1)}`,
    s.focused.startsWith(`entry-${String(lastMounted + 1)} `),
    s.focused,
  )
  await page.keyboard.press('Shift+Tab')
  await ledgerRec.step('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  s = await ledgerRec.step('Shift+Tab')
  check(
    `DataTable: Shift+Tab returns to entry-${String(lastMounted - 1)}`,
    s.focused.startsWith(`entry-${String(lastMounted - 1)} `),
    s.focused,
  )

  await checkbox(3).focus()
  await ledgerRec.step("Focus entry-3's checkbox")
  await page.locator('[data-part="viewport"]').evaluate((element) => {
    element.scrollTop = 120_000
  })
  s = await ledgerRec.step('Scroll the viewport to scrollTop 120000')
  check(
    'DataTable: the focused row stays mounted (pinned)',
    s.mounted.includes('entry-3') && s.focused.startsWith('entry-3 '),
    s.mounted.slice(0, 3),
  )
  await page.keyboard.press('Tab')
  s = await ledgerRec.step('Tab (next stop is in unmounted entry-4)')
  check(
    'DataTable: Tab mounts and focuses entry-4',
    s.focused.startsWith('entry-4 ') && s.visible.includes('entry-4'),
    s.focused,
  )
  await page.keyboard.press('Shift+Tab')
  s = await ledgerRec.step('Shift+Tab')
  check(
    'DataTable: Shift+Tab returns to entry-3',
    s.focused.startsWith('entry-3 '),
    s.focused,
  )

  const auditRec = recorder(page, audit)
  await open('virtual-audit-log')
  await page.getByRole('button', { name: 'Action' }).focus()
  await auditRec.step(
    'virtual-audit-log (rowHasTabbable hint on): focus the Action header button',
  )
  for (const event of [40, 80]) {
    await page.keyboard.press('Tab')
    s = await auditRec.step('Tab')
    check(
      `DataTable: one Tab press reaches event-${String(event)}'s Retry`,
      s.focused.startsWith(`event-${String(event)} `),
      s.focused,
    )
  }
  await page.keyboard.press('Shift+Tab')
  await auditRec.step('Shift+Tab')
  await page.keyboard.press('Shift+Tab')
  s = await auditRec.step('Shift+Tab')
  check(
    'DataTable: Shift+Tab before event-40 returns to the header',
    s.focused.includes('Action'),
    s.focused,
  )

  await page
    .getByRole('checkbox', { name: 'Use the row action hint' })
    .uncheck()
  await page.getByRole('button', { name: 'Action' }).focus()
  await auditRec.step('Hint off: focus the Action header button')
  let presses = 0
  while (presses < 6) {
    await page.keyboard.press('Tab')
    presses += 1
    s = await auditRec.step(`Hint off: Tab press ${String(presses)}`)
    if (s.focused.startsWith('event-40 ')) break
  }
  check(
    'DataTable: without the hint Tab still reaches event-40',
    s.focused.startsWith('event-40 '),
    { presses, focused: s.focused },
  )
  await retry(40).isVisible()
  return {
    ledger: ledgerRec.steps,
    audit: auditRec.steps,
    hintOffPresses: presses,
  }
}

// ---- Markdown ------------------------------------------------------------

/** "row-41..row-50" style ranges for consecutive numbered IDs. */
function compress(ids) {
  const parts = []
  let run
  const flush = () => {
    if (!run) return
    parts.push(run.first === run.last ? run.first : `${run.first}..${run.last}`)
    run = undefined
  }
  for (const id of ids) {
    const match = /^(.*?)(\d+)$/.exec(id)
    const prefix = match?.[1]
    const number = match ? Number(match[2]) : undefined
    if (run && match && prefix === run.prefix && number === run.to + 1) {
      run.to = number
      run.last = id
      continue
    }
    flush()
    run = match
      ? { prefix, from: number, to: number, first: id, last: id }
      : { prefix: id, from: Number.NaN, to: Number.NaN, first: id, last: id }
  }
  flush()
  return parts.join(', ') || 'none'
}

function table(steps) {
  const lines = [
    '| Step | Action | Visible rows | Mounted rows | Rows / DOM nodes | scrollTop | Anchor (ID, offset px) | Focused element |',
    '| ---- | ------ | ------------ | ------------ | ---------------- | --------- | ---------------------- | --------------- |',
  ]
  for (const step of steps) {
    const anchor = step.anchor
      ? `${step.anchor.id}, ${String(step.anchor.offset)} (${String(step.anchor.height)} tall)`
      : 'none'
    const focused = step.focused.replaceAll('|', '/')
    lines.push(
      `| ${String(step.step)} | ${step.action} | ${compress(step.visible)} | ${compress(step.mounted)} | ${String(step.mountedRowCount)} / ${String(step.domCount)} | ${String(step.scrollTop)} | ${anchor} | ${focused} |`,
    )
  }
  return lines.join('\n')
}

// ---- Main ----------------------------------------------------------------

const servers = await startServers()
const browser = await launchChromium()
let exitCode = 0
try {
  const page = await browser.newPage({
    viewport: pageViewport,
    deviceScaleFactor: 1,
  })
  const grid = await gridScenario(page, servers.fixtureUrl)
  const gantt = await ganttScenario(page, servers.fixtureUrl)
  const rowSet = await rowSetScenario(page, servers.fixtureUrl)
  const dataTable = await dataTableScenario(page, servers.playgroundUrl)
  for (const [view, steps] of [
    ['Grid', grid.steps],
    ['Row-set changes', rowSet],
    ['DataTable ledger', dataTable.ledger],
    ['DataTable audit log', dataTable.audit],
  ]) {
    const over = steps.filter(
      (step) =>
        step.ariaRowCount !== null &&
        step.maxMountedRowIndex !== null &&
        step.maxMountedRowIndex > step.ariaRowCount,
    )
    check(
      `${view}: no mounted aria-rowindex exceeds aria-rowcount at any step`,
      over.length === 0,
      over.map((step) => step.step),
    )
  }
  const traces = {
    environment: {
      browser: `Chromium ${browser.version()}`,
      pageViewport,
      deviceScaleFactor: 1,
    },
    grid,
    gantt,
    rowSet,
    dataTable,
    checks,
  }
  const json = await prettier.format(JSON.stringify(traces), {
    ...(await prettier.resolveConfig(tracesPath)),
    filepath: tracesPath,
  })
  await writeFile(tracesPath, json)

  const out = []
  out.push(
    `Environment: ${traces.environment.browser}, page ${String(pageViewport.width)}x${String(pageViewport.height)}`,
  )
  out.push(
    `\n## Grid (${JSON.stringify(grid.describe)}, full mount DOM ${String(grid.fullMountDomCount)})\n`,
    table(grid.steps),
  )
  out.push(
    `\n## Gantt (${JSON.stringify(gantt.describe)}, full mount DOM ${String(gantt.fullMountDomCount)}, height ${String(gantt.fullMountScrollHeight)}, rows by height ${JSON.stringify(gantt.rowHeightDistribution)}, insert split ${JSON.stringify(gantt.insertSplit)})\n`,
    table(gantt.steps),
  )
  out.push('\nAlignment per Gantt step:')
  for (const step of gantt.steps)
    out.push(
      `- ${String(step.step)}: ${JSON.stringify(step.alignment)} heights ${JSON.stringify(step.rowHeights)}`,
    )
  out.push('\n## Row-set changes and resizing\n', table(rowSet))
  out.push('\n## DataTable virtual-ledger\n', table(dataTable.ledger))
  out.push('\n## DataTable virtual-audit-log\n', table(dataTable.audit))
  out.push('\nViewports and row heights:')
  for (const [name, steps] of [
    ['grid', grid.steps],
    ['gantt', gantt.steps],
    ['ledger', dataTable.ledger],
    ['audit', dataTable.audit],
  ]) {
    out.push(
      `- ${name}: viewport ${JSON.stringify(steps[0].viewport)}, row heights ${JSON.stringify(steps[0].rowHeights)}`,
    )
  }
  out.push('\n## Checks\n')
  for (const entry of checks) {
    out.push(
      `- ${entry.pass ? 'PASS' : 'FAIL'} ${entry.name}${entry.pass ? '' : ` -> ${JSON.stringify(entry.detail)}`}`,
    )
    if (!entry.pass) exitCode = 1
  }
  console.log(out.join('\n'))
} finally {
  await browser.close()
  await servers.close()
}
process.exitCode = exitCode
