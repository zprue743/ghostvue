import type { Locator, Page } from '@playwright/test'

import type { GanttTimeScale } from '../../packages/vue/src/ghost-gantt'
import { expectNoAxeViolations } from '../support/axe'
import {
  type GhostExampleHost,
  waitForExamplePreview,
} from '../support/examples'
import { ganttBar, ganttRoot, ganttSettled, ganttView } from '../support/gantt'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostGantt time scales (docs/components/gantt-spec.md#gantt-additions-scale)
 * on the gantt/time-scale example: a year, in which a day is 28, 12, 4 or 2
 * pixels wide.
 */

const SCALES: readonly { scale: GanttTimeScale; name: string }[] = [
  { scale: 'day', name: 'Days' },
  { scale: 'week', name: 'Weeks' },
  { scale: 'month', name: 'Months' },
  { scale: 'quarter', name: 'Quarters' },
]
/* Every scale is entered from another one, and every step size is taken. */
const TOUR: readonly GanttTimeScale[] = [
  'day',
  'quarter',
  'week',
  'day',
  'month',
  'week',
  'quarter',
  'month',
]

async function openRoadmap(
  page: Page,
  playgroundUrl: string,
  dir: 'ltr' | 'rtl' = 'ltr',
  host: GhostExampleHost = {},
) {
  // The scroll and the drag tests read positions between two actions.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'gantt/time-scale',
    host,
  )
  await page.evaluate((value) => {
    document.documentElement.dir = value
  }, dir)
  const chart = preview.getByRole('treegrid', { name: 'Roadmap 2027' })
  await expect(chart).toBeVisible()
  return { preview, chart }
}

const row = (chart: Locator, title: string) =>
  chart.getByRole('row', { name: new RegExp(`^${title}`) })

/*
 * Switches without the mouse or focus, so the chart's focus stays put. The chart
 * glides to its new width, and the old labels fade out.
 */
async function setScale(preview: Locator, chart: Locator, to: GanttTimeScale) {
  const name = SCALES.find(({ scale }) => scale === to)?.name ?? ''
  await preview
    .getByRole('button', { name })
    .evaluate((element: HTMLElement) => {
      element.click()
    })
  await expect(ganttRoot(chart)).toHaveAttribute('data-time-scale', to)
  await ganttSettled(chart)
}

/* The bar's start goes just past the table, so a press lands on it. */
async function scrollToBar(chart: Locator, title: string): Promise<Locator> {
  const bar = ganttBar(chart, title)
  await bar.evaluate((element: HTMLElement) => {
    const view = element.closest('[data-part="view"]')
    const table = view?.querySelector('[role="treegrid"]')
    if (!view || !table) throw new Error('The chart is not drawn')
    const to = table.getBoundingClientRect()
    const from = element.getBoundingClientRect()
    view.scrollLeft +=
      getComputedStyle(view).direction === 'rtl'
        ? from.right - to.left + 100
        : from.left - to.right - 100
  })
  return bar
}

/* A point in the bar's body, clear of its start edge. */
async function pointIn(bar: Locator): Promise<{ x: number; y: number }> {
  const box = await bar.boundingBox()
  if (!box) throw new Error('The bar is not drawn')
  return { x: box.x + 40, y: box.y + box.height / 2 }
}

/** What is where: positions are measured from the inline start of the chart. */
function readPlace(chart: Locator, title: string) {
  return ganttView(chart).evaluate((view: HTMLElement, name) => {
    const rtl = getComputedStyle(view).direction === 'rtl'
    const box = view.getBoundingClientRect()
    const from = (rect: DOMRect) =>
      rtl ? box.right - rect.right : rect.left - box.left
    const plot = view
      .querySelector('[data-part="plot"]')
      ?.getBoundingClientRect()
    const table = view
      .querySelector('[role="treegrid"]')
      ?.getBoundingClientRect()
    const index = [...view.querySelectorAll('[data-part="row"]')].findIndex(
      (entry) =>
        entry.querySelector('[role="rowheader"]')?.textContent.includes(name),
    )
    const lane = view.querySelectorAll('[data-part="lane"]')[index]
    const bar = lane
      ?.querySelector('[data-part="bar"], [data-part="milestone"]')
      ?.getBoundingClientRect()
    if (!plot || !table || !bar) throw new Error('The chart is not drawn')
    const dayWidth = plot.width / 365
    const visibleFrom = Math.max(from(table) + table.width, from(plot))
    const visibleTo = Math.min(box.width, from(plot) + plot.width)
    const scrolled = Math.abs(view.scrollLeft)
    return {
      dayWidth,
      bar: from(bar),
      middleDay: ((visibleFrom + visibleTo) / 2 - from(plot)) / dayWidth,
      atLimit:
        scrolled < 1 || scrolled > view.scrollWidth - view.clientWidth - 1,
      visibleFrom,
      visibleTo,
    }
  }, title)
}

