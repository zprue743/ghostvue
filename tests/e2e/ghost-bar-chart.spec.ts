import type { CDPSession, Locator, Page } from '@playwright/test'

import { axeScan, expectNoAxeViolations } from '../support/axe'
import {
  doubleTextSize,
  expectChartTextFits,
  nestedChartStyleChanges,
} from '../support/chart-text'
import { waitForExamplePreview } from '../support/examples'
import {
  expect,
  gotoPlaygroundSection,
  playgroundAxeScope,
  playgroundTest as test,
} from '../support/playground'

/*
 * GhostBarChart browser evidence (docs/components/bar-chart-spec.md, "Test
 * plan", browser tests). Keys are pressed for real and focus is asserted with
 * toBeFocused() and ARIA names. Pointer cases press the drawn bars with the
 * mouse and, through the Chrome DevTools Protocol, with touch.
 */

const STATUS = 'Findings by status'
const HOURS = 'Hours by kind of work, last month'
const AGE = 'Open findings by severity and age'
const ACCOUNTS = 'Net change in accounts by month'
const REQUESTS = 'Support requests by channel'

const OPEN_1 = 'Open, Scan 1, Dec 1: 9, total 14'
const ACCEPTED_2 = 'Accepted, Scan 2, Dec 4: 2, total 14'
const ACCEPTED_3 = 'Accepted, Scan 3, Dec 8: No data, total 12, incomplete'

async function openExample(
  page: Page,
  playgroundUrl: string,
  id: `bar-chart/${'findings-by-status' | 'layouts' | 'severity-rows' | 'show-and-hide' | 'targets'}`,
  chart: string,
): Promise<{ preview: Locator; root: Locator; grid: Locator }> {
  const preview = await waitForExamplePreview(page, playgroundUrl, id)
  const grid = preview.getByRole('grid', { name: chart, exact: true })
  await expect(grid).toBeVisible()
  const root = preview
    .locator('[data-ghost-bar-chart]')
    .filter({ has: page.getByRole('grid', { name: chart, exact: true }) })
  // Wait for the measured layout so pointer targets are final.
  await expect(root.locator('[data-part="drawing"]')).not.toHaveAttribute(
    'viewBox',
    '0 0 640 320',
  )
  return { preview, root, grid }
}

function cell(scope: Locator, name: string): Locator {
  return scope.getByRole('gridcell', { name, exact: true })
}

/** Focuses the plot's Tab stop and presses keys, never by clicking. */
async function focusPlot(page: Page, grid: Locator, keys: string[] = []) {
  await grid.locator('[tabindex="0"]').focus()
  for (const key of keys) await page.keyboard.press(key)
}

/** The drawn bar of a series at a point, by index. */
function bar(root: Locator, seriesIndex: number, pointIndex: number): Locator {
  return root.locator(
    `[data-part="series"][data-series-index="${String(seriesIndex)}"] [data-part="bar"][data-point-index="${String(pointIndex)}"]`,
  )
}

