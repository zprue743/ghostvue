import {
  layoutBarChart,
  layoutLineChart,
  type BarChartLayoutOptions,
  type LineChartLayoutOptions,
} from '@ghostvue/core/chart'
import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import GhostBarChart from './GhostBarChart.vue'
import GhostLineChart from './GhostLineChart.vue'

/*
 * The layouts of `@ghostvue/core/chart` place everything where the components
 * draw it. jsdom has no layout, so the components keep their 640 × 320 size and
 * their default geometry.
 */

/** Options that the components take as props, without `undefined`. */
type Props<T> = {
  [K in Exclude<keyof T, 'series' | 'points' | 'directLabels'>]?: NonNullable<
    T[K]
  >
}
type Values = readonly (number | undefined)[]

const size = { width: 640, height: 320 }
const data = (rows: readonly Values[], count = rows[0]?.length ?? 0) => ({
  points: Array.from({ length: count }, (_, i) => ({
    key: `p${String(i)}`,
    label: `P${String(i)}`,
  })),
  series: rows.map((row, s) => ({
    key: `s${String(s)}`,
    label: `S${String(s)}`,
    values: row.flatMap((value, i) =>
      value === undefined ? [] : [{ pointKey: `p${String(i)}`, value }],
    ),
  })),
})

const cases = {
  'one value': data([[4]]),
  'sparse values': data([
    [4, undefined, undefined, 7, 2],
    [undefined, 3, undefined, 1, undefined],
  ]),
  'negative values': data([
    [-4, 6, -2],
    [3, -8, 0],
  ]),
  'several series': data([
    [4, 5, 6, 3],
    [2, 1, 0, 3],
    [8, 9, 2, 2],
    [1, 1, 1, 1],
  ]),
  'only zeros': data([[0, 0, 0]]),
}

const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })
const formatValue = (value: number) => format.format(value)

let mounted: VueWrapper | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

const all = (part: string, ...names: readonly string[]) =>
  mounted
    ?.findAll(`[data-part="drawing"] [data-part="${part}"]`)
    .map((found) => [
      ...names.map((name) => found.attributes(name)),
      found.text(),
    ])
const row = (...values: readonly (string | number | undefined)[]) =>
  values.map((value) => (value === undefined ? undefined : String(value)))

describe('layoutLineChart', () => {
  const variants: Record<string, Props<LineChartLayoutOptions>> = {
    plain: {},
    'areas and steps': { area: true, curve: 'step' },
    'right to left with titles': { dir: 'rtl', xLabel: 'Week', yLabel: 'Open' },
    references: {
      referenceLines: [{ value: 5, label: 'Limit' }],
      referenceBands: [{ from: 1, to: 3, label: 'Normal' }],
      referencePoints: [{ pointKey: 'p1', label: 'Release' }],
    },
    'a fixed domain': { yDomain: [0, 5] },
    'uneven points': { pointPosition: ({ key }) => Number(key.slice(1)) ** 2 },
  }

  it.each(
    Object.entries(cases).flatMap(([name, chart]) =>
      Object.entries(variants).map(
        ([variant, props]) => [name, variant, chart, props] as const,
      ),
    ),
  )('matches the component: %s, %s', async (_, __, chart, props) => {
    mounted = mount(GhostLineChart, {
      props: { label: 'Chart', ...chart, ...props },
    })
    await nextTick()
    const layout = layoutLineChart({ ...chart, ...size, ...props, formatValue })

    expect(mounted.get('[data-part="drawing"]').attributes('viewBox')).toBe(
      layout.viewBox,
    )
    expect(all('line', 'd')).toEqual(
      layout.series.flatMap(({ lines }) => lines.map((d) => row(d, ''))),
    )
    expect(all('area', 'd')).toEqual(
      layout.series.flatMap(({ areas }) => areas.map((d) => row(d, ''))),
    )
    expect(all('marker', 'd')).toEqual(
      layout.series.flatMap(({ points }) => points.map(({ d }) => row(d, ''))),
    )
    expect(all('direct-label', 'x', 'y', 'text-anchor')).toEqual(
      layout.directLabels.map(({ x, y, label }) =>
        row(x, y, layout.labelAnchor, label),
      ),
    )
    expect(all('reference-line', 'y1')).toEqual(
      layout.references.map(({ y }) => row(y, '')),
    )
    expect(all('reference-label', 'y')).toEqual(
      layout.references.map(({ labelY, label }) => row(labelY, label)),
    )
    expect(all('reference-point-label', 'x', 'y')).toEqual(
      layout.marks.map(({ labelX, labelY, label }) =>
        row(labelX, labelY, label),
      ),
    )
  })

  it('scales a part of the geometry and measured labels', () => {
    const chart = { ...cases['several series'], ...size, formatValue }
    const marks = [
      { pointKey: 'p1', label: 'Release' },
      { pointKey: 'p2', label: 'Freeze' },
    ]
    const plain = layoutLineChart({ ...chart, referencePoints: marks })
    const wide = layoutLineChart({
      ...chart,
      referencePoints: marks,
      geometry: { yAxisWidth: 80 },
      measureText: () => 300,
    })
    expect(wide.region.left - plain.region.left).toBe(40)
    expect(plain.marks[1]?.labelY).toBe(plain.marks[0]?.labelY)
    expect(wide.marks[1]?.labelY).toBe((wide.marks[0]?.labelY ?? 0) + 16)
  })

  it('has a layout without points and without series', () => {
    for (const chart of [data([]), data([[]]), data([], 3)]) {
      const layout = layoutLineChart({ ...chart, ...size, formatValue })
      expect(layout.domain).toEqual([0, 1])
      expect(layout.series.flatMap(({ points }) => points)).toEqual([])
      expect(layout.directLabels).toEqual([])
    }
  })
})

