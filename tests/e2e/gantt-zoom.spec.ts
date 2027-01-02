import type { Locator, Page } from '@playwright/test'

import type {
  CalendarDate,
  GanttExposed,
  GanttTask,
  GanttTimeScale,
} from '../../packages/vue/src'
import { waitForExamplePreview } from '../support/examples'
import { ganttPlot, ganttSettled, ganttView } from '../support/gantt'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The zoom of GhostGantt (docs/components/gantt-spec.md#gantt-0-12-day-width) on a
 * chart of ten years, apps/playground/src/GanttZoomFixture.vue.
 */

/** What the fixture page offers. */
interface GanttZoomPage {
  chart: { value: GanttExposed | null }
  scale: { value: GanttTimeScale }
  model: { value: number | undefined }
  range: { value: { start: CalendarDate; finish: CalendarDate } }
  tasks: { value: readonly GanttTask[] }
  /** Every `update:zoom`, and the frame it came in. */
  changes: { zoom: number; frame: number }[]
}

declare global {
  interface Window {
    ganttZoom: GanttZoomPage
  }
}

/** Days from 2025 to 2034. */
const DAYS = 3652

async function open(
  page: Page,
  playgroundUrl: string,
  query = '',
): Promise<Locator> {
  await page.goto(`${playgroundUrl}/gantt-zoom.html?${query}`)
  const chart = page.getByRole('treegrid', { name: 'Ten years' })
  await expect(chart).toBeVisible()
  await expect(chart.getByRole('row').nth(1)).toBeVisible()
  await nextFrames(page)
  return chart
}

const nextFrames = (page: Page, count = 2) =>
  page.evaluate(async (count) => {
    for (let i = 0; i < count; i += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
  }, count)

const readDayWidth = async (chart: Locator, days = DAYS) =>
  ((await ganttPlot(chart).boundingBox())?.width ?? NaN) / days

/**
 * Scrolls the days to a share of their range. Returns the `clientX` at a share of
 * what the table leaves free.
 */
async function scrollDays(
  chart: Locator,
  scroll: number,
  share: number,
): Promise<number> {
  const x = await ganttView(chart).evaluate(
    (view, { scroll, share }) => {
      const rtl = getComputedStyle(view).direction === 'rtl'
      const room = view.scrollWidth - view.clientWidth
      view.scrollLeft = (rtl ? -1 : 1) * Math.round(room * scroll)
      const box = view.getBoundingClientRect()
      const table = view.querySelector('[role="treegrid"]')
      const inset = table?.getBoundingClientRect().width ?? NaN
      // In whole pixels like the chart, because Safari has borders of half a pixel.
      const free = view.clientWidth - inset
      const left = box.left + view.clientLeft
      return rtl ? left + free * (1 - share) : left + inset + free * share
    },
    { scroll, share },
  )
  await nextFrames(chart.page())
  return x
}

/**
 * Notes in every frame how far the date that is at `x` now gets from there. The
 * result ends it.
 */
async function watchDate(chart: Locator, x: number) {
  const watching = await ganttPlot(chart).evaluateHandle(
    (plot, { x, days }) => {
      const rtl = getComputedStyle(plot).direction === 'rtl'
      const read = () => {
        const { left, right, width } = plot.getBoundingClientRect()
        return {
          start: rtl ? right : left,
          day: (rtl ? -1 : 1) * (width / days),
        }
      }
      const first = read()
      const position = (x - first.start) / first.day
      const state = { position, max: 0, frames: 0, stopped: false }
      const look = () => {
        if (state.stopped) return
        const { start, day } = read()
        state.max = Math.max(state.max, Math.abs(start + position * day - x))
        state.frames += 1
        requestAnimationFrame(look)
      }
      look()
      return state
    },
    { x, days: DAYS },
  )
  return () =>
    watching.evaluate((state) => {
      state.stopped = true
      return state
    })
}

async function wheel(page: Page, steps: number, deltaY: number) {
  await page.keyboard.down('Control')
  for (let i = 0; i < steps; i += 1) {
    await page.mouse.wheel(0, deltaY)
    await nextFrames(page)
  }
  await page.keyboard.up('Control')
}

/** Zooms with the method of the chart and waits for the end. */
async function zoomWith(
  chart: Locator,
  method: 'zoomIn' | 'zoomOut' | 'zoomToFit',
) {
  await chart.page().evaluate((method) => {
    window.ganttZoom.chart.value?.[method]()
  }, method)
  await ganttSettled(chart)
}

async function setModel(chart: Locator, zoom: number | undefined) {
  await chart.page().evaluate((zoom) => {
    window.ganttZoom.model.value = zoom
  }, zoom)
  await nextFrames(chart.page())
  await ganttSettled(chart)
}

for (const dir of ['ltr', 'rtl']) {
  test.describe(`GhostGantt zoom, ${dir} @component:GhostGantt`, () => {
    for (const [place, scroll] of [
      ['the start', 0],
      ['the middle', 0.5],
      ['the end', 1],
    ] as const) {
      test(`keeps the date under the pointer with the wheel at ${place} @cross-browser`, async ({
        page,
        playgroundUrl,
      }) => {
        const chart = await open(page, playgroundUrl, `dir=${dir}`)
        const before = await readDayWidth(chart)
        // A mouse is at whole pixels.
        const x = Math.round(await scrollDays(chart, scroll, 0.3))
        const stop = await watchDate(chart, x)
        await page.mouse.move(x, 200)
        await wheel(page, 6, -17)
        expect(await readDayWidth(chart)).toBeGreaterThan(before * 2)
        // Not back to the first width, where an end of the range could come in.
        await wheel(page, 5, 17)
        await ganttSettled(chart)
        const { max, frames } = await stop()
        expect(frames).toBeGreaterThan(10)
        expect(max).toBeLessThanOrEqual(1)
      })
    }

    test('keeps the date in the middle with the keys @cross-browser', async ({
      page,
      playgroundUrl,
    }) => {
      const chart = await open(page, playgroundUrl, `dir=${dir}&zoom=36`)
      for (const scroll of [0, 0.5, 1]) {
        // WebKit scrolls a moment after a focus.
        await chart.getByRole('row').nth(1).focus()
        await nextFrames(page, 4)
        const x = await scrollDays(chart, scroll, 0.5)
        const stop = await watchDate(chart, x)
        for (const key of ['Alt+Equal', 'Alt+Equal', 'Alt+Minus']) {
          await page.keyboard.press(key)
          // Together with the glide before it.
          await nextFrames(page, 8)
        }
        await ganttSettled(chart)
        expect(await readDayWidth(chart)).toBeCloseTo(54, 2)
        expect((await stop()).max).toBeLessThanOrEqual(1)
        await zoomWith(chart, 'zoomOut')
      }
    })

    test('bars, links, days off and today agree with the days at every width @cross-browser', async ({
      page,
      playgroundUrl,
    }) => {
      const chart = await open(page, playgroundUrl, `dir=${dir}&model=120`)
      for (const zoom of [120, 31.7, 13.3, 6, 2.9, 0.7, 0.2]) {
        await setModel(chart, zoom)
        await scrollDays(chart, 0.5, 0.5)
        const found = await ganttView(chart).evaluate((view, days) => {
          const rtl = getComputedStyle(view).direction === 'rtl'
          const plot = view.querySelector('[data-part="plot"]')
          if (!plot) throw new Error('The chart is not drawn')
          const edge = plot.getBoundingClientRect()
          const day = edge.width / days
          const worst: Record<string, number> = {}
          const check = (
            name: string,
            element: Element,
            from: number,
            to: number,
          ) => {
            const box = element.getBoundingClientRect()
            const start = rtl ? edge.right - box.right : box.left - edge.left
            const end = rtl ? edge.right - box.left : box.right - edge.left
            worst[name] = Math.max(
              worst[name] ?? 0,
              Math.abs(start - from * day),
              Number.isNaN(to) ? 0 : Math.abs(end - to * day),
            )
          }
          const read = (element: Element, name: string) =>
            Number(
              (element as HTMLElement).style.getPropertyValue(
                `--ghost-gantt-${name}`,
              ),
            )
          for (const [selector, name] of [
            ['[data-part="bar"]', 'bar'],
            ['[data-part="baseline"]:not([data-kind="milestone"])', 'baseline'],
            ['[data-part="non-working"]', 'day off'],
            ['[data-gantt-month]', 'top label'],
            ['[data-gantt-day]', 'bottom label'],
          ] as const) {
            for (const element of view.querySelectorAll(selector)) {
              const from = read(element, 'offset')
              const length = read(element, 'days')
              // A short bar keeps a width that can be seen.
              const isShort = length * day < 5
              check(name, element, from, isShort ? NaN : from + length)
            }
          }
          for (const line of view.querySelectorAll('[data-part="unit-line"]')) {
            check('line', line, read(line, 'offset'), NaN)
          }
          // These are around the middle of their day. A milestone is a square that
          // goes on with its text.
          for (const [selector, name, size] of [
            ['[data-part="milestone"]', 'milestone', 'height'],
            ['[data-part="today"]', 'today', 'width'],
          ] as const) {
            for (const element of view.querySelectorAll(selector)) {
              const half = element.getBoundingClientRect()[size] / 2
              const middle = read(element, 'offset') + 0.5
              check(name, element, middle - half / day, NaN)
            }
          }
          return worst
        }, DAYS)
        for (const [name, distance] of Object.entries(found)) {
          expect(distance, `${name} at ${String(zoom)}`).toBeLessThan(1)
        }
        expect(Object.keys(found)).toEqual(
          expect.arrayContaining(['bar', 'baseline', 'line', 'today']),
        )
        expect('day off' in found).toBe(zoom >= 6)
      }
    })

    test('links go on between the same dates', async ({
      page,
      playgroundUrl,
    }) => {
      const chart = await open(page, playgroundUrl, `dir=${dir}&model=36`)
      const link = ganttView(chart).locator('[data-part="connector"]').nth(1)
      const bars = ganttView(chart).locator('[data-part="bar"]')
      for (const zoom of [36, 4, 0.5]) {
        await setModel(chart, zoom)
        const ends = await Promise.all(
          [link, bars.nth(1), bars.nth(2)].map((part) => part.boundingBox()),
        )
        const [line, first, second] = ends.map((box) => ({
          start: box ? (dir === 'rtl' ? -box.x - box.width : box.x) : NaN,
          end: box ? (dir === 'rtl' ? -box.x : box.x + box.width) : NaN,
        }))
        // It leaves the finish of one bar, and enters the next from above.
        const at = `at ${String(zoom)}`
        expect(
          Math.abs((line?.start ?? NaN) - (first?.end ?? NaN)),
          at,
        ).toBeLessThan(2)
        expect(line?.end, at).toBeGreaterThan(second?.start ?? NaN)
        expect(
          Math.abs((line?.end ?? NaN) - (second?.start ?? NaN)),
          at,
        ).toBeLessThan(16)
      }
    })
  })
}

test.describe('GhostGantt zoom @component:GhostGantt', () => {
  test('draws only what is near the view of ten years', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'count=1000&model=36')
    const header = ganttView(chart).locator('[data-part="header"]')
    // 650 pixels beside the table and as much on each side, up to half screens.
    for (const [zoom, unit, most] of [
      [36, 'day', 75],
      [24, 'day', 111],
      [10, 'week', 39],
      [3, 'month', 32],
      [1, 'quarter', 32],
      [0.2, 'year', 10],
    ] as const) {
      await setModel(chart, zoom)
      await scrollDays(chart, 0.5, 0.5)
      const drawn = await ganttView(chart).evaluate((view) => {
        const count = (selector: string) =>
          view.querySelectorAll(selector).length
        return {
          unit: view.querySelector<HTMLElement>('[data-part="timeline"]')
            ?.dataset['ganttUnit'],
          days: count('[data-gantt-day]'),
          lines: count('[data-part="unit-line"]'),
          daysOff: count('[data-part="non-working"]'),
          bars: count('[data-part="bar"], [data-part="milestone"]'),
        }
      })
      expect(drawn.unit).toBe(unit)
      expect(drawn.days, `cells at ${String(zoom)}`).toBeLessThanOrEqual(most)
      expect(drawn.lines).toBe(drawn.days)
      expect(drawn.daysOff).toBeLessThanOrEqual(most)
      // The rows in view and a few more. Each has one, which can be out of view.
      expect(drawn.bars).toBeGreaterThan(5)
      expect(drawn.bars).toBeLessThan(40)

      // There is always a cell at both ends of the view.
      const box = await ganttView(chart).boundingBox()
      const table = await chart.boundingBox()
      const ends = await header
        .locator('[data-gantt-day]')
        .evaluateAll((cells) => {
          const boxes = cells.map((cell) => cell.getBoundingClientRect())
          return {
            left: Math.min(...boxes.map(({ left }) => left)),
            right: Math.max(...boxes.map(({ right }) => right)),
          }
        })
      if (zoom === 0.2) continue
      expect(ends.left).toBeLessThan((table?.x ?? NaN) + (table?.width ?? NaN))
      expect(ends.right).toBeGreaterThan((box?.x ?? NaN) + (box?.width ?? NaN))
    }
  })

  test('shows a label whole or not at all @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'model=36')
    for (const zoom of [120, 24, 7, 3, 1.5, 0.4, 0.2]) {
      await setModel(chart, zoom)
      const x = await scrollDays(chart, 0.47, 0)
      const labels = await ganttView(chart)
        .locator('[data-gantt-label]')
        .evaluateAll(
          (labels, x) =>
            labels.flatMap((label) => {
              const cell = label.parentElement?.getBoundingClientRect()
              const box = label.getBoundingClientRect()
              if (!cell || cell.right < x + 1 || cell.left > x + 600) return []
              const isOut = box.top >= cell.bottom - 1
              const isWhole =
                box.bottom <= cell.bottom + 1 &&
                box.left >= cell.left - 1 &&
                box.right <= cell.right + 1
              // The top row goes on beside the table until its cell ends.
              const isTop = label.matches('[data-gantt-month] > *')
              const isBeside =
                !isTop || box.left >= x - 1 || box.right > cell.right - 12
              return [{ text: label.textContent, isOut, isWhole, isBeside }]
            }),
          x,
        )
      expect(labels.some(({ isOut }) => !isOut)).toBe(true)
      for (const { text, isOut, isWhole, isBeside } of labels) {
        const at = `${text} at ${String(zoom)}`
        expect(isOut || isWhole, at).toBe(true)
        expect(isOut || isBeside, at).toBe(true)
      }
    }
  })

  test('has the width from CSS until a zoom, and again with another time scale @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const setScale = async (chart: Locator, scale: GanttTimeScale) => {
      await page.evaluate((scale) => {
        window.ganttZoom.scale.value = scale
      }, scale)
      await nextFrames(page)
      await ganttSettled(chart)
    }
    const timeline = page.locator('[data-part="timeline"]')
    const plot = page.locator('[data-part="plot"]')

    // The variable wins over the time scale.
    let chart = await open(page, playgroundUrl, 'width=1.25rem')
    expect(await readDayWidth(chart)).toBeCloseTo(20, 2)
    await setScale(chart, 'quarter')
    expect(await readDayWidth(chart)).toBeCloseTo(20, 2)
    await expect(timeline).toHaveAttribute('data-gantt-unit', 'quarter')
    await zoomWith(chart, 'zoomIn')
    expect(await readDayWidth(chart)).toBeCloseTo(30, 2)
    await expect(timeline).toHaveAttribute('data-gantt-unit', 'day')
    await setScale(chart, 'week')
    expect(await readDayWidth(chart)).toBeCloseTo(20, 2)
    await expect(timeline).toHaveAttribute('data-gantt-unit', 'week')
    await expect(plot).not.toHaveAttribute('style', /inline-size/)

    // Each time scale has its own width without it.
    chart = await open(page, playgroundUrl)
    for (const zooms of [false, true]) {
      for (const [scale, width] of [
        ['week', 12],
        ['month', 4],
        ['quarter', 2],
        ['day', 32],
      ] as const) {
        await setScale(chart, scale)
        expect(await readDayWidth(chart), scale).toBeCloseTo(width, 2)
        await expect(timeline).toHaveAttribute('data-gantt-unit', scale)
        await expect(plot).not.toHaveAttribute('style', /inline-size/)
        if (zooms) {
          await zoomWith(chart, 'zoomOut')
          expect(await readDayWidth(chart)).toBeCloseTo(width / 1.5, 2)
        }
      }
    }
  })

  test('glides to the width of another time scale around the middle', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'scale=month')
    const x = await scrollDays(chart, 0.5, 0.5)
    const stop = await watchDate(chart, x)
    await page.evaluate(() => {
      window.ganttZoom.scale.value = 'day'
    })
    await nextFrames(page, 6)
    const halfway = await readDayWidth(chart)
    expect(halfway).toBeGreaterThan(4)
    expect(halfway).toBeLessThan(32)
    await ganttSettled(chart)
    expect(await readDayWidth(chart)).toBeCloseTo(32, 2)
    const { max, frames } = await stop()
    expect(frames).toBeGreaterThan(10)
    expect(max).toBeLessThanOrEqual(1)
  })

  test('keeps the date in place on a page with smooth scrolling @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'scale=month')
    const x = await scrollDays(chart, 0.5, 0.5)
    await ganttView(chart).evaluate((view) => {
      view.style.scrollBehavior = 'smooth'
    })
    const stop = await watchDate(chart, x)
    await page.evaluate(() => {
      window.ganttZoom.scale.value = 'day'
    })
    await nextFrames(page)
    await ganttSettled(chart)
    expect(await readDayWidth(chart)).toBeCloseTo(32, 2)
    await zoomWith(chart, 'zoomOut')
    await page.mouse.move(Math.round(x), 200)
    await wheel(page, 4, -17)
    await ganttSettled(chart)
    expect((await stop()).max).toBeLessThanOrEqual(1)
  })

  test('leaves the wheel and the keys alone with `zoomable` off', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'off')
    const before = await readDayWidth(chart)
    const isPrevented = await ganttView(chart).evaluate((view) => {
      const init = { ctrlKey: true, deltaY: -10, cancelable: true }
      const event = new WheelEvent('wheel', init)
      view.dispatchEvent(event)
      return event.defaultPrevented
    })
    expect(isPrevented).toBe(false)
    await chart.getByRole('row').nth(1).focus()
    for (const key of ['Alt+Equal', 'Alt+Minus', 'Alt+Digit0']) {
      await page.keyboard.press(key)
    }
    await ganttSettled(chart)
    expect(await readDayWidth(chart)).toBe(before)
    // The application still can.
    await zoomWith(chart, 'zoomIn')
    expect(await readDayWidth(chart)).toBeCloseTo(before * 1.5, 2)
  })

  test('tells the application the end of a glide once, and a wheel once in a frame @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'model=36')
    await chart.getByRole('row').nth(1).focus()
    await page.keyboard.press('Alt+Equal')
    const atStart = await page.evaluate(() =>
      window.ganttZoom.changes.map(({ zoom }) => zoom),
    )
    expect(atStart).toEqual([54])
    await ganttSettled(chart)
    expect(await readDayWidth(chart)).toBeCloseTo(54, 2)
    // Nothing more at the end, and nothing for its own value.
    await setModel(chart, 20)
    expect(await readDayWidth(chart)).toBeCloseTo(20, 2)
    expect(await page.evaluate(() => window.ganttZoom.changes.length)).toBe(1)

    const changes = await ganttView(chart).evaluate(async (view) => {
      window.ganttZoom.changes.length = 0
      for (let i = 0; i < 5; i += 1) {
        for (let j = 0; j < 4; j += 1) {
          const init = { ctrlKey: true, deltaY: -2, cancelable: true }
          view.dispatchEvent(new WheelEvent('wheel', init))
        }
        await new Promise((resolve) => requestAnimationFrame(resolve))
      }
      await new Promise((resolve) => requestAnimationFrame(resolve))
      return window.ganttZoom.changes
    })
    expect(changes).toHaveLength(5)
    expect(new Set(changes.map(({ frame }) => frame)).size).toBe(5)
  })

  test('never jumps when a zoom is interrupted halfway @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'model=20')
    await scrollDays(chart, 0.5, 0.5)
    const frames = await ganttPlot(chart).evaluate(async (plot, days) => {
      const { model } = window.ganttZoom
      const frame = () =>
        new Promise<number>((resolve) => requestAnimationFrame(resolve))
      const read = () => plot.getBoundingClientRect().width / days
      model.value = 100
      const start = await frame()
      let time = start
      while (time - start < 200) time = await frame()
      const samples = [{ time, zoom: read() }]
      model.value = 20
      for (let i = 0; i < 10; i += 1) {
        time = await frame()
        samples.push({ time, zoom: read() })
      }
      return samples
    }, DAYS)
    expect(frames[0]?.zoom).toBeGreaterThan(30)
    for (const [i, { time, zoom }] of frames.entries()) {
      const last = frames[i - 1]
      if (!last) continue
      // It turns around where it is, and no frame is a large step.
      expect(zoom).toBeLessThanOrEqual(last.zoom)
      const speed = Math.log(last.zoom / zoom) / Math.max(16, time - last.time)
      expect(speed).toBeLessThan(0.02)
    }
    await ganttSettled(chart)
    expect(await readDayWidth(chart)).toBeCloseTo(20, 2)
  })

  test('is at its end after one frame with reduced motion @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const chart = await open(page, playgroundUrl, 'zoom=36')
    const x = await scrollDays(chart, 0.5, 0.5)
    const stop = await watchDate(chart, x)
    const width = await ganttPlot(chart).evaluate(async (plot) => {
      window.ganttZoom.chart.value?.zoomIn()
      await new Promise((resolve) => requestAnimationFrame(resolve))
      return plot.getBoundingClientRect().width
    })
    expect(width / DAYS).toBeCloseTo(54, 2)
    await nextFrames(page)
    expect((await stop()).max).toBeLessThanOrEqual(1)
  })

  test('the labels of the old units fade out', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'model=36')
    const during = await ganttView(chart).evaluate(async (view) => {
      window.ganttZoom.model.value = 20
      const fade = () => view.querySelector('[data-gantt-fade]')
      // The units change somewhere on the way.
      while (!fade()) {
        await new Promise((resolve) => requestAnimationFrame(resolve))
      }
      return {
        row: fade()?.getAttribute('data-gantt-fade'),
        animations: view
          .getAnimations({ subtree: true })
          .map((animation) =>
            animation instanceof CSSAnimation ? animation.animationName : '',
          ),
        labels: fade()?.textContent,
      }
    })
    // Months stay above, so only the lower row changes.
    expect(during.row).toBe('day')
    expect(during.labels).toMatch(/^[\d]+$/)
    expect(during.animations).toContain('ghost-gantt-fade')
    await ganttSettled(chart)
    await expect(page.locator('[data-gantt-fade]')).toHaveCount(0)
  })

  test('shows all tasks, or a date in the middle', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'count=6&zoom=36')
    await chart.getByRole('row').nth(1).focus()
    await page.keyboard.press('Alt+Digit0')
    await ganttSettled(chart)
    const box = await ganttView(chart).boundingBox()
    const table = await chart.boundingBox()
    const from = (table?.x ?? NaN) + (table?.width ?? NaN)
    const to = (box?.x ?? NaN) + (box?.width ?? NaN)
    const bars = await ganttView(chart)
      .locator('[data-part="bar"]')
      .evaluateAll((bars) =>
        bars.map((bar) => bar.getBoundingClientRect().toJSON() as DOMRect),
      )
    expect(Math.min(...bars.map(({ left }) => left))).toBeGreaterThanOrEqual(
      from,
    )
    expect(Math.max(...bars.map(({ right }) => right))).toBeLessThanOrEqual(to)

    await page.evaluate(() => {
      const { chart, range } = window.ganttZoom
      chart.value?.zoomIn()
      chart.value?.scrollToDate(range.value.start.add({ days: 1800 }))
    })
    await ganttSettled(chart)
    const day = await readDayWidth(chart)
    const plot = await ganttPlot(chart).boundingBox()
    const at = (plot?.x ?? NaN) + 1800.5 * day
    expect(Math.abs(at - (from + to) / 2)).toBeLessThan(2)
  })

  test('bars can be dragged from a day width of 6 pixels on', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'scale=month&model=5.9')
    const timeline = page.locator('[data-part="timeline"]')
    await expect(timeline).not.toHaveAttribute('data-gantt-drag')
    await setModel(chart, 6)
    await expect(timeline).toHaveAttribute('data-gantt-drag')
    await setModel(chart, 10)
    const bar = ganttView(chart).locator('[data-part="bar"]').nth(1)
    await scrollDays(chart, 0.04, 0)
    const box = await bar.boundingBox()
    if (!box) throw new Error('The bar is not drawn')
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + box.width / 2, y)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 + 31, y, { steps: 4 })
    await expect(bar).toHaveAttribute('data-state', 'previewing')
    const moved = await bar.boundingBox()
    expect((moved?.x ?? NaN) - box.x).toBeCloseTo(30, 0)
    // A zoom moves the days away from under the pointer.
    await page.keyboard.press('Alt+Equal')
    await expect(bar).not.toHaveAttribute('data-state', 'previewing')
    await page.mouse.up()
  })

  test('zooms with a pinch on a trackpad in WebKit @cross-browser', async ({
    page,
    playgroundUrl,
    browserName,
  }) => {
    test.skip(browserName !== 'webkit', 'Only Safari has gesture events')
    const chart = await open(page, playgroundUrl, 'zoom=36')
    const x = await scrollDays(chart, 0.5, 0.3)
    const stop = await watchDate(chart, x)
    // No tool can pinch here, so the events come from the test.
    await ganttView(chart).evaluate(async (view, clientX) => {
      const send = (type: string, scale: number) => {
        const event = new Event(type, { bubbles: true, cancelable: true })
        view.dispatchEvent(Object.assign(event, { scale, clientX }))
      }
      send('gesturestart', 1)
      for (const scale of [1.2, 1.6, 2]) {
        send('gesturechange', scale)
        await new Promise((resolve) => requestAnimationFrame(resolve))
      }
    }, x)
    await ganttSettled(chart)
    expect(await readDayWidth(chart)).toBeCloseTo(72, 2)
    expect((await stop()).max).toBeLessThanOrEqual(1)
  })

  test('an own stylesheet that multiplies by the variable zooms too @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'gantt/edit-dates',
    )
    const chart = preview.getByRole('treegrid').first()
    const bar = ganttView(chart).locator('[data-part="bar"]').nth(1)
    const before = (await bar.boundingBox())?.width ?? NaN
    const day = await readDayWidth(chart, 30)
    await chart.getByRole('row').nth(1).focus()
    await page.keyboard.press('Alt+Equal')
    await nextFrames(page)
    await ganttSettled(chart)
    expect(await readDayWidth(chart, 30)).toBeCloseTo(day * 1.5, 1)
    expect((await bar.boundingBox())?.width).toBeCloseTo(before * 1.5, 0)
  })
})

test.describe('GhostGantt zoom with a touch screen @component:GhostGantt', () => {
  test.use({ hasTouch: true })

  test('zooms with two fingers and follows them', async ({
    page,
    playgroundUrl,
  }) => {
    const chart = await open(page, playgroundUrl, 'zoom=36')
    const x = await scrollDays(chart, 0.5, 0.5)
    const stop = await watchDate(chart, x)
    const session = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove', apart: number) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: [
          { x: x - apart, y: 200, id: 0 },
          { x: x + apart, y: 200, id: 1 },
        ],
      })
    await touch('touchStart', 50)
    for (let i = 1; i <= 10; i += 1) {
      await touch('touchMove', 50 + 5 * i)
      await nextFrames(page, 1)
    }
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    })
    await ganttSettled(chart)
    expect(await readDayWidth(chart)).toBeCloseTo(72, 1)
    expect((await stop()).max).toBeLessThanOrEqual(1)
  })
})
