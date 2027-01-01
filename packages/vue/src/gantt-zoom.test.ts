import { CalendarDate } from '@internationalized/date'
import { mount, type VueWrapper } from '@vue/test-utils'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick, type Component } from 'vue'

import {
  GhostGantt,
  type GanttExposed,
  type GanttTask,
  type GanttTimeScale,
  type GhostGanttProps,
} from './index'

/*
 * The time axis of GhostGantt (docs/components/gantt-spec.md#gantt-0-12-day-width):
 * who sets the width of a day, the labels of the header, and the keys. What stays in
 * place on the screen, glides, wheels and fingers are in tests/e2e/gantt-zoom.spec.ts,
 * because jsdom has no layout: here the view is 1,000 pixels wide and CSS makes a day
 * as wide as `CSS_WIDTH` says.
 */
const VIEW = 1000
const CSS_WIDTH = { day: 32, week: 12, month: 4, quarter: 2 }

const date = (year: number, month: number, day: number) =>
  new CalendarDate(year, month, day)

const tasks: readonly GanttTask[] = [
  {
    id: 'design',
    title: 'Design',
    schedule: {
      kind: 'span',
      start: date(2027, 3, 1),
      finish: date(2027, 3, 20),
    },
    editable: true,
  },
  {
    id: 'launch',
    title: 'Launch',
    schedule: { kind: 'milestone', date: date(2027, 4, 29) },
  },
  { id: 'docs', title: 'Docs', schedule: { kind: 'unscheduled' } },
]
const year = { start: date(2027, 1, 1), finish: date(2027, 12, 31) }
const project: GhostGanttProps & { 'aria-label': string } = {
  tasks,
  range: year,
  locale: 'en-US',
  'aria-label': 'Plan',
}

let wrapper: VueWrapper | undefined
afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

beforeEach(() => {
  // eslint-disable-next-line @typescript-eslint/unbound-method -- called on the element below
  const rect = Element.prototype.getBoundingClientRect
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(VIEW)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      if (this.dataset['part'] !== 'plot') return rect.call(this)
      const root = this.closest<HTMLElement>('[data-ghost-gantt]')
      const scale = (root?.dataset['timeScale'] ?? 'day') as GanttTimeScale
      const days = Number(
        root
          ?.querySelector<HTMLElement>('[data-part="view"]')
          ?.style.getPropertyValue('--ghost-gantt-range-days'),
      )
      const width = parseFloat(this.style.inlineSize) || CSS_WIDTH[scale] * days
      const left = -(this.closest('[data-part="view"]')?.scrollLeft ?? 0)
      return new DOMRect(left, 0, width, 100)
    },
  )
})

async function mountChart(props: Partial<GhostGanttProps> = {}, slots = {}) {
  wrapper = mount(GhostGantt as Component, {
    props: { ...project, ...props },
    slots,
    attachTo: document.body,
  })
  await nextTick()
  return wrapper
}
const exposed = (chart: VueWrapper) => chart.vm as unknown as GanttExposed
const styleOf = (chart: VueWrapper, part: string) =>
  chart.get(`[data-part="timeline"]${part}`).attributes('style') ?? ''
const plotStyle = (chart: VueWrapper) => styleOf(chart, ' > [data-part="plot"]')
const unitOf = (chart: VueWrapper) =>
  chart.get('[data-part="timeline"]').attributes('data-gantt-unit')
