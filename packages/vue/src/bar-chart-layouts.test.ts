import {
  drawBarChart,
  stackPoints,
  indexChart,
  BAR_CHART_GEOMETRY,
} from '@ghostvue/core/chart-parts'
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'

import { inspectBarAt, resolveBarPress } from './bar-chart-model'
import { shareText } from './chart-model'
import type {
  BarChartDirection,
  BarChartLayout,
  BarChartOrientation,
  BarChartReadoutSlotProps,
  BarChartSeries,
} from './ghost-bar-chart'
import GhostBarChart from './GhostBarChart.vue'
import GhostConfigProvider from './GhostConfigProvider.vue'

/*
 * The `grouped` and `percent` layouts (docs/components/bar-chart-spec.md,
 * "0.9.0 additions"). jsdom has no layout, so the chart keeps its 640 × 320 one:
 * a vertical region of 600 × 252 at (40, 40), a horizontal one of 532 × 252 at
 * (96, 40).
 */

type Values = readonly (number | undefined)[]

const pointsFor = (rows: readonly Values[]) =>
  (rows[0] ?? []).map((_, i) => ({
    key: `p${String(i)}`,
    label: `P${String(i)}`,
  }))
const seriesFor = (
  rows: readonly Values[],
  labels: readonly string[] = [],
): BarChartSeries[] =>
  rows.map((row, s) => ({
    key: `s${String(s)}`,
    label: labels[s] ?? `S${String(s)}`,
    values: row.flatMap((value, i) =>
      value === undefined ? [] : [{ pointKey: `p${String(i)}`, value }],
    ),
  }))

function model(
  rows: readonly Values[],
  layout: BarChartLayout,
  orientation: BarChartOrientation = 'vertical',
  dir: BarChartDirection = 'ltr',
  width = 640,
) {
  const index = indexChart(seriesFor(rows), pointsFor(rows))
  return drawBarChart(
    { orientation, layout },
    {
      index,
      stacks: stackPoints(index, orientation, layout),
      width,
      height: 320,
      geometry: BAR_CHART_GEOMETRY,
      dir,
      referenceLines: [],
      referenceBands: [],
      valueLabels: [],
      textSize: () => undefined,
      formatAxis: String,
    },
  )
}

describe('grouped slots', () => {
  /* Two points of 300 pixels; three slots of 48 pixels around each center. */
  const rows = [
    [2, undefined],
    [-3, 6],
    [0, 4],
  ]

  it.each(['ltr', 'rtl'] as const)(
    'inspects the slot under the pointer, also a missing one: %s',
    (dir) => {
      const { frame, segments } = model(rows, 'grouped', 'vertical', dir)
      const { left, width } = frame.region
      const x = (along: number) =>
        left + (dir === 'ltr' ? along : width - along)
      const at = (along: number) => inspectBarAt(frame, segments, x(along), 60)
      expect(at(5)).toEqual({ seriesIndex: 0, pointIndex: 0 })
      expect(at(150)).toEqual({ seriesIndex: 1, pointIndex: 0 })
      expect(at(295)).toEqual({ seriesIndex: 2, pointIndex: 0 })
      expect(at(420)).toEqual({ seriesIndex: 0, pointIndex: 1 })
    },
  )

  it('presses a value only inside its cell', () => {
    const { frame, segments } = model(rows, 'grouped')
    const press = (x: number, y: number, touch = false) =>
      resolveBarPress(frame, segments, x, y, undefined, touch)
    const baseline = 40 + 252 - frame.valueOffset(0)
    expect(press(158, baseline - 10)).toMatchObject({
      seriesIndex: 0,
      pointIndex: 0,
      inside: true,
    })
    expect(press(158, 45)).toMatchObject({ seriesIndex: 0, inside: false })
    // The missing value has nothing to open, but keeps a press in its slot.
    const missing = { seriesIndex: 0, pointIndex: 1 }
    for (const touch of [false, true]) {
      expect(
        resolveBarPress(frame, segments, 458, 100, missing, touch),
      ).toEqual({ ...missing, inside: false, onFocused: true })
    }
  })
})

describe('shares', () => {
  const format = (locale: string) => {
    const percent = new Intl.NumberFormat(locale, { style: 'percent' })
    return (share: number) => percent.format(share)
  }

  it.each([
    [0, '0%', '0\u00a0%'],
    [0.003, '<1%', '<1\u00a0%'],
    [0.0051, '1%', '1\u00a0%'],
    [1 / 3, '33%', '33\u00a0%'],
    [0.9949, '99%', '99\u00a0%'],
    [0.997, '>99%', '>99\u00a0%'],
    [1, '100%', '100\u00a0%'],
  ])('reads %d as "%s"', (share, english, german) => {
    expect(shareText(share, format('en-US'))).toBe(english)
    expect(shareText(share, format('de-DE'))).toBe(german)
  })
})

let mounted: VueWrapper | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

/* P0 is complete, P1 lacks Low, P2 is all zeros. */
const severities = [
  [2, 1, 0],
  [3, 6, 0],
  [1, undefined, 0],
]
const labels = ['High', 'Medium', 'Low']

