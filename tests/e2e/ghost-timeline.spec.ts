import { expect, type Page } from '@playwright/test'

import type { Timeline } from '../../packages/core/src/timeline'
import type { UseGhostTimelineReturn } from '../../packages/vue/src/ghost-timeline'
import { playgroundTest as test } from '../support'

/*
 * useGhostTimeline in a real browser: what stays in place during a zoom, how
 * much is drawn and how it moves (docs/plans/planning-timeline.md, "Evidence").
 */

interface FixtureDate {
  toString: () => string
}

declare global {
  interface Window {
    /** From `apps/playground/src/TimelineFixture.vue`. */
    timelineFixture: {
      axis: UseGhostTimelineReturn<FixtureDate>
      timeline: Timeline<FixtureDate>
      scroller: { value: HTMLElement }
      /** Position that the mark is at. */
      marked: { value: number | undefined }
      /** Each value of `onZoomChange`, with the number of its frame. */
      changes: { zoom: number; frame: number }[]
    }
  }
}

async function open(page: Page, playgroundUrl: string, query = '') {
  await page.goto(`${playgroundUrl}/timeline.html?${query}`)
  await expect(page.getByTestId('bottom').locator('span').first()).toBeVisible()
}

const nextFrames = (page: Page, count = 2) =>
  page.evaluate(async (count) => {
    for (let i = 0; i < count; i += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
  }, count)

const readZoom = (page: Page) =>
  page.evaluate(() => window.timelineFixture.axis.zoom.value)

/** Where the mark is, in pixels of the screen. */
const readMark = (page: Page) =>
  page.getByTestId('mark').evaluate((mark) => mark.getBoundingClientRect().left)

/** Waits until the zoom is the same for a few frames. */
async function settle(page: Page) {
  await page.evaluate(async () => {
    const { zoom } = window.timelineFixture.axis
    let last = NaN
    for (let same = 0; same < 5; same += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      if (zoom.value !== last) same = 0
      last = zoom.value
    }
  })
}

/** Scrolls to a share of the range and marks what is at a share of the view. */
async function placeMark(page: Page, scroll: number, view: number) {
  const x = await page.evaluate(
    async ({ scroll, view }) => {
      const { axis, marked } = window.timelineFixture
      const scroller = window.timelineFixture.scroller.value
      const rtl = scroller.dir === 'rtl'
      const room = scroller.scrollWidth - scroller.clientWidth
      scroller.scrollLeft = (rtl ? -1 : 1) * Math.round(room * scroll)
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const left = scroller.getBoundingClientRect().left + scroller.clientLeft
      const offset = Math.round(scroller.clientWidth * view)
      marked.value = (Math.abs(scroller.scrollLeft) + offset) / axis.zoom.value
      return rtl ? left + scroller.clientWidth - offset : left + offset
    },
    { scroll, view },
  )
  await nextFrames(page)
  return x
}

/** Starts to note how far the mark gets from `x`. The result ends it. */
async function watchMark(page: Page, x: number) {
  const mark = page.getByTestId('mark')
  const watching = await mark.evaluateHandle((mark, x) => {
    const state = { max: 0, frames: 0, stopped: false }
    const look = () => {
      if (state.stopped) return
      const distance = Math.abs(mark.getBoundingClientRect().left - x)
      state.max = Math.max(state.max, distance)
      state.frames += 1
      requestAnimationFrame(look)
    }
    look()
    return state
  }, x)
  return () =>
    watching.evaluate((state) => {
      state.stopped = true
      return state
    })
}

for (const dir of ['ltr', 'rtl']) {
  for (const [place, scroll] of [
    ['the start', 0],
    ['the middle', 0.5],
    ['the end', 1],
  ] as const) {
    test(`keeps the date under the pointer with the wheel: ${dir}, ${place} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl, `dir=${dir}`)
      const x = await placeMark(page, scroll, 0.3)
      const stop = await watchMark(page, x)
      await page.mouse.move(x, 60)
      await page.keyboard.down('Control')
      for (let i = 0; i < 6; i += 1) {
        await page.mouse.wheel(0, -17)
        await nextFrames(page)
      }
      await settle(page)
      expect(await readZoom(page)).toBeGreaterThan(80)
      // Not back to the very first zoom, where a range end could come in.
      for (let i = 0; i < 5; i += 1) {
        await page.mouse.wheel(0, 17)
        await nextFrames(page)
      }
      await settle(page)
      await page.keyboard.up('Control')
      const { max, frames } = await stop()
      expect(frames).toBeGreaterThan(10)
      expect(max).toBeLessThanOrEqual(1)
    })
  }

  test(`keeps the date in the middle during a glide: ${dir} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, `dir=${dir}`)
    for (const scroll of [0, 0.5, 1]) {
      const x = await placeMark(page, scroll, 0.5)
      const stop = await watchMark(page, x)
      for (const zoom of ['zoomIn', 'zoomIn', 'zoomOut'] as const) {
        await page.evaluate((zoom) => {
          window.timelineFixture.axis[zoom]()
        }, zoom)
        // Together with the glide before it.
        await nextFrames(page, 8)
      }
      await settle(page)
      expect(await readZoom(page)).toBeCloseTo(54, 9)
      expect((await stop()).max).toBeLessThanOrEqual(1)
      await page.evaluate(() => {
        window.timelineFixture.axis.zoomOut()
      })
      await settle(page)
    }
  })
}

