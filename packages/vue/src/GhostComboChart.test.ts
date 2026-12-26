import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type { BarChartSeries } from './ghost-bar-chart'
import type {
  GhostComboChartActivation,
  GhostComboChartExposed,
  GhostComboChartMeasuredObservation,
  GhostComboChartReadoutSlotProps,
} from './ghost-combo-chart'
import type { LineChartSeries } from './ghost-line-chart'
import GhostComboChart from './GhostComboChart.vue'

/*
 * GhostComboChart behavior (docs/components/combo-chart-spec.md, "Test plan").
 * jsdom has no layout, so the chart keeps its `initialSize` layout.
 */

const points = [
  { key: 'w1', label: 'Week 1' },
  { key: 'w2', label: 'Week 2' },
  { key: 'w3', label: 'Week 3' },
]
const values = (...numbers: (number | undefined)[]) =>
  numbers.flatMap((value, i) =>
    value === undefined ? [] : [{ pointKey: `w${String(i + 1)}`, value }],
  )
const bars: BarChartSeries[] = [
  { key: 'web', label: 'Web', values: values(12, 9, 0) },
  { key: 'app', label: 'App', values: values(4, undefined, 0) },
]
const lines: LineChartSeries[] = [
  { key: 'errors', label: 'Error rate', values: values(2.1, 1.5, undefined) },
]
const twoAxes = {
  valueAxis: {
    label: 'Deployments',
    formatValue: (value: number) => `${String(value)} deploys`,
  },
  lineAxis: {
    label: 'Errors per 1,000',
    formatValue: (value: number) => `${String(value)} ‰`,
  },
}

let wrapper: VueWrapper | undefined
afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.restoreAllMocks()
})

function mountChart(
  props: Record<string, unknown> = {},
  slots: Record<string, unknown> = {},
) {
  const chart = shallowRef<GhostComboChartExposed | null>(null)
  const activations: GhostComboChartActivation[] = []
  const Host = defineComponent({
    props: { extra: { type: Object, default: () => ({}) } },
    setup: (host) => () =>
      h(
        GhostComboChart,
        {
          ref: chart,
          label: 'Releases',
          points,
          bars,
          lines,
          onActivate: (activation: GhostComboChartActivation) => {
            activations.push(activation)
          },
          ...host.extra,
        },
        slots,
      ),
  })
  const mounted = mount(Host, {
    props: { extra: props },
    attachTo: document.body,
  })
  wrapper = mounted
  const part = (name: string) => mounted.findAll(`[data-part="${name}"]`)
  const texts = (name: string) =>
    part(name).map((entry) => entry.text().replace(/\s+/g, ' '))
  const names = () =>
    part('cell').map((entry) => entry.attributes('aria-label') ?? '')
  const cell = (label: string) => {
    const found = part('cell').find((entry) =>
      entry.attributes('aria-label')?.startsWith(label),
    )
    if (!found) throw new Error(`No cell for ${label}`)
    return found
  }
  const focused = () => document.activeElement?.getAttribute('aria-label') ?? ''
  const press = async (key: string, options = {}) => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, ...options }),
    )
    await nextTick()
  }
  const table = () =>
    mounted.findAll('tr').map((row) =>
      row
        .findAll('th, td')
        .map((entry) => entry.text().replace(/\s+/g, ' '))
        .join(' | '),
    )
  const set = (extra: Record<string, unknown>) => mounted.setProps({ extra })
  return {
    chart,
    activations,
    part,
    texts,
    names,
    cell,
    focused,
    press,
    table,
    set,
    mounted,
  }
}

const ticksOf = (chart: ReturnType<typeof mountChart>, axis: string) =>
  chart
    .part(axis)
    .flatMap((group) =>
      group.findAll('[data-part="tick"]').map((tick) => tick.text()),
    )

