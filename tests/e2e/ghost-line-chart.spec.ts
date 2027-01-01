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
 * GhostLineChart browser evidence (docs/components/line-chart-spec.md, "Test
 * plan", browser tests). Keys are pressed for real and focus is asserted
 * with toBeFocused() and ARIA names. Pointer cases press real markers with
 * the mouse and, through the Chrome DevTools Protocol, with touch.
 */

const CHART = 'Weekly issue closures by team'
const RELEASES = 'Open bugs at each release'
const RESPONSE = 'Response time, in milliseconds'
const W1 = 'Platform, Week 1, Jan 4 to Jan 10: 4'
const W4 = 'Platform, Week 4, Jan 25 to Jan 31: 6'
const W3_MISSING = 'Platform, Week 3, Jan 18 to Jan 24: No data'

async function openDashboard(
  page: Page,
  playgroundUrl: string,
): Promise<{ preview: Locator; grid: Locator }> {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'line-chart/weekly-closures',
  )
  const grid = preview.getByRole('grid', { name: CHART })
  await expect(grid).toBeVisible()
  // Wait for the measured layout so pointer targets are final.
  await expect(preview.locator('[data-part="drawing"]')).not.toHaveAttribute(
    'viewBox',
    '0 0 640 320',
  )
  return { preview, grid }
}

/** The chart whose legend hides and shows four teams. */
async function openTickets(
  page: Page,
  playgroundUrl: string,
): Promise<{ preview: Locator; grid: Locator }> {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'line-chart/show-and-hide',
  )
  const grid = preview.getByRole('grid', { name: 'Tickets answered by team' })
  await expect(preview.locator('[data-part="drawing"]')).not.toHaveAttribute(
    'viewBox',
    '0 0 640 320',
  )
  return { preview, grid }
}

function cell(scope: Locator, name: string): Locator {
  return scope.getByRole('gridcell', { name, exact: true })
}

/*
 * Viewport coordinates of a target's center. Moving focus (to a results
 * heading, a select) can scroll the page, so measure right before pressing.
 */
async function center(target: Locator): Promise<{ x: number; y: number }> {
  await target.scrollIntoViewIfNeeded()
  const box = await target.boundingBox()
  if (!box) throw new Error('Target is not rendered')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/** Focuses a cell by entering the plot and pressing keys, never by clicking. */
async function focusCell(page: Page, grid: Locator, keys: string[]) {
  await grid
    .getByRole('gridcell')
    .first()
    .evaluate((element) => {
      // Enter at the current Tab stop.
      const stop = element
        .closest('[role="grid"]')
        ?.querySelector<HTMLElement>('[tabindex="0"]')
      stop?.focus()
    })
  for (const key of keys) await page.keyboard.press(key)
}

function touchscreen(cdp: CDPSession) {
  return {
    tap: async (x: number, y: number) => {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y, id: 1 }],
      })
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      })
    },
    drag: async (
      from: { x: number; y: number },
      to: { x: number; y: number },
    ) => {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ ...from, id: 1 }],
      })
      for (let step = 1; step <= 6; step++) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [
            {
              x: from.x + ((to.x - from.x) * step) / 6,
              y: from.y + ((to.y - from.y) * step) / 6,
              id: 1,
            },
          ],
        })
      }
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      })
    },
  }
}

