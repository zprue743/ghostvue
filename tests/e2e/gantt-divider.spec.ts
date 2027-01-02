import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { ganttLane, ganttPlot, ganttRow, ganttView } from '../support/gantt'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The divider between the table and the timeline
 * (docs/components/gantt-spec.md#gantt-0-12-divider), and rows that stay beside
 * their bars (docs/plans/planning-timeline.md#scrolling). On gantt-recipe.html, whose
 * list below the chart has an entry for every event of the divider, on
 * gantt-long-chart.html, and on the registered examples.
 */

interface SplitWindow {
  ganttFixture: { setSplit: (split?: number) => void }
}

async function open(
  page: Page,
  playgroundUrl: string,
  query = 'split',
): Promise<Locator> {
  await page.goto(`${playgroundUrl}/gantt-recipe.html?${query}`)
  const chart = page.getByRole('treegrid', { name: 'Release plan' })
  // The table has no width with only the timeline in view.
  await expect(ganttView(chart)).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return chart
}

/** Into the chart, as a keyboard user gets there. */
async function enter(page: Page): Promise<void> {
  await page.getByRole('heading', { name: 'Release plan' }).click()
  await page.keyboard.press('Tab')
}

const dividerOf = (scope: Page | Locator) =>
  scope.getByRole('separator', { name: 'Table width' })

const entries = (page: Page) =>
  page
    .getByTestId('gantt-log')
    .evaluate((list) => Array.from(list.children, (item) => item.textContent))

/** Ends of changes only. Moves come once per frame, so their number varies. */
const ends = async (page: Page) =>
  (await entries(page)).filter((entry) => entry.startsWith('end '))

const width = async (element: Locator) =>
  (await element.boundingBox())?.width ?? 0

/** What the table takes of the visible part of the chart, in percent. */
const share = async (chart: Locator) =>
  Math.round(
    ((await width(chart)) /
      (await ganttView(chart).evaluate((view) => view.clientWidth))) *
      100,
  )

/** Presses the middle of the divider's target. */
async function grab(
  page: Page,
  divider: Locator,
): Promise<{ x: number; y: number }> {
  const box = await divider.boundingBox()
  if (!box) throw new Error('The divider has no box')
  const point = { x: box.x + box.width / 2, y: box.y + 120 }
  await page.mouse.move(point.x, point.y)
  await page.mouse.down()
  return point
}

interface RowGaps {
  /** The largest distance between a mounted row and its lane, over both edges. */
  now: () => number
  /** Measures in every frame from here on. */
  start: () => void
  worst: number
  frames: number
}

/** Puts `window.rowGaps` on the page, for the chart of this view. */
const watchRowGaps = (view: Locator): Promise<void> =>
  view.evaluate((element) => {
    const boxes = (part: string) =>
      Array.from(element.querySelectorAll(`[data-part="${part}"]`), (item) =>
        item.getBoundingClientRect(),
      )
    const rowGaps: RowGaps = {
      now: () => {
        const lanes = boxes('lane')
        const rows = boxes('row')
        if (rows.length === 0 || rows.length !== lanes.length) return Infinity
        return Math.max(
          ...rows.flatMap((row, at) => [
            Math.abs(row.top - (lanes[at]?.top ?? Infinity)),
            Math.abs(row.bottom - (lanes[at]?.bottom ?? Infinity)),
          ]),
        )
      },
      start: () => {
        rowGaps.frames += 1
        rowGaps.worst = Math.max(rowGaps.worst, rowGaps.now())
        requestAnimationFrame(rowGaps.start)
      },
      worst: 0,
      frames: 0,
    }
    Object.assign(window, { rowGaps })
  })

const readRowGaps = (page: Page) =>
  page.evaluate(() => {
    const { rowGaps } = window as unknown as { rowGaps: RowGaps }
    return {
      now: rowGaps.now(),
      worst: rowGaps.worst,
      frames: rowGaps.frames,
    }
  })

test.describe('GhostGantt divider @component:GhostGantt', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`keyboard: Tab, arrows, Home, End and Enter (${dir}) @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const chart = await open(page, playgroundUrl, `split=40&dir=${dir}`)
      const divider = dividerOf(page)
      await expect(divider).toHaveAttribute('aria-valuenow', '40')
      await expect(divider).toHaveAttribute('aria-orientation', 'vertical')
      await enter(page)
      await expect(ganttRow(chart, 'Discovery')).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(divider).toBeFocused()

      // The arrow names the side of the screen the line goes to.
      const wider = dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft'
      const narrower = dir === 'ltr' ? 'ArrowLeft' : 'ArrowRight'
      await page.keyboard.press(wider)
      await expect(divider).toHaveAttribute('aria-valuenow', '45')
      await expect.poll(() => share(chart)).toBe(45)
      await page.keyboard.press(narrower)
      await page.keyboard.press(narrower)
      await expect(divider).toHaveAttribute('aria-valuenow', '35')
      await expect.poll(() => share(chart)).toBe(35)
      // Along the line nothing happens.
      await page.keyboard.press('ArrowDown')
      await expect(divider).toHaveAttribute('aria-valuenow', '35')

      await page.keyboard.press('Home')
      await expect(divider).toHaveAttribute('aria-valuenow', '0')
      await expect(divider).toHaveAttribute('aria-valuetext', 'Only the chart')
      await page.keyboard.press('Enter')
      await expect(divider).toHaveAttribute('aria-valuenow', '35')
      await expect(divider).not.toHaveAttribute('aria-valuetext')
      await page.keyboard.press('End')
      await expect(divider).toHaveAttribute('aria-valuenow', '100')
      await expect(divider).toHaveAttribute('aria-valuetext', 'Only the table')
      await page.keyboard.press('Enter')
      await expect(divider).toHaveAttribute('aria-valuenow', '35')
      // To the nearest end.
      await page.keyboard.press('Enter')
      await expect(divider).toHaveAttribute('aria-valuenow', '0')
      await expect(divider).toBeFocused()

      // One end for each change, and the same numbers as they came.
      expect(await entries(page)).toEqual(
        [45, 40, 35, 0, 35, 100, 35, 0].flatMap((next) => [
          `move ${String(next)}`,
          `end ${String(next)}`,
        ]),
      )
      await page.keyboard.press('Shift+Tab')
      await expect(ganttRow(chart, 'Discovery')).toBeFocused()
    })

    test(`a drag follows the pointer and snaps to both ends (${dir}) @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const chart = await open(page, playgroundUrl, `split=40&dir=${dir}`)
      const divider = dividerOf(page)
      const view = ganttView(chart)
      const sign = dir === 'ltr' ? 1 : -1
      const before = await width(chart)
      const size = await view.evaluate((element) => element.clientWidth)

      // A press alone changes nothing, and gives the focus.
      await grab(page, divider)
      await page.mouse.up()
      await expect(divider).toBeFocused()
      expect(await entries(page)).toEqual([])

      let point = await grab(page, divider)
      await page.mouse.move(point.x + 60 * sign, point.y, { steps: 5 })
      await expect(divider).toHaveAttribute('data-dragging', '')
      await expect
        .poll(async () => Math.abs((await width(chart)) - before - 60))
        .toBeLessThan(1)
      expect(await ends(page)).toEqual([])

      // 30px before the end of the view it snaps, on release.
      await page.mouse.move(point.x + (size - before - 30) * sign, point.y)
      await expect
        .poll(async () => Math.abs((await width(chart)) - size + 30))
        .toBeLessThan(1)
      await page.mouse.up()
      await expect(divider).toHaveAttribute('aria-valuenow', '100')
      await expect(divider).not.toHaveAttribute('data-dragging')
      await expect(ganttPlot(chart)).toHaveCount(0)
      expect(await ends(page)).toEqual(['end 100'])

      // The handle is still there, and comes back.
      await expect(divider).toBeVisible()
      point = await grab(page, divider)
      await page.mouse.move(point.x - 300 * sign, point.y, { steps: 3 })
      await expect(ganttPlot(chart)).toBeVisible()
      await page.mouse.move(point.x - (size - 30) * sign, point.y)
      await page.mouse.up()
      await expect(divider).toHaveAttribute('aria-valuenow', '0')
      expect(await width(chart)).toBeLessThan(1)
      expect(await ends(page)).toEqual(['end 100', 'end 0'])

      point = await grab(page, divider)
      await page.mouse.move(point.x + 200 * sign, point.y, { steps: 3 })
      await page.mouse.up()
      await expect
        .poll(async () => Math.abs((await width(chart)) - 200))
        .toBeLessThan(2)
    })
  }

  test('Escape cancels a drag, and the table is as wide as before @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    // Without a number, CSS decides the width.
    const chart = await open(page, playgroundUrl)
    const divider = dividerOf(page)
    const before = await width(chart)
    const point = await grab(page, divider)
    await page.mouse.move(point.x - 90, point.y, { steps: 3 })
    await expect
      .poll(async () => Math.abs((await width(chart)) - before + 90))
      .toBeLessThan(1)
    await page.keyboard.press('Escape')
    await expect(divider).not.toHaveAttribute('data-dragging')
    await expect
      .poll(async () => Math.abs((await width(chart)) - before))
      .toBeLessThan(1)
    await page.mouse.move(point.x - 150, point.y)
    await page.mouse.up()
    expect(Math.abs((await width(chart)) - before)).toBeLessThan(1)
    expect(await ends(page)).toEqual([])
    await expect(divider).toBeFocused()
  })

  test('a new window size emits nothing, and no number means as wide as the columns', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'split=30')
    await expect.poll(() => share(chart)).toBe(30)
    await page.setViewportSize({ width: 900, height: 700 })
    await expect.poll(() => share(chart)).toBe(30)
    expect(await entries(page)).toEqual([])

    await page.evaluate(() => {
      ;(window as unknown as SplitWindow).ganttFixture.setSplit()
    })
    await expect.poll(() => share(chart)).toBeGreaterThan(45)
    // The page says what is drawn, also when nobody set it.
    await expect(dividerOf(page)).toHaveAttribute(
      'aria-valuenow',
      String(await share(chart)),
    )
    expect(await entries(page)).toEqual([])
  })

  test('with only the chart in view, the rows keep their keys and their text @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'split=0')
    await expectNoAxeViolations(page)
    await enter(page)
    await expect(
      page.getByRole('row', { name: 'Discovery May 27 to June 2, 7 days' }),
    ).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(
      page.getByRole('row', { name: 'Design June 1 to June 3, 3 days' }),
    ).toBeFocused()
    await expect(ganttRow(chart, 'Build')).toHaveAccessibleDescription(
      /After Design finishes/,
    )
    // Who can see has the ring on the lane.
    await expect(ganttLane(chart, 'Design')).toHaveAttribute('data-gantt-focus')
    await expect(
      chart.getByRole('columnheader', { name: 'Dates' }),
    ).toHaveCount(1)
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Edit dates: Design' })
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(ganttRow(chart, 'Design')).toBeFocused()
  })

  test('with only the table in view, nothing of the timeline is drawn @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'split=100')
    await expectNoAxeViolations(page)
    await expect(ganttPlot(chart)).toHaveCount(0)
    expect(
      await ganttView(chart).evaluate(
        (view) => view.scrollWidth - view.clientWidth,
      ),
    ).toBeLessThanOrEqual(0)
    await enter(page)
    await page.keyboard.press('End')
    await expect(ganttRow(chart, 'Docs')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(dividerOf(page)).toBeFocused()
  })

  test('focus in a table that closes stays on its row, and the timeline keeps its place @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'split=50')
    const view = ganttView(chart)
    const setSplit = (split: number) =>
      page.evaluate((next) => {
        ;(window as unknown as SplitWindow).ganttFixture.setSplit(next)
      }, split)
    await ganttRow(chart, 'Build')
      .getByRole('button', { name: 'Edit dates for Build' })
      .evaluate((button: HTMLElement) => {
        button.focus()
      })
    await setSplit(0)
    await expect(ganttRow(chart, 'Build')).toBeFocused()

    await setSplit(50)
    await view.evaluate((element) => {
      element.scrollLeft = 220
    })
    await setSplit(100)
    await expect(ganttPlot(chart)).toHaveCount(0)
    await setSplit(50)
    await expect(ganttPlot(chart)).toBeVisible()
    expect(await view.evaluate((element) => element.scrollLeft)).toBe(220)
    await expect(ganttRow(chart, 'Build')).toBeFocused()
  })

  test('the target is 24px wide, and the line under it is thin', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'split=40')
    const divider = dividerOf(page)
    expect(await width(divider)).toBe(24)
    // It takes no room of its own: the timeline starts where the table ends.
    const table = await chart.boundingBox()
    const timeline = await ganttView(chart)
      .locator('[data-part="timeline"]')
      .boundingBox()
    expect(
      Math.abs((table?.x ?? 0) + (table?.width ?? 0) - (timeline?.x ?? 0)),
    ).toBeLessThan(1)
  })

  test.describe('touch', () => {
    test.use({ hasTouch: true, isMobile: true })

    test('a finger moves it at once, on a target of 44px', async ({
      page,
      playgroundUrl,
    }) => {
      const chart = await open(page, playgroundUrl, 'split=40')
      const divider = dividerOf(page)
      expect(await width(divider)).toBe(44)
      const before = await width(chart)
      const box = await divider.boundingBox()
      if (!box) throw new Error('The divider has no box')
      const y = box.y + 150
      const x = box.x + 22
      const cdp = await page.context().newCDPSession(page)
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at = x) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: at, y }],
        })
      await touch('touchStart')
      for (let step = 1; step <= 5; step += 1) {
        await touch('touchMove', x + step * 10)
      }
      await expect
        .poll(async () => Math.abs((await width(chart)) - before - 50))
        .toBeLessThan(1)
      await touch('touchEnd')
      await expect(divider).not.toHaveAttribute('data-dragging')
      await expect.poll(async () => (await ends(page)).length).toBe(1)
    })
  })
})