test('keeps a point other than the middle in place for zoomTo', async ({
  page,
  playgroundUrl,
}) => {
  await open(page, playgroundUrl)
  const x = await placeMark(page, 0.4, 0.8)
  const stop = await watchMark(page, x)
  await page.evaluate((clientX) => {
    window.timelineFixture.axis.zoomTo(2, { clientX })
  }, x)
  await settle(page)
  expect(await readZoom(page)).toBe(2)
  expect((await stop()).max).toBeLessThanOrEqual(1)
})

test('shows no empty space beyond the ends when it zooms out @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await open(page, playgroundUrl)
  for (const [scroll, edge] of [
    [0, 'from'],
    [1, 'to'],
  ] as const) {
    await placeMark(page, scroll, 0.5)
    await page.evaluate(() => {
      window.timelineFixture.axis.zoomTo(10)
    })
    await settle(page)
    const end = await page.evaluate(
      (edge) => window.timelineFixture.axis.visible.value[edge],
      edge,
    )
    expect(end).toBeCloseTo(edge === 'from' ? 0 : 3652, 1)
    await page.evaluate(() => {
      window.timelineFixture.axis.zoomTo(36)
    })
    await settle(page)
  }
})

test('zooms with a pinch on a trackpad in WebKit @cross-browser', async ({
  page,
  playgroundUrl,
  browserName,
}) => {
  test.skip(browserName !== 'webkit', 'Only Safari has gesture events')
  await open(page, playgroundUrl)
  const x = await placeMark(page, 0.5, 0.3)
  const stop = await watchMark(page, x)
  // No tool can pinch here, so the events come from the test.
  const prevented = await page.evaluate(async (clientX) => {
    const scroller = window.timelineFixture.scroller.value
    const send = (type: string, scale: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      scroller.dispatchEvent(Object.assign(event, { scale, clientX }))
      return event.defaultPrevented
    }
    const results = [send('gesturestart', 1)]
    for (const scale of [1.2, 1.6, 2]) {
      results.push(send('gesturechange', scale))
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    return results
  }, x)
  await settle(page)
  expect(prevented).toEqual([true, true, true, true])
  expect(await readZoom(page)).toBeCloseTo(72, 6)
  expect((await stop()).max).toBeLessThanOrEqual(1)
})

test.describe('with a touch screen', () => {
  test.use({ hasTouch: true })

  test('zooms with two fingers and follows them', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const x = await placeMark(page, 0.5, 0.5)
    const y = 80
    const session = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove', a: number, b: number) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: [
          { x: x + a, y, id: 0 },
          { x: x + b, y, id: 1 },
        ],
      })
    await touch('touchStart', -50, 50)
    for (let i = 1; i <= 10; i += 1) {
      // Apart by 5 pixels each, and 4 to the right together.
      await touch('touchMove', -50 - 5 * i + 4 * i, 50 + 5 * i + 4 * i)
      await nextFrames(page, 1)
    }
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    })
    await settle(page)
    expect(await readZoom(page)).toBeCloseTo(72, 1)
    expect(Math.abs((await readMark(page)) - (x + 40))).toBeLessThanOrEqual(1)
  })
})