test.describe('GhostLineChart @component:GhostLineChart', () => {
  test('navigation keys: Tab entry and exit, arrows, Home, End, Ctrl+Home, Ctrl+End', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openDashboard(page, playgroundUrl)
    const filter = preview.getByLabel('Issue type')
    await filter.focus()
    await page.keyboard.press('Tab')
    await expect(cell(grid, W1)).toBeFocused()
    await expect(cell(grid, W1)).toHaveAttribute('data-focus-visible', '')

    const scrollBefore = await page.evaluate(() => window.scrollY)
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowUp')
    await expect(cell(grid, W1)).toBeFocused()
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore)

    await page.keyboard.press('End')
    await expect(
      grid.getByRole('gridcell', {
        name: /^Platform, Week 52, Dec 27 to Jan 2: /,
      }),
    ).toBeFocused()
    await page.keyboard.press('Home')
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
    await expect(cell(grid, W4)).toBeFocused()
    await expect(preview.locator('[data-part="readout-heading"]')).toHaveText(
      'Week 4',
    )
    await page.keyboard.press('ArrowDown')
    await expect(
      cell(grid, 'Design, Week 4, Jan 25 to Jan 31: 0'),
    ).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(
      cell(grid, 'Design, Week 4, Jan 25 to Jan 31: 0'),
    ).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowLeft')
    await expect(cell(grid, W3_MISSING)).toBeFocused()
    await expect(preview.locator('[data-part="readout-row"]')).toHaveText([
      'Platform No data',
      'Design 3',
    ])
    await page.keyboard.press('Control+End')
    await expect(
      grid.getByRole('gridcell', { name: /^Design, Week 52/ }),
    ).toBeFocused()
    await page.keyboard.press('Control+Home')
    await expect(cell(grid, W1)).toBeFocused()

    // One Tab stop: Tab leaves for the disclosure button, Shift+Tab returns
    // to the remembered cell.
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Tab')
    const toggle = preview.getByRole('button', { name: 'Show exact values' })
    await expect(toggle).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(
      preview.getByRole('button', { name: 'Hide exact values' }),
    ).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Shift+Tab')
    await expect(
      cell(grid, 'Platform, Week 2, Jan 11 to Jan 17: 5'),
    ).toBeFocused()
    // Opening the table adds no Tab stops between the chart and what follows.
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(
      preview.getByRole('button', {
        name: 'Close GV-1047 in Platform, week 4',
      }),
    ).toBeFocused()
  })

  test('Enter opens a value, says why a gap or a read-only value cannot open', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openDashboard(page, playgroundUrl)
    await focusCell(page, grid, ['ArrowRight', 'ArrowRight'])
    await expect(cell(grid, W3_MISSING)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(preview.locator('[data-part="status"]')).toHaveText(
      'No data for Platform, Week 3. There is nothing to open.',
    )
    await expect(cell(grid, W3_MISSING)).toBeFocused()

    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    const heading = preview.getByRole('heading', {
      name: 'Platform · Week 4',
      level: 3,
    })
    await expect(heading).toBeFocused()
    await expect(preview.locator('.closures-demo__count')).toHaveText(
      '6 issues',
    )
    await expect(heading).toHaveAccessibleDescription('6 issues')
    const ids = preview
      .getByRole('table', { name: /Issues for/ })
      .getByRole('cell', { name: /^GV-10/ })
    await expect(ids).toHaveText([
      'GV-1041',
      'GV-1042',
      'GV-1043',
      'GV-1044',
      'GV-1045',
      'GV-1046',
    ])
    await preview.getByRole('button', { name: 'Back to chart' }).click()
    await expect(cell(grid, W4)).toBeFocused()
    await expect(cell(grid, W4)).toHaveAttribute('aria-current', 'true')

    // Read-only chart: Enter announces that the value cannot be opened.
    const readOnly = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/read-only',
    )
    const readOnlyGrid = readOnly.getByRole('grid', { name: CHART })
    await focusCell(page, readOnlyGrid, [])
    await page.keyboard.press('Enter')
    await expect(readOnly.locator('[data-part="status"]')).toHaveText(
      'Platform, Week 1 cannot be opened.',
    )
  })

  test('pointer and keyboard activation open the same records; a press far away only focuses', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openDashboard(page, playgroundUrl)
    const target = cell(grid, W4)
    const point = await center(target)
    // Far from any marker: focuses the nearest observation, opens nothing.
    await page.mouse.click(point.x, point.y - 60)
    await expect(
      grid.getByRole('gridcell').and(page.locator(':focus')),
    ).toHaveCount(1)
    await expect(preview.locator('.closures-demo__results')).toHaveCount(0)

    await page.mouse.move(point.x, point.y)
    await expect(grid).toHaveAttribute('data-press-activates', '')
    await page.mouse.click(point.x, point.y)
    await expect(
      preview.getByRole('heading', { name: 'Platform · Week 4', level: 3 }),
    ).toBeFocused()
    await expect(preview.locator('.closures-demo__count')).toHaveText(
      '6 issues',
    )
  })

  test('the week 5 tie keeps the focused series under a mouse press', async ({
    page,
    playgroundUrl,
  }) => {
    // Short enough that focusing the results heading scrolls the page.
    await page.setViewportSize({ width: 1280, height: 560 })
    const { preview, grid } = await openDashboard(page, playgroundUrl)
    // Platform, Week 5 focused, then Down to Design, Week 5.
    await focusCell(page, grid, [
      'ArrowRight',
      'ArrowRight',
      'ArrowRight',
      'ArrowRight',
      'ArrowDown',
    ])
    const design = cell(grid, 'Design, Week 5, Feb 1 to Feb 7: 3')
    await expect(design).toBeFocused()
    const point = await center(design)
    await page.mouse.click(point.x, point.y)
    await expect(
      preview.getByRole('heading', { name: 'Design · Week 5', level: 3 }),
    ).toBeFocused()

    // With nothing focused in the plot, the same press reaches Platform.
    // Focusing the filter can scroll the page, so measure the marker again.
    await preview.getByLabel('Issue type').focus()
    const again = await center(design)
    await page.mouse.click(again.x, again.y)
    await expect(
      preview.getByRole('heading', { name: 'Platform · Week 5', level: 3 }),
    ).toBeFocused()
  })

  test('a press on a measured marker with a missing cell focused resolves by inspection', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openDashboard(page, playgroundUrl)
    await focusCell(page, grid, ['ArrowRight', 'ArrowRight'])
    await expect(cell(grid, W3_MISSING)).toBeFocused()
    const design = await center(
      cell(grid, 'Design, Week 3, Jan 18 to Jan 24: 3'),
    )
    await page.mouse.click(design.x, design.y)
    await expect(
      preview.getByRole('heading', { name: 'Design · Week 3', level: 3 }),
    ).toBeFocused()
  })

  test('bare clicks act on their cell exactly; drags are not clicks', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openDashboard(page, playgroundUrl)
    const status = preview.locator('[data-part="status"]')
    await cell(grid, W3_MISSING).dispatchEvent('click')
    await expect(status).toHaveText(
      'No data for Platform, Week 3. There is nothing to open.',
    )
    await expect(cell(grid, W3_MISSING)).toBeFocused()
    await cell(grid, 'Design, Week 4, Jan 25 to Jan 31: 0').dispatchEvent(
      'click',
    )
    await expect(
      preview.getByRole('heading', { name: 'Design · Week 4', level: 3 }),
    ).toBeFocused()
    await expect(preview.locator('.closures-demo__count')).toHaveText(
      '0 issues',
    )

    // A drag of more than 4 pixels inside one cell neither activates nor
    // counts as an assistive click.
    const point = await center(cell(grid, W4))
    await page.mouse.move(point.x - 3, point.y)
    await page.mouse.down()
    await page.mouse.move(point.x + 3, point.y, { steps: 4 })
    await page.mouse.up()
    await expect(
      preview.getByRole('heading', { name: 'Design · Week 4', level: 3 }),
    ).toBeVisible()

    // After a right-click and after a press released outside the grid, a
    // bare click still acts on its cell.
    await page.mouse.click(point.x, point.y, { button: 'right' })
    await cell(grid, W4).dispatchEvent('click')
    await expect(
      preview.getByRole('heading', { name: 'Platform · Week 4', level: 3 }),
    ).toBeFocused()
  })

  test('touch: a tap focuses, a second tap opens, a horizontal drag scrubs', async ({
    page,
    playgroundUrl,
  }) => {
    // Keep the results heading inside the viewport. When opening them scrolls
    // the page, the compatibility mousedown that follows the tap lands on the
    // results section and takes focus off the heading; that is a separate
    // follow-up, not what this test covers.
    await page.setViewportSize({ width: 1280, height: 1100 })
    const { preview, grid } = await openDashboard(page, playgroundUrl)
    await expect(grid).toHaveCSS('touch-action', 'pan-y')
    const cdp = await page.context().newCDPSession(page)
    const touch = touchscreen(cdp)
    const point = await center(cell(grid, W4))
    await touch.tap(point.x, point.y)
    await expect(cell(grid, W4)).toBeFocused()
    await expect(preview.locator('.closures-demo__results')).toHaveCount(0)
    await touch.tap(point.x + 3, point.y)
    await expect(
      preview.getByRole('heading', { name: 'Platform · Week 4', level: 3 }),
    ).toBeFocused()

    const start = await center(cell(grid, W1))
    await touch.drag(start, { x: point.x, y: start.y })
    // After a scrub, a bare click acts on its cell.
    await cell(grid, 'Design, Week 5, Feb 1 to Feb 7: 3').dispatchEvent('click')
    await expect(
      preview.getByRole('heading', { name: 'Design · Week 5', level: 3 }),
    ).toBeFocused()
  })

  test('hover readout: the band keeps it, Escape hides it, leaving hides it', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openDashboard(page, playgroundUrl)
    const readout = preview.locator('[data-part="readout"]')
    const band = preview.locator('[data-part="readout-band"]')
    const gridBox = await grid.boundingBox()
    const bandBox = await band.boundingBox()
    if (!gridBox || !bandBox) throw new Error('Plot not rendered')
    // The band abuts the plotting region.
    expect(
      Math.abs(bandBox.y + bandBox.height - gridBox.y),
    ).toBeLessThanOrEqual(1)

    // A sweep along the top row of the plotting region inspects each point.
    const top = gridBox.y + 2
    const w4 = await center(cell(grid, W4))
    await page.mouse.move(w4.x, top)
    await expect(readout.locator('[data-part="readout-heading"]')).toHaveText(
      'Week 4',
    )
    const plotBefore = await grid.boundingBox()
    // Straight up into the band and onto the readout keeps the same point.
    await page.mouse.move(w4.x, bandBox.y + bandBox.height / 2, { steps: 4 })
    await expect(readout.locator('[data-part="readout-heading"]')).toHaveText(
      'Week 4',
    )
    const readoutBox = await readout.boundingBox()
    if (!readoutBox) throw new Error('Readout not rendered')
    expect(readoutBox.y).toBeGreaterThanOrEqual(bandBox.y - 0.5)
    expect(readoutBox.y + readoutBox.height).toBeLessThanOrEqual(
      bandBox.y + bandBox.height + 0.5,
    )
    expect(await grid.boundingBox()).toEqual(plotBefore)

    // Escape hides it with focus outside the plot.
    await preview.getByLabel('Issue type').focus()
    await page.keyboard.press('Escape')
    await expect(readout).toHaveCount(0)
    // Inspecting another point shows it again; leaving the band and the
    // grid ends the inspection.
    const w1 = await center(cell(grid, W1))
    await page.mouse.move(w1.x, top)
    await expect(readout.locator('[data-part="readout-heading"]')).toHaveText(
      'Week 1',
    )
    await page.mouse.move(
      gridBox.x + gridBox.width / 2,
      gridBox.y + gridBox.height + 120,
    )
    await expect(readout).toHaveCount(0)
    expect(await grid.boundingBox()).toEqual(plotBefore)
  })

  test('drill-down: a seventh match, search, zero, a late response, a failure and a filter change', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openDashboard(page, playgroundUrl)
    await preview
      .getByRole('button', { name: 'Close GV-1047 in Platform, week 4' })
      .click()
    await cell(grid, W4).dispatchEvent('click')
    await expect(preview.getByText('7 now · 6 when charted')).toBeVisible()
    const search = preview
      .getByRole('searchbox', { name: 'Search issues' })
      .or(preview.getByRole('textbox', { name: 'Search issues' }))
    await search.fill('login')
    await expect(preview.getByText('3 of 7')).toBeVisible()
    await search.fill('')
    await expect(preview.getByText('7 of 7')).toBeVisible()
    // The chart still shows the charted value until it reloads.
    await expect(cell(grid, W4)).toHaveAttribute('aria-current', 'true')
    await preview.getByRole('button', { name: 'Reload chart' }).click()
    await expect(
      cell(grid, 'Platform, Week 4, Jan 25 to Jan 31: 7'),
    ).toBeVisible()
    await expect(preview.getByText('7 now · 6 when charted')).toBeVisible()

    // A late response for week 4 is ignored once week 5 was activated.
    await preview.getByLabel('Slow responses').check()
    await cell(grid, 'Platform, Week 4, Jan 25 to Jan 31: 7').dispatchEvent(
      'click',
    )
    await cell(grid, 'Platform, Week 5, Feb 1 to Feb 7: 3').dispatchEvent(
      'click',
    )
    await expect(preview.locator('.closures-demo__count')).toHaveText(
      '3 issues',
      {
        timeout: 10_000,
      },
    )
    await expect(
      preview.getByRole('heading', { name: 'Platform · Week 5', level: 3 }),
    ).toBeVisible()
    await expect(preview.getByText(/when charted/)).toHaveCount(0)
    await preview.getByLabel('Slow responses').uncheck()

    // A failure shows an alert; Back to chart still works.
    await preview.getByLabel('Fail the next request').check()
    await cell(grid, 'Design, Week 4, Jan 25 to Jan 31: 0').dispatchEvent(
      'click',
    )
    await expect(preview.getByText('Issues could not be loaded')).toBeVisible()
    await preview.getByRole('button', { name: 'Back to chart' }).click()
    await expect(
      cell(grid, 'Design, Week 4, Jan 25 to Jan 31: 0'),
    ).toBeFocused()

    // A filter change closes the results; focus stays on the filter.
    const filter = preview.getByLabel('Issue type')
    await filter.focus()
    await filter.selectOption('feature')
    await expect(filter).toBeFocused()
    await expect(preview.locator('.closures-demo__results')).toHaveCount(0)
    await expect(grid.locator('[aria-current]')).toHaveCount(0)
    await expect(
      cell(grid, 'Platform, Week 4, Jan 25 to Jan 31: 1'),
    ).toBeVisible()
  })

  test('the values table activates with a table origin and returns there', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview } = await openDashboard(page, playgroundUrl)
    await preview.getByRole('button', { name: 'Show exact values' }).click()
    const table = preview.getByRole('table', {
      name: `${CHART}, exact values`,
    })
    await expect(
      table.getByRole('rowheader', { name: 'Week 3, Jan 18 to Jan 24' }),
    ).toBeVisible()
    // Chromium separates the visually hidden context with a space.
    const zero = table.getByRole('button', { name: /^0 ?, Design, Week 4$/ })
    await expect(zero).toHaveAttribute('tabindex', '-1')
    await zero.click()
    await expect(
      preview.getByRole('heading', { name: 'Design · Week 4', level: 3 }),
    ).toBeFocused()
    await preview.getByRole('button', { name: 'Back to chart' }).click()
    await expect(zero).toBeFocused()
    await expect(zero).toHaveAttribute('aria-current', 'true')
  })

  test('narrow and wide layouts keep the plot box when the readout shows', async ({
    page,
    playgroundUrl,
  }) => {
    for (const width of [375, 960]) {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'line-chart/weekly-closures',
      )
      await preview.locator('.closures-demo').evaluate((element, size) => {
        if (element instanceof HTMLElement)
          element.style.width = `${String(size)}px`
      }, width)
      const grid = preview.getByRole('grid', { name: CHART })
      await expect(preview.locator('[data-part="drawing"]')).toHaveAttribute(
        'viewBox',
        new RegExp(`^0 0 ${String(width)} `),
      )
      const root = preview.locator('[data-ghost-line-chart]')
      await expect(root).toHaveAttribute(
        'data-layout',
        width < 480 ? 'narrow' : 'wide',
      )
      await expect(preview.locator('[data-part="direct-label"]')).toHaveCount(
        width < 480 ? 0 : 2,
      )
      await expect(preview.locator('[data-part="legend-item"]')).toHaveCount(2)
      // Page coordinates: focusing a cell may scroll the chart into view.
      const pageBox = () =>
        grid.evaluate((element) => {
          const box = element.getBoundingClientRect()
          return {
            x: box.x + window.scrollX,
            y: box.y + window.scrollY,
            width: box.width,
            height: box.height,
          }
        })
      const hidden = await pageBox()
      await focusCell(page, grid, ['ArrowRight'])
      await expect(preview.locator('[data-part="readout"]')).toBeVisible()
      expect(await pageBox()).toEqual(hidden)
      const band = await preview
        .locator('[data-part="readout-band"]')
        .boundingBox()
      const readout = await preview
        .locator('[data-part="readout"]')
        .boundingBox()
      if (!band || !readout) throw new Error('Readout not rendered')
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

  test('labels and readouts fit at 200% text size in every example', async ({
    page,
    playgroundUrl,
  }) => {
    await doubleTextSize(page)
    for (const width of [375, 960]) {
      await page.setViewportSize({ width, height: 900 })
      for (const id of [
        'line-chart/weekly-closures',
        'line-chart/limit-line',
        'line-chart/read-only',
        'line-chart/small',
        'line-chart/irregular-dates',
        'line-chart/area-and-step',
        'line-chart/bands-and-marks',
        'line-chart/show-and-hide',
        'line-chart/linked-charts',
        'line-chart/zoom',
        'line-chart/value-links',
        'line-chart/page-table',
        'line-chart/themed',
      ] as const) {
        const preview = await waitForExamplePreview(page, playgroundUrl, id)
        const charts = preview.locator('[data-ghost-line-chart]')
        await expect(charts.first()).toBeVisible()
        for (const chart of await charts.all()) {
          await test.step(`${id} at ${String(width)} pixels`, () =>
            expectChartTextFits(page, chart))
        }
      }
    }
  })

  test('linked charts: the last week label is whole on a phone', async ({
    page,
    playgroundUrl,
  }) => {
    // The label is wider than the last bar, so a part of it can lie beyond the
    // bar chart. The example has to leave that room, or its box cuts it off.
    for (const width of [375, 390]) {
      await page.setViewportSize({ width, height: 800 })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'line-chart/linked-charts',
      )
      for (const chart of ['line', 'bar']) {
        const label = preview
          .locator(`[data-ghost-${chart}-chart] svg text`)
          .filter({ hasText: /^Week / })
          .last()
        // Thinned ticks could end earlier and pass without testing anything.
        await expect(label).toHaveText('Week 10')
        await expect
          .poll(
            () =>
              label.evaluate((element) => {
                // The first box around the label that cuts off what leaves it.
                let box: Element | null = element.closest('div')
                while (box && getComputedStyle(box).overflowX === 'visible')
                  box = box.parentElement
                const edge = box?.getBoundingClientRect().right ?? innerWidth
                return element.getBoundingClientRect().right - edge
              }),
            `${chart} chart at ${String(width)}`,
          )
          .toBeLessThanOrEqual(0)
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
      'line-chart/themed',
    )
    const chart = preview.locator('[data-ghost-line-chart]').first()
    // Inspecting a value adds the readout to the parts that are compared.
    await chart.getByRole('gridcell').first().focus()
    await expect(chart.locator('[data-part="readout"]')).toBeVisible()
    expect(await nestedChartStyleChanges(chart)).toEqual([])
  })

  test('KPI tiles: Week 4 deltas in words, No data, not comparable, no Tab stops', async ({
    page,
    playgroundUrl,
  }) => {
    // Label, value, delta in reading order (docs/plans/analytics-charts.md,
    // dashboard trace). Every delta names its direction and comparison week.
    const week4 = [
      'Platform, Week 4 | 6 bugs closed | Not comparable: Week 3 has no data',
      'Design, Week 4 | 0 bugs closed | Down 3 from Week 3',
      'Both teams, Week 4 | 6 bugs closed | Not comparable: Week 3 is missing Platform',
    ]
    // Each tile's parts in DOM order, without aria-hidden cues such as arrows.
    const readTiles = (tiles: Locator) =>
      tiles.evaluateAll((items) =>
        items.map((item) =>
          [...(item.querySelector('[data-part="content"]')?.children ?? [])]
            .map((part) => {
              const copy = part.cloneNode(true)
              if (!(copy instanceof Element)) return ''
              for (const hidden of copy.querySelectorAll(
                '[aria-hidden="true"]',
              ))
                hidden.remove()
              return copy.textContent.replace(/\s+/g, ' ').trim()
            })
            .join(' | '),
        ),
      )

    for (const mode of ['light', 'dark'] as const) {
      for (const width of [375, 960]) {
        const preview = await waitForExamplePreview(
          page,
          playgroundUrl,
          'line-chart/weekly-closures',
          mode,
        )
        await preview.locator('.closures-demo').evaluate((element, size) => {
          if (element instanceof HTMLElement)
            element.style.width = `${String(size)}px`
        }, width)
        const tiles = preview.getByTestId('kpi-tiles').getByRole('article')
        await expect(tiles).toHaveCount(3)
        expect(await readTiles(tiles)).toEqual(week4)
        await expect(
          tiles.getByRole('heading', { level: 3, name: 'Design, Week 4' }),
        ).toBeVisible()
        // The arrow is a redundant cue, hidden from assistive technology.
        await expect(
          preview.locator('[data-tile="design"] [aria-hidden="true"]'),
        ).toHaveText('▼')
        // One column when narrow, one row of three when wide.
        const tops = await tiles.evaluateAll((items) =>
          items.map((item) => Math.round(item.getBoundingClientRect().top)),
        )
        expect(new Set(tops).size).toBe(width < 480 ? 3 : 1)
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        ).toBe(true)
      }
    }

    // Tiles add no Tab stops: Tab from the filter still enters the plot.
    const { preview, grid } = await openDashboard(page, playgroundUrl)
    expect(
      await preview
        .getByTestId('kpi-tiles')
        .evaluate(
          (element) =>
            element.querySelectorAll(
              'a[href], button, input, select, textarea, [tabindex]',
            ).length,
        ),
    ).toBe(0)
    await preview.getByLabel('Issue type').focus()
    await page.keyboard.press('Tab')
    await expect(cell(grid, W1)).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(preview.getByLabel('Issue type')).toBeFocused()

    const tiles = preview.getByTestId('kpi-tiles').getByRole('article')

    // Tiles follow the charted data: a reload picks up GV-1047.
    await preview
      .getByRole('button', { name: 'Close GV-1047 in Platform, week 4' })
      .click()
    await expect(tiles.first()).toContainText('6 bugs closed')
    await preview.getByRole('button', { name: 'Reload chart' }).click()
    await expect(tiles.nth(0)).toContainText('7 bugs closed')
    await expect(tiles.nth(2)).toContainText('7 bugs closed')

    // An unchanged value says so in words.
    await preview.getByLabel('Issue type').selectOption('feature')
    await expect(tiles.nth(1)).toHaveText(
      /Design, Week 4\s*1 feature closed\s*No change from Week 3/,
    )

    // Empty data: every tile says "No data", never 0, with no delta.
    await preview.getByLabel('Chart an empty response').check()
    await expect(preview.locator('[data-part="empty"]')).toBeVisible()
    expect(await readTiles(tiles)).toEqual([
      'Platform, Week 4 | No data',
      'Design, Week 4 | No data',
      'Both teams, Week 4 | No data',
    ])
    await expectNoAxeViolations(page)
  })

  test('playground: data changes while focused, RTL arrows, empty state and dialogs', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlaygroundSection(page, playgroundUrl, 'LineChart')
    const section = page.locator(
      'section[aria-labelledby="line-chart-heading"]',
    )
    await section.scrollIntoViewIfNeeded()
    const grid = section.getByRole('grid', { name: 'Reference closures' })
    await focusCell(page, grid, ['Control+End'])
    await expect(
      grid.getByRole('gridcell', { name: /^Design, Week 52/ }),
    ).toBeFocused()
    await page.evaluate(() => {
      const button = [...document.querySelectorAll('button')].find(
        (entry) => entry.textContent.trim() === 'Remove Design',
      )
      button?.click()
    })
    // Focus follows the moved Tab stop: Platform at the same week.
    await expect(
      grid.getByRole('gridcell', { name: /^Platform, Week 52/ }),
    ).toBeFocused()

    await section.getByRole('button', { name: 'Restore series' }).click()
    await section.getByLabel('Direction').selectOption('rtl')
    await focusCell(page, grid, ['Home'])
    await page.keyboard.press('ArrowLeft')
    await expect(
      grid.getByRole('gridcell', { name: /^Platform, Week 2,/ }),
    ).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(
      grid.getByRole('gridcell', { name: /^Platform, Week 1,/ }),
    ).toBeFocused()
    await section.getByLabel('Direction').selectOption('ltr')

    // A dialog opened from activate returns focus to the cell on close, also
    // after a resize and a same-key data replacement while it is open.
    await focusCell(page, grid, ['ArrowRight'])
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: /Opened Platform, Week 2/ })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Resize chart' }).click()
    await dialog
      .getByRole('button', { name: 'Replace series (same keys)' })
      .click()
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(
      grid.getByRole('gridcell', { name: /^Platform, Week 2,/ }),
    ).toBeFocused()

    // Escape inside a dialog: the first hides the readout, the dialog stays.
    await section
      .getByRole('button', { name: 'Open chart in a dialog' })
      .click()
    const chartDialog = page.getByRole('dialog', { name: 'Quarterly revenue' })
    const small = chartDialog.getByRole('grid', { name: 'Quarterly revenue' })
    await focusCell(page, small, [])
    await expect(chartDialog.locator('[data-part="readout"]')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(chartDialog.locator('[data-part="readout"]')).toHaveCount(0)
    await expect(chartDialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(chartDialog).toHaveCount(0)

    // Removing every series moves focus to the empty state.
    await focusCell(page, grid, [])
    await page.evaluate(() => {
      const button = [...document.querySelectorAll('button')].find(
        (entry) => entry.textContent.trim() === 'Clear series',
      )
      button?.click()
    })
    await expect(section.locator('[data-part="empty"]')).toBeFocused()
    await expectNoAxeViolations(page, {
      include: playgroundAxeScope('line-chart'),
    })
  })

  test('forced colors: the focused value and a focused gap keep a visible outline', async ({
    page,
    playgroundUrl,
  }) => {
    // Forced colors drops the examples' box-shadow ring and the gap's tinted
    // band; their shared stylesheet draws a Highlight outline instead.
    await page.emulateMedia({ forcedColors: 'active' })
    const { preview, grid } = await openDashboard(page, playgroundUrl)
    await preview.getByLabel('Issue type').focus()
    await page.keyboard.press('Tab')

    for (const [name, keys] of [
      [W1, []],
      [W3_MISSING, ['ArrowRight', 'ArrowRight']],
    ] as const) {
      for (const key of keys) await page.keyboard.press(key)
      const focused = cell(grid, name)
      await expect(focused).toBeFocused()
      await expect(focused).toHaveAttribute('data-focus-visible', '')
      const look = await focused.evaluate((element) => {
        const style = getComputedStyle(element)
        return {
          outlineStyle: style.outlineStyle,
          outlineWidth: Number.parseFloat(style.outlineWidth),
        }
      })
      expect(look.outlineStyle, name).toBe('solid')
      expect(look.outlineWidth, name).toBeGreaterThanOrEqual(2)
    }
  })

  test('forced colors: series, axis text and the opened value use the forced text color', async ({
    page,
    playgroundUrl,
  }) => {
    // The page is pinned to the light theme while the contrast theme is dark.
    // The browser does not replace colors set on SVG parts, and the palette's
    // own forced mapping does not reach colors an app sets, so the examples'
    // shared stylesheet sets them to CanvasText under forced colors.
    await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/weekly-closures',
      'light',
    )
    const grid = preview.getByRole('grid', { name: CHART })
    await expect(preview.locator('[data-part="drawing"]')).not.toHaveAttribute(
      'viewBox',
      '0 0 640 320',
    )
    // The app's own series colors, as the guide invites.
    await preview.locator('.line-chart-demo').evaluate((element) => {
      ;['#1d4ed8', '#b45309', '#047857', '#7e22ce'].forEach((color, index) => {
        element.style.setProperty(
          `--line-chart-demo-series-${String(index)}`,
          color,
        )
      })
    })
    const chart = preview.locator('[data-ghost-line-chart]')
    const forcedText = await chart.evaluate(
      (element) => getComputedStyle(element).color,
    )
    // Light text on the dark contrast theme's Canvas, not the light theme's.
    expect(forcedText).toBe('rgb(255, 255, 255)')

    const colorOf = (part: Locator, property: 'color' | 'fill' | 'stroke') =>
      part.evaluate(
        (element, name) => getComputedStyle(element).getPropertyValue(name),
        property,
      )
    const series1 = preview.locator(
      '[data-part="series"][data-series-index="1"]',
    )
    for (const [label, part, property] of [
      ['line', series1.locator('[data-part="line"]').first(), 'stroke'],
      ['marker', series1.locator('[data-part="marker"]').first(), 'fill'],
      [
        'direct label',
        preview.locator('[data-part="direct-label"][data-series-index="1"]'),
        'fill',
      ],
      ['tick', preview.locator('[data-part="tick"]').first(), 'fill'],
      [
        'axis title',
        preview.locator('[data-part="axis-title"]').first(),
        'fill',
      ],
    ] as const) {
      await expect(part, label).toBeAttached()
      expect(await colorOf(part, property), label).toBe(forcedText)
    }

    // Marker shape and dash still tell the series apart.
    const cues = await preview
      .locator('[data-part="series"]')
      .evaluateAll((groups) =>
        groups.map(
          (group) =>
            `${group.getAttribute('data-marker') ?? ''}/${group.getAttribute('data-dash') ?? ''}`,
        ),
      )
    expect(cues.length).toBeGreaterThan(1)
    expect(new Set(cues).size).toBe(cues.length)

    // The opened value's ring is a box-shadow, which forced colors drops; the
    // stylesheet draws an outline in the forced text color instead.
    await focusCell(page, grid, ['ArrowRight', 'ArrowRight', 'ArrowRight'])
    await expect(cell(grid, W4)).toBeFocused()
    await page.keyboard.press('Enter')
    await preview.getByRole('button', { name: 'Back to chart' }).click()
    await expect(cell(grid, W4)).toHaveAttribute('data-opened', '')
    await page.keyboard.press('ArrowRight')
    await expect(cell(grid, W4)).not.toBeFocused()
    const opened = await cell(grid, W4).evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        outlineColor: style.outlineColor,
        outlineStyle: style.outlineStyle,
        outlineWidth: Number.parseFloat(style.outlineWidth),
      }
    })
    expect(opened.outlineStyle).toBe('solid')
    expect(opened.outlineWidth).toBeGreaterThanOrEqual(2)
    expect(opened.outlineColor).toBe(forcedText)
  })

  test('reference line keys: the same stops as the chart without a limit, and the table adds none', async ({
    page,
    playgroundUrl,
  }) => {
    for (const example of [
      'line-chart/read-only',
      'line-chart/limit-line',
    ] as const) {
      const preview = await waitForExamplePreview(page, playgroundUrl, example)
      const grid = preview.getByRole('grid', { name: CHART })
      const toggle = preview.locator('[data-part="table-toggle"]')
      const readout = preview.locator('[data-part="readout"]')
      const press = async (steps: readonly (readonly [string, string])[]) => {
        for (const [key, name] of steps) {
          await page.keyboard.press(key)
          await expect(cell(grid, name), `${example} ${key}`).toBeFocused()
        }
      }

      await toggle.focus()
      await press([
        ['Shift+Tab', 'Platform, Week 1: 4'],
        ['ArrowLeft', 'Platform, Week 1: 4'],
        ['ArrowRight', 'Platform, Week 2: 5'],
        ['ArrowRight', 'Platform, Week 3: No data'],
        ['ArrowDown', 'Design, Week 3: 3'],
        ['ArrowDown', 'Design, Week 3: 3'],
        ['ArrowUp', 'Platform, Week 3: No data'],
        ['ArrowLeft', 'Platform, Week 2: 5'],
        ['End', 'Platform, Week 12: 12'],
        ['Home', 'Platform, Week 1: 4'],
        ['Control+End', 'Design, Week 12: 6'],
        ['Control+Home', 'Platform, Week 1: 4'],
        ['Enter', 'Platform, Week 1: 4'],
      ])
      await expect(preview.locator('[data-part="status"]')).toHaveText(
        'Platform, Week 1 cannot be opened.',
      )
      await expect(readout).toBeVisible()
      await press([['Escape', 'Platform, Week 1: 4']])
      await expect(readout).toHaveCount(0)

      // The plot and the disclosure button are the only Tab stops, with the
      // table closed and open.
      await page.keyboard.press('Tab')
      await expect(toggle).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
      await press([['Shift+Tab', 'Platform, Week 1: 4']])
      await page.keyboard.press('Tab')
      await expect(toggle).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(preview.locator(':focus')).toHaveCount(0)
    }
  })

  test('reference line: described once by the grid and once in the caption, and visible when narrow', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/limit-line',
    )
    const text = 'Reference line: Capacity at 8.'
    const grid = preview.getByRole('grid', { name: CHART })
    await expect(grid).toHaveAccessibleDescription(
      new RegExp(`inspect values\\. ${text}$`),
    )
    await preview.getByRole('button', { name: 'Show exact values' }).click()
    await expect(
      preview.getByRole('table', { name: `${CHART}, exact values ${text}` }),
    ).toBeVisible()

    await expect(preview.locator('[data-ghost-line-chart]')).toHaveAttribute(
      'data-layout',
      'narrow',
    )
    const label = preview.locator('[data-part="reference-label"]')
    await expect(label).toBeVisible()
    await expect(label).toHaveText('Capacity')
    // Inside the plotting region, which the grid layer covers.
    const labelBox = await label.boundingBox()
    const gridBox = await grid.boundingBox()
    if (!labelBox || !gridBox) throw new Error('Plot not rendered')
    expect(labelBox.x).toBeGreaterThanOrEqual(gridBox.x)
    expect(labelBox.y).toBeGreaterThanOrEqual(gridBox.y)
    expect(labelBox.y + labelBox.height).toBeLessThanOrEqual(
      gridBox.y + gridBox.height,
    )
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
  })

  test('irregular dates: every key goes from release to release, past the gap', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/irregular-dates',
    )
    const grid = preview.getByRole('grid', { name: RELEASES })
    await preview.locator('[data-part="table-toggle"]').focus()
    for (const [key, name] of [
      ['Shift+Tab', 'Platform, Jan 8, release 4.0: 14'],
      ['ArrowRight', 'Platform, Jan 12, release 4.0.1: 9'],
      ['ArrowRight', 'Platform, Feb 22, release 4.1: 21'],
      ['ArrowDown', 'Design, Feb 22, release 4.1: 9'],
      ['ArrowRight', 'Design, Feb 26, release 4.1.1: 7'],
      ['ArrowRight', 'Design, Mar 19, release 4.2: No data'],
      ['ArrowRight', 'Design, Apr 23, release 4.3: 4'],
      ['End', 'Design, May 14, release 4.4: 3'],
      ['ArrowRight', 'Design, May 14, release 4.4: 3'],
      ['Home', 'Design, Jan 8, release 4.0: 6'],
      ['ArrowUp', 'Platform, Jan 8, release 4.0: 14'],
      ['Control+End', 'Design, May 14, release 4.4: 3'],
      ['Control+Home', 'Platform, Jan 8, release 4.0: 14'],
    ] as const) {
      await page.keyboard.press(key)
      await expect(cell(grid, name), key).toBeFocused()
    }
  })

  test('dark: the outline of a reference label is the theme surface', async ({
    page,
    playgroundUrl,
  }) => {
    // Not Canvas, which is another dark color. In light mode both are white.
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/limit-line',
      'dark',
    )
    await expect(preview.locator('[data-part="reference-label"]')).toHaveCSS(
      'stroke',
      'rgb(13, 18, 25)',
    )
  })

  test('forced colors: the reference line keeps its label, its dash and the forced text color', async ({
    page,
    playgroundUrl,
  }) => {
    // Light theme, dark contrast theme: see the series test above.
    await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/limit-line',
      'light',
    )
    const line = preview.locator('[data-part="reference-line"]')
    const label = preview.locator('[data-part="reference-label"]')
    await expect(label).toBeVisible()
    await expect(label).toHaveText('Capacity')
    const styleOf = (part: Locator) =>
      part.evaluate((element) => {
        const style = getComputedStyle(element)
        return {
          color: style.color,
          stroke: style.stroke,
          fill: style.fill,
          dash: style.strokeDasharray,
        }
      })
    const { color: forcedText } = await styleOf(
      preview.locator('[data-ghost-line-chart]'),
    )
    expect(forcedText).toBe('rgb(255, 255, 255)')
    expect(await styleOf(line)).toMatchObject({
      color: forcedText,
      stroke: forcedText,
      dash: '12px, 4px',
    })
    expect(await styleOf(label)).toMatchObject({
      color: forcedText,
      fill: forcedText,
      stroke: 'rgb(0, 0, 0)',
    })
  })

  test('axe: dashboard with the table closed and open, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await axeScan(page, playgroundUrl, 'line-chart/weekly-closures', { mode })
      await page.getByRole('button', { name: 'Show exact values' }).click()
      await expectNoAxeViolations(page)
    }
    await axeScan(page, playgroundUrl, 'line-chart/read-only')
  })

  test('axe: reference line with the table closed and open, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await axeScan(page, playgroundUrl, 'line-chart/limit-line', { mode })
      await page.getByRole('button', { name: 'Show exact values' }).click()
      await expectNoAxeViolations(page)
    }
  })

  test('area and step keys: every value is a stop, and the gap is one too', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/area-and-step',
    )
    const storage = preview.getByRole('grid', {
      name: 'Storage used, in gigabytes',
    })
    const seats = preview.getByRole('grid', { name: 'Seats by month' })
    const toggles = preview.locator('[data-part="table-toggle"]')
    const press = async (
      grid: Locator,
      steps: readonly (readonly [string, string])[],
    ) => {
      for (const [key, name] of steps) {
        await page.keyboard.press(key)
        await expect(cell(grid, name), key).toBeFocused()
      }
    }

    await toggles.first().focus()
    await press(storage, [
      ['Shift+Tab', 'Storage, Mar 1: 310'],
      ['End', 'Storage, Mar 10: 402'],
      ['Home', 'Storage, Mar 1: 310'],
      ['ArrowRight', 'Storage, Mar 2: 318'],
      ['ArrowRight', 'Storage, Mar 3: 331'],
      ['ArrowRight', 'Storage, Mar 4: 329'],
      ['ArrowRight', 'Storage, Mar 5: 342'],
      ['ArrowRight', 'Storage, Mar 6: No data'],
      ['ArrowRight', 'Storage, Mar 7: 368'],
    ])
    // The fill stops at the last value before the gap.
    const areas = preview.locator('[data-part="area"]')
    await expect(areas).toHaveCount(2)
    const gap = await cell(storage, 'Storage, Mar 6: No data').boundingBox()
    const before = await areas.first().boundingBox()
    const after = await areas.last().boundingBox()
    if (!gap || !before || !after) throw new Error('Plot not rendered')
    const middle = gap.x + gap.width / 2
    expect(before.x + before.width).toBeLessThan(middle - 10)
    expect(after.x).toBeGreaterThan(middle + 10)

    await page.keyboard.press('Tab')
    await expect(toggles.first()).toBeFocused()
    await press(seats, [
      ['Tab', 'Included, Jan: 50'],
      ['ArrowRight', 'Included, Feb: 50'],
      ['ArrowRight', 'Included, Mar: 80'],
      ['ArrowDown', 'In use, Mar: 44'],
      ['End', 'In use, Jun: 88'],
    ])
  })

  test('forced colors: an area takes the forced text color and stays faint', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/area-and-step',
    )
    expect(
      await preview
        .locator('[data-part="area"]')
        .first()
        .evaluate((element) => {
          const { fill, fillOpacity } = getComputedStyle(element)
          return { fill, fillOpacity }
        }),
    ).toEqual({ fill: 'rgb(255, 255, 255)', fillOpacity: '0.15' })
  })

  test('axe: area and step with the tables closed and open, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await axeScan(page, playgroundUrl, 'line-chart/area-and-step', { mode })
      const show = page.getByRole('button', { name: 'Show exact values' })
      await show.first().click()
      await show.click()
      await expectNoAxeViolations(page)
    }
  })

  test('bands and marks: keys pass only the values, and the texts are stated twice', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/bands-and-marks',
    )
    const grid = preview.getByRole('grid', { name: RESPONSE })
    const toggle = preview.locator('[data-part="table-toggle"]')
    await toggle.focus()
    for (const [key, name] of [
      ['Shift+Tab', 'Response time, Week 1: 212'],
      ['End', 'Response time, Week 12: 149'],
      ['Home', 'Response time, Week 1: 212'],
      ['ArrowRight', 'Response time, Week 2: 198'],
      ['ArrowRight', 'Response time, Week 3: 224'],
      ['ArrowRight', 'Response time, Week 4: 219'],
      ['ArrowRight', 'Response time, Week 5, database outage: 463'],
      ['ArrowDown', 'Response time, Week 5, database outage: 463'],
    ] as const) {
      await page.keyboard.press(key)
      await expect(cell(grid, name), key).toBeFocused()
    }
    const texts =
      'Reference band: Normal from 100 to 250. Marked points: Outage at Week 5, New cache at Week 6, Version 5 at Week 12.'
    await expect(grid).toHaveAccessibleDescription(new RegExp(`${texts}$`))
    await page.keyboard.press('Tab')
    await expect(toggle).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(preview.getByRole('caption')).toHaveText(
      `${RESPONSE}, exact values ${texts}`,
    )
    await page.keyboard.press('Tab')
    await expect(preview.locator(':focus')).toHaveCount(0)
  })

  test('forced colors: a band keeps its end lines and marks the forced text color', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/bands-and-marks',
    )
    const strokes = (selector: string) =>
      preview.locator(selector).evaluateAll((lines) =>
        lines.map((line) => {
          const { stroke, strokeOpacity } = getComputedStyle(line)
          return `${stroke} ${strokeOpacity}`
        }),
      )
    const forced = 'rgb(255, 255, 255) 1'
    expect(await strokes('[data-part="reference-band"] line')).toEqual([
      forced,
      forced,
    ])
    expect(await strokes('[data-part="reference-point"]')).toEqual([
      forced,
      forced,
      forced,
    ])
  })

  test('axe: bands and marks with the table closed and open, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await axeScan(page, playgroundUrl, 'line-chart/bands-and-marks', { mode })
      await page.getByRole('button', { name: 'Show exact values' }).click()
      await expectNoAxeViolations(page)
    }
  })

  test('axe: irregular dates with the table closed and open, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await axeScan(page, playgroundUrl, 'line-chart/irregular-dates', { mode })
      await page.getByRole('button', { name: 'Show exact values' }).click()
      await expectNoAxeViolations(page)
    }
  })

  test('legend keys: one Tab stop, arrows, Home and End, Enter and Space hide and show', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openTickets(page, playgroundUrl)
    const toolbar = preview.getByRole('toolbar', { name: 'Series' })
    const legend = (name: string) => toolbar.getByRole('button', { name })
    await preview.getByRole('button', { name: 'Show only' }).focus()
    await page.keyboard.press('Tab')
    await expect(legend('Support')).toBeFocused()
    for (const [key, name] of [
      ['ArrowRight', 'Platform'],
      ['ArrowRight', 'Design'],
      ['ArrowLeft', 'Platform'],
      ['End', 'Billing'],
      ['ArrowRight', 'Support'],
      ['ArrowLeft', 'Billing'],
      ['Home', 'Support'],
    ] as const) {
      await page.keyboard.press(key)
      await expect(legend(name), key).toBeFocused()
    }

    await page.keyboard.press('Space')
    await expect(legend('Support')).toHaveAttribute('aria-pressed', 'false')
    await expect(legend('Support')).toBeFocused()
    await expect(grid).toHaveAttribute('aria-rowcount', '3')
    await expect(grid).toHaveAccessibleDescription(/Hidden: Support\.$/)
    // The scale fits the smaller teams now.
    await expect(preview.locator('[data-part="axis-y"]')).not.toContainText(
      '200',
    )
    await page.keyboard.press('Tab')
    await expect(cell(grid, 'Platform, January: 18')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(legend('Support')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(legend('Support')).toHaveAttribute('aria-pressed', 'true')
    await expect(grid).toHaveAttribute('aria-rowcount', '4')
    await expect(cell(grid, 'Support, January: 210')).toBeVisible()
  })

  test('legend in RTL: Left goes to the next button', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview } = await openTickets(page, playgroundUrl)
    await preview.evaluate((element) => {
      element.setAttribute('dir', 'rtl')
    })
    // The computed direction is read with the next measurement.
    await page.setViewportSize({ width: 800, height: 800 })
    await expect(preview.locator('[data-ghost-line-chart]')).toHaveAttribute(
      'data-dir',
      'rtl',
    )
    const legend = (name: string) =>
      preview.getByRole('toolbar').getByRole('button', { name })
    await legend('Support').focus()
    await page.keyboard.press('ArrowLeft')
    await expect(legend('Platform')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(legend('Support')).toBeFocused()
  })

  test('hiding the focused series, then all, never drops focus', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openTickets(page, playgroundUrl)
    // A click from a script changes the model and leaves focus where it is.
    const toggle = (name: string) =>
      preview
        .getByRole('toolbar')
        .getByRole('button', { name })
        .evaluate((button: HTMLElement) => {
          button.click()
        })
    await focusCell(page, grid, ['ArrowDown', 'ArrowDown', 'ArrowRight'])
    await expect(cell(grid, 'Design, February: 7')).toBeFocused()
    await toggle('Design')
    await expect(cell(grid, 'Billing, February: 16')).toBeFocused()
    for (const name of ['Support', 'Platform', 'Billing']) await toggle(name)
    const text = preview.locator('[data-part="all-hidden"]')
    await expect(text).toHaveText('No series shown')
    await expect(text).toBeFocused()
    await expect(preview.getByRole('status')).toHaveText('No series shown')
    await expect(grid).toHaveCount(0)
    await expect(preview.locator('[data-part="table-toggle"]')).toHaveCount(0)
    await toggle('Platform')
    await expect(cell(grid, 'Platform, January: 18')).toBeFocused()
  })

  test('the Show only menu shows one team and keeps its color', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, grid } = await openTickets(page, playgroundUrl)
    const design = preview.locator(
      '[data-part="series"][data-series-index="2"]',
    )
    const color = () =>
      design.evaluate((element) => getComputedStyle(element).color)
    const before = await color()
    const trigger = preview.getByRole('button', { name: 'Show only' })
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(
      page.getByRole('menuitemradio', { name: 'All teams' }),
    ).toHaveAttribute('aria-checked', 'true')
    await page.keyboard.press('d')
    await page.keyboard.press('Enter')
    await expect(trigger).toBeFocused()
    await expect(grid).toHaveAttribute('aria-rowcount', '1')
    await expect(preview.locator('[data-part="series"]')).toHaveCount(1)
    expect(await color()).toBe(before)

    await trigger.click()
    await page.getByRole('menuitemradio', { name: 'All teams' }).click()
    await expect(grid).toHaveAttribute('aria-rowcount', '4')
  })

  test('a legend button fades the other lines, and a tap leaves none faded', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview } = await openTickets(page, playgroundUrl)
    const dimmed = preview.locator('[data-part="series"][data-dimmed]')
    const platform = preview
      .getByRole('toolbar')
      .getByRole('button', { name: 'Platform' })
    await platform.hover()
    await expect(dimmed).toHaveCount(3)
    await expect(
      preview.locator('[data-part="direct-label"][data-dimmed]'),
    ).toHaveCount(3)
    await page.mouse.move(0, 0)
    await expect(dimmed).toHaveCount(0)
    const cdp = await page.context().newCDPSession(page)
    const at = await center(platform)
    await touchscreen(cdp).tap(at.x, at.y)
    await expect(platform).toHaveAttribute('aria-pressed', 'false')
    await expect(dimmed).toHaveCount(0)
  })

  test('forced colors: a hidden series is struck through', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const { preview } = await openTickets(page, playgroundUrl)
    const design = preview
      .getByRole('toolbar')
      .getByRole('button', { name: 'Design' })
    const line = () =>
      design
        .locator('span')
        .evaluate((element) => getComputedStyle(element).textDecorationLine)
    expect(await line()).toBe('none')
    await design.click()
    await expect.poll(line).toBe('line-through')
  })

  test('linked charts: hover, keys and one Escape act on both', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/linked-charts',
    )
    const time = preview.getByRole('grid', { name: 'Response time' })
    const requests = preview.getByRole('grid', { name: 'Requests' })
    for (const drawing of await preview.locator('[data-part="drawing"]').all())
      await expect(drawing).not.toHaveAttribute('viewBox', '0 0 640 320')
    const headings = preview.locator('[data-part="readout-heading"]')
    const rows = preview.locator('[data-part="readout-row"]')

    // Hover in one chart shows the point in both.
    const web5 = await center(cell(requests, 'Web, Week 5: 71k, total 110k'))
    await page.mouse.move(web5.x, web5.y)
    await expect(headings).toHaveText(['Week 5', 'Week 5'])
    await expect(rows).toHaveText([
      'Median 190 ms',
      'Slowest 5% 520 ms',
      'Web 71k',
      'API 39k',
    ])
    await expect(time.locator('[data-inspected]')).toHaveCount(0)
    await page.mouse.move(0, 0)
    await expect(headings).toHaveCount(0)

    // Keys do too, and focus stays in the chart that has it.
    await focusCell(page, time, ['ArrowRight', 'ArrowDown'])
    const slowest2 = cell(time, 'Slowest 5%, Week 2: 305 ms')
    await expect(slowest2).toBeFocused()
    await expect(headings).toHaveText(['Week 2', 'Week 2'])
    await expect(requests.locator('[tabindex="0"]')).toHaveAttribute(
      'aria-label',
      'Web, Week 1: 42k, total 60k',
    )

    // The pointer in the other chart is the latest change.
    await page.mouse.move(web5.x, web5.y)
    await expect(headings).toHaveText(['Week 5', 'Week 5'])
    await expect(slowest2).toBeFocused()

    // Both inspect the same point now, and one Escape closes both.
    const api2 = await center(cell(requests, 'API, Week 2: 19k, total 63k'))
    await page.mouse.move(api2.x, api2.y)
    await expect(headings).toHaveText(['Week 2', 'Week 2'])
    await page.keyboard.press('Escape')
    await expect(headings).toHaveCount(0)
    await expect(slowest2).toBeFocused()

    // Leaving the chart without focus ends the inspection in both.
    await page.mouse.move(web5.x, web5.y)
    await expect(headings).toHaveText(['Week 5', 'Week 5'])
    await page.mouse.move(0, 0)
    await expect(headings).toHaveCount(0)
    await page.keyboard.press('ArrowRight')
    await expect(headings).toHaveText(['Week 3', 'Week 3'])
  })

  test('zoom keys: the slider and the buttons change the period and keep focus', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/zoom',
    )
    const grid = preview.getByRole('grid', { name: 'Orders by week' })
    const online = grid
      .getByRole('row', { name: 'Online' })
      .getByRole('gridcell')
    const first = preview.getByRole('slider', { name: 'First week' })
    const last = preview.getByRole('slider', { name: 'Last week' })
    const button = (name: string) => preview.getByRole('button', { name })
    const status = preview
      .getByRole('group', { name: 'Period' })
      .getByRole('status')
    const period = preview.locator('.chart-zoom__period')
    const drawing = preview.locator('[data-part="drawing"]').first()
    await expect(drawing).not.toHaveAttribute('viewBox', '0 0 640 320')
    await expect(online).toHaveCount(52)

    // The chart's Tab stop stays on its week while weeks around it leave.
    await focusCell(page, grid, ['End', 'ArrowLeft'])
    const week51 = cell(grid, 'Online, Dec 21: 412')
    await expect(week51).toBeFocused()
    const ticks = () =>
      preview
        .locator('[data-part="axis-y"] [data-part="tick"]')
        .allTextContents()
    const scale = await ticks()
    expect(scale).toContain('600')

    // From the chart: the button for the values, then the two handles.
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(first).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(first).toHaveAttribute('aria-valuetext', 'Jan 12')
    await expect(online).toHaveCount(51)
    // At least four weeks stay, however far the handle is sent.
    await page.keyboard.press('End')
    await expect(first).toHaveAttribute('aria-valuetext', 'Dec 7')
    await expect(online).toHaveCount(4)
    await expect(first).toBeFocused()
    await expect(week51).toHaveAttribute('tabindex', '0')
    await expect(period).toHaveText('Weeks of Dec 7 to Dec 28, 4 of 52 weeks')
    expect(await ticks()).toEqual(scale)
    // The handle reads out its week, so nothing is announced twice.
    await expect(status).toHaveText('')
    await page.keyboard.press('Tab')
    await expect(last).toBeFocused()

    // Whole periods, up to the ends of the year.
    await expect(button('Later')).toHaveAttribute('aria-disabled', 'true')
    await page.keyboard.press('Tab')
    await expect(button('Earlier')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Weeks of Nov 9 to Nov 30, 4 of 52 weeks')
    await expect(online).toHaveCount(4)
    await expect(cell(grid, 'Online, Nov 9: 371')).toBeAttached()
    for (let i = 0; i < 13; i += 1) await page.keyboard.press('Enter')
    await expect(status).toHaveText('Weeks of Jan 5 to Jan 26, 4 of 52 weeks')
    await expect(button('Earlier')).toBeFocused()
    await expect(button('Earlier')).toHaveAttribute('aria-disabled', 'true')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')
    await expect(status).toHaveText('Weeks of Feb 2 to Feb 23, 4 of 52 weeks')

    await page.keyboard.press('Tab')
    await expect(button('Reset')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(online).toHaveCount(52)
    await expect(button('Reset')).toBeFocused()
    await expect(button('Reset')).toHaveAttribute('aria-disabled', 'true')

    // The table holds the shown period only.
    await last.press('Home')
    await preview.getByRole('button', { name: 'Show exact values' }).click()
    await expect(preview.getByRole('table').getByRole('row')).toHaveCount(5)
  })

  test('zoom keeps the same weeks when data arrives and leaves', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/zoom',
    )
    const grid = preview.getByRole('grid', { name: 'Orders by week' })
    const online = grid
      .getByRole('row', { name: 'Online' })
      .getByRole('gridcell')
    const button = (name: string) => preview.getByRole('button', { name })
    const period = preview.locator('.chart-zoom__period')
    const overview = preview.getByRole('img', {
      name: /^All orders, every week/,
    })
    await expect(overview).toBeVisible()
    await expect(period).toHaveText('Weeks of Jan 5 to Dec 28, 52 of 52 weeks')

    // Choose Nov 9 to Nov 30, and leave the chart's Tab stop on Nov 9.
    await preview.getByRole('slider', { name: 'First week' }).press('End')
    await button('Earlier').press('Enter')
    await expect(online).toHaveCount(4)
    const nov9 = cell(grid, 'Online, Nov 9: 371')
    const nov16 = cell(grid, 'Online, Nov 16: 402')
    await focusCell(page, grid, ['Home'])
    await expect(nov9).toBeFocused()

    // One more week at each end: the same dates stay, the count goes up.
    await button('Add a week at each end').press('Enter')
    await expect(period).toHaveText('Weeks of Nov 9 to Nov 30, 4 of 54 weeks')
    await expect(online).toHaveCount(4)
    await expect(nov9).toHaveAttribute('tabindex', '0')
    await expect(
      preview.getByRole('slider', { name: 'First week' }),
    ).toHaveAttribute('aria-valuetext', 'Nov 9')

    // The first chosen week leaves: the nearest one left starts the period,
    // which keeps its shortest length. The Tab stop goes with its week, so the
    // chart picks a week that it still shows.
    await button('Remove the first week shown').press('Enter')
    await expect(period).toHaveText('Weeks of Nov 16 to Dec 7, 4 of 53 weeks')
    await expect(nov9).toHaveCount(0)
    await expect(nov16).toBeAttached()
    await expect(grid.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1)

    // Reset shows everything there is now, and later weeks join it.
    await button('Reset').press('Enter')
    await expect(period).toHaveText('Weeks of Dec 29 to Jan 4, 53 of 53 weeks')
    await expect(online).toHaveCount(53)
    await button('Add a week at each end').press('Enter')
    await expect(period).toHaveText('Weeks of Dec 22 to Jan 11, 55 of 55 weeks')
  })

  test('axe: zoom with the whole year and a short period, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await axeScan(page, playgroundUrl, 'line-chart/zoom', { mode })
      await page.getByRole('slider', { name: 'First week' }).press('End')
      await expect(page.getByRole('button', { name: 'Later' })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
      await expectNoAxeViolations(page)
    }
  })

  test('axe: legend buttons and linked charts, light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await axeScan(page, playgroundUrl, 'line-chart/show-and-hide', { mode })
      const toolbar = page.getByRole('toolbar', { name: 'Series' })
      await toolbar.getByRole('button', { name: 'Design' }).click()
      await expectNoAxeViolations(page)
      for (const name of ['Support', 'Platform', 'Billing'])
        await toolbar.getByRole('button', { name }).click()
      await expect(page.getByText('No series shown').first()).toBeVisible()
      await expectNoAxeViolations(page)
      await axeScan(page, playgroundUrl, 'line-chart/linked-charts', { mode })
    }
  })
})