test.describe('GhostGantt rows and bars @component:GhostGantt', () => {
  for (const [name, query] of [
    ['with a row window', 'count=2000'],
    ['with every row', 'count=150&whole'],
  ] as const) {
    test(`stay in line while the chart scrolls, ${name} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.goto(`${playgroundUrl}/gantt-long-chart.html?${query}`)
      const chart = page.getByRole('treegrid', { name: 'Long plan' })
      const view = ganttView(chart)
      await expect(chart.getByRole('row').nth(3)).toBeVisible()
      await watchRowGaps(view)
      expect((await readRowGaps(page)).now).toBeLessThan(0.5)
      const box = await view.boundingBox()
      if (!box) throw new Error('The chart has no box')

      // Every frame is measured while wheels turn over each side.
      await page.evaluate(() => {
        ;(window as unknown as { rowGaps: RowGaps }).rowGaps.start()
      })
      for (const side of [0.15, 0.85]) {
        await page.mouse.move(box.x + box.width * side, box.y + box.height / 2)
        for (const [x, y] of [
          [0, 700],
          [0, 1600],
          [160, 0],
          [0, -900],
          [-80, 300],
        ] as const) {
          await page.mouse.wheel(x, y)
        }
      }
      await expect
        .poll(() => view.evaluate((element) => element.scrollTop))
        .toBeGreaterThan(1000)
      const { now, worst, frames } = await readRowGaps(page)
      expect(frames).toBeGreaterThan(5)
      expect(worst).toBeLessThan(0.5)
      expect(now).toBeLessThan(0.5)
    })
  }

  test('a table wider than its side scrolls by itself, under its header @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'split=30&columns=three')
    const view = ganttView(chart)
    const kind = chart.getByRole('columnheader', { name: 'Kind' })
    const task = chart.getByRole('columnheader', { name: 'Task' })
    const left = async (element: Locator) =>
      (await element.boundingBox())?.x ?? 0
    const taskBefore = await left(task)
    const kindBefore = await left(kind)
    const box = await chart.boundingBox()
    if (!box) throw new Error('The table has no box')
    expect(kindBefore).toBeGreaterThan(box.x + box.width)

    await page.mouse.move(box.x + box.width / 2, box.y + 100)
    await page.mouse.wheel(4000, 0)
    await expect.poll(() => left(kind)).toBeLessThan(box.x + box.width)
    // Task and the timeline stay, and each cell is below its header.
    expect(await left(task)).toBe(taskBefore)
    expect(await view.evaluate((element) => element.scrollLeft)).toBe(0)
    const cell = ganttRow(chart, 'Design').locator('[data-column-id="kind"]')
    expect(Math.abs((await left(cell)) - (await left(kind)))).toBeLessThan(0.5)
    await watchRowGaps(view)
    expect((await readRowGaps(page)).now).toBeLessThan(0.5)
  })

  test.describe('touch', () => {
    test.use({ hasTouch: true, isMobile: true })

    test('a sideways swipe scrolls a wide table, and any other scrolls the page', async ({
      page,
      playgroundUrl,
    }) => {
      const chart = await open(page, playgroundUrl, 'split=30&columns=three')
      const box = await chart.boundingBox()
      if (!box) throw new Error('The table has no box')
      // Clear of the divider, whose target covers the edge of the table.
      const start = { x: box.x + box.width - 60, y: box.y + 150 }
      const cdp = await page.context().newCDPSession(page)
      /** Like a finger, which the browser takes over where it may scroll. */
      const swipe = async (x: number, y: number) => {
        const touch = (type: 'touchStart' | 'touchMove', step: number) =>
          cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: [
              { x: start.x + (x * step) / 10, y: start.y + (y * step) / 10 },
            ],
          })
        await touch('touchStart', 0)
        for (let step = 1; step <= 10; step += 1) await touch('touchMove', step)
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        })
      }
      const kind = chart.getByRole('columnheader', { name: 'Kind' })
      const before = (await kind.boundingBox())?.x ?? 0

      await swipe(-150, 0)
      await expect
        .poll(async () =>
          Math.abs(((await kind.boundingBox())?.x ?? 0) - before + 150),
        )
        .toBeLessThan(1)
      expect(
        await ganttView(chart).evaluate((element) => element.scrollLeft),
      ).toBe(0)

      expect(await page.evaluate(() => window.scrollY)).toBe(0)
      await swipe(0, -100)
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(50)
    })
  })
})

test.describe('examples of the Gantt parts @component:GhostGantt', () => {
  const SPLIT = 'gantt/split-view' satisfies GhostExampleId
  const LAYOUT = 'gantt/own-layout' satisfies GhostExampleId
  const BARS = 'gantt/own-bars' satisfies GhostExampleId
  const EDITOR = 'gantt/own-editor' satisfies GhostExampleId

  test('split-view: the control and the divider set one position, which the page saves @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    let preview = await waitForExamplePreview(page, playgroundUrl, SPLIT)
    const view = (name: string) =>
      preview.getByRole('button', { name, exact: true })
    await expectNoAxeViolations(page)
    await expect(view('Both')).toHaveAttribute('aria-pressed', 'true')
    const natural = await dividerOf(preview).getAttribute('aria-valuenow')

    await dividerOf(preview).focus()
    await page.keyboard.press('Home')
    await expect(view('Chart')).toHaveAttribute('aria-pressed', 'true')
    await view('Table').click()
    await expect(dividerOf(preview)).toHaveAttribute('aria-valuenow', '100')
    // Back to as wide as its columns, because nobody chose a width yet.
    await view('Both').click()
    await expect(dividerOf(preview)).toHaveAttribute(
      'aria-valuenow',
      natural ?? '',
    )

    await dividerOf(preview).focus()
    await page.keyboard.press('ArrowLeft')
    const saved = await dividerOf(preview).getAttribute('aria-valuenow')
    expect(Number(saved)).toBe(Number(natural) - 5)
    preview = await waitForExamplePreview(page, playgroundUrl, SPLIT)
    await expect(dividerOf(preview)).toHaveAttribute(
      'aria-valuenow',
      saved ?? '',
    )
  })

  test('own-layout: own parts reach the rows and the dates of the chart', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, LAYOUT)
    await expectNoAxeViolations(page)
    const chart = preview.getByRole('treegrid', { name: 'Gateway release' })
    await expect(chart).toHaveAccessibleDescription(
      'No releases from June 14 to June 16.',
    )
    await preview.getByRole('button', { name: 'Go to Launch' }).click()
    await expect(ganttRow(chart, 'Launch')).toBeFocused()

    // June 14 to 16 of 24 days.
    const plot = await ganttPlot(chart).boundingBox()
    const freeze = await preview.locator('.release__freeze').boundingBox()
    if (!plot || !freeze) throw new Error('The timeline is not drawn')
    const day = plot.width / 24
    expect(Math.abs(freeze.x - plot.x - 13 * day)).toBeLessThan(1)
    expect(Math.abs(freeze.width - 3 * day)).toBeLessThan(1)
    expect(Math.abs(freeze.height - plot.height)).toBeLessThan(1)
  })

  test('own-bars: drawings in place of the bars are beside their rows', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, BARS)
    await expectNoAxeViolations(page)
    const chart = preview.getByRole('treegrid', { name: 'Rollout by region' })
    await expect(dividerOf(preview)).toHaveCount(0)
    const rows = chart.locator('[data-part="row"]')
    const drawn = preview.locator('.rollout__row')
    await expect(drawn).toHaveCount(3)
    for (let index = 0; index < 3; index += 1) {
      const row = await rows.nth(index).boundingBox()
      const own = await drawn.nth(index).boundingBox()
      expect(Math.abs((row?.y ?? 0) - (own?.y ?? 1e6))).toBeLessThan(0.5)
      expect(row?.height).toBe(own?.height)
    }
    // Up to 25% from June 3 on, four days long.
    const plot = await ganttPlot(chart).boundingBox()
    const step = await drawn.first().getByText('25%').boundingBox()
    if (!plot || !step) throw new Error('The timeline is not drawn')
    const day = plot.width / 18
    expect(Math.abs(step.x - plot.x - 2 * day)).toBeLessThan(1)
    expect(Math.abs(step.width - 4 * day)).toBeLessThan(1)
  })

  test("own-editor: Enter opens the page's own dialog, which shows a refusal and gives the focus back @cross-browser", async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, EDITOR)
    const chart = preview.getByRole('treegrid', { name: 'Bathroom renovation' })
    const tiling = ganttRow(chart, 'Tiling')
    const dialog = page.getByRole('dialog', { name: 'Plan Tiling' })
    const days = dialog.getByLabel('Days of work')

    await tiling.focus()
    await page.keyboard.press('Enter')
    await expect(dialog.getByLabel('Start')).toBeFocused()
    await expect(dialog.getByLabel('Start')).toHaveValue('2027-06-09')
    await expect(days).toHaveValue('7')
    await expect(page.locator('[data-ghost-gantt-editor]')).toHaveCount(0)

    await days.fill('14')
    await page.keyboard.press('Enter')
    await expect(dialog.getByRole('alert')).toHaveText(
      'The work has to end before the inspection on June 21.',
    )
    await days.fill('10')
    await page.keyboard.press('Enter')
    await expect(dialog).toHaveCount(0)
    await expect(tiling).toBeFocused()
    await expect(tiling).toHaveAccessibleName(
      'Tiling June 9 to June 18, 10 days',
    )

    await page.keyboard.press('F2')
    await expect(days).toHaveValue('10')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(tiling).toBeFocused()
  })

  test('own-editor: the page and its dialog pass axe', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, EDITOR)
    await expectNoAxeViolations(page)
    await ganttRow(preview, 'Tiling').focus()
    await page.keyboard.press('Enter')
    await page.getByLabel('Days of work').fill('14')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('alert')).toBeVisible()
    await expectNoAxeViolations(page, { include: '[role="dialog"]' })
  })
})