describe('units', () => {
  it('are in names, readout, table, ticks and legend, by axis', async () => {
    const chart = mountChart({ ...twoAxes, valuesTable: 'visible' })
    expect(chart.names()).toEqual([
      'Web, Week 1: 12 deploys, total 16 deploys',
      'Web, Week 2: 9 deploys, total 9 deploys, incomplete',
      'Web, Week 3: 0 deploys, total 0 deploys',
      'App, Week 1: 4 deploys, total 16 deploys',
      'App, Week 2: No data, total 9 deploys, incomplete',
      'App, Week 3: 0 deploys, total 0 deploys',
      'Error rate, Week 1: 2.1 ‰',
      'Error rate, Week 2: 1.5 ‰',
      'Error rate, Week 3: No data',
    ])
    expect(chart.texts('legend-item')).toEqual([
      'Web',
      'App',
      'Error rate (Errors per 1,000)',
    ])
    expect(ticksOf(chart, 'axis-value')).toContain('0 deploys')
    expect(ticksOf(chart, 'axis-line-value')).toContain('0 ‰')
    expect(chart.texts('axis-title')).toEqual([
      'Deployments',
      'Errors per 1,000',
    ])
    expect(chart.table()).toEqual([
      'Point | Web | App | Total | Error rate',
      'Week 1 | 12 deploys | 4 deploys | 16 deploys | 2.1 ‰',
      expect.stringMatching(
        /^Week 2 \| 9 deploys \| No data \| 9 deploys.* \| 1\.5 ‰$/,
      ),
      'Week 3 | 0 deploys | 0 deploys | 0 deploys | No data',
    ])
    chart.chart.value?.focusPoint({ seriesKey: 'errors', pointKey: 'w1' })
    await nextTick()
    expect(chart.texts('readout')).toEqual([
      'Week 1Web 12 deploysApp 4 deploysTotal 16 deploysError rate 2.1 ‰',
    ])
  })

  it('are of the one axis without lineAxis', () => {
    const chart = mountChart({ valueAxis: twoAxes.valueAxis })
    expect(chart.names()[6]).toBe('Error rate, Week 1: 2.1 deploys')
    expect(chart.texts('legend-item')[2]).toBe('Error rate')
    expect(chart.part('axis-line-value')).toHaveLength(0)
  })

  it('come with the observation for a value, and without for ticks and totals', () => {
    const seen = new Map<string, number>()
    const formatValue = (
      value: number,
      observation?: GhostComboChartMeasuredObservation,
    ) => {
      const key = observation
        ? `${observation.kind} ${observation.series.key}`
        : 'none'
      seen.set(key, (seen.get(key) ?? 0) + 1)
      return String(value)
    }
    mountChart({ valueAxis: { formatValue } })
    expect([...seen.keys()].sort()).toEqual([
      'bar app',
      'bar web',
      'line errors',
      'none',
    ])
  })
})

describe('totals', () => {
  it('add up shown bars only', async () => {
    const chart = mountChart({
      bars: [
        ...bars,
        { key: 'api', label: 'API', values: values(100, 100, 100) },
      ],
      valuesTable: 'visible',
      hiddenSeries: ['api'],
    })
    expect(chart.names()[0]).toBe('Web, Week 1: 12, total 16')
    expect(chart.table()[2]).toMatch(/^Week 2 \| 9 \| No data \| 9.+ \| 1\.5$/)
    // One bar series is its own total.
    await chart.set({ valuesTable: 'visible', hiddenSeries: ['app'] })
    expect(chart.table()[0]).toBe('Point | Web | Error rate')
    expect(chart.names()[0]).toBe('Web, Week 1: 12')
  })

  it('are off side by side, unless asked for', async () => {
    const chart = mountChart({ barLayout: 'grouped' })
    expect(chart.names()[0]).toBe('Web, Week 1: 12')
    await chart.set({ barLayout: 'grouped', totals: true })
    expect(chart.names()[0]).toBe('Web, Week 1: 12, total 16')
    await chart.set({ totals: false })
    expect(chart.names()[0]).toBe('Web, Week 1: 12')
  })
})

describe('drawing', () => {
  it('counts colors through both lists, and cues within each', () => {
    const chart = mountChart()
    expect(
      chart
        .part('series')
        .map((group) => [
          group.attributes('data-kind'),
          group.attributes('data-series-index'),
          group.attributes('data-pattern') ?? group.attributes('data-marker'),
          group.attributes('data-dash'),
        ]),
    ).toEqual([
      ['bar', '0', 'solid', undefined],
      ['bar', '1', expect.any(String), undefined],
      ['line', '2', 'circle', 'solid'],
    ])
  })

  it('draws a casing under each line and marker', () => {
    const chart = mountChart()
    const d = (name: string) =>
      chart.part(name).map((path) => path.attributes('d'))
    expect(d('line-casing')).toEqual(d('line'))
    expect(d('marker-casing')).toEqual(d('marker'))
    expect(
      chart.part('line-casing').every((path) => {
        const { stroke } = path.attributes()
        return stroke === 'Canvas'
      }),
    ).toBe(true)
  })

  it('marks a missing bar, a column of zeros and a lone point', () => {
    const chart = mountChart({
      lines: [{ key: 'l', label: 'L', values: values(1, undefined, 2) }],
    })
    expect(chart.part('incomplete-mark')).toHaveLength(1)
    expect(chart.part('zero-mark')).toHaveLength(1)
    expect(chart.part('line')).toHaveLength(0)
    expect(
      chart.part('marker').map((m) => m.attributes('data-isolated')),
    ).toEqual(['', ''])
  })

  it('puts the axis of the lines at the end side in both directions', async () => {
    const chart = mountChart({ ...twoAxes, dir: 'ltr' })
    const anchor = (axis: string) =>
      chart.part(axis)[0]?.find('[data-part="tick"]').attributes('text-anchor')
    expect([anchor('axis-value'), anchor('axis-line-value')]).toEqual([
      'end',
      'start',
    ])
    await chart.set({ ...twoAxes, dir: 'rtl' })
    expect([anchor('axis-value'), anchor('axis-line-value')]).toEqual([
      'start',
      'end',
    ])
  })

  it('has grid lines for the axis of the bars only', () => {
    const chart = mountChart(twoAxes)
    expect(chart.part('gridline')).toHaveLength(
      ticksOf(chart, 'axis-value').length,
    )
  })

  it('keeps an axis while all its series are hidden', () => {
    const chart = mountChart({ ...twoAxes, hiddenSeries: ['errors'] })
    expect(chart.part('axis-line-value')).toHaveLength(1)
    expect(chart.texts('axis-title')).toContain('Errors per 1,000')
    expect(chart.part('row')).toHaveLength(2)
  })
})

