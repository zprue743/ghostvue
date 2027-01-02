import { CalendarDate, parseZonedDateTime } from '@internationalized/date'
import {
  createDateTimeline,
  createZonedTimeline,
  type Timeline,
} from '@ghostvue/core/timeline'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'

import type { UseGhostTimelineOptions } from './ghost-timeline'
import {
  useGhostTimeline,
  useTimelineAxis,
  type ChartTimeline,
  type TimelineAxis,
  type TimelineSurface,
} from './use-ghost-timeline'

/*
 * jsdom has no layout: the scroller is 700 pixels wide because the test says
 * so. Glides, wheels and fingers are in tests/e2e/ghost-timeline.spec.ts.
 */
const WIDTH = 700

const day = (month: number, date: number) => new CalendarDate(2027, month, date)
const year = createDateTimeline({ start: day(1, 1), finish: day(12, 31) })

function mountAxis<TDate = CalendarDate>(
  options: Partial<UseGhostTimelineOptions<TDate>> = {},
  surface?: TimelineSurface,
) {
  const scroller = shallowRef<HTMLElement | null>(null)
  let axis!: ChartTimeline<TDate>
  const wrapper = mount(
    defineComponent(() => {
      const all: UseGhostTimelineOptions<TDate> = {
        timeline: year as unknown as Timeline<TDate>,
        scroller,
        ...options,
      }
      // Only a test with a surface uses what a chart gets.
      axis = (
        surface ? useTimelineAxis(all, surface).timeline : useGhostTimeline(all)
      ) as ChartTimeline<TDate>
      return () =>
        h('div', {
          ref: (element) => {
            if (!element) return
            Object.defineProperty(element, 'clientWidth', { value: WIDTH })
            scroller.value = element as HTMLElement
          },
        })
    }),
    { attachTo: document.body },
  )
  return { wrapper, axis, element: wrapper.element as HTMLElement }
}