describe('layoutBarChart', () => {
  const variants: Record<string, Props<BarChartLayoutOptions>> = {
    plain: {},
    rows: { orientation: 'horizontal' },
    'grouped, right to left': { layout: 'grouped', dir: 'rtl' },
    percent: { layout: 'percent' },
    'percent rows': { layout: 'percent', orientation: 'horizontal' },
    titles: { pointLabel: 'Week', valueLabel: 'Open' },
    references: {
      referenceLines: [{ value: 5, label: 'Limit' }],
      referenceBands: [{ from: 1, to: 3, label: 'Normal' }],
    },
    'a fixed domain': { valueDomain: [0, 5] },
  }

  it.each(
    Object.entries(cases).flatMap(([name, chart]) =>
      Object.entries(variants).map(
        ([variant, props]) => [name, variant, chart, props] as const,
      ),
    ),
  )('matches the component: %s, %s', async (_, __, chart, props) => {
    mounted = mount(GhostBarChart, {
      props: { label: 'Chart', ...chart, ...props },
    })
    await nextTick()
    const layout = layoutBarChart({ ...chart, ...size, ...props, formatValue })

    expect(all('bar', 'd')).toEqual(
      layout.series.flatMap(({ bars }) => bars.map(({ d }) => row(d, ''))),
    )
    for (const part of ['zero-mark', 'incomplete-mark'])
      expect(all(part, 'd')).toEqual(
        layout.marks
          .filter((mark) => mark.part === part)
          .map(({ d }) => row(d, '')),
      )
    expect(all('tick', 'x', 'y')).toEqual(
      layout.axes.flatMap(({ label, ticks }) =>
        ticks.map(({ at, text }) => {
          const { x, y } = { ...label, ...at }
          return row(x, y, text)
        }),
      ),
    )
    expect(all('baseline', 'x1', 'x2', 'y1', 'y2')).toEqual([
      row(
        layout.baseline.x1,
        layout.baseline.x2,
        layout.baseline.y1,
        layout.baseline.y2,
        '',
      ),
    ])
    expect(all('reference-line', 'x1', 'x2', 'y1', 'y2')).toEqual(
      layout.lines.map(({ line: { x1, x2, y1, y2 } }) =>
        row(x1, x2, y1, y2, ''),
      ),
    )
    expect(all('reference-label', 'x', 'y')).toEqual(
      layout.lines.map(({ text: { x, y }, label }) => row(x, y, label)),
    )
    expect(all('reference-band-label', 'x', 'y')).toEqual(
      layout.bands.map(({ text: { x, y }, label }) => row(x, y, label)),
    )
  })

  it('has a layout without points and without series', () => {
    for (const chart of [data([]), data([[]]), data([], 3)]) {
      const layout = layoutBarChart({ ...chart, ...size, formatValue })
      expect(layout.domain).toEqual([0, 1])
      expect(layout.series.flatMap(({ bars }) => bars)).toEqual([])
    }
  })

  it('needs text sizes for value labels', () => {
    const chart = { ...cases['several series'], ...size, formatValue }
    expect(layoutBarChart({ ...chart, valueLabels: true }).valueLabels).toEqual(
      [],
    )
    const { valueLabels } = layoutBarChart({
      ...chart,
      valueLabels: true,
      measureText: (text) => ({ width: text.length * 6, height: 12 }),
    })
    expect(valueLabels.map(({ text }) => text)).toEqual(['15', '16', '9', '9'])
  })

  it('gives the tile of each used pattern', () => {
    const { patterns, series } = layoutBarChart({
      ...cases['several series'],
      ...size,
      formatValue,
    })
    expect(Object.keys(patterns)).toEqual(
      series.map(({ pattern }) => pattern).filter((name) => name !== 'solid'),
    )
  })
})