function setup(
  props: Record<string, unknown> = {},
  rows: readonly Values[] = severities,
  slots: Record<string, unknown> = {},
) {
  mounted = mount(GhostBarChart, {
    props: {
      label: 'Findings',
      series: seriesFor(rows, labels),
      points: pointsFor(rows),
      ...props,
    },
    slots: slots,
    attachTo: document.body,
  })
  return mounted
}
const names = (wrapper: VueWrapper) =>
  wrapper
    .findAll('[role="gridcell"]')
    .map((cell) => cell.attributes('aria-label'))
const texts = (wrapper: VueWrapper, selector: string) =>
  wrapper.findAll(selector).map((found) => found.text())
const count = (wrapper: VueWrapper, part: string) =>
  wrapper.findAll(`[data-part="${part}"]`).length

describe('GhostBarChart layouts', () => {
  it('is stacked by default', () => {
    const wrapper = setup()
    const root = wrapper.get('[data-part="root"]')
    expect(root.attributes('data-bar-layout')).toBe('stacked')
    expect(wrapper.get('[data-part="summary"]').text()).toMatch(/^Stacked/)
    expect(names(wrapper)[0]).toBe('High, P0: 2, total 6')
  })

  it('groups without totals unless asked', async () => {
    const wrapper = setup({ layout: 'grouped' })
    expect(wrapper.get('[data-part="summary"]').text()).toMatch(
      /^Grouped bar chart, 3 series/,
    )
    expect(names(wrapper)).toEqual([
      'High, P0: 2',
      'High, P1: 1',
      'High, P2: 0',
      'Medium, P0: 3',
      'Medium, P1: 6',
      'Medium, P2: 0',
      'Low, P0: 1',
      'Low, P1: No data',
      'Low, P2: 0',
    ])
    expect(count(wrapper, 'bar')).toBe(5)
    // One mark for each zero and each missing value, in its own slot.
    expect(count(wrapper, 'zero-mark')).toBe(3)
    expect(count(wrapper, 'incomplete-mark')).toBe(1)
    await wrapper.setProps({ totals: true })
    expect(names(wrapper)[0]).toBe('High, P0: 2, total 6')
  })

  it('states values, shares and totals in percent', async () => {
    const wrapper = setup({ layout: 'percent', valuesTableOpen: true })
    expect(wrapper.get('[data-part="summary"]').text()).toMatch(
      /^Percent bar chart/,
    )
    expect(names(wrapper)).toEqual([
      'High, P0: 2 (33%), total 6',
      'High, P1: 1 (14%), total 7, incomplete',
      'High, P2: 0, no share, total 0',
      'Medium, P0: 3 (50%), total 6',
      'Medium, P1: 6 (86%), total 7, incomplete',
      'Medium, P2: 0, no share, total 0',
      'Low, P0: 1 (17%), total 6',
      'Low, P1: No data, total 7, incomplete',
      'Low, P2: 0, no share, total 0',
    ])
    expect(
      texts(wrapper, '[data-part="axis-value"] [data-part="tick"]').sort(),
    ).toEqual(['0%', '100%', '20%', '40%', '60%', '80%'])
    expect(count(wrapper, 'bar')).toBe(5)
    expect(count(wrapper, 'zero-mark')).toBe(1)
    expect(count(wrapper, 'incomplete-mark')).toBe(1)
    const row = wrapper.findAll('table tbody tr')[1]
    expect(row?.findAll('th, td').map((found) => found.text())).toEqual([
      'P1',
      '1 (14%)',
      '6 (86%)',
      'No data',
      '7, incomplete',
    ])
    wrapper.get<HTMLElement>('[role="gridcell"][tabindex="0"]').element.focus()
    await nextTick()
    expect(wrapper.get('[data-part="readout"]').text()).toContain('2 (33%)')
  })

  it('writes the percents in the locale of a config provider', () => {
    const rows = [[1], [3]]
    const wrapper = mount(GhostConfigProvider, {
      props: { locale: 'de-DE' },
      slots: {
        default: () =>
          h(GhostBarChart, {
            label: 'Findings',
            layout: 'percent',
            series: seriesFor(rows),
            points: pointsFor(rows),
          }),
      },
    })
    expect(wrapper.text()).toContain('100\u00a0%')
  })

  it('passes shares to the readout slot in percent only', async () => {
    const seen: (number | undefined)[][] = []
    const readout = ({ rows }: BarChartReadoutSlotProps) => {
      seen.push(rows.map(({ share }) => share))
      return []
    }
    const wrapper = setup({ layout: 'percent' }, [[1], [3], [undefined]], {
      readout,
    })
    wrapper.get<HTMLElement>('[role="gridcell"][tabindex="0"]').element.focus()
    await nextTick()
    expect(seen.at(-1)).toEqual([0.25, 0.75, undefined])
    await wrapper.setProps({ layout: 'stacked' })
    expect(seen.at(-1)).toEqual([undefined, undefined, undefined])
  })

  it('uses the texts it is given', () => {
    const wrapper = setup({
      layout: 'percent',
      formatValue: (value: number) => `${String(value)} h`,
      messages: {
        valueWithShare: (value: string, share: string) => `${share} = ${value}`,
        valueWithoutShare: (value: string) => `${value} only`,
      },
    })
    expect(names(wrapper)[0]).toMatch(/^High, P0: 33% = 2 h, total/)
    expect(names(wrapper)[2]).toMatch(/^High, P2: 0 h only/)
  })

  it('keeps the cells, the Tab stop and focus when the layout changes', async () => {
    const wrapper = setup()
    const cells = wrapper.findAll<HTMLElement>('[role="gridcell"]')
    cells[4]?.element.focus()
    for (const layout of ['grouped', 'percent', 'stacked']) {
      await wrapper.setProps({ layout })
      expect(
        wrapper.findAll('[role="gridcell"]').map(({ element }) => element),
      ).toEqual(cells.map(({ element }) => element))
      expect(document.activeElement).toBe(cells[4]?.element)
      expect(cells[4]?.attributes('tabindex')).toBe('0')
    }
  })

  it('reads the sizes again when the layout changes', async () => {
    const style = document.createElement('style')
    style.textContent =
      '[data-bar-layout="percent"] { --ghost-bar-chart-readout-band-height: 90px }'
    document.head.append(style)
    // The plot keeps its size, so no resize is reported.
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(640)
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(320)
    const wrapper = setup()
    const top = () =>
      wrapper.get<HTMLElement>('[data-part="grid"]').element.style.top
    const before = top()
    await wrapper.setProps({ layout: 'percent' })
    await nextTick()
    expect(parseFloat(top())).toBeGreaterThan(parseFloat(before))
    style.remove()
  })

  it('gives back the room for long value labels that a prop took', async () => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(640)
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(320)
    // Text has no length in this DOM. Ten pixels for each character.
    Object.defineProperty(SVGElement.prototype, 'getComputedTextLength', {
      configurable: true,
      value(this: SVGElement) {
        return this.textContent.trim().length * 10
      },
    })
    const wrapper = setup({ valueLabels: true })
    const left = async () => {
      await nextTick()
      await nextTick()
      await nextTick()
      return (
        parseFloat(
          wrapper.get<HTMLElement>('[data-part="grid"]').element.style.left,
        ) * 6.4
      )
    }
    // The first measurement.
    await new Promise(requestAnimationFrame)
    const short = await left()
    const long = [{ value: 3_000_000, label: 'Limit' }]
    await wrapper.setProps({ referenceLines: long })
    expect(await left()).toBeCloseTo(96, 0)
    await wrapper.setProps({ referenceLines: [] })
    expect(await left()).toBe(short)
    await wrapper.setProps({ valueDomain: [0, 3_000_000] })
    expect(await left()).toBeCloseTo(96, 0)
    await wrapper.setProps({ valueDomain: undefined, valueLabels: false })
    expect(await left()).toBe(short)
    Reflect.deleteProperty(SVGElement.prototype, 'getComputedTextLength')
  })

  it.each([
    ['stacked', 'High, P0: 2, total 3', 'High, P0: 2, total 6'],
    ['grouped', 'High, P0: 2', 'High, P0: 2'],
    ['percent', 'High, P0: 2 (67%), total 3', 'High, P0: 2 (33%), total 6'],
  ])(
    'leaves a hidden series out of totals, shares and scale: %s',
    async (layout, without, all) => {
      const wrapper = setup({ layout, hiddenSeries: ['s1'] })
      expect(names(wrapper)).toHaveLength(6)
      expect(names(wrapper)[0]).toBe(without)
      const ticks = () =>
        texts(wrapper, '[data-part="axis-value"] [data-part="tick"]')
      expect(ticks()).not.toContain('6')
      await wrapper.setProps({ hiddenSeries: ['s0', 's1', 's2'] })
      expect(count(wrapper, 'all-hidden')).toBe(1)
      await wrapper.setProps({ hiddenSeries: [] })
      expect(names(wrapper)[0]).toBe(all)
      if (layout === 'grouped') expect(ticks()).toContain('6')
    },
  )

  it('warns about a domain and a negative value in percent', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const codes = () =>
      warn.mock.calls.map((call) => /GHOST\d+/.exec(call.join(' '))?.[0])
    const wrapper = setup({ layout: 'grouped', valueDomain: [-10, 10] }, [
      [4, 1],
      [2, -1],
    ])
    expect(codes()).toEqual([])
    await wrapper.setProps({ layout: 'percent' })
    expect(codes().sort()).toEqual(['GHOST156', 'GHOST157'])
    expect(warn.mock.calls.join(' ')).toContain('"p1"')
    expect(names(wrapper)[3]).toBe('Medium, P1: -1, no share, total 0')
    expect(count(wrapper, 'incomplete-mark')).toBe(1)
    expect(count(wrapper, 'bar')).toBe(2)
  })
})