test('draws only what is near the view of ten years', async ({
  page,
  playgroundUrl,
}) => {
  await open(page, playgroundUrl)
  const ticks = (row: string) => page.getByTestId(row).locator('span')
  // 800 pixels and as much on each side, rounded up to half screens.
  for (const [zoom, top, bottom, most] of [
    [36, 'month', 'day', 92],
    [24, 'month', 'day', 136],
    [10, 'month', 'week', 48],
    [7, 'month', 'week', 68],
    [3, 'year', 'month', 38],
    [1.5, 'year', 'month', 73],
    [0.5, 'year', 'quarter', 40],
    [0.2, null, 'year', 10],
  ] as const) {
    await page.evaluate((zoom) => {
      const { axis, timeline } = window.timelineFixture
      axis.zoomTo(zoom)
      axis.scrollTo(timeline.dateAt(1800))
    }, zoom)
    await settle(page)
    await expect(ticks('bottom').first()).toHaveAttribute('data-unit', bottom)
    if (top)
      await expect(ticks('top').first()).toHaveAttribute('data-unit', top)
    else await expect(ticks('top')).toHaveCount(0)
    const count = await ticks('bottom').count()
    expect(count, `ticks at ${String(zoom)}`).toBeLessThanOrEqual(most)

    // The view itself is always full.
    const isFull = await page.evaluate(() => {
      const { left, right } =
        window.timelineFixture.scroller.value.getBoundingClientRect()
      const cells = Array.from(
        document.querySelectorAll('[data-testid=bottom] span'),
        (cell) => cell.getBoundingClientRect(),
      )
      // At the smallest zoom, all ten years are there.
      if (cells.length === 10) return true
      return (
        Math.min(...cells.map((cell) => cell.left)) <= left &&
        Math.max(...cells.map((cell) => cell.right)) >= right
      )
    })
    expect(isFull).toBe(true)
  }
})

test('shows hours, without the one that a clock change skips', async ({
  page,
  playgroundUrl,
}) => {
  await open(page, playgroundUrl, 'hours')
  for (const [zoom, hours] of [
    [960, 23],
    [480, 8],
    [200, 4],
  ] as const) {
    await page.evaluate((zoom) => {
      const { axis, timeline } = window.timelineFixture
      axis.zoomTo(zoom)
      // March 14, the day without 2:00 in the morning.
      axis.scrollTo(timeline.dateAt(13.5))
    }, zoom)
    await settle(page)
    const count = await page.evaluate(
      () =>
        window.timelineFixture.axis.headers.value.bottom.filter(({ start }) =>
          start.toString().startsWith('2027-03-14'),
        ).length,
    )
    expect(count).toBe(hours)
  }
})

test('tells the app at most once in a frame @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await open(page, playgroundUrl, 'model')
  const changes = await page.evaluate(async () => {
    const scroller = window.timelineFixture.scroller.value
    for (let i = 0; i < 5; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        scroller.dispatchEvent(
          new WheelEvent('wheel', {
            deltaY: -2,
            clientX: 300,
            ctrlKey: true,
            cancelable: true,
          }),
        )
      }
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    await new Promise((resolve) => requestAnimationFrame(resolve))
    return window.timelineFixture.changes
  })
  expect(changes).toHaveLength(5)
  expect(new Set(changes.map(({ frame }) => frame)).size).toBe(5)
  // All 20 small steps count.
  expect(await readZoom(page)).toBeCloseTo(36 * Math.exp(0.4), 6)
})

test('tells the app the end of a glide when it starts', async ({
  page,
  playgroundUrl,
}) => {
  await open(page, playgroundUrl, 'model')
  const result = await page.evaluate(() => {
    const { axis, changes } = window.timelineFixture
    axis.zoomIn()
    return { zoom: axis.zoom.value, changes: changes.map(({ zoom }) => zoom) }
  })
  expect(result).toEqual({ zoom: 36, changes: [54] })
  await settle(page)
  expect(await readZoom(page)).toBe(54)
  expect(await page.evaluate(() => window.timelineFixture.changes.length)).toBe(
    1,
  )
})