for (const dir of ['ltr', 'rtl'] as const) {
  test.describe(`GhostGantt time scale, ${dir} @component:GhostGantt`, () => {
    test("keeps the focused task's bar in place through every scale", async ({
      page,
      playgroundUrl,
    }) => {
      const { preview, chart } = await openRoadmap(page, playgroundUrl, dir)
      const beta = row(chart, 'Beta')
      await beta.focus()
      let place = await readPlace(chart, 'Beta')
      let kept = 0
      for (const scale of TOUR) {
        const before = place
        await setScale(preview, chart, scale)
        place = await readPlace(chart, 'Beta')
        await expect(beta).toBeFocused()
        const inView =
          before.bar >= before.visibleFrom - 1 && before.bar <= before.visibleTo
        if (!inView || place.atLimit) continue
        expect(Math.abs(place.bar - before.bar), scale).toBeLessThan(2)
        kept += 1
      }
      expect(kept).toBeGreaterThan(3)
      await expect(preview.locator('[data-part="status"]')).toHaveText('')
    })

    test('bars do not slide to their new place when the scale changes', async ({
      page,
      playgroundUrl,
    }) => {
      const { preview, chart } = await openRoadmap(page, playgroundUrl, dir)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      // Slow enough that a bar that slides is still far from its place.
      await page.addStyleTag({
        content:
          '[data-part="bar"], [data-part="milestone"] { transition-duration: 20s !important; }',
      })
      await expect(ganttBar(chart, 'Beta')).toHaveCSS(
        'transition-duration',
        '20s',
      )
      await row(chart, 'Beta').focus()
      let place = await readPlace(chart, 'Beta')
      let kept = 0
      for (const scale of TOUR) {
        const before = place
        await setScale(preview, chart, scale)
        place = await readPlace(chart, 'Beta')
        const inView =
          before.bar >= before.visibleFrom - 1 && before.bar <= before.visibleTo
        if (!inView || place.atLimit) continue
        expect(Math.abs(place.bar - before.bar), scale).toBeLessThan(2)
        kept += 1
      }
      expect(kept).toBeGreaterThan(3)
    })

    test('keeps the date in the middle when no focused bar is in view', async ({
      page,
      playgroundUrl,
    }) => {
      const { preview, chart } = await openRoadmap(page, playgroundUrl, dir)
      await setScale(preview, chart, 'day')
      const sign = dir === 'rtl' ? -1 : 1
      await ganttView(chart).evaluate((view, left) => {
        view.scrollLeft = left
      }, sign * 5000)
      let place = await readPlace(chart, 'Beta')
      let kept = 0
      for (const scale of ['week', 'day', 'month', 'week'] as const) {
        const before = place
        await setScale(preview, chart, scale)
        place = await readPlace(chart, 'Beta')
        if (place.atLimit) continue
        const drift = Math.abs(place.middleDay - before.middleDay)
        expect(drift * place.dayWidth, scale).toBeLessThan(3)
        kept += 1
      }
      expect(kept).toBeGreaterThan(1)
    })

    test('header labels, unit lines and bars agree at every scale', async ({
      page,
      playgroundUrl,
    }) => {
      const { preview, chart } = await openRoadmap(page, playgroundUrl, dir)
      for (const { scale } of SCALES) {
        await setScale(preview, chart, scale)
        const drift = await ganttView(chart).evaluate((view: HTMLElement) => {
          const rtl = getComputedStyle(view).direction === 'rtl'
          const edge = (element: Element | undefined) => {
            const rect = element?.getBoundingClientRect()
            return rect ? (rtl ? rect.right : rect.left) : NaN
          }
          const offsetOf = (element: Element) =>
            element instanceof HTMLElement
              ? element.style.getPropertyValue('--ghost-gantt-offset')
              : ''
          const labels = [...view.querySelectorAll('[data-gantt-day]')]
          const lines = [...view.querySelectorAll('[data-part="unit-line"]')]
          const plot = view.querySelector('[data-part="plot"]') ?? undefined
          const origin = edge(plot)
          const width = (plot?.getBoundingClientRect().width ?? 0) / 365
          const at = (element: Element) =>
            origin + (rtl ? -1 : 1) * Number(offsetOf(element)) * width
          return {
            lines: lines.length,
            labels: labels.length,
            worst: Math.max(
              ...[
                ...labels,
                ...lines,
                ...view.querySelectorAll('[data-part="bar"]'),
              ].map((element) => Math.abs(edge(element) - at(element))),
            ),
          }
        })
        expect(drift.worst, scale).toBeLessThan(1.1)
        expect(drift.lines, scale).toBe(scale === 'day' ? 0 : drift.labels)
      }
    })
  })
}