describe('keys and activation', () => {
  it('pass the bars and then the lines, over missing values', async () => {
    const chart = mountChart({ dir: 'ltr' })
    ;(chart.cell('Web, Week 2').element as HTMLElement).focus()
    const path: string[] = []
    for (const key of [
      'ArrowDown',
      'ArrowDown',
      'ArrowDown',
      'ArrowRight',
      'ArrowUp',
      'ArrowUp',
      'ArrowUp',
    ]) {
      await chart.press(key)
      path.push(chart.focused().split(':')[0] ?? '')
    }
    expect(path).toEqual([
      'App, Week 2',
      'Error rate, Week 2',
      'Error rate, Week 2',
      'Error rate, Week 3',
      'App, Week 3',
      'Web, Week 3',
      'Web, Week 3',
    ])
  })

  it('emit the kind and the records', async () => {
    const chart = mountChart({ activatable: true })
    ;(chart.cell('App, Week 1').element as HTMLElement).focus()
    await chart.press('Enter')
    await chart.press('ArrowDown')
    await chart.press('Enter')
    expect(chart.activations).toEqual([
      {
        kind: 'bar',
        seriesKey: 'app',
        pointKey: 'w1',
        series: bars[1],
        point: points[0],
        value: 4,
        origin: 'plot',
      },
      {
        kind: 'line',
        seriesKey: 'errors',
        pointKey: 'w1',
        series: lines[0],
        point: points[0],
        value: 2.1,
        origin: 'plot',
      },
    ])
    expect(chart.activations[1]?.series).toBe(lines[0])
  })

  it('activate a line from the table, and mark the opened value', async () => {
    const chart = mountChart({
      valuesTable: 'visible',
      openedPoint: { seriesKey: 'errors', pointKey: 'w2' },
      activatable: ({ kind }: GhostComboChartMeasuredObservation) =>
        kind === 'line',
    })
    const buttons = chart.part('table-button')
    expect(buttons.map((button) => button.text())).toEqual([
      '2.1, Error rate, Week 1',
      '1.5, Error rate, Week 2',
    ])
    expect(buttons[1]?.attributes('aria-current')).toBe('true')
    expect(chart.cell('Error rate, Week 2').attributes('aria-current')).toBe(
      'true',
    )
    await buttons[0]?.trigger('click')
    expect(chart.activations[0]).toMatchObject({
      kind: 'line',
      origin: 'table',
    })
  })

  it('say when there is nothing to open', async () => {
    const chart = mountChart({
      activatable: ({ kind }: GhostComboChartMeasuredObservation) =>
        kind === 'line',
    })
    ;(chart.cell('Error rate, Week 3').element as HTMLElement).focus()
    await chart.press('Enter')
    expect(chart.texts('status')[0]).toMatch(/^No data for Error rate, Week 3/)
    await chart.press('ArrowUp')
    await chart.press('Enter')
    expect(chart.texts('status')[0]).toBe('App, Week 3 cannot be opened.')
    expect(chart.activations).toEqual([])
  })
})