test('never jumps when a glide is interrupted halfway @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await open(page, playgroundUrl)
  await placeMark(page, 0.5, 0.5)
  const frames = await page.evaluate(async () => {
    const { axis } = window.timelineFixture
    const frame = () =>
      new Promise<number>((resolve) => requestAnimationFrame(resolve))
    axis.zoomTo(100)
    const start = await frame()
    let time = start
    while (time - start < 200) time = await frame()
    const samples = [{ time, zoom: axis.zoom.value }]
    axis.zoomTo(20)
    for (let i = 0; i < 10; i += 1) {
      time = await frame()
      samples.push({ time, zoom: axis.zoom.value })
    }
    return samples
  })
  expect(frames[0]?.zoom).toBeGreaterThan(50)
  for (const [i, { time, zoom }] of frames.entries()) {
    const last = frames[i - 1]
    if (!last) continue
    // It turns around where it is, and no frame is a large step.
    expect(zoom).toBeLessThanOrEqual(last.zoom)
    const speed = Math.log(last.zoom / zoom) / Math.max(16, time - last.time)
    expect(speed).toBeLessThan(0.015)
  }
  await settle(page)
  expect(await readZoom(page)).toBe(20)
})

test('goes on with a glide around the date of scrollTo @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await open(page, playgroundUrl)
  const x = await placeMark(page, 0.5, 0.5)
  const zooms = await page.evaluate(async () => {
    const { axis, marked, timeline } = window.timelineFixture
    axis.zoomTo(100)
    const frame = () =>
      new Promise<number>((resolve) => requestAnimationFrame(resolve))
    const start = await frame()
    while ((await frame()) - start < 100);
    const before = axis.zoom.value
    axis.scrollTo(timeline.dateAt(1000))
    marked.value = 1000.5
    return { before, after: axis.zoom.value }
  })
  expect(zooms.before).toBeLessThan(95)
  expect(zooms.after).toBe(zooms.before)
  const stop = await watchMark(page, x)
  await settle(page)
  const { max, frames } = await stop()
  expect(frames).toBeGreaterThan(5)
  expect(max).toBeLessThanOrEqual(2)
  expect(await readZoom(page)).toBe(100)
})

test('lets people scroll during a glide', async ({ page, playgroundUrl }) => {
  await open(page, playgroundUrl)
  const x = await placeMark(page, 0.5, 0.5)
  await page.evaluate(() => {
    window.timelineFixture.axis.zoomIn()
  })
  await nextFrames(page, 4)
  await page.evaluate(() => {
    window.timelineFixture.scroller.value.scrollLeft += 100
  })
  await settle(page)
  expect(Math.abs((await readMark(page)) - (x - 100))).toBeLessThanOrEqual(2)
})

test('is at its end after one frame with reduced motion @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, playgroundUrl)
  const x = await placeMark(page, 0.5, 0.5)
  const positions = await page.getByTestId('mark').evaluate(async (mark) => {
    window.timelineFixture.axis.zoomIn()
    const all: [number, number][] = []
    for (let i = 0; i < 5; i += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const { zoom } = window.timelineFixture.axis
      all.push([zoom.value, mark.getBoundingClientRect().left])
    }
    return all
  })
  for (const [zoom, left] of positions) {
    expect(zoom).toBe(54)
    expect(Math.abs(left - x)).toBeLessThanOrEqual(1)
  }
})

test('jumps without the motion of a theme', async ({ page, playgroundUrl }) => {
  await open(page, playgroundUrl, 'plain')
  const zoom = await page.evaluate(() => {
    const { axis } = window.timelineFixture
    axis.zoomIn()
    return axis.zoom.value
  })
  expect(zoom).toBe(54)
})

test('leaves the wheel to the page with `zoomable` off', async ({
  page,
  playgroundUrl,
}) => {
  await open(page, playgroundUrl, 'off')
  const isPrevented = await page.evaluate(() => {
    const event = new WheelEvent('wheel', {
      deltaY: -10,
      ctrlKey: true,
      cancelable: true,
    })
    window.timelineFixture.scroller.value.dispatchEvent(event)
    return event.defaultPrevented
  })
  expect(isPrevented).toBe(false)
  await nextFrames(page)
  expect(await readZoom(page)).toBe(36)
})