test.describe('GhostGantt dragging and time scales @component:GhostGantt', () => {
  async function pressBar(page: Page, chart: Locator, title: string) {
    await row(chart, title).focus()
    const bar = await scrollToBar(chart, title)
    const point = await pointIn(bar)
    await page.mouse.move(point.x, point.y)
    await page.mouse.down()
    await page.mouse.move(point.x + 60, point.y, { steps: 6 })
    return bar
  }

  for (const scale of ['month', 'quarter'] as const) {
    test(`a press never moves a bar in the ${scale} scale, and Enter opens Edit dates`, async ({
      page,
      playgroundUrl,
    }) => {
      const { preview, chart } = await openRoadmap(page, playgroundUrl)
      await setScale(preview, chart, scale)
      const bar = await pressBar(page, chart, 'Beta')
      await expect(bar).not.toHaveAttribute('data-state', 'previewing')
      await page.mouse.up()
      await expect(row(chart, 'Beta')).toContainText('May 3 to August 27')
      await expect(
        ganttView(chart).locator('[data-part$="-edge"]'),
      ).toHaveCount(0)
      await row(chart, 'Beta').focus()
      await page.keyboard.press('Enter')
      await expect(
        page.getByRole('dialog', { name: 'Edit dates: Beta' }),
      ).toBeVisible()
    })
  }

  for (const [from, to] of [
    ['day', 'week'],
    ['week', 'month'],
  ] as const) {
    test(`changing from ${from} to ${to} during a drag requests nothing`, async ({
      page,
      playgroundUrl,
    }) => {
      const { preview, chart } = await openRoadmap(page, playgroundUrl)
      await setScale(preview, chart, from)
      const bar = await pressBar(page, chart, 'Beta')
      await expect(bar).toHaveAttribute('data-state', 'previewing')
      await setScale(preview, chart, to)
      await expect(bar).not.toHaveAttribute('data-state', 'previewing')
      await page.mouse.move(500, 300)
      await page.mouse.up()
      await expect(row(chart, 'Beta')).toContainText('May 3 to August 27')
      await expect(preview.locator('[data-part="status"]')).toHaveText('')
      await expect(row(chart, 'Beta')).toBeFocused()
    })
  }

  test('a drag in the week scale snaps to days', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, chart } = await openRoadmap(page, playgroundUrl)
    await setScale(preview, chart, 'week')
    await pressBar(page, chart, 'Beta')
    await page.mouse.up()
    // 60 pixels are five days of 12.
    await expect(row(chart, 'Beta')).toContainText('May 8 to September 1')
  })

  test.describe('touch', () => {
    test.use({ hasTouch: true })

    // One test for each scale: a swipe leaves the chart scrolling for a while.
    for (const { scale, dates } of [
      { scale: 'week', dates: 'May 8 to September 1' },
      { scale: 'month', dates: 'May 3 to August 27' },
      { scale: 'quarter', dates: 'May 3 to August 27' },
    ] as const) {
      test(`holding a bar and moving it in the ${scale} scale leaves ${dates}`, async ({
        page,
        playgroundUrl,
      }) => {
        const { preview, chart } = await openRoadmap(page, playgroundUrl)
        await setScale(preview, chart, scale)
        const { x, y } = await pointIn(await scrollToBar(chart, 'Beta'))
        const cdp = await page.context().newCDPSession(page)
        const touch = (type: 'touchStart' | 'touchMove', left: number) =>
          cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: [{ x: left, y }],
          })
        await touch('touchStart', x)
        // Longer than the half second that starts a touch drag.
        await page.waitForTimeout(650)
        await touch('touchMove', x + 30)
        await touch('touchMove', x + 60)
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        })
        await expect(row(chart, 'Beta')).toContainText(dates)
      })
    }
  })

  test('axe passes in each scale', async ({ page, playgroundUrl }) => {
    const { preview, chart } = await openRoadmap(page, playgroundUrl)
    for (const { scale } of SCALES) {
      await setScale(preview, chart, scale)
      await expectNoAxeViolations(page, { include: '[data-ghost-gantt]' })
    }
  })
})

test.describe(
  'GhostGantt time scale visual references',
  {
    tag: '@visual',
  },
  () => {
    test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

    // The example's own references show the month scale in light and dark.
    for (const { name, scale, dir, mode, forcedColors } of [
      { name: 'week', scale: 'week', dir: 'ltr', mode: 'light' },
      { name: 'week-rtl', scale: 'week', dir: 'rtl', mode: 'light' },
      { name: 'quarter-dark', scale: 'quarter', dir: 'ltr', mode: 'dark' },
      {
        name: 'quarter-forced-colors',
        scale: 'quarter',
        dir: 'ltr',
        mode: 'light',
        forcedColors: 'active',
      },
    ] as const) {
      test(`${name} matches its snapshot`, async ({ page, playgroundUrl }) => {
        if (forcedColors) await page.emulateMedia({ forcedColors })
        const { preview, chart } = await openRoadmap(page, playgroundUrl, dir, {
          mode,
        })
        await setScale(preview, chart, scale)
        await scrollToBar(chart, 'Prototype')
        await page.evaluate(() => document.fonts.ready)
        await expect(preview.locator('[data-ghost-gantt]')).toHaveScreenshot(
          `gantt-time-scale-${name}.png`,
        )
      })
    }
  },
)