test.describe('GhostLineChart roles @cross-browser @component:GhostLineChart', () => {
  test('irregular dates: distance follows the calendar, and the pointer finds the nearest release', async ({
    page,
    playgroundUrl,
  }) => {
    const names = [
      'Platform, Jan 8, release 4.0: 14',
      'Platform, Jan 12, release 4.0.1: 9',
      'Platform, Feb 22, release 4.1: 21',
      'Platform, Feb 26, release 4.1.1: 12',
      'Platform, Mar 19, release 4.2: 10',
      'Platform, Apr 23, release 4.3: 16',
      'Platform, May 14, release 4.4: 8',
    ]
    // Days after the first release.
    const days = [0, 4, 45, 49, 70, 105, 126]
    for (const [width, ticks] of [
      [960, ['Jan 8', 'Feb 22', 'Mar 19', 'Apr 23', 'May 14']],
      [375, ['Jan 8', 'Feb 22', 'Apr 23']],
    ] as const) {
      await page.setViewportSize({ width, height: 800 })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'line-chart/irregular-dates',
      )
      const grid = preview.getByRole('grid', { name: RELEASES })
      await expect(
        preview.locator('[data-part="drawing"]'),
      ).not.toHaveAttribute('viewBox', '0 0 640 320')
      const centers: number[] = []
      for (const name of names) {
        centers.push((await center(cell(grid, name))).x)
      }
      const [first = NaN] = centers
      const last = centers.at(-1) ?? NaN
      days.forEach((day, i) => {
        const expected = first + ((last - first) * day) / 126
        expect(
          Math.abs((centers[i] ?? NaN) - expected),
          `${names[i] ?? ''} at ${String(width)}`,
        ).toBeLessThan(1)
      })
      await expect(
        preview.locator('[data-part="axis-x"] > [data-part="tick"]'),
      ).toHaveText([...ticks])

      // A little before and after the middle of the 41 days between two
      // releases, which is nowhere near the middle of their column numbers.
      const box = await grid.boundingBox()
      if (!box) throw new Error('Plot not rendered')
      const middle = ((centers[1] ?? NaN) + (centers[2] ?? NaN)) / 2
      const heading = preview.locator('[data-part="readout-heading"]')
      await page.mouse.move(middle - 4, box.y + box.height / 2)
      await expect(heading).toHaveText('Jan 12')
      await page.mouse.move(middle + 4, box.y + box.height / 2)
      await expect(heading).toHaveText('Feb 22')
      await page.mouse.move(0, 0)
    }
  })

  test('bands and marks: drawn at their values and points, and no label touches another', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 960, height: 800 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/bands-and-marks',
    )
    const grid = preview.getByRole('grid', { name: RESPONSE })
    const box = async (target: Locator) => {
      const rect = await target.boundingBox()
      if (!rect) throw new Error('Not rendered')
      return rect
    }
    const marks = preview.locator('[data-part="reference-point"]')
    const labels = preview.locator('[data-part="reference-point-label"]')
    // The second size is a resize of the same page.
    for (const width of [960, 375]) {
      await page.setViewportSize({ width, height: 800 })
      const targets = [
        'Response time, Week 5, database outage: 463',
        'Response time, Week 6: 341',
        'Response time, Week 12: 149',
      ]
      for (const [i, name] of targets.entries()) {
        await expect
          .poll(
            async () => {
              const mark = await box(marks.nth(i))
              const value = await center(cell(grid, name))
              return Math.abs(mark.x + mark.width / 2 - value.x)
            },
            `${name} at ${String(width)}`,
          )
          .toBeLessThan(1)
      }

      // 100 and 250, measured from the values 158 and 463.
      const low = (await center(cell(grid, 'Response time, Week 10: 158'))).y
      const high = (await center(cell(grid, targets[0] ?? ''))).y
      const yOf = (value: number) =>
        low + ((high - low) * (value - 158)) / (463 - 158)
      const band = await box(
        preview.locator('[data-part="reference-band"] rect'),
      )
      expect(Math.abs(band.y - yOf(250))).toBeLessThan(1)
      expect(Math.abs(band.y + band.height - yOf(100))).toBeLessThan(1)

      const region = await box(grid)
      const rects = [
        await box(labels.nth(0)),
        await box(labels.nth(1)),
        await box(labels.nth(2)),
      ]
      rects.forEach((a, i) => {
        expect(a.x).toBeGreaterThanOrEqual(region.x)
        expect(a.x + a.width).toBeLessThanOrEqual(region.x + region.width)
        for (const b of rects.slice(i + 1)) {
          const apart =
            a.x + a.width <= b.x ||
            b.x + b.width <= a.x ||
            Math.abs(a.y - b.y) >= 14
          expect(apart, `labels at ${String(width)}`).toBe(true)
        }
      })
      // Week 12 is the last point, so its label is before the line.
      await expect(labels.nth(2)).toHaveAttribute('text-anchor', 'end')
    }
  })

  test('grid and cells are reachable by role and name', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'line-chart/read-only',
    )
    const grid = preview.getByRole('grid', { name: CHART })
    await expect(grid).toBeVisible()
    await expect(grid.getByRole('row', { name: 'Design' })).toBeAttached()
    await expect(
      grid.getByRole('gridcell', { name: 'Design, Week 4: 0', exact: true }),
    ).toBeAttached()
    await expect(
      grid.getByRole('gridcell', {
        name: 'Platform, Week 3: No data',
        exact: true,
      }),
    ).toBeAttached()
    await grid.getByRole('gridcell').first().focus()
    await page.keyboard.press('ArrowRight')
    await expect(
      grid.getByRole('gridcell', { name: 'Platform, Week 2: 5', exact: true }),
    ).toBeFocused()
  })
})
