import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  shallowRef,
  type DefineComponent,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import type {
  LineChartExposed,
  LineChartPointRef,
  LineChartReadoutRow,
  LineChartSeries,
} from './ghost-line-chart'
import GhostBarChart from './GhostBarChart.vue'
import GhostLineChart from './GhostLineChart.vue'

/*
 * The legend that hides series, and linked charts, in GhostLineChart and
 * GhostBarChart (docs/components/line-chart-spec.md, "0.9.0 additions"). Both
 * charts share this behavior, so most cases run for both. jsdom has no
 * layout: the charts keep their 640 × 320 layout.
 */

const points = ['Week 1', 'Week 2', 'Week 3', 'Week 4'].map((label, i) => ({
  key: `w${String(i + 1)}`,
  label,
}))
const entry = (
  key: string,
  label: string,
  values: readonly (number | undefined)[],
): LineChartSeries => ({
  key,
  label,
  values: values.flatMap((value, i) =>
    value === undefined ? [] : [{ pointKey: `w${String(i + 1)}`, value }],
  ),
})
const teams = [
  entry('platform', 'Platform', [4, 5, undefined, 6]),
  entry('design', 'Design', [2, 1, 3, 0]),
  entry('mobile', 'Mobile', [20, 30, 25, 40]),
]

const charts = [
  ['GhostLineChart', GhostLineChart],
  ['GhostBarChart', GhostBarChart],
] as const
/* One call signature, so the cases can run for both. */
type ChartComponent = DefineComponent<Record<string, unknown>>
const asComponent = (component: (typeof charts)[number][1]) =>
  component as unknown as ChartComponent