describe('texts and slots', () => {
  it('summarize both lists and what is hidden', async () => {
    const chart = mountChart()
    expect(chart.texts('summary')).toEqual([
      'Combined chart. 2 bar series: Web, App. 1 line series: Error rate. 3 points from Week 1 to Week 3. Use the arrow keys to inspect values.',
    ])
    await chart.set({ hiddenSeries: ['errors'] })
    expect(chart.texts('summary')).toEqual([
      'Combined chart. 2 bar series: Web, App. 3 points from Week 1 to Week 3. Use the arrow keys to inspect values. Hidden: Error rate.',
    ])
    await chart.set({ hiddenSeries: ['errors', 'web', 'app'] })
    expect(chart.part('all-hidden')).toHaveLength(1)
    expect(chart.part('plot')).toHaveLength(0)
  })

  it('give the readout slot rows with their cues', async () => {
    let slot: GhostComboChartReadoutSlotProps | undefined
    const chart = mountChart(
      {},
      {
        readout: (props: GhostComboChartReadoutSlotProps) => {
          slot = props
          return 'own'
        },
      },
    )
    ;(chart.cell('Error rate, Week 2').element as HTMLElement).focus()
    await nextTick()
    expect(slot?.activeSeriesKey).toBe('errors')
    expect(slot?.total).toMatchObject({ value: 9, incomplete: true })
    expect(slot?.rows).toEqual([
      expect.objectContaining({
        kind: 'bar',
        seriesIndex: 0,
        pattern: 'solid',
      }),
      expect.objectContaining({
        kind: 'bar',
        seriesIndex: 1,
        value: undefined,
        text: 'No data',
      }),
      expect.objectContaining({
        kind: 'line',
        seriesIndex: 2,
        marker: 'circle',
        dash: 'solid',
        text: '1.5',
      }),
    ])
  })

  it('work with one list empty, and are empty without both', async () => {
    const chart = mountChart({ bars: [] })
    expect(chart.names()).toHaveLength(3)
    expect(chart.part('empty')).toHaveLength(0)
    await chart.set({ lines: [] })
    expect(chart.names()).toHaveLength(6)
    await chart.set({ lines: [], bars: [] })
    expect(chart.texts('empty')).toEqual(['No data to chart'])
  })
})

it('hides a series with its legend button, and shows a linked point', async () => {
  const chart = mountChart({ interactiveLegend: true, linkedPoint: 'w2' })
  expect(chart.texts('readout-heading')).toEqual(['Week 2'])
  await chart.part('legend-item')[2]?.trigger('click')
  expect(chart.part('row')).toHaveLength(2)
  expect(chart.part('marker')).toHaveLength(0)
  expect(chart.part('legend-item')[2]?.attributes('aria-pressed')).toBe('false')
})

it('starts with the table open, and is controlled from outside', async () => {
  const chart = mountChart({ defaultValuesTableOpen: true })
  expect(chart.part('table')).toHaveLength(1)
  await chart.part('table-toggle')[0]?.trigger('click')
  expect(chart.part('table')).toHaveLength(0)
  await chart.set({ valuesTableOpen: true })
  expect(chart.part('table')).toHaveLength(1)
})

it('renders the same markup on the server and hydrates it', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const App = () =>
    h(GhostComboChart, { label: 'Releases', points, bars, lines, ...twoAxes })
  const host = document.createElement('div')
  host.innerHTML = await renderToString(createSSRApp(App))
  expect(host.querySelectorAll('[role="gridcell"]')).toHaveLength(9)
  const app = createSSRApp(App)
  app.mount(host)
  await nextTick()
  expect(error).not.toHaveBeenCalled()
  expect(warn).not.toHaveBeenCalled()
  app.unmount()
})

describe('development warnings', () => {
  const warningsOf = (props: Record<string, unknown>) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountChart(props)
    return warn.mock.calls.map((call) => String(call[0])).join('\n')
  }
  const axes = (bar?: [number, number], line?: [number, number]) => ({
    valueAxis: { label: 'A', domain: bar },
    lineAxis: { label: 'B', domain: line },
  })
  it('name a key that both lists use, and drop the line', () => {
    const both = [{ key: 'web', label: 'Web', values: values(1) }]
    expect(warningsOf({ lines: both })).toContain('GHOST243')
    expect(document.querySelectorAll('[role="row"]')).toHaveLength(2)
  })
  it('name a second value, and one that cannot be used', () => {
    const line = (...list: object[]) => ({
      lines: [{ key: 'l', label: 'L', values: list }],
    })
    const one = { pointKey: 'w1', value: 1 }
    expect(warningsOf(line(one, one))).toContain('GHOST244')
    expect(warningsOf(line({ pointKey: 'w1', value: NaN }))).toContain(
      'GHOST245',
    )
  })
  it('name a value past a domain, on each axis', () => {
    expect(warningsOf(axes([0, 10]))).toMatch(/GHOST246.*"web"/)
    expect(warningsOf(axes(undefined, [0, 2]))).toMatch(/GHOST246.*"errors"/)
  })
  it('name a domain without 0, one that is extended, and a missing title', () => {
    expect(warningsOf(axes([5, 20]))).toContain('GHOST247')
    expect(warningsOf(axes([0, 20], [-5, 5]))).toMatch(
      /GHOST248.*valueAxis as \[-20, 20\]/,
    )
    expect(warningsOf({ lineAxis: {} })).toMatch(/GHOST249.*valueAxis/)
  })
  it('say nothing about a title that is empty on purpose', () => {
    expect(
      warningsOf({ valueAxis: { label: '' }, lineAxis: { label: '' } }),
    ).toBe('')
  })
})