const press = (
  chart: VueWrapper,
  key: string,
  init: KeyboardEventInit = {},
  target = '[data-part="row"]',
) => {
  const event = new KeyboardEvent('keydown', {
    key,
    altKey: true,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  chart.get(target).element.dispatchEvent(event)
  return event.defaultPrevented
}

/** Label, offset and days of each cell. */
const cells = (chart: VueWrapper, row: 'month' | 'day') =>
  chart.findAll(`[data-part="header"] > [data-gantt-${row}]`).map((cell) => {
    const { style } = cell.element as HTMLElement
    return [
      cell.text(),
      Number(style.getPropertyValue('--ghost-gantt-offset')),
      Number(style.getPropertyValue('--ghost-gantt-days')),
    ]
  })

describe('labels of the time axis', () => {
  const mountRange = (
    start: CalendarDate,
    finish: CalendarDate,
    timeScale: GanttTimeScale,
    locale = 'en-US',
  ) => mountChart({ range: { start, finish }, timeScale, locale })

  it('counts days under months', async () => {
    const chart = await mountRange(date(2027, 6, 29), date(2027, 7, 2), 'day')
    expect(cells(chart, 'month')).toEqual([
      ['June 2027', 0, 2],
      ['July 2027', 2, 2],
    ])
    expect(cells(chart, 'day')).toEqual([
      ['29', 0, 1],
      ['30', 1, 1],
      ['1', 2, 1],
      ['2', 3, 1],
    ])
  })

  it('starts weeks on the first day of the week in the locale, and the first one with the range', async () => {
    // June 2, 2027 is a Wednesday.
    const range = [date(2027, 6, 2), date(2027, 6, 21)] as const
    const chart = await mountRange(...range, 'week')
    expect(cells(chart, 'month')).toEqual([['June 2027', 0, 20]])
    expect(cells(chart, 'day')).toEqual([
      ['2', 0, 4],
      ['6', 4, 7],
      ['13', 11, 7],
      ['20', 18, 2],
    ])
    await chart.setProps({ locale: 'en-GB' })
    expect(cells(chart, 'day')).toEqual([
      ['2', 0, 5],
      ['7', 5, 7],
      ['14', 12, 7],
      ['21', 19, 1],
    ])
  })

  it('counts months under years over a leap day and a year end', async () => {
    const chart = await mountRange(
      date(2027, 12, 20),
      date(2028, 3, 5),
      'month',
    )
    expect(cells(chart, 'month')).toEqual([
      ['2027', 0, 12],
      ['2028', 12, 65],
    ])
    expect(cells(chart, 'day')).toEqual([
      ['Dec', 0, 12],
      ['Jan', 12, 31],
      ['Feb', 43, 29],
      ['Mar', 72, 5],
    ])
  })

  it('counts quarters under years', async () => {
    const chart = await mountRange(
      date(2027, 11, 1),
      date(2028, 7, 1),
      'quarter',
    )
    expect(cells(chart, 'month')).toEqual([
      ['2027', 0, 61],
      ['2028', 61, 183],
    ])
    expect(cells(chart, 'day')).toEqual([
      ['Q4', 0, 61],
      ['Q1', 61, 91],
      ['Q2', 152, 91],
      ['Q3', 243, 1],
    ])
  })

  it('follows the width of a day after a zoom', async () => {
    const chart = await mountChart({ zoom: 24 })
    for (const [zoom, unit, upper] of [
      [24, 'day', 'January 2027'],
      [23.9, 'week', 'January 2027'],
      [7, 'week', 'January 2027'],
      [6.9, 'month', '2027'],
      [1.5, 'month', '2027'],
      [1.4, 'quarter', '2027'],
      [0.4, 'quarter', '2027'],
      [0.3, 'year', undefined],
    ] as const) {
      await chart.setProps({ zoom })
      await nextTick()
      expect(unitOf(chart), String(zoom)).toBe(unit)
      expect(cells(chart, 'month')[0]?.[0]).toBe(upper)
    }
    expect(cells(chart, 'day')).toEqual([['2027', 0, 365]])
  })
})

describe('the width of a day', () => {
  it('belongs to CSS until something zooms', async () => {
    const chart = await mountChart({ timeScale: 'month' })
    expect(plotStyle(chart)).toBe('')
    expect(styleOf(chart, '')).not.toContain('--ghost-gantt-day-width')
    expect(unitOf(chart)).toBe('month')
    // Read from the page, and not from the time scale.
    exposed(chart).zoomIn()
    await nextTick()
    expect(chart.emitted('update:zoom')).toEqual([[6]])
    expect(plotStyle(chart)).toContain(`inline-size: ${String(6 * 365)}px`)
    expect(styleOf(chart, '')).toContain('--ghost-gantt-day-width: 6px')
  })

  it('goes back to CSS with another time scale, and without `zoom`', async () => {
    const chart = await mountChart({ defaultZoom: 50 })
    expect(plotStyle(chart)).toContain('inline-size')
    await chart.setProps({ timeScale: 'week' })
    await nextTick()
    await nextTick()
    expect(plotStyle(chart)).toBe('')
    expect(unitOf(chart)).toBe('week')
    // CSS did this, not a person.
    expect(chart.emitted('update:zoom')).toBeUndefined()

    await chart.setProps({ zoom: 90 })
    expect(plotStyle(chart)).toContain(`${String(90 * 365)}px`)
    await chart.setProps({ zoom: undefined })
    await nextTick()
    await nextTick()
    expect(plotStyle(chart)).toBe('')
    exposed(chart).zoomIn()
    expect(chart.emitted('update:zoom')).toEqual([[18]])
  })

  it('changes only when the application accepts a controlled value', async () => {
    const chart = await mountChart({ zoom: 20 })
    exposed(chart).zoomOut()
    await nextTick()
    expect(chart.emitted('update:zoom')).toEqual([[expect.closeTo(20 / 1.5)]])
    expect(plotStyle(chart)).toContain(`${String(20 * 365)}px`)
    await chart.setProps({ zoom: 30 })
    expect(plotStyle(chart)).toContain(`${String(30 * 365)}px`)
    expect(chart.emitted('update:zoom')).toHaveLength(1)
  })

  it('stays between `minZoom` and `maxZoom`', async () => {
    const chart = await mountChart({ defaultZoom: 8, minZoom: 6, maxZoom: 10 })
    const { zoomIn, zoomOut } = exposed(chart)
    zoomIn()
    zoomIn()
    zoomOut()
    zoomOut()
    zoomOut()
    const zooms = chart.emitted('update:zoom')?.flat()
    expect(zooms).toEqual([10, expect.closeTo(10 / 1.5), 6])
  })

  it('shows all tasks, or the range when it is shorter', async () => {
    const chart = await mountChart()
    exposed(chart).zoomToFit()
    // March 1 to April 29 are 60 days.
    expect(chart.emitted('update:zoom')?.at(-1)).toEqual([VIEW / 60])
    await chart.setProps({
      range: { start: date(2027, 3, 1), finish: date(2027, 3, 10) },
    })
    exposed(chart).zoomToFit()
    expect(chart.emitted('update:zoom')?.at(-1)).toEqual([VIEW / 10])
    // Nothing has a date.
    await chart.setProps({ tasks: tasks.slice(2), range: year })
    exposed(chart).zoomToFit()
    expect(chart.emitted('update:zoom')?.at(-1)).toEqual([VIEW / 365])
  })
})

describe('zoom keys', () => {
  it('zooms with Alt and plus, minus and zero', async () => {
    const chart = await mountChart({ defaultZoom: 36 })
    const last = () => chart.emitted('update:zoom')?.at(-1)?.[0]
    expect(press(chart, '=')).toBe(true)
    expect(last()).toBe(54)
    expect(press(chart, '+', { shiftKey: true })).toBe(true)
    expect(last()).toBe(81)
    expect(press(chart, '-')).toBe(true)
    expect(last()).toBe(54)
    // What Option with these keys types on a Mac.
    expect(press(chart, '–', { code: 'Minus' })).toBe(true)
    expect(last()).toBe(36)
    expect(press(chart, '≠', { code: 'Equal' })).toBe(true)
    expect(last()).toBe(54)
    expect(press(chart, 'º', { code: 'Digit0' })).toBe(true)
    expect(last()).toBe(VIEW / 60)
  })

  it('leaves other keys alone', async () => {
    const chart = await mountChart({ defaultZoom: 36 })
    expect(press(chart, '=', { altKey: false })).toBe(false)
    expect(press(chart, '=', { ctrlKey: true })).toBe(false)
    expect(press(chart, '=', { metaKey: true })).toBe(false)
    expect(press(chart, 'q')).toBe(false)
    chart
      .get('[data-part="row"]')
      .element.append(document.createElement('input'))
    expect(press(chart, '–', { code: 'Minus' }, 'input')).toBe(false)
    expect(chart.emitted('update:zoom')).toBeUndefined()
  })

  it('does nothing with `zoomable` off, and the methods still work', async () => {
    const chart = await mountChart({ defaultZoom: 36, zoomable: false })
    expect(press(chart, '=')).toBe(false)
    expect(chart.emitted('update:zoom')).toBeUndefined()
    exposed(chart).zoomIn()
    expect(chart.emitted('update:zoom')).toEqual([[54]])
  })
})

describe('what a zoom renders', () => {
  it('leaves the bars alone in a scroll and in a zoom', async () => {
    const bar = vi.fn(() => h('b'))
    const chart = await mountChart({ defaultZoom: 36 }, { bar })
    const calls = bar.mock.calls.length
    expect(calls).toBeGreaterThan(0)
    const view = chart.get('[data-part="view"]').element
    view.scrollLeft = 5000
    view.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(cells(chart, 'day')[0]?.[1]).toBeGreaterThan(0)
    exposed(chart).zoomIn()
    await nextTick()
    await nextTick()
    expect(plotStyle(chart)).toContain(`${String(54 * 365)}px`)
    expect(bar.mock.calls.length).toBe(calls)
  })

  it('shades only days off near the view, and none where days are narrow', async () => {
    const isNonWorkingDay = (day: CalendarDate) =>
      day.toDate('UTC').getUTCDay() % 6 === 0
    const chart = await mountChart({ zoom: 36, isNonWorkingDay })
    const shaded = () => chart.findAll('[data-part="non-working"]').length
    // 28 days in view and a screen after them, in half screens.
    expect(shaded()).toBeGreaterThan(5)
    expect(shaded()).toBeLessThan(15)
    await chart.setProps({ zoom: 5 })
    await nextTick()
    expect(shaded()).toBe(0)
    expect(
      chart.get('[data-part="timeline"]').attributes('data-gantt-drag'),
    ).toBeUndefined()
  })

  it('draws the whole range at once for print', async () => {
    const chart = await mountChart({ defaultZoom: 36 })
    const days = () => cells(chart, 'day').length
    expect(days()).toBeLessThan(100)
    window.dispatchEvent(new Event('beforeprint'))
    // The browser takes its picture before Vue would render.
    expect(days()).toBe(365)
    expect(chart.findAll('[data-part="unit-line"]')).toHaveLength(365)
    window.dispatchEvent(new Event('afterprint'))
    expect(days()).toBeLessThan(100)
  })
})

describe('on the server', () => {
  it.each([{}, { zoom: 10 }, { defaultZoom: 0.5, timeScale: 'week' as const }])(
    'renders what the page starts with: %o',
    async (props) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const error = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined)
      const all = { ...project, ...props }
      const html = await renderToString(
        createSSRApp(() => h(GhostGantt as Component, all)),
      )
      const host = document.createElement('div')
      host.innerHTML = html
      document.body.append(host)
      // A few screens, and not ten years.
      expect(host.querySelectorAll('[data-gantt-day]').length).toBeLessThan(61)
      expect(html.includes('--ghost-gantt-day-width')).toBe(
        'zoom' in props || 'defaultZoom' in props,
      )
      const app = createSSRApp(() => h(GhostGantt as Component, all))
      app.mount(host)
      await nextTick()
      expect(warn).not.toHaveBeenCalled()
      expect(error).not.toHaveBeenCalled()
      app.unmount()
    },
  )
})