// jsdom has no `scrollTo` for elements.
Element.prototype.scrollTo = function (options?: ScrollToOptions | number) {
  if (typeof options === 'object') this.scrollLeft = options.left ?? 0
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('useGhostTimeline', () => {
  it('measures the visible part and draws a screen on each side', async () => {
    const { axis, element } = mountAxis({ defaultZoom: 35 })
    await nextTick()
    expect(axis.visible.value).toEqual({ from: 0, to: 20 })

    element.scrollLeft = 100 * 35
    element.dispatchEvent(new Event('scroll'))
    expect(axis.visible.value).toEqual({ from: 100, to: 120 })
    const { bottom } = axis.headers.value
    expect(bottom[0]?.from).toBe(80)
    expect(bottom.at(-1)?.to).toBe(140)
  })

  it('keeps its own zoom and the date in the middle', async () => {
    const onZoomChange = vi.fn()
    const { axis, element } = mountAxis({ defaultZoom: 20, onZoomChange })
    axis.scrollTo(day(7, 1))
    await nextTick()
    axis.zoomIn()
    await nextTick()
    expect(axis.zoom.value).toBe(30)
    expect(onZoomChange.mock.calls).toEqual([[30]])
    const middle = (element.scrollLeft + WIDTH / 2) / 30
    expect(middle).toBeCloseTo(year.positionOf(day(7, 1)) + 0.5, 1)
    axis.zoomOut()
    expect(axis.zoom.value).toBe(20)
  })

  it('zooms only when the app accepts a controlled value', async () => {
    const zoom = shallowRef(20)
    const onZoomChange = vi.fn()
    const { axis } = mountAxis({ zoom, onZoomChange })
    axis.zoomIn()
    await nextTick()
    expect(onZoomChange.mock.calls).toEqual([[30]])
    expect(axis.zoom.value).toBe(20)

    onZoomChange.mockImplementation((value: number) => {
      zoom.value = value
    })
    axis.zoomIn()
    await nextTick()
    expect(axis.zoom.value).toBe(30)

    onZoomChange.mockClear()
    zoom.value = 60
    await nextTick()
    expect(axis.zoom.value).toBe(60)
    expect(onZoomChange).not.toHaveBeenCalled()
  })

  it('stays between the limits and tells nothing there', () => {
    const onZoomChange = vi.fn()
    const { axis } = mountAxis({
      defaultZoom: 500,
      minZoom: 10,
      maxZoom: 40,
      onZoomChange,
    })
    expect(axis.zoom.value).toBe(40)
    axis.zoomIn()
    expect(onZoomChange).not.toHaveBeenCalled()
    axis.zoomTo(1)
    expect(axis.zoom.value).toBe(10)
    axis.zoomTo(NaN)
    expect(axis.zoom.value).toBe(10)
    expect(onZoomChange.mock.calls).toEqual([[10]])
  })

  it('fits whole days from edge to edge', async () => {
    const { axis } = mountAxis()
    await nextTick()
    axis.fit(day(3, 1), day(3, 14))
    await nextTick()
    expect(axis.zoom.value).toBe(50)
    const from = year.positionOf(day(3, 1))
    expect(axis.visible.value.from).toBeCloseTo(from, 9)
    expect(axis.visible.value.to).toBeCloseTo(from + 14, 9)
  })

  it('fits a single day at the largest zoom', () => {
    const { axis } = mountAxis()
    axis.fit(day(3, 1), day(3, 1))
    expect(axis.zoom.value).toBe(120)
  })

  it('answers which date is at a point and where a date is', async () => {
    const { axis } = mountAxis({ defaultZoom: 10 })
    await nextTick()
    expect(axis.dateAtPoint(315).toString()).toBe('2027-02-01')
    expect(axis.xOf(day(2, 1))).toBe(310)
    axis.zoomTo(20)
    expect(axis.xOf(day(2, 1))).toBe(620)
  })

  it('shows hours for dates with a time', async () => {
    const { axis } = mountAxis({
      timeline: createZonedTimeline({
        start: parseZonedDateTime('2027-03-01T00:00[America/Chicago]'),
        end: parseZonedDateTime('2027-04-01T00:00[America/Chicago]'),
        timeZone: 'America/Chicago',
      }),
      defaultZoom: 1400,
      maxZoom: 2000,
    })
    await nextTick()
    expect(axis.headers.value.top[0]?.unit).toBe('day')
    // Half a day is visible, and as much again is drawn after it.
    expect(axis.headers.value.bottom).toHaveLength(24)
  })

  it('leaves the wheel alone without Ctrl or with `zoomable` off', async () => {
    const zoomable = shallowRef(true)
    const { element } = mountAxis({ zoomable })
    await nextTick()
    const wheel = (init: WheelEventInit = {}) => {
      const event = new WheelEvent('wheel', {
        deltaY: 10,
        cancelable: true,
        ...init,
      })
      element.dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(wheel()).toBe(false)
    expect(wheel({ ctrlKey: true })).toBe(true)
    expect(wheel({ metaKey: true })).toBe(true)
    zoomable.value = false
    await nextTick()
    expect(wheel({ ctrlKey: true })).toBe(false)
  })

  it('removes every listener when its component goes', async () => {
    const add = vi.spyOn(HTMLElement.prototype, 'addEventListener')
    const remove = vi.spyOn(HTMLElement.prototype, 'removeEventListener')
    const { wrapper } = mountAxis()
    await nextTick()
    const types = (spy: typeof add | typeof remove) =>
      spy.mock.calls.map(([type]) => type).sort()
    expect(types(add)).toContain('wheel')
    wrapper.unmount()
    expect(types(remove)).toEqual(types(add))
    add.mockRestore()
    remove.mockRestore()
  })
})

describe('useTimelineAxis', () => {
  it('leaves out the width of a table over the inline start', async () => {
    const { axis } = mountAxis({ defaultZoom: 10 }, { inset: () => 200 })
    await nextTick()
    expect(axis.visible.value).toEqual({ from: 0, to: 50 })
    expect(axis.dateAtPoint(200).toString()).toBe('2027-01-01')
  })

  it('brings a date to the start, beside a table that was just measured', async () => {
    const inset = shallowRef(0)
    const { axis, element } = mountAxis(
      { defaultZoom: 20 },
      { inset: () => inset.value },
    )
    await nextTick()
    // Nothing has rendered since, as in `onMounted` of an application.
    inset.value = 200
    axis.scrollTo(day(7, 1), true)
    await nextTick()
    expect(element.scrollLeft).toBe(year.positionOf(day(7, 1)) * 20)
  })

  it.each([
    ['before', ['zoom', 'scroll']],
    ['after', ['scroll', 'zoom']],
  ])(
    'keeps that date at the start when its zoom changes just %s',
    async (_when, steps) => {
      // The whole year fits, so there is nothing to scroll yet.
      const zoom = shallowRef(1)
      const { axis, element } = mountAxis({ zoom }, {})
      await nextTick()
      for (const step of steps) {
        if (step === 'zoom') zoom.value = 40
        else axis.scrollTo(day(7, 1), true)
      }
      await new Promise((resolve) => setTimeout(resolve))
      expect(element.scrollLeft).toBe(year.positionOf(day(7, 1)) * 40)

      // A later zoom is around the middle again.
      zoom.value = 80
      await new Promise((resolve) => setTimeout(resolve))
      const middle = year.positionOf(day(7, 1)) + WIDTH / 2 / 40
      expect(element.scrollLeft).toBeCloseTo(middle * 80 - WIDTH / 2)
    },
  )

  it('keeps the place of the pointer when the app accepts the zoom', async () => {
    const zoom = shallowRef(20)
    const { axis, element } = mountAxis(
      {
        zoom,
        onZoomChange: (value) => {
          zoom.value = value
        },
      },
      {},
    )
    await nextTick()
    const before = axis.dateAtPoint(100).toString()
    axis.zoomTo(40, { clientX: 100 })
    await new Promise((resolve) => setTimeout(resolve))
    expect(axis.zoom.value).toBe(40)
    expect(element.scrollLeft).toBe(100)
    expect(axis.dateAtPoint(100).toString()).toBe(before)
  })

  it('takes the units of the header from the chart', async () => {
    const { axis } = mountAxis(
      { defaultZoom: 10 },
      { units: () => ({ top: 'month', bottom: 'day' }) },
    )
    await nextTick()
    expect(axis.headers.value.bottom[0]?.unit).toBe('day')
  })

  it('measures the range from its own element, with free space at both ends', async () => {
    let axis!: TimelineAxis<CalendarDate>
    const scroller = document.createElement('div')
    const plot = scroller.appendChild(document.createElement('div'))
    document.body.append(scroller)
    vi.spyOn(scroller, 'clientWidth', 'get').mockReturnValue(WIDTH)
    // CSS makes a day 10 pixels wide, after 50 pixels of free space.
    vi.spyOn(plot, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(50 - scroller.scrollLeft, 0, 3650, 100),
    )
    let ownZoom: number | undefined = 10
    const wrapper = mount(
      defineComponent(() => {
        axis = useTimelineAxis(
          { timeline: year, scroller, defaultZoom: 36 },
          {
            scrollAt: (edge) => edge - plot.getBoundingClientRect().left,
            readZoom: () => ownZoom,
          },
        )
        return () => null
      }),
    )
    await nextTick()
    const { timeline, look, measured, move } = axis
    expect(measured.value).toEqual({ from: -5, span: 70 })
    expect(timeline.zoom.value).toBe(10)
    // The free space is not a part of the range.
    expect(timeline.visible.value).toEqual({ from: 0, to: 65 })
    expect(timeline.dateAtPoint(50).toString()).toBe('2027-01-01')
    expect(look()).toMatchObject({ scroll: -50, space: 50, width: WIDTH })

    ownZoom = undefined
    move(0.1, { position: 30, x: 350 }, false)
    // Past the limits too, and never past the free space.
    expect(timeline.zoom.value).toBe(0.1)
    await nextTick()
    expect(scroller.scrollLeft).toBe(0)
    wrapper.unmount()
  })
})
