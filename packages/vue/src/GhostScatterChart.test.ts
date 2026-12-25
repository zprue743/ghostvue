import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type {
  GhostScatterChartActivation,
  GhostScatterChartExposed,
  GhostScatterChartReadoutSlotProps,
  GhostScatterChartSeries,
} from './ghost-scatter-chart'
import GhostScatterChart from './GhostScatterChart.vue'

/*
 * GhostScatterChart behavior (docs/components/scatter-chart-spec.md, "Test
 * plan"). jsdom has no layout, so the chart keeps its `initialSize` layout, and
 * a pointer position is one of that layout.
 */

const series: GhostScatterChartSeries[] = [
  {
    key: 'platform',
    label: 'Platform',
    points: [
      { key: '1042', label: 'GV-1042', x: 620, y: 31, size: 31 },
      { key: '1041', label: 'GV-1041', x: 120, y: 3, size: 8 },
      { key: '1046', label: 'GV-1046', x: 210, y: 7 },
    ],
  },
  {
    key: 'design',
    label: 'Design',
    points: [
      { key: '1041', label: 'GV-2041', x: 130, y: 9, size: 0 },
      { key: '1055', label: 'GV-1055', x: 590, y: 28, size: 24 },
    ],
  },
]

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
  const chart = shallowRef<GhostScatterChartExposed | null>(null)
  const activations: GhostScatterChartActivation[] = []
  const Host = defineComponent({
    props: { extra: { type: Object, default: () => ({}) } },
    setup: (host) => () =>
      h(
        GhostScatterChart,
        {
          ref: chart,
          label: 'Review time by change size',
          xLabel: 'Lines changed',
          yLabel: 'Hours to review',
          series,
          activatable: true,
          onActivate: (activation: GhostScatterChartActivation) => {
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
  const texts = (name: string) => part(name).map((entry) => entry.text())
  const cell = (label: string) => {
    const found = part('cell').find((entry) =>
      entry.attributes('aria-label')?.includes(label),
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
  const set = (extra: Record<string, unknown>) => mounted.setProps({ extra })
  return { chart, activations, part, texts, cell, focused, press, set, mounted }
}

/* A mouse at the center of a cell's box, in the layout's own pixels. */
async function pointAt(
  chart: ReturnType<typeof mountChart>,
  type: string,
  { x, y }: { x: number; y: number },
) {
  const grid = chart.part('grid')[0]
  if (!grid) throw new Error('No grid')
  const event = new MouseEvent(type, {
    clientX: x,
    clientY: y,
    bubbles: true,
    button: 0,
  })
  Object.assign(event, { pointerId: 1, pointerType: 'mouse', isPrimary: true })
  grid.element.dispatchEvent(event)
  await new Promise((resolve) => requestAnimationFrame(resolve))
  await nextTick()
}

function centerOf(chart: ReturnType<typeof mountChart>, label: string) {
  const { left, top, width, height } = (
    chart.cell(label).element as HTMLElement
  ).style
  const grid = (chart.part('grid')[0]?.element as HTMLElement).style
  const [w, h] = [640, 320]
  const share = (value: string) => parseFloat(value) / 100
  const region = {
    x: share(grid.left) * w,
    y: share(grid.top) * h,
    w: share(grid.width) * w,
    h: share(grid.height) * h,
  }
  return {
    x: region.x + (share(left) + share(width) / 2) * region.w,
    y: region.y + (share(top) + share(height) / 2) * region.h,
  }
}

describe('names, readout and table', () => {
  it('say the same numbers, with the size', async () => {
    const chart = mountChart({
      sizeLabel: 'Comments',
      defaultValuesTableOpen: true,
    })
    expect(
      chart.part('cell').map((entry) => entry.attributes('aria-label')),
    ).toEqual([
      'Platform, GV-1041: Lines changed 120, Hours to review 3, Comments 8',
      'Platform, GV-1046: Lines changed 210, Hours to review 7, Comments No data',
      'Platform, GV-1042: Lines changed 620, Hours to review 31, Comments 31',
      'Design, GV-2041: Lines changed 130, Hours to review 9, Comments 0',
      'Design, GV-1055: Lines changed 590, Hours to review 28, Comments 24',
    ])
    expect(
      chart.mounted
        .findAll('tr')
        .map((row) => row.findAll('th, td').map((entry) => entry.text())),
    ).toEqual([
      ['Series', 'Point', 'Lines changed', 'Hours to review', 'Comments'],
      ['Platform', 'GV-1041, Platform', '120', '3', '8'],
      ['Platform', 'GV-1046, Platform', '210', '7', 'No data'],
      ['Platform', 'GV-1042, Platform', '620', '31', '31'],
      ['Design', 'GV-2041, Design', '130', '9', '0'],
      ['Design', 'GV-1055, Design', '590', '28', '24'],
    ])
    expect(chart.texts('size-note')).toEqual(['Size: Comments, largest 31'])
    expect(chart.chart.value?.focusPlot()).toBe(true)
    await nextTick()
    expect(chart.texts('readout-heading')).toEqual(['GV-1041'])
    expect(chart.texts('readout-row')).toEqual([
      'Lines changed 120',
      'Hours to review 3',
      'Comments 8',
    ])
    expect(chart.part('readout-overlap')).toHaveLength(0)
  })

  it('ignore sizes without a label for them', () => {
    const chart = mountChart({ valuesTable: 'visible' })
    expect(chart.cell('GV-1041').attributes('aria-label')).toBe(
      'Platform, GV-1041: Lines changed 120, Hours to review 3',
    )
    expect(chart.part('size-note')).toHaveLength(0)
    expect(chart.mounted.findAll('thead th')).toHaveLength(4)
    expect(
      chart.part('marker').map((mark) => mark.attributes('data-size')),
    ).toEqual(Array.from({ length: 5 }))
  })

  it('summarize the ranges, the direction and what is hidden', () => {
    let chart = mountChart({ activatable: false })
    expect(chart.texts('summary')).toEqual([
      'Scatter chart, 2 series: Platform, Design. 5 points. Lines changed from 120 to 620. Hours to review from 3 to 31. Use the arrow keys to inspect points from left to right.',
    ])
    chart.mounted.unmount()
    chart = mountChart({ dir: 'rtl', hiddenSeries: ['platform'] })
    expect(chart.texts('summary')).toEqual([
      'Scatter chart, 1 series: Design. 2 points. Lines changed from 130 to 590. Hours to review from 9 to 28. Use the arrow keys to inspect points from right to left. Press Enter to open a value. Hidden: Platform.',
    ])
    chart.mounted.unmount()
    chart = mountChart({
      series: [
        { ...series[0], points: [{ key: '1', label: 'One', x: 4, y: 2 }] },
      ],
    })
    expect(chart.texts('summary')[0]).toContain(
      '1 point. Lines changed 4. Hours to review 2.',
    )
  })

  it('pass the point to a formatter, but not for a tick', () => {
    const formatX = vi.fn((value: number, point?: { label: string }) =>
      point ? `${point.label}!` : `${String(value)} lines`,
    )
    const chart = mountChart({ formatX })
    expect(chart.cell('GV-1046').attributes('aria-label')).toContain(
      'Lines changed GV-1046!',
    )
    expect(chart.texts('axis-x')[0]).toContain('200 lines')
    expect(formatX.mock.calls.some((call) => call.length === 1)).toBe(true)
  })

  it('label the first and the last tick of a fitted axis', () => {
    const chart = mountChart({
      series: [
        {
          key: 'a',
          label: 'A',
          points: [
            { key: '1', label: '1', x: 41, y: 41 },
            { key: '2', label: '2', x: 58, y: 58 },
          ],
        },
      ],
    })
    const ticks = chart.mounted
      .findAll('[data-part="axis-y"] [data-part="tick"]')
      .map((tick) => tick.text())
    expect(ticks[0]).toBe('40')
    expect(ticks[ticks.length - 1]).toBe('60')
  })
})

describe('drawing', () => {
  it('draws the largest first, and marks zero, missing and clipped', () => {
    const chart = mountChart({ sizeLabel: 'Comments', xDomain: [0, 600] })
    const groups = chart
      .part('series')
      .map((group) => group.attributes('data-series-index'))
    // 31, 24, 8 and none, 0.
    expect(groups).toEqual(['0', '1', '0', '1'])
    const states = chart
      .part('marker')
      .map((mark) => [
        mark.attributes('data-size'),
        mark.attributes('fill'),
        mark.attributes('data-clipped'),
      ])
    expect(states).toEqual([
      [undefined, 'currentColor', ''],
      [undefined, 'currentColor', undefined],
      [undefined, 'currentColor', undefined],
      ['missing', 'none', undefined],
      ['zero', 'none', undefined],
    ])
    expect(chart.cell('GV-1042').attributes('aria-label')).toContain(
      'Lines changed 620',
    )
  })

  it('draws equal marks in one group for each series', () => {
    const chart = mountChart()
    expect(chart.part('series')).toHaveLength(2)
  })

  it('draws the inspected mark once more on top, with its guide', async () => {
    const chart = mountChart()
    chart.chart.value?.focusPoint({ seriesKey: 'platform', pointKey: '1046' })
    await nextTick()
    const marks = chart.part('marker')
    expect(marks).toHaveLength(6)
    expect(marks[5]?.attributes('data-inspected')).toBe('')
    expect(chart.part('guide')).toHaveLength(1)
  })

  it('has about a thousand elements with 500 points', () => {
    const many = [0, 1].map((group) => ({
      key: String(group),
      label: String(group),
      points: Array.from({ length: 250 }, (_, i) => ({
        key: String(i),
        label: String(i),
        x: i,
        y: (i * 7) % 50,
      })),
    }))
    const chart = mountChart({ series: many })
    const count = chart.mounted.findAll('*').length
    expect(count).toBeGreaterThan(1000)
    expect(count).toBeLessThan(1100)
  })
})

describe('keys and activation', () => {
  it('follow x in a series and return from another one', async () => {
    const chart = mountChart()
    chart.chart.value?.focusPlot()
    await chart.press('ArrowRight')
    expect(chart.focused()).toContain('GV-1046')
    await chart.press('ArrowDown')
    expect(chart.focused()).toContain('GV-2041')
    await chart.press('ArrowUp')
    expect(chart.focused()).toContain('GV-1046')
    await chart.press('End', { ctrlKey: true })
    expect(chart.focused()).toContain('GV-1055')
    await chart.press('ArrowUp')
    expect(chart.focused()).toContain('GV-1042')
  })

  it('measure anew after focusPoint and a click on the same point', async () => {
    const twins = [
      {
        key: 'a',
        label: 'A',
        points: [
          { key: '1', label: 'A1', x: 0, y: 0 },
          { key: '2', label: 'A2', x: 4, y: 0 },
          { key: '3', label: 'A3', x: 6, y: 0 },
        ],
      },
      { key: 'b', label: 'B', points: [{ key: '1', label: 'B1', x: 4, y: 0 }] },
    ]
    const chart = mountChart({ series: twins, activatable: false })
    const toB1 = async () => {
      chart.chart.value?.focusPoint({ seriesKey: 'a', pointKey: '3' })
      await chart.press('ArrowDown')
      expect(chart.focused()).toContain('B1')
    }
    await toB1()
    await chart.press('ArrowUp')
    expect(chart.focused()).toContain('A3')
    await toB1()
    chart.chart.value?.focusPoint({ seriesKey: 'b', pointKey: '1' })
    await chart.press('ArrowUp')
    expect(chart.focused()).toContain('A2')
    await toB1()
    await chart.cell('B1').trigger('click')
    await chart.press('ArrowUp')
    expect(chart.focused()).toContain('A2')
  })

  it('hand back the record, from the plot and from the table', async () => {
    const chart = mountChart({ valuesTable: 'visible' })
    chart.chart.value?.focusPoint({ seriesKey: 'design', pointKey: '1041' })
    await chart.press('Enter')
    const button = chart.part('table-button')[4]
    await button?.trigger('click')
    expect(document.activeElement).toBe(button?.element)
    expect(chart.activations).toEqual([
      {
        seriesKey: 'design',
        pointKey: '1041',
        series: series[1],
        point: series[1]?.points[0],
        seriesIndex: 1,
        origin: 'plot',
      },
      expect.objectContaining({ pointKey: '1055', origin: 'table' }),
    ])
    expect(chart.activations[0]?.point).toBe(series[1]?.points[0])
    const back = { seriesKey: 'platform', pointKey: '1041' }
    expect(chart.chart.value?.focusPoint(back, { origin: 'table' })).toBe(true)
    expect(document.activeElement?.tagName).toBe('BUTTON')
    expect(chart.chart.value?.focusPoint({ ...back, pointKey: 'none' })).toBe(
      false,
    )
  })

  it('say that a point cannot be opened', async () => {
    const activatable = vi.fn(
      ({ point }: { point: { size?: number | null } }) => !!point.size,
    )
    const chart = mountChart({ activatable })
    chart.chart.value?.focusPoint({ seriesKey: 'design', pointKey: '1041' })
    await chart.press('Enter')
    expect(chart.activations).toEqual([])
    expect(chart.texts('status')).toEqual(['Design, GV-2041 cannot be opened.'])
  })

  it('mark the opened point in the plot and in the table', () => {
    const chart = mountChart({
      valuesTable: 'visible',
      openedPoint: { seriesKey: 'design', pointKey: '1041' },
    })
    const opened = chart.mounted.findAll('[data-opened]')
    expect(opened.map((entry) => entry.attributes('data-part'))).toEqual([
      'cell',
      'table-button',
    ])
    expect(opened[0]?.attributes('aria-label')).toContain('Design')
  })
})

describe('pointer', () => {
  it('inspects a mark near it and keeps it until another is near', async () => {
    const chart = mountChart()
    const at = centerOf(chart, 'GV-1041')
    // Far from every mark: nothing yet.
    await pointAt(chart, 'pointermove', { x: 400, y: 60 })
    expect(chart.part('readout')).toHaveLength(0)
    await pointAt(chart, 'pointermove', { x: at.x - 20, y: at.y })
    expect(chart.texts('readout-heading')).toEqual(['GV-1041'])
    await pointAt(chart, 'pointermove', { x: 400, y: 60 })
    expect(chart.texts('readout-heading')).toEqual(['GV-1041'])
    // New data keeps it as well, and a point that is gone ends it.
    await chart.set({ series: [...series].reverse() })
    expect(chart.texts('readout-heading')).toEqual(['GV-1041'])
    await chart.set({ series: [series[1]] })
    expect(chart.part('readout')).toHaveLength(0)
  })

  it('focuses the inspected mark and opens it from its box only', async () => {
    const chart = mountChart()
    const at = centerOf(chart, 'GV-1046')
    const click = async (position: { x: number; y: number }) => {
      for (const type of ['pointermove', 'pointerdown', 'pointerup'])
        await pointAt(chart, type, position)
    }
    await click({ x: 400, y: 60 })
    expect(chart.focused()).toBe('')
    await click({ x: at.x, y: at.y - 20 })
    expect(chart.focused()).toContain('GV-1046')
    expect(chart.activations).toHaveLength(0)
    await click({ x: at.x, y: at.y - 10 })
    expect(chart.activations.map(({ pointKey }) => pointKey)).toEqual(['1046'])
  })
})

describe('points on top of each other', () => {
  it('names one, counts the others and reaches each by key', async () => {
    const chart = mountChart({
      series: [
        {
          key: 'a',
          label: 'A',
          points: ['1', '2', '3'].map((key) => ({
            key,
            label: `Answer ${key}`,
            x: 1,
            y: 1,
          })),
        },
      ],
    })
    chart.chart.value?.focusPlot()
    await nextTick()
    expect(chart.texts('readout-heading')).toEqual(['Answer 1'])
    expect(chart.texts('readout-overlap')).toEqual(['2 more points here'])
    await chart.press('ArrowRight')
    await chart.press('ArrowRight')
    expect(chart.texts('readout-heading')).toEqual(['Answer 3'])
  })

  it('gives the readout slot the record and the count', async () => {
    const slot = vi.fn<(props: GhostScatterChartReadoutSlotProps) => string>(
      () => 'mine',
    )
    const chart = mountChart({ sizeLabel: 'Comments' }, { readout: slot })
    chart.chart.value?.focusPlot()
    await nextTick()
    expect(chart.texts('readout')).toEqual(['mine'])
    expect(slot.mock.calls[0]?.[0]).toMatchObject({
      seriesKey: 'platform',
      pointKey: '1041',
      seriesIndex: 0,
      marker: 'circle',
      overlapping: 0,
      measures: [
        { axis: 'x', label: 'Lines changed', text: '120' },
        { axis: 'y', label: 'Hours to review', text: '3' },
        { axis: 'size', label: 'Comments', text: '8' },
      ],
    })
  })
})

describe('data changes', () => {
  it('keep focus in place when the focused point goes', async () => {
    const chart = mountChart()
    chart.chart.value?.focusPoint({ seriesKey: 'platform', pointKey: '1046' })
    const left = series[0]?.points.filter(({ key }) => key !== '1046')
    await chart.set({ series: [{ ...series[0], points: left }, series[1]] })
    expect(chart.focused()).toContain('GV-1042')
    // The series loses its last point: it stays in the legend, without a row.
    await chart.set({ series: [{ ...series[0], points: [] }, series[1]] })
    expect(chart.focused()).toContain('GV-1055')
    expect(chart.part('row')).toHaveLength(1)
    expect(chart.part('legend-item')).toHaveLength(2)
    expect(chart.part('row')[0]?.attributes('data-series-index')).toBe('1')
    await chart.set({ series: [] })
    expect(document.activeElement).toBe(chart.part('empty')[0]?.element)
    expect(chart.texts('empty')).toEqual(['No data to chart'])
  })

  it('hide a series from everything but the legend', async () => {
    const chart = mountChart({ interactiveLegend: true })
    const buttons = chart.part('legend-item')
    await buttons[0]?.trigger('click')
    expect(chart.part('row')).toHaveLength(1)
    expect(chart.part('marker')).toHaveLength(2)
    // Design keeps the second marker.
    expect(chart.part('series')[0]?.attributes('data-marker')).toBe('square')
    await buttons[1]?.trigger('click')
    expect(chart.texts('all-hidden')).toEqual(['No series shown'])
    expect(chart.texts('summary')).toEqual(['Hidden: Platform, Design.'])
  })

  it('say that all are hidden when only hidden series have points', () => {
    const chart = mountChart({
      series: [{ ...series[0], points: [] }, series[1]],
      hiddenSeries: ['design'],
    })
    expect(chart.part('all-hidden')).toHaveLength(1)
    expect(chart.part('empty')).toHaveLength(0)
  })
})

it('counts the columns of the longest row', () => {
  const chart = mountChart()
  expect(chart.part('grid')[0]?.attributes()).toMatchObject({
    'aria-rowcount': '2',
    'aria-colcount': '3',
  })
  const cells = chart.part('row')[1]?.findAll('[role="gridcell"]')
  expect(cells?.map((entry) => entry.attributes('aria-colindex'))).toEqual([
    '1',
    '2',
  ])
})

it('controls the table from outside', async () => {
  const chart = mountChart({ valuesTableOpen: false })
  await chart.part('table-toggle')[0]?.trigger('click')
  expect(chart.part('table')).toHaveLength(0)
  await chart.set({ valuesTableOpen: true })
  expect(chart.part('table')).toHaveLength(1)
})

it('renders the same markup on the server and hydrates it', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const App = () =>
    h(GhostScatterChart, {
      label: 'Reviews',
      xLabel: 'Lines',
      yLabel: 'Hours',
      sizeLabel: 'Comments',
      series,
    })
  const host = document.createElement('div')
  host.innerHTML = await renderToString(createSSRApp(App))
  expect(host.querySelectorAll('[role="gridcell"]')).toHaveLength(5)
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
    return warn.mock.calls.map((call) => String(call[0]))
  }
  const one = (point: object) => [
    { key: 'a', label: 'A', points: [{ key: '1', label: '1', ...point }] },
  ]
  it('name dropped points, sizes, keys and domains', () => {
    expect(warningsOf({ series: one({ x: NaN, y: 1 }) }).join()).toContain(
      'GHOST239',
    )
  })
  it('say nothing about a size that is not used', () => {
    expect(warningsOf({ series: one({ x: 1, y: 1, size: -1 }) })).toEqual([])
    expect(
      warningsOf({
        series: one({ x: 1, y: 1, size: -1 }),
        sizeLabel: 'Size',
      }).join(),
    ).toContain('GHOST240')
  })
  it('name a second key, too many points and a wrong domain', () => {
    expect(warningsOf({ series: [series[0], series[0]] }).join()).toContain(
      'GHOST238',
    )
    const points = Array.from({ length: 501 }, (_, i) => ({
      key: String(i),
      label: String(i),
      x: i,
      y: i,
    }))
    expect(
      warningsOf({ series: [{ key: 'b', label: 'B', points }] }).join(),
    ).toContain('501 points')
    expect(warningsOf({ yDomain: [4, 4] }).join()).toContain('yDomain [4, 4]')
  })
})