/* Focusing can scroll the page, so measure right before pressing. */
async function center(target: Locator): Promise<{ x: number; y: number }> {
  await target.scrollIntoViewIfNeeded()
  const box = await target.boundingBox()
  if (!box) throw new Error('Target is not rendered')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

interface Box {
  left: number
  right: number
  top: number
  bottom: number
}
/** Drawn boxes of a part, in page pixels. */
const boxes = (root: Locator, part: string): Promise<Box[]> =>
  root.locator(`[data-part="${part}"]`).evaluateAll((elements) =>
    elements.map((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect()
      return { left, right, top, bottom }
    }),
  )
const overlaps = (a: Box, b: Box) =>
  a.left < b.right - 0.5 &&
  b.left < a.right - 0.5 &&
  a.top < b.bottom - 0.5 &&
  b.top < a.bottom - 0.5

/** Every value label is clear of the bars, the other labels and the edges. */
async function expectLabelsClear(root: Locator) {
  const labels = await boxes(root, 'value-label')
  const bars = await boxes(root, 'bar')
  const [plot] = await boxes(root, 'plot')
  if (!plot) throw new Error('No plot')
  for (const [i, label] of labels.entries()) {
    expect(bars.filter((other) => overlaps(label, other))).toEqual([])
    expect(
      labels.filter((other, j) => i !== j && overlaps(label, other)),
    ).toEqual([])
    expect(label.left).toBeGreaterThanOrEqual(plot.left - 1)
    expect(label.right).toBeLessThanOrEqual(plot.right + 1)
    expect(label.top).toBeGreaterThanOrEqual(plot.top - 1)
    expect(label.bottom).toBeLessThanOrEqual(plot.bottom + 1)
  }
  return labels.length
}

/** The colors in a box of the page, most frequent first. */
async function colorsIn(
  page: Page,
  clip: { x: number; y: number; width: number; height: number },
): Promise<string[]> {
  const png = (await page.screenshot({ clip })).toString('base64')
  return page.evaluate(async (data) => {
    const image = new Image()
    image.src = `data:image/png;base64,${data}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('No canvas')
    context.drawImage(image, 0, 0)
    const pixels = context.getImageData(0, 0, image.width, image.height).data
    const counts = new Map<string, number>()
    for (let i = 0; i < pixels.length; i += 4) {
      const color = pixels.slice(i, i + 3).join()
      counts.set(color, (counts.get(color) ?? 0) + 1)
    }
    return [...counts].sort((a, b) => b[1] - a[1]).map(([color]) => color)
  }, png)
}

async function tap(cdp: CDPSession, point: { x: number; y: number }) {
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ ...point, id: 1 }],
  })
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  })
}

test.describe('GhostBarChart @component:GhostBarChart', () => {
  test('vertical keys: Tab entry and exit, arrows, Home, End, Ctrl+Home, Ctrl+End', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, root, grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/findings-by-status',
      STATUS,
    )
    const toggle = preview.getByRole('button', { name: 'Show exact values' })
    await toggle.focus()
    await page.keyboard.press('Shift+Tab')
    await expect(cell(grid, OPEN_1)).toBeFocused()
    await expect(cell(grid, OPEN_1)).toHaveAttribute('data-focus-visible', '')
    await expect(root.locator('[data-part="readout-heading"]')).toHaveText(
      'Scan 1',
    )

    // Edges stop, and the page does not scroll.
    const scrollBefore = await page.evaluate(() => window.scrollY)
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowUp')
    await expect(cell(grid, OPEN_1)).toBeFocused()
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore)

    // Down goes to the next segment on screen.
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowDown')
    await expect(cell(grid, ACCEPTED_2)).toBeFocused()
    const open = await center(bar(root, 0, 1))
    const accepted = await center(bar(root, 1, 1))
    expect(accepted.y).toBeGreaterThan(open.y)

    await page.keyboard.press('ArrowRight')
    await expect(cell(grid, ACCEPTED_3)).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowLeft')
    await expect(cell(grid, 'Open, Scan 2, Dec 4: 8, total 14')).toBeFocused()
    await page.keyboard.press('End')
    await expect(cell(grid, 'Open, Scan 8, Dec 29: 2, total 18')).toBeFocused()
    await page.keyboard.press('Home')
    await expect(cell(grid, OPEN_1)).toBeFocused()
    await page.keyboard.press('Control+End')
    await expect(
      cell(grid, 'Fixed, Scan 8, Dec 29: 12, total 18'),
    ).toBeFocused()
    await page.keyboard.press('Control+Home')
    await expect(cell(grid, OPEN_1)).toBeFocused()

    // One Tab stop: Tab leaves, Shift+Tab returns to the remembered cell.
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Tab')
    await expect(toggle).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(cell(grid, 'Open, Scan 2, Dec 4: 8, total 14')).toBeFocused()
  })

  test('horizontal keys follow the rows, and RTL swaps Left and Right', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/severity-rows',
      AGE,
    )
    await focusPlot(page, grid)
    await page.keyboard.press('ArrowRight')
    await expect(cell(grid, '7 to 30 days, Critical: 1, total 3')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(cell(grid, '7 to 30 days, High: 5, total 14')).toBeFocused()
    // The next series is the next segment along the row.
    const middle = await center(bar(root, 1, 1))
    await page.keyboard.press('ArrowRight')
    await expect(cell(grid, 'Over 30 days, High: 3, total 14')).toBeFocused()
    expect((await center(bar(root, 2, 1))).x).toBeGreaterThan(middle.x)
    await page.keyboard.press('Home')
    await expect(cell(grid, 'Under 7 days, High: 6, total 14')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(cell(grid, 'Under 7 days, High: 6, total 14')).toBeFocused()
    await page.keyboard.press('End')
    await expect(cell(grid, 'Over 30 days, High: 3, total 14')).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(cell(grid, 'Over 30 days, Critical: 0, total 3')).toBeFocused()
    await page.keyboard.press('Control+End')
    await expect(cell(grid, 'Over 30 days, Low: 5, total 9')).toBeFocused()
    await page.keyboard.press('Control+Home')
    await expect(cell(grid, 'Under 7 days, Critical: 2, total 3')).toBeFocused()

    // RTL, from the page's computed direction.
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    // The direction is read again with each measurement.
    await page.setViewportSize({ width: 700, height: 720 })
    await expect(root).toHaveAttribute('data-dir', 'rtl')
    await page.keyboard.press('ArrowLeft')
    await expect(cell(grid, '7 to 30 days, Critical: 1, total 3')).toBeFocused()
    expect((await center(bar(root, 1, 1))).x).toBeLessThan(
      (await center(bar(root, 0, 1))).x,
    )
    await page.keyboard.press('ArrowRight')
    await expect(cell(grid, 'Under 7 days, Critical: 2, total 3')).toBeFocused()
  })

  test('Enter opens a value and says why a missing one cannot open', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, root, grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/findings-by-status',
      STATUS,
    )
    const status = root.locator('[data-part="status"]')
    await focusPlot(page, grid, ['ArrowRight', 'ArrowDown', 'ArrowRight'])
    await expect(cell(grid, ACCEPTED_3)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText(
      'No data for Accepted, Scan 3. There is nothing to open.',
    )
    await expect(cell(grid, ACCEPTED_3)).toBeFocused()

    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Enter')
    await expect(
      preview.getByRole('heading', { name: 'Accepted findings, Scan 2' }),
    ).toBeFocused()
    await expect(preview.getByRole('listitem')).toHaveCount(5)
    await expect(cell(grid, ACCEPTED_2)).toHaveAttribute('aria-current', 'true')
    await preview.getByRole('button', { name: 'Back to chart' }).click()
    await expect(cell(grid, ACCEPTED_2)).toBeFocused()

    // Scan 6 has only zeros, which this chart does not open.
    await page.keyboard.press('End')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(
      cell(grid, 'Accepted, Scan 6, Dec 18: 0, total 0'),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Accepted, Scan 6 cannot be opened.')
  })

  test('readout: hover, the sideways path to the band, and Escape', async ({
    page,
    playgroundUrl,
  }) => {
    const { root, grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/severity-rows',
      AGE,
    )
    const readout = root.locator('[data-part="readout"]')
    const heading = root.locator('[data-part="readout-heading"]')
    const medium = await center(bar(root, 1, 2))
    await page.mouse.move(medium.x, medium.y)
    await expect(heading).toHaveText('Medium')
    await expect(root.locator('[data-part="readout-row"]')).toHaveText([
      'Under 7 days 8',
      '7 to 30 days 12',
      'Over 30 days 7',
    ])
    await expect(root.locator('[data-part="readout-total"]')).toHaveText(
      'Total 27',
    )
    // It stays inside its band, so it covers no bar and no legend item.
    const band = await root.locator('[data-part="readout-band"]').boundingBox()
    const box = await readout.boundingBox()
    const gridBox = await grid.boundingBox()
    if (!band || !box || !gridBox) throw new Error('Readout is not rendered')
    expect(box.y).toBeGreaterThanOrEqual(band.y - 0.5)
    expect(box.y + box.height).toBeLessThanOrEqual(band.y + band.height + 0.5)

    // Sideways into the label area, up beside the rows, then onto the readout.
    await page.mouse.move(gridBox.x - 20, medium.y, { steps: 6 })
    await page.mouse.move(gridBox.x - 20, box.y + box.height / 2, { steps: 6 })
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
      steps: 6,
    })
    await expect(heading).toHaveText('Medium')

    // Straight up crosses other rows, so it changes the inspected one.
    await page.mouse.move(medium.x, medium.y)
    const high = await center(bar(root, 1, 1))
    await page.mouse.move(high.x, high.y)
    await expect(heading).toHaveText('High')

    // Escape hides it with focus outside the plot, until the row changes.
    await page.keyboard.press('Escape')
    await expect(readout).toHaveCount(0)
    await page.mouse.move(medium.x, medium.y)
    await expect(heading).toHaveText('Medium')
    // Leaving the plot frame ends the inspection.
    await page.mouse.move(gridBox.x, gridBox.y + gridBox.height + 200)
    await expect(readout).toHaveCount(0)
  })

  test('a mouse press opens the segment under it; beside a bar it only focuses', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, root, grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/findings-by-status',
      STATUS,
    )
    for (const [seriesIndex, label] of [
      [0, 'Open'],
      [1, 'Accepted'],
      [2, 'Fixed'],
    ] as const) {
      const point = await center(bar(root, seriesIndex, 7))
      await page.mouse.move(point.x, point.y)
      await expect(grid).toHaveAttribute('data-press-activates', '')
      await page.mouse.click(point.x, point.y)
      await expect(
        preview.getByRole('heading', { name: `${label} findings, Scan 8` }),
      ).toBeFocused()
    }
    // Beside the bar, still in its column.
    const fixed = bar(root, 2, 7)
    const point = await center(fixed)
    const box = await fixed.boundingBox()
    if (!box) throw new Error('Bar is not rendered')
    await page.mouse.move(box.x - 12, point.y)
    await expect(grid).not.toHaveAttribute('data-press-activates', '')
    await page.mouse.click(box.x - 12, point.y)
    await expect(
      cell(grid, 'Fixed, Scan 8, Dec 29: 12, total 18'),
    ).toBeFocused()
  })

  test('touch: a tap focuses a thin segment and a second tap opens it', async ({
    page,
    playgroundUrl,
  }) => {
    // Tall enough that focusing the results does not scroll the page.
    await page.setViewportSize({ width: 1280, height: 1100 })
    const { preview, root, grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/findings-by-status',
      STATUS,
    )
    await expect(grid).toHaveCSS('touch-action', 'pan-y')
    const cdp = await page.context().newCDPSession(page)
    // Accepted at scan 1 is thinner than 24 pixels. Tap just past its edge.
    const thin = bar(root, 1, 0)
    const box = await thin.boundingBox()
    if (!box) throw new Error('Bar is not rendered')
    expect(box.height).toBeLessThan(20)
    const point = { x: box.x + box.width / 2, y: box.y - 1 }
    await tap(cdp, point)
    await expect(
      cell(grid, 'Accepted, Scan 1, Dec 1: 2, total 14'),
    ).toBeFocused()
    await expect(preview.getByRole('listitem').getByText('F-')).toHaveCount(0)
    await tap(cdp, point)
    await expect(
      preview.getByRole('heading', { name: 'Accepted findings, Scan 1' }),
    ).toBeFocused()
  })

  test('the values table opens a value and gets focus back', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/findings-by-status',
      STATUS,
    )
    await preview.getByRole('button', { name: 'Show exact values' }).click()
    const table = preview.getByRole('table', {
      name: `${STATUS}, exact values`,
    })
    const row = table.getByRole('row').filter({ hasText: 'Scan 3, Dec 8' })
    await expect(row.getByRole('cell').last()).toHaveText('12, incomplete')
    // Chromium separates the visually hidden context with a space.
    const button = row.getByRole('button', { name: /^5 ?, Fixed, Scan 3$/ })
    await button.click()
    await expect(
      preview.getByRole('heading', { name: 'Fixed findings, Scan 3' }),
    ).toBeFocused()
    await preview.getByRole('button', { name: 'Back to chart' }).click()
    await expect(button).toBeFocused()
  })

  test('narrow and wide layouts keep the readout in its band', async ({
    page,
    playgroundUrl,
  }) => {
    for (const width of [375, 960]) {
      await page.setViewportSize({ width, height: 900 })
      const { root, grid } = await openExample(
        page,
        playgroundUrl,
        'bar-chart/findings-by-status',
        STATUS,
      )
      await focusPlot(page, grid, ['ArrowRight', 'ArrowRight'])
      const readout = await root.locator('[data-part="readout"]').boundingBox()
      const band = await root
        .locator('[data-part="readout-band"]')
        .boundingBox()
      if (!readout || !band) throw new Error('Readout is not rendered')
      expect(readout.y).toBeGreaterThanOrEqual(band.y - 0.5)
      expect(readout.y + readout.height).toBeLessThanOrEqual(
        band.y + band.height + 0.5,
      )
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
    }
  })

  test('labels, readouts and bars fit at 200% text size in every example', async ({
    page,
    playgroundUrl,
  }) => {
    await doubleTextSize(page)
    for (const width of [375, 960]) {
      await page.setViewportSize({ width, height: 900 })
      for (const id of [
        'bar-chart/findings-by-status',
        'bar-chart/severity-rows',
        'bar-chart/show-and-hide',
        'bar-chart/layouts',
        'bar-chart/targets',
        'bar-chart/themed',
      ] as const) {
        const preview = await waitForExamplePreview(page, playgroundUrl, id)
        const charts = preview.locator('[data-ghost-bar-chart]')
        await expect(charts.first()).toBeVisible()
        for (const chart of await charts.all()) {
          await test.step(`${id} at ${String(width)} pixels`, async () => {
            await expectChartTextFits(page, chart)
            // Labels must not take all of the room the bars need. Bars have an
            // outline, so even a short one shows.
            const region = await chart.getByRole('grid').boundingBox()
            expect(region?.width).toBeGreaterThan(24)
            expect(region?.height).toBeGreaterThan(100)
            await expect(chart.locator('[data-part="bar"]')).not.toHaveCount(0)
          })
        }
      }
    }
  })

  test('the themed recipe does not reach a chart in a slot', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'bar-chart/themed',
    )
    const chart = preview.locator('[data-ghost-bar-chart]').first()
    // Inspecting a value adds the readout to the parts that are compared.
    await chart.getByRole('gridcell').first().focus()
    await expect(chart.locator('[data-part="readout"]')).toBeVisible()
    expect(await nestedChartStyleChanges(chart)).toEqual([])
  })

  test('playground: negative values, orientation, RTL, fixed domain, empty state and dialogs', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlaygroundSection(page, playgroundUrl, 'BarChart')
    const section = page.locator('section[aria-labelledby="bar-chart-heading"]')
    await section.scrollIntoViewIfNeeded()
    const grid = section.getByRole('grid', { name: 'Weekly change' })
    const baseline = section.locator('[data-part="baseline"]')

    // Added findings are above the baseline and removed ones below it.
    const zero = await center(baseline)
    expect((await center(bar(section, 0, 0))).y).toBeLessThan(zero.y)
    expect((await center(bar(section, 2, 0))).y).toBeGreaterThan(zero.y)

    // Changing the orientation keeps focus on the same value.
    await focusPlot(page, grid, ['ArrowRight', 'ArrowDown'])
    const reopened = cell(grid, 'Reopened, Week 2: 3, total 2')
    await expect(reopened).toBeFocused()
    await section.getByLabel('Orientation').evaluate((select) => {
      if (!(select instanceof HTMLSelectElement)) return
      select.value = 'horizontal'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await expect(grid).toHaveAttribute('aria-rowcount', '5')
    await expect(reopened).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(cell(grid, 'Reopened, Week 3: 0, total 3')).toBeFocused()

    await section.getByLabel('Bar direction').selectOption('rtl')
    await focusPlot(page, grid, ['ArrowLeft'])
    await expect(cell(grid, 'Fixed, Week 3: -4, total 3')).toBeFocused()

    // A dialog opened from activate returns focus to the cell on close.
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', {
      name: 'Opened Fixed, Week 3: -4',
    })
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(cell(grid, 'Fixed, Week 3: -4, total 3')).toBeFocused()

    await section.getByLabel('Fixed domain').check()
    await expect(
      section.locator('[data-part="bar"][data-clipped]').first(),
    ).toBeAttached()
    await section.getByLabel('No weeks').check()
    await expect(section.locator('[data-part="empty"]')).toHaveText(
      'No weeks to chart.',
    )
    await section.getByLabel('No weeks').uncheck()
    await expectNoAxeViolations(page, {
      include: playgroundAxeScope('bar-chart'),
    })

    // Escape inside a dialog: the first hides the readout, the dialog stays.
    await section
      .getByRole('button', { name: 'Open bar chart in a dialog' })
      .click()
    const chartDialog = page.getByRole('dialog', { name: 'Change by week' })
    await focusPlot(
      page,
      chartDialog.getByRole('grid', { name: 'Change by week' }),
    )
    await expect(chartDialog.locator('[data-part="readout"]')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(chartDialog.locator('[data-part="readout"]')).toHaveCount(0)
    await expect(chartDialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(chartDialog).toHaveCount(0)
  })

  test('forced colors keep bars, patterns and focus visible', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const { root, grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/findings-by-status',
      STATUS,
    )
    const canvasText = await page.evaluate(() => {
      const probe = document.createElement('span')
      probe.style.color = 'CanvasText'
      document.body.append(probe)
      const { color } = getComputedStyle(probe)
      probe.remove()
      return color
    })
    for (const seriesIndex of [0, 1, 2]) {
      await expect(bar(root, seriesIndex, 0)).toHaveCSS('stroke', canvasText)
    }
    // Series stay apart by pattern, which draws in the same color.
    await expect(
      root.locator('[data-part="series"] pattern path').first(),
    ).toHaveCSS('stroke', canvasText)
    await focusPlot(page, grid, ['ArrowRight'])
    const focused = cell(grid, 'Open, Scan 2, Dec 4: 8, total 14')
    await expect(focused).toBeFocused()
    await expect(focused).toHaveCSS('outline-style', 'solid')
    await expect(focused).toHaveCSS('outline-width', '2px')
  })

  test('axe: both examples, with the table closed and open, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await axeScan(page, playgroundUrl, 'bar-chart/findings-by-status', {
        mode,
      })
      await page.getByRole('button', { name: 'Show exact values' }).click()
      // Focus a value, so the scan also reads the readout's text.
      await focusPlot(page, page.getByRole('grid', { name: STATUS }))
      await expectNoAxeViolations(page)
    }
    await axeScan(page, playgroundUrl, 'bar-chart/severity-rows')
  })

  test('legend keys: one Tab stop, arrows, Home and End, Enter and Space hide and show', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, root, grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/show-and-hide',
      HOURS,
    )
    const toolbar = preview.getByRole('toolbar', { name: 'Series' })
    const legend = (name: string) => toolbar.getByRole('button', { name })
    await preview.getByRole('combobox', { name: 'Draw as' }).focus()
    await page.keyboard.press('Tab')
    await expect(legend('Planned')).toBeFocused()
    for (const [key, name] of [
      ['ArrowRight', 'Support'],
      ['End', 'Meetings'],
      ['ArrowRight', 'Planned'],
      ['ArrowLeft', 'Meetings'],
      ['Home', 'Planned'],
    ] as const) {
      await page.keyboard.press(key)
      await expect(legend(name), key).toBeFocused()
    }
    await page.keyboard.press('Space')
    await expect(legend('Planned')).toHaveAttribute('aria-pressed', 'false')
    await expect(root.locator('[data-part="series"]')).toHaveCount(2)
    await page.keyboard.press('Tab')
    // The total is what is shown.
    await expect(cell(grid, 'Support, Platform: 22, total 40')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(legend('Planned')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(legend('Planned')).toHaveAttribute('aria-pressed', 'true')
    await expect(cell(grid, 'Planned, Platform: 96, total 136')).toBeVisible()
  })

  test('rows without a hidden series: keys, then all hidden', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/show-and-hide',
      HOURS,
    )
    const legend = (name: string) =>
      preview.getByRole('toolbar').getByRole('button', { name })
    await preview
      .getByRole('combobox', { name: 'Draw as' })
      .selectOption('Rows')
    await legend('Support').click()
    await expect(grid).toHaveAttribute('aria-colcount', '2')
    await focusPlot(page, grid, ['End'])
    await expect(cell(grid, 'Meetings, Platform: 18, total 114')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(cell(grid, 'Meetings, Design: 24, total 88')).toBeFocused()
    // A click from a script changes the model and leaves focus where it is.
    for (const name of ['Meetings', 'Planned'])
      await legend(name).evaluate((button: HTMLElement) => {
        button.click()
      })
    const text = preview.locator('[data-part="all-hidden"]')
    await expect(text).toBeFocused()
    await expect(text).toHaveText('No series shown')
    // Every sample keeps its pattern, though no series is drawn.
    const undefinedFills = await preview
      .locator('[data-part="legend-sample"] > path')
      .evaluateAll((paths) =>
        paths.flatMap((path) => {
          const id = /url\(#(.+)\)/.exec(path.getAttribute('fill') ?? '')?.[1]
          return id && !document.getElementById(id) ? [id] : []
        }),
      )
    expect(undefinedFills).toEqual([])
  })

  test('the keys are the same in every layout, in columns and rows', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, root, grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/layouts',
      REQUESTS,
    )
    const layout = preview.getByRole('combobox', { name: 'Layout' })
    const drawAs = preview.getByRole('combobox', { name: 'Draw as' })
    // The start of a cell's name: its series and point.
    const focused = (series: string, month: string) =>
      expect(
        grid.getByRole('gridcell', {
          name: new RegExp(`^${series}, ${month}: `),
        }),
        `${series}, ${month}`,
      ).toBeFocused()
    for (const orientation of ['Columns', 'Rows']) {
      await drawAs.selectOption(orientation)
      const columns = orientation === 'Columns'
      const [nextPoint, nextSeries, lastPoint, lastSeries] = columns
        ? ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']
        : ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft']
      for (const option of ['Stacked', 'Side by side', 'Percent']) {
        await layout.selectOption(option)
        await focusPlot(page, grid, ['Control+Home'])
        await focused('Email', 'January')
        await page.keyboard.press(nextPoint)
        await focused('Email', 'February')
        await page.keyboard.press(nextSeries)
        await focused('Chat', 'February')
        await page.keyboard.press(nextSeries)
        await page.keyboard.press(nextPoint)
        // Missing, and still a stop.
        await focused('Phone', 'March')
        await page.keyboard.press(lastSeries)
        await page.keyboard.press(lastPoint)
        await focused('Chat', 'February')
        await page.keyboard.press('End')
        await focused(
          columns ? 'Chat' : 'Phone',
          columns ? 'April' : 'February',
        )
        await page.keyboard.press('Home')
        await focused(
          columns ? 'Chat' : 'Email',
          columns ? 'January' : 'February',
        )
        await page.keyboard.press('Control+End')
        await focused('Phone', 'April')
      }
    }

    // Changing the layout from outside the chart leaves focus on the same value.
    await layout.evaluate((select: HTMLSelectElement) => {
      select.value = 'grouped'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await expect(root).toHaveAttribute('data-bar-layout', 'grouped')
    await expect(cell(grid, 'Phone, April: 16')).toBeFocused()
  })

  test('grouped bars stand in series order, and a pointer takes the slot under it', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, root, grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/layouts',
      REQUESTS,
    )
    const readout = root.locator('[data-part="readout"]')
    const email = await center(bar(root, 0, 0))
    const chat = await center(bar(root, 1, 0))
    const phone = await center(bar(root, 2, 0))
    expect(email.x).toBeLessThan(chat.x)
    expect(chat.x).toBeLessThan(phone.x)
    // Above the short Phone bar is still the Phone slot.
    await page.mouse.move(phone.x, email.y)
    await expect(readout).toContainText('January')
    await expect(cell(grid, 'Phone, January: 12')).toHaveAttribute(
      'data-inspected',
    )
    // March has no Phone bar; its slot says so.
    const slot = phone.x - email.x
    const march = await center(bar(root, 0, 2))
    await page.mouse.move(march.x + slot, march.y)
    await expect(cell(grid, 'Phone, March: No data')).toHaveAttribute(
      'data-inspected',
    )
    await page.mouse.click(march.x + slot, march.y)
    await expect(cell(grid, 'Phone, March: No data')).toBeFocused()

    await preview
      .getByRole('combobox', { name: 'Draw as' })
      .selectOption('Rows')
    await expect(root).toHaveAttribute('data-orientation', 'horizontal')
    expect((await center(bar(root, 0, 0))).y).toBeLessThan(
      (await center(bar(root, 1, 0))).y,
    )
  })

  test('axe: every layout in columns and rows, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await axeScan(page, playgroundUrl, 'bar-chart/layouts', { mode })
      await page
        .getByRole('combobox', { name: 'Layout' })
        .selectOption('Percent')
      await expectNoAxeViolations(page)
      await page.getByRole('combobox', { name: 'Draw as' }).selectOption('Rows')
      await expectNoAxeViolations(page)
    }
  })

  test('value labels are clear of bars and edges, or there are none', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, root, grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/targets',
      ACCOUNTS,
    )
    const drawAs = preview.getByRole('combobox', { name: 'Draw as' })
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 720 })
      for (const orientation of ['Columns', 'Rows']) {
        await drawAs.selectOption(orientation)
        await expect(root.locator('[data-part="value-label"]')).toHaveCount(6)
        expect(await expectLabelsClear(root)).toBe(6)
      }
    }
    // Text at 200%: columns this narrow have no room, and the cells still say it.
    await drawAs.selectOption('Columns')
    await page.addStyleTag({
      content: '[data-part="value-label"] { font-size: 32px }',
    })
    await page.setViewportSize({ width: 360, height: 720 })
    await expect(root.locator('[data-part="value-label"]')).toHaveCount(0)
    await expect(cell(grid, 'Net change, March: -6')).toBeAttached()
    await page.setViewportSize({ width: 1280, height: 720 })
    await expect(root.locator('[data-part="value-label"]')).toHaveCount(6)
    await expectLabelsClear(root)
  })

  test('playground: labels of incomplete, negative and long values', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlaygroundSection(page, playgroundUrl, 'BarChart')
    const section = page.getByRole('region', { name: 'GhostBarChart' })
    const root = section.locator('[data-ghost-bar-chart]').first()
    await section.getByLabel('Value labels, target and range').check()
    const layout = section.getByLabel('Bar layout')
    // Totals of columns with values on both sides stand past the positive end.
    await expect(root.locator('[data-part="value-label"]')).toHaveText([
      '3',
      '2',
      '3',
      '-5',
      '-6',
    ])
    await expectLabelsClear(root)
    for (const orientation of ['horizontal', 'vertical']) {
      await section.getByLabel('Orientation').selectOption(orientation)
      for (const option of ['stacked', 'grouped']) {
        await layout.selectOption(option)
        await expect(root).toHaveAttribute('data-bar-layout', option)
        await expectLabelsClear(root)
      }
    }
  })

  test('a target stays visible on a bar that passes it, unstyled and in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlaygroundSection(page, playgroundUrl, 'BarChart')
    const section = page.getByRole('region', { name: 'GhostBarChart' })
    const root = section.locator('[data-ghost-bar-chart]').first()
    await section.getByLabel('Value labels, target and range').check()
    for (const forcedColors of ['none', 'active'] as const) {
      await page.emulateMedia({ forcedColors })
      for (const orientation of ['vertical', 'horizontal']) {
        await section.getByLabel('Orientation').selectOption(orientation)
        await expect(root).toHaveAttribute('data-orientation', orientation)
        // New is solid, and its 9 in week 3 passes the target of 5.
        const solid = bar(root, 0, 2)
        await solid.scrollIntoViewIfNeeded()
        await page.mouse.move(0, 0)
        const barBox = await solid.boundingBox()
        const line = await root
          .locator('[data-part="reference-line"]')
          .boundingBox()
        if (!barBox || !line) throw new Error('Not drawn')
        const columns = orientation === 'vertical'
        // Inside the bar on both sides of the line.
        const colors = await colorsIn(
          page,
          columns
            ? { x: barBox.x + 4, y: line.y - 4, width: 30, height: 8 }
            : { x: line.x - 4, y: barBox.y + 4, width: 8, height: 24 },
        )
        const label = `${orientation}, forced colors ${forcedColors}`
        // The casing: a color that the bar around it does not have.
        const canvas = await page.evaluate(() => {
          const probe = document.createElement('div')
          probe.style.color = 'Canvas'
          document.body.append(probe)
          const color = getComputedStyle(probe).color
          probe.remove()
          return color.replace(/[^\d,]/g, '')
        })
        expect(colors[0], label).not.toBe(canvas)
        expect(colors, label).toContain(canvas)
      }
    }
  })

  test('axe: values, a target and a range, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await axeScan(page, playgroundUrl, 'bar-chart/targets', { mode })
      await page.getByRole('combobox', { name: 'Draw as' }).selectOption('Rows')
      await expectNoAxeViolations(page)
    }
  })

  test('axe: legend buttons in columns and rows, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await axeScan(page, playgroundUrl, 'bar-chart/show-and-hide', { mode })
      await page
        .getByRole('toolbar', { name: 'Series' })
        .getByRole('button', { name: 'Support' })
        .click()
      await page.getByRole('combobox', { name: 'Draw as' }).selectOption('Rows')
      await expectNoAxeViolations(page)
    }
  })
})

test.describe('GhostBarChart roles @cross-browser @component:GhostBarChart', () => {
  test('grid and cells are reachable by role and name', async ({
    page,
    playgroundUrl,
  }) => {
    const { grid } = await openExample(
      page,
      playgroundUrl,
      'bar-chart/severity-rows',
      AGE,
    )
    await expect(grid.getByRole('row', { name: 'Medium' })).toBeAttached()
    await expect(
      cell(grid, 'Over 30 days, Critical: 0, total 3'),
    ).toBeAttached()
    await focusPlot(page, grid, ['ArrowDown'])
    await expect(cell(grid, 'Under 7 days, High: 6, total 14')).toBeFocused()
  })
})