let mounted: VueWrapper[] = []
afterEach(() => {
  for (const wrapper of mounted) wrapper.unmount()
  mounted = []
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function setup(
  component: (typeof charts)[number][1],
  props: Record<string, unknown> = {},
) {
  const wrapper: VueWrapper = mount(asComponent(component), {
    props: { label: 'Closures', points, series: teams, ...props },
    attachTo: document.body,
  })
  mounted.push(wrapper)
  return { wrapper, chart: wrapper.vm as unknown as LineChartExposed }
}

const part = (wrapper: VueWrapper, name: string) =>
  wrapper.findAll(`[data-part="${name}"]`)
const texts = (wrapper: VueWrapper, selector: string) =>
  wrapper.findAll(selector).map((found) => found.text())
const button = (wrapper: VueWrapper, label: string) => {
  const match = wrapper
    .findAll<HTMLElement>('[role="toolbar"] button')
    .find((found) => found.text() === label)
  if (!match) throw new Error(`No legend button ${label}`)
  return match
}
const focusedName = () =>
  document.activeElement?.getAttribute('aria-label') ??
  document.activeElement?.textContent.trim()

async function press(key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  document.activeElement?.dispatchEvent(event)
  await nextTick()
  return event
}

/** Moves the mouse in the grid. Moves are read once per frame. */
async function hover(wrapper: VueWrapper, x: number) {
  wrapper.get('[role="grid"]').element.dispatchEvent(
    new PointerEvent('pointermove', {
      bubbles: true,
      pointerType: 'mouse',
      clientX: x,
      clientY: 200,
    }),
  )
  await new Promise((resolve) => requestAnimationFrame(resolve))
  await nextTick()
  await nextTick()
}
async function leave(wrapper: VueWrapper) {
  for (const target of ['[role="grid"]', '[data-part="plot"]'])
    wrapper
      .get(target)
      .element.dispatchEvent(
        new PointerEvent('pointerleave', { pointerType: 'mouse' }),
      )
  await nextTick()
  await nextTick()
}

describe.each(charts)('%s legend that hides series', (_name, component) => {
  it('stays a list without interactiveLegend', () => {
    const { wrapper } = setup(component)
    expect(wrapper.get('[data-part="legend"]').element.tagName).toBe('UL')
    expect(
      part(wrapper, 'legend-item').map((item) => item.element.tagName),
    ).toEqual(['LI', 'LI', 'LI'])
    expect(wrapper.html()).not.toMatch(/data-hidden|data-dimmed|aria-pressed/)
  })

  it('is a toolbar of pressed buttons with one Tab stop', async () => {
    const { wrapper } = setup(component, { interactiveLegend: true })
    const toolbar = wrapper.get('[role="toolbar"]')
    expect(toolbar.attributes('aria-label')).toBe('Series')
    const buttons = toolbar.findAll('button')
    expect(buttons.map((found) => found.text())).toEqual([
      'Platform',
      'Design',
      'Mobile',
    ])
    expect(buttons.map((found) => found.attributes('aria-pressed'))).toEqual([
      'true',
      'true',
      'true',
    ])
    expect(buttons.map((found) => found.attributes('type'))).toEqual([
      'button',
      'button',
      'button',
    ])
    const stops = () =>
      toolbar.findAll('button').map((found) => found.attributes('tabindex'))
    expect(stops()).toEqual(['0', '-1', '-1'])

    button(wrapper, 'Platform').element.focus()
    expect((await press('ArrowRight')).defaultPrevented).toBe(true)
    expect(focusedName()).toBe('Design')
    expect(stops()).toEqual(['-1', '0', '-1'])
    await press('End')
    expect(focusedName()).toBe('Mobile')
    await press('ArrowRight')
    expect(focusedName()).toBe('Platform')
    await press('ArrowLeft')
    expect(focusedName()).toBe('Mobile')
    await press('Home')
    expect(focusedName()).toBe('Platform')
    expect((await press('ArrowDown')).defaultPrevented).toBe(false)
    expect(
      (await press('ArrowRight', { ctrlKey: true })).defaultPrevented,
    ).toBe(false)
    expect(focusedName()).toBe('Platform')
  })

  it('swaps Left and Right in RTL', async () => {
    const { wrapper } = setup(component, {
      interactiveLegend: true,
      dir: 'rtl',
    })
    button(wrapper, 'Platform').element.focus()
    await press('ArrowLeft')
    expect(focusedName()).toBe('Design')
    await press('ArrowRight')
    expect(focusedName()).toBe('Platform')
  })

  it('takes a hidden series out of everything but the legend', async () => {
    const { wrapper } = setup(component, {
      interactiveLegend: true,
      valuesTable: 'visible',
      activatable: true,
    })
    const summary = () => wrapper.get('[data-part="summary"]').text()
    const before = summary()
    const design = () => ({
      drawn: wrapper
        .get('[data-part="series"][data-series-index="1"]')
        .attributes(),
      item: button(wrapper, 'Design').attributes('data-series-index'),
    })
    const shape = design()

    await button(wrapper, 'Platform').trigger('click')
    expect(wrapper.emitted('update:hiddenSeries')).toEqual([[['platform']]])
    expect(button(wrapper, 'Platform').attributes()).toMatchObject({
      'aria-pressed': 'false',
      'data-hidden': '',
    })
    // Design keeps its place, marker, dash and pattern.
    expect(design()).toEqual(shape)
    expect(
      part(wrapper, 'series').map((group) =>
        group.attributes('data-series-index'),
      ),
    ).toEqual(['1', '2'])
    expect(wrapper.get('[role="grid"]').attributes('aria-rowcount')).toBe('2')
    expect(
      part(wrapper, 'row').map((row) => [
        row.attributes('aria-rowindex'),
        row.attributes('aria-label'),
      ]),
    ).toEqual([
      ['1', 'Design'],
      ['2', 'Mobile'],
    ])
    expect(texts(wrapper, 'thead th')).not.toContain('Platform')
    expect(texts(wrapper, 'thead th')).toContain('Design')
    expect(summary()).toMatch(/2 series: Design, Mobile\./)
    expect(summary()).toMatch(/ Hidden: Platform\.$/)

    await button(wrapper, 'Platform').trigger('click')
    expect(wrapper.emitted('update:hiddenSeries')?.[1]).toEqual([[]])
    expect(summary()).toBe(before)
    expect(part(wrapper, 'row')).toHaveLength(3)
  })

  it('fits the automatic value range to the shown series', async () => {
    const { wrapper } = setup(component)
    const largest = () =>
      Math.max(
        ...texts(wrapper, '[data-part="tick"]').map(Number).filter(Boolean),
      )
    expect(largest()).toBeGreaterThanOrEqual(30)
    await wrapper.setProps({ hiddenSeries: ['mobile'] })
    expect(largest()).toBeLessThanOrEqual(10)
  })

  it('follows a bound value, keeps unknown keys and emits new arrays', async () => {
    const bound = Object.freeze(['gone', 'design'])
    const { wrapper } = setup(component, {
      interactiveLegend: true,
      hiddenSeries: bound,
    })
    expect(
      part(wrapper, 'row').map((row) => row.attributes('aria-label')),
    ).toEqual(['Platform', 'Mobile'])
    expect(wrapper.get('[data-part="summary"]').text()).toMatch(
      /Hidden: Design\.$/,
    )
    await button(wrapper, 'Mobile').trigger('click')
    // Controlled: nothing changes until the application says so.
    expect(part(wrapper, 'row')).toHaveLength(2)
    expect(wrapper.emitted('update:hiddenSeries')).toEqual([
      [['gone', 'design', 'mobile']],
    ])
    await button(wrapper, 'Design').trigger('click')
    expect(wrapper.emitted('update:hiddenSeries')?.[1]).toEqual([['gone']])
    // The series comes back hidden.
    await wrapper.setProps({ series: [...teams, entry('gone', 'Gone', [1])] })
    expect(button(wrapper, 'Gone').attributes('aria-pressed')).toBe('false')
  })

  it('counts the full list in what callbacks get', async () => {
    const seen = new Set<string>()
    const note = (from: string) => (slot: Record<string, unknown>) =>
      seen.add(
        `${from} ${String(slot['seriesKey'])} ${String(slot['seriesIndex'])}`,
      )
    const { wrapper, chart } = setup(component, {
      hiddenSeries: ['platform'],
      activatable: (slot: Record<string, unknown>) => {
        note('activatable')(slot)
        return slot['seriesIndex'] === 1
      },
      formatValue: (value: number, slot?: Record<string, unknown>) => {
        if (slot) note('format')(slot)
        return String(value)
      },
      messages: {
        cellName: (slot: Record<string, unknown>, value: string) => {
          note('name')(slot)
          return `${String(slot['seriesKey'])}: ${value}`
        },
        notOpenable: (slot: Record<string, unknown>) => {
          note('notOpenable')(slot)
          return 'no'
        },
      },
    })
    chart.focusPoint({ seriesKey: 'mobile', pointKey: 'w1' })
    await press('Enter')
    expect(wrapper.emitted('activate')).toBeUndefined()
    chart.focusPoint({ seriesKey: 'design', pointKey: 'w1' })
    await press('Enter')
    expect(wrapper.emitted('activate')).toHaveLength(1)
    expect([...seen].sort()).toEqual([
      'activatable design 1',
      'activatable mobile 2',
      'format design 1',
      'format mobile 2',
      'name design 1',
      'name mobile 2',
      'notOpenable mobile 2',
    ])
  })

  it('starts from defaultHiddenSeries and works without buttons', () => {
    const { wrapper } = setup(component, { defaultHiddenSeries: ['mobile'] })
    expect(part(wrapper, 'row')).toHaveLength(2)
    expect(
      part(wrapper, 'legend-item').map((item) =>
        item.attributes('data-hidden'),
      ),
    ).toEqual([undefined, undefined, ''])
  })

  it('repairs focus and the Tab stop when the focused series is hidden', async () => {
    const { wrapper, chart } = setup(component)
    chart.focusPoint({ seriesKey: 'design', pointKey: 'w2' })
    await wrapper.setProps({ hiddenSeries: ['design'] })
    await nextTick()
    expect(focusedName()).toMatch(/^Mobile, Week 2: 30/)
    expect(chart.focusPoint({ seriesKey: 'design', pointKey: 'w2' })).toBe(
      false,
    )
  })

  it.each([
    ['the plot', '[role="gridcell"][tabindex="0"]'],
    ['the table', '[data-part="table-button"]'],
    ['the table button', '[data-part="table-toggle"]'],
  ])('says so when all are hidden, with focus in %s', async (_where, from) => {
    const { wrapper, chart } = setup(component, {
      interactiveLegend: true,
      activatable: true,
      valuesTableOpen: true,
    })
    wrapper.get<HTMLElement>(from).element.focus()
    await wrapper.setProps({ hiddenSeries: ['platform', 'design', 'mobile'] })
    await nextTick()
    const text = wrapper.get('[data-part="all-hidden"]')
    expect(text.text()).toBe('No series shown')
    expect(document.activeElement).toBe(text.element)
    expect(wrapper.get('[data-part="status"]').text()).toBe('No series shown')
    expect(wrapper.get('[data-part="summary"]').text()).toBe(
      'Hidden: Platform, Design, Mobile.',
    )
    for (const gone of ['plot', 'grid', 'table', 'table-toggle', 'empty'])
      expect(part(wrapper, gone)).toHaveLength(0)
    expect(wrapper.findAll('[role="toolbar"] button')).toHaveLength(3)
    expect(chart.focusPlot()).toBe(false)

    await wrapper.setProps({ hiddenSeries: ['platform'] })
    await nextTick()
    expect(focusedName()).toMatch(/^Design, Week 1: 2/)
  })

  it('keeps focus on the legend while the last series goes and comes back', async () => {
    const { wrapper } = setup(component, {
      interactiveLegend: true,
      defaultHiddenSeries: ['platform', 'design'],
    })
    const mobile = button(wrapper, 'Mobile')
    mobile.element.focus()
    await mobile.trigger('click')
    expect(part(wrapper, 'all-hidden')).toHaveLength(1)
    expect(document.activeElement).toBe(mobile.element)
    // A toggle is announced by its pressed state only.
    expect(wrapper.get('[data-part="status"]').text()).toBe('')
    await mobile.trigger('click')
    expect(part(wrapper, 'row')).toHaveLength(1)
    expect(document.activeElement).toBe(mobile.element)
  })

  it('dims the other shown series while a button has the pointer', async () => {
    const { wrapper } = setup(component, {
      interactiveLegend: true,
      defaultHiddenSeries: ['mobile'],
    })
    const over = (label: string, pointerType = 'mouse') =>
      button(wrapper, label).element.dispatchEvent(
        new PointerEvent('pointerover', { bubbles: true, pointerType }),
      )
    const dimmed = () =>
      wrapper
        .findAll('[data-part="series"][data-dimmed]')
        .map((group) => group.attributes('data-series-index'))
    over('Platform')
    await nextTick()
    expect(dimmed()).toEqual(['1'])
    // A hidden series has nothing to point out.
    over('Mobile')
    await nextTick()
    expect(dimmed()).toEqual([])
    over('Design', 'touch')
    await nextTick()
    expect(dimmed()).toEqual([])
    over('Design')
    await nextTick()
    expect(dimmed()).toEqual(['0'])
    wrapper
      .get('[role="toolbar"]')
      .element.dispatchEvent(new PointerEvent('pointerleave'))
    await nextTick()
    expect(dimmed()).toEqual([])
  })

  it('gives the readout slot the place in the full list', async () => {
    const seen = vi.fn<(rows: readonly LineChartReadoutRow[]) => void>()
    const wrapper: VueWrapper = mount(asComponent(component), {
      props: {
        label: 'Closures',
        points,
        series: teams,
        hiddenSeries: ['platform'],
      },
      slots: {
        readout: (props: { rows: readonly LineChartReadoutRow[] }) => {
          seen(props.rows)
          return ''
        },
      },
      attachTo: document.body,
    })
    mounted.push(wrapper)
    ;(wrapper.vm as unknown as LineChartExposed).focusPlot()
    await nextTick()
    expect(seen.mock.lastCall?.[0].map((row) => row.seriesIndex)).toEqual([
      1, 2,
    ])
  })

  it('keeps its layout while the linked point moves', async () => {
    // Only the axis formats a value without an observation.
    const formatValue = vi.fn(
      (...call: [value: number, observation?: unknown]) => String(call[0]),
    )
    const axisTexts = () =>
      formatValue.mock.calls.filter((call) => call[1] === undefined).length
    const wrapper = mount(asComponent(component), {
      props: { label: 'Closures', points, series: teams, formatValue },
    })
    mounted.push(wrapper)
    await nextTick()
    const before = axisTexts()
    expect(before).toBeGreaterThan(0)
    await wrapper.setProps({ linkedPoint: 'w2' })
    expect(wrapper.get('[data-part="readout-heading"]').text()).toBe('Week 2')
    expect(axisTexts()).toBe(before)
  })

  it('hydrates with hidden series, a toolbar and a link', async () => {
    const app = () =>
      createSSRApp({
        render: () =>
          h(asComponent(component), {
            label: 'Closures',
            points,
            series: teams,
            interactiveLegend: true,
            defaultHiddenSeries: ['platform'],
            linkedPoint: 'w2',
          }),
      })
    const container = document.createElement('div')
    container.innerHTML = await renderToString(app())
    document.body.append(container)
    expect(container.querySelectorAll('[data-part="row"]')).toHaveLength(2)
    expect(
      container.querySelector('[data-part="readout-heading"]')?.textContent,
    ).toBe('Week 2')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const instance = app()
    instance.mount(container)
    await nextTick()
    expect([...warn.mock.calls, ...error.mock.calls]).toEqual([])
    instance.unmount()
  })
})

describe('GhostBarChart with a hidden series', () => {
  const row = (wrapper: VueWrapper) => texts(wrapper, 'tbody tr:first-child td')

  it('adds up the shown series only', async () => {
    const { wrapper } = setup(GhostBarChart, { valuesTable: 'visible' })
    expect(row(wrapper)).toEqual(['4', '2', '20', '26'])
    await wrapper.setProps({ hiddenSeries: ['mobile'] })
    expect(row(wrapper)).toEqual(['4', '2', '6'])
    // Week 3 is incomplete because of Platform only.
    expect(wrapper.html()).toContain('incomplete')
    await wrapper.setProps({ hiddenSeries: ['platform'] })
    expect(wrapper.html()).not.toContain('incomplete')
    // One series has no total, and keeps the legend it was chosen in.
    await wrapper.setProps({ hiddenSeries: ['platform', 'mobile'] })
    expect(row(wrapper)).toEqual(['2'])
    expect(part(wrapper, 'legend-item')).toHaveLength(3)
  })

  it('keeps the pattern in the sample of a hidden series', () => {
    const { wrapper } = setup(GhostBarChart, { hiddenSeries: ['design'] })
    const fills = wrapper
      .findAll('[data-part="legend-sample"] > path')
      .map((path) => path.attributes('fill') ?? '')
    const ids = fills.flatMap((fill) => /url\(#(.+)\)/.exec(fill)?.[1] ?? [])
    expect(ids.length).toBeGreaterThan(0)
    for (const id of ids)
      expect(document.querySelectorAll(`[id="${id}"]`)).toHaveLength(1)
  })

  it('takes a column out of horizontal rows', async () => {
    const { wrapper } = setup(GhostBarChart, {
      orientation: 'horizontal',
      hiddenSeries: ['platform'],
    })
    const grid = wrapper.get('[role="grid"]')
    expect(grid.attributes('aria-colcount')).toBe('2')
    expect(grid.attributes('aria-rowcount')).toBe('4')
    await wrapper.setProps({ hiddenSeries: [] })
    expect(grid.attributes('aria-colcount')).toBe('3')
  })
})

describe('linked charts', () => {
  /* A line chart and a bar chart that share one key, as in the guide. */
  function link(options: { initial?: string } = {}) {
    const week = shallowRef<string | undefined>(options.initial)
    const log: (string | undefined)[] = []
    const line = shallowRef<LineChartExposed | null>(null)
    const bar = shallowRef<LineChartExposed | null>(null)
    const Host = defineComponent({
      setup() {
        const shared = (name: string) => ({
          points,
          series: teams,
          linkedPoint: week.value,
          onInspect: (ref: LineChartPointRef | undefined) => {
            log.push(ref && `${name} ${ref.seriesKey} ${ref.pointKey}`)
            week.value = ref?.pointKey
          },
        })
        return () => [
          h('section', { id: 'line' }, [
            h(GhostLineChart, {
              ref: line,
              label: 'Closures',
              ...shared('line'),
            }),
          ]),
          h('section', { id: 'bar' }, [
            h(GhostBarChart, { ref: bar, label: 'Backlog', ...shared('bar') }),
          ]),
          h('button', { id: 'outside' }),
        ]
      },
    })
    const wrapper: VueWrapper = mount(Host, { attachTo: document.body })
    mounted.push(wrapper)
    const charted = (id: string) =>
      wrapper.get(`#${id} > div`) as unknown as VueWrapper
    const headings = () =>
      ['line', 'bar'].map((id) => {
        const found = wrapper.find(`#${id} [data-part="readout-heading"]`)
        return found.exists() ? found.text() : undefined
      })
    const settle = async () => {
      for (let i = 0; i < 4; i++) await nextTick()
    }
    return { wrapper, week, log, line, bar, charted, headings, settle }
  }
  const X = { w1: 60, w4: 560 }

  it('shows the point of the other chart and changes nothing else there', async () => {
    const { wrapper, line, log, headings, settle } = link()
    const other = () =>
      wrapper
        .findAll('#bar [role="gridcell"]')
        .map((cell) => cell.attributes('tabindex'))
    const stops = other()
    line.value?.focusPoint({ seriesKey: 'design', pointKey: 'w2' })
    await settle()
    expect(headings()).toEqual(['Week 2', 'Week 2'])
    expect(log).toEqual(['line design w2'])
    expect(other()).toEqual(stops)
    expect(wrapper.find('#bar [data-part="guide"]').exists()).toBe(true)
    expect(
      wrapper.find('#bar [data-part="cell"][data-inspected]').exists(),
    ).toBe(false)
    expect(wrapper.get('#bar [data-part="status"]').text()).toBe('')
    expect(texts(wrapper, '#bar [data-part="readout-row"]')).toEqual([
      'Platform 5',
      'Design 1',
      'Mobile 30',
    ])

    await press('ArrowRight')
    await settle()
    expect(headings()).toEqual(['Week 3', 'Week 3'])
    // Another series at the same point is another observation, not another link.
    await press('ArrowDown')
    await settle()
    expect(log).toEqual(['line design w2', 'line design w3', 'line mobile w3'])
    expect(headings()).toEqual(['Week 3', 'Week 3'])
  })

  it('lets the latest change win, and leaving is not a change', async () => {
    const { line, log, charted, headings, settle } = link()
    line.value?.focusPoint({ seriesKey: 'platform', pointKey: 'w2' })
    await settle()
    await hover(charted('bar'), X.w4)
    await settle()
    expect(headings()).toEqual(['Week 4', 'Week 4'])
    expect(log.at(-1)).toMatch(/^bar .* w4$/)
    const { length } = log
    // The line chart's focus leaves after its point was replaced.
    document.querySelector<HTMLElement>('#outside')?.focus()
    await settle()
    expect(log).toHaveLength(length)
    expect(headings()).toEqual(['Week 4', 'Week 4'])
    await leave(charted('bar'))
    await settle()
    expect(log).toHaveLength(length + 1)
    expect(log.at(-1)).toBeUndefined()
    expect(headings()).toEqual([undefined, undefined])
  })

  it('goes back to the focused point when the pointer leaves the same chart', async () => {
    const { line, log, charted, headings, settle } = link()
    line.value?.focusPoint({ seriesKey: 'platform', pointKey: 'w2' })
    await settle()
    await hover(charted('line'), X.w4)
    await settle()
    expect(headings()).toEqual(['Week 4', 'Week 4'])
    await leave(charted('line'))
    await settle()
    expect(headings()).toEqual(['Week 2', 'Week 2'])
    expect(log.at(-1)).toBe('line platform w2')
  })

  it('takes over from a link at the very value that has focus', async () => {
    const { line, week, log, charted, headings, settle } = link()
    line.value?.focusPoint({ seriesKey: 'mobile', pointKey: 'w4' })
    await settle()
    week.value = 'w1'
    await settle()
    expect(headings()).toEqual(['Week 1', 'Week 1'])
    // The largest value is at the top, so aim there.
    charted('line')
      .get('[role="grid"]')
      .element.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          pointerType: 'mouse',
          clientX: X.w4,
          clientY: 0,
        }),
      )
    await new Promise((resolve) => requestAnimationFrame(resolve))
    await settle()
    expect(log.at(-1)).toBe('line mobile w4')
    expect(headings()).toEqual(['Week 4', 'Week 4'])
  })

  it('leaves Escape to the chart that is inspected', async () => {
    const { line, headings, settle } = link()
    line.value?.focusPoint({ seriesKey: 'mobile', pointKey: 'w4' })
    await settle()
    expect(headings()).toEqual(['Week 4', 'Week 4'])
    await press('Escape')
    await settle()
    expect(headings()).toEqual([undefined, undefined])
  })

  it('closes both readouts with one Escape', async () => {
    const { line, log, charted, headings, settle } = link()
    line.value?.focusPoint({ seriesKey: 'mobile', pointKey: 'w4' })
    await settle()
    // The pointer is on the same point in the other chart: both inspect it.
    await hover(charted('bar'), X.w4)
    await settle()
    expect(headings()).toEqual(['Week 4', 'Week 4'])
    await press('Escape')
    await settle()
    expect(headings()).toEqual([undefined, undefined])
    expect(log.at(-1)).toBeUndefined()
    expect(document.activeElement?.getAttribute('role')).toBe('gridcell')
    // The next value shows both again.
    await press('ArrowLeft')
    await settle()
    expect(headings()).toEqual(['Week 3', 'Week 3'])
  })

  it('hides when the application clears the key', async () => {
    const { line, week, log, headings, settle } = link()
    line.value?.focusPoint({ seriesKey: 'platform', pointKey: 'w1' })
    await settle()
    const { length } = log
    week.value = undefined
    await settle()
    expect(headings()).toEqual([undefined, undefined])
    expect(log).toHaveLength(length)
    week.value = 'w3'
    await settle()
    expect(headings()).toEqual(['Week 3', 'Week 3'])
    expect(log).toHaveLength(length)
  })

  it('shows nothing for an unknown key', async () => {
    const { headings, wrapper, settle, log } = link({ initial: 'nope' })
    await settle()
    expect(headings()).toEqual([undefined, undefined])
    expect(wrapper.find('[data-part="guide"]').exists()).toBe(false)
    expect(log).toEqual([])
  })

  it('reports to an application that links nothing', async () => {
    const { wrapper, chart } = setup(GhostLineChart)
    chart.focusPlot()
    await nextTick()
    document.body.tabIndex = -1
    ;(document.activeElement as HTMLElement).blur()
    await nextTick()
    expect(wrapper.emitted('inspect')).toEqual([
      [{ seriesKey: 'platform', pointKey: 'w1' }],
      [undefined],
    ])
  })
})
