import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'

import {
  placeReferenceLabels,
  placeValueLabels,
  valueLabelExtent,
  visibleReferences,
  type BarChartValueLabel,
} from './bar-chart-annotations'
import {
  DEFAULT_GEOMETRY,
  computeValueScale,
  createFrame,
  createRegion,
  layoutSegments,
  stackPoints,
  type BarChartFrameOptions,
} from './bar-chart-model'
import { indexChart } from './chart-model'
import type {
  BarChartDirection,
  BarChartOrientation,
  BarChartSeries,
} from './ghost-bar-chart'
import GhostBarChart from './GhostBarChart.vue'

/*
 * Value labels and reference lines and bands of GhostBarChart
 * (docs/components/bar-chart-spec.md, "0.9.0 additions"). jsdom has no layout,
 * so the chart keeps its 640 × 320 one: a vertical region of 600 × 252 at
 * (40, 40), a horizontal one of 532 × 252 at (96, 40). Text there has no size
 * either; `stubText` gives it 6 pixels a character and 12 in height.
 */

type Values = readonly (number | undefined)[]

const pointsFor = (rows: readonly Values[]) =>
  (rows[0] ?? []).map((_, i) => ({
    key: `p${String(i)}`,
    label: `P${String(i)}`,
  }))
const seriesFor = (rows: readonly Values[]): BarChartSeries[] =>
  rows.map((row, s) => ({
    key: `s${String(s)}`,
    label: `S${String(s)}`,
    values: row.flatMap((value, i) =>
      value === undefined ? [] : [{ pointKey: `p${String(i)}`, value }],
    ),
  }))

function options(
  orientation: BarChartOrientation,
  dir: BarChartDirection = 'ltr',
  pointCount = 3,
): BarChartFrameOptions {
  return {
    width: 640,
    height: 320,
    geometry: DEFAULT_GEOMETRY,
    pointTitleSize: 0,
    valueTitleSize: 0,
    dir,
    orientation,
    pointCount,
  }
}

describe('reference lines and bands', () => {
  const scale = { domain: [0, 10] as const, ticks: [0, 10], fixed: true }
  const line = (value: number, label = `L${String(value)}`) => ({
    value,
    label,
  })

  it('leaves out what a fixed range does not show, and cuts bands', () => {
    const lines = [line(4), line(12), line(10)]
    const bands = [
      { from: 6, to: 14, label: 'Cut' },
      { from: -4, to: 0, label: 'Below' },
      { from: 2, to: 10, label: 'Inside' },
    ]
    expect(visibleReferences(lines, bands, scale)).toEqual([
      { index: 0, label: 'L4', value: 4 },
      { index: 2, label: 'L10', value: 10 },
      {
        index: 0,
        label: 'Cut',
        value: 10,
        band: { from: 6, to: 10, ends: [6] },
      },
      {
        index: 2,
        label: 'Inside',
        value: 10,
        band: { from: 2, to: 10, ends: [2, 10] },
      },
    ])
    expect(
      visibleReferences(lines, bands, { ...scale, fixed: false }),
    ).toHaveLength(6)
  })

  it.each(['vertical', 'horizontal'] as const)(
    'moves labels further apart when the text is larger: %s',
    (orientation) => {
      const distance = (textScale: number) => {
        const base = options(orientation)
        const frameOptions = {
          ...base,
          geometry: { ...base.geometry, textScale },
        }
        const { labels } = placeReferenceLabels(
          frameOptions,
          createRegion(frameOptions),
          scale,
          visibleReferences([line(5), line(5.1)], [], scale),
          [40, 40],
        )
        const [first = 0, second = 0] = labels.map(({ y }) => y)
        return Math.abs(first - second)
      }
      expect(distance(2)).toBeCloseTo(2 * distance(1))
    },
  )

  it('takes at most half of a narrow column chart for the labels', () => {
    const frameOptions = { ...options('vertical', 'ltr'), width: 120 }
    const bare = createRegion(frameOptions)
    const { region } = placeReferenceLabels(
      frameOptions,
      bare,
      scale,
      visibleReferences([line(5)], [], scale),
      [],
    )
    expect(region.width).toBe(bare.width / 2)
  })

  it.each(['ltr', 'rtl'] as const)(
    'puts the labels of a column chart beside it, apart: %s',
    (dir) => {
      const frameOptions = options('vertical', dir)
      const bare = createRegion(frameOptions)
      const { region, labels } = placeReferenceLabels(
        frameOptions,
        bare,
        scale,
        visibleReferences([line(5), line(5.1), line(10)], [], scale),
        [],
      )
      expect(region.width).toBe(bare.width - 72)
      expect(region.left).toBe(dir === 'rtl' ? bare.left + 72 : bare.left)
      for (const { x } of labels)
        expect(x).toBe(
          dir === 'rtl' ? region.left - 4 : region.left + region.width + 4,
        )
      const [first, second, top] = labels.map(({ y }) => y)
      expect(top).toBe(bare.top)
      expect((first ?? 0) - (second ?? 0)).toBeCloseTo(16)
    },
  )

  it.each(['ltr', 'rtl'] as const)(
    'puts the labels of a row chart above it, in as many lines as needed: %s',
    (dir) => {
      const frameOptions = options('horizontal', dir)
      const bare = createRegion(frameOptions)
      const place = (widths: number[]) =>
        placeReferenceLabels(
          frameOptions,
          bare,
          scale,
          visibleReferences([line(5), line(5.5), line(9.9)], [], scale),
          widths,
        )
      const narrow = place([20, 20, 20])
      expect(narrow.region).toEqual({
        ...bare,
        top: bare.top + 16,
        height: bare.height - 16,
      })
      expect(new Set(narrow.labels.map(({ y }) => y))).toEqual(
        new Set([bare.top + 8]),
      )
      const wide = place([60, 60, 200])
      expect(wide.region.top).toBe(bare.top + 32)
      // The later of two that touch moves up; the third touches neither here.
      expect(wide.labels.map(({ y }) => y)).toEqual([
        bare.top + 24,
        bare.top + 8,
        bare.top + 24,
      ])
      // A label near the edge stays in the plot, on its line otherwise.
      expect(wide.labels[2]?.x).toBe(dir === 'rtl' ? 100 : 540)
      expect(wide.labels[0]?.x).toBe(bare.left + bare.width / 2)
    },
  )

  it('takes no room without a label', () => {
    const frameOptions = options('vertical')
    const bare = createRegion(frameOptions)
    expect(
      placeReferenceLabels(
        frameOptions,
        bare,
        scale,
        visibleReferences([line(20)], [], scale),
        [],
      ),
    ).toEqual({ region: bare, labels: [] })
  })
})

describe('value labels', () => {
  function place(
    rows: readonly Values[],
    orientation: BarChartOrientation,
    width: number,
    { grouped = false, fixed = undefined as [number, number] | undefined } = {},
  ) {
    const index = indexChart(seriesFor(rows), pointsFor(rows))
    const frameOptions = {
      ...options(orientation, 'ltr', index.points.length),
      slots: grouped ? rows.length : 1,
    }
    const vertical = orientation === 'vertical'
    const region = createRegion(frameOptions)
    const length = vertical ? region.height : region.width
    const stacks = stackPoints(
      index,
      orientation,
      grouped ? 'grouped' : 'stacked',
    )
    const labels = index.values.flatMap((row, rowIndex) =>
      row.flatMap((value, pointIndex): BarChartValueLabel[] =>
        value === undefined
          ? []
          : [
              {
                key: `${String(rowIndex)} ${String(pointIndex)}`,
                pointIndex,
                rowIndex,
                seriesIndex: rowIndex,
                text: String(value),
                value,
                incomplete: false,
              },
            ],
      ),
    )
    const sizes = labels.map(() => ({ width, height: 14 }))
    const scaleFor = (extra: number[]) =>
      computeValueScale(
        stacks,
        index.values,
        fixed,
        length,
        orientation,
        1,
        extra,
      )
    let scale = scaleFor([])
    for (let pass = 0; pass < 3 && !scale.fixed; pass++)
      scale = scaleFor(valueLabelExtent(labels, sizes, scale, length, vertical))
    const frame = createFrame(frameOptions, region, scale.domain)
    const segments = layoutSegments(frame, stacks)
    return {
      frame,
      scale,
      placed: placeValueLabels(frame, segments, labels, sizes),
    }
  }

  it.each(['vertical', 'horizontal'] as const)(
    'stands past the end, away from the baseline: %s',
    (orientation) => {
      const { frame, scale, placed } = place([[10, -10, 0]], orientation, 20)
      // The bars end on a tick, so the range grows for the labels.
      expect(scale.domain[0]).toBeLessThan(-10)
      expect(scale.domain[1]).toBeGreaterThan(10)
      const { region } = frame
      const along = placed?.map(({ x, y }) =>
        orientation === 'vertical'
          ? region.top + region.height - y
          : x - region.left,
      )
      const half = orientation === 'vertical' ? 7 : 10
      expect(along?.[0]).toBeCloseTo(frame.valueOffset(10) + 4 + half)
      expect(along?.[1]).toBeCloseTo(frame.valueOffset(-10) - 4 - half)
      expect(along?.[2]).toBeCloseTo(frame.valueOffset(0) + 1.5 + 4 + half)
    },
  )

  it('is all or none', () => {
    // Three slots of 48 pixels: a label as wide as its bar fits beside another.
    const rows = [
      [2, 4],
      [9, 5],
      [3, 1],
    ]
    expect(place(rows, 'vertical', 40, { grouped: true }).placed).toHaveLength(
      6,
    )
    // Wider than its slot, the label of 2 is on the bar of 9.
    expect(
      place(rows, 'vertical', 60, { grouped: true }).placed,
    ).toBeUndefined()
    // Two labels at one height would touch each other.
    expect(place([[5, 5, 5, 5]], 'vertical', 149).placed).toBeUndefined()
    expect(place([[5, 5, 5, 5]], 'vertical', 147).placed).toHaveLength(4)
  })

  it('has no room at the edge of a fixed range', () => {
    expect(
      place([[5, 10]], 'vertical', 20, { fixed: [0, 10] }).placed,
    ).toBeUndefined()
    // Cut off, so its end is the edge too.
    expect(
      place([[5, 40]], 'horizontal', 20, { fixed: [0, 10] }).placed,
    ).toBeUndefined()
    expect(
      place([[5, 8]], 'vertical', 20, { fixed: [0, 10] }).placed,
    ).toHaveLength(2)
  })
})

let mounted: VueWrapper | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  Reflect.deleteProperty(SVGElement.prototype, 'getBBox')
  vi.restoreAllMocks()
})

function stubText(perCharacter = 6) {
  Object.defineProperty(SVGElement.prototype, 'getBBox', {
    configurable: true,
    value(this: SVGElement) {
      return { width: this.textContent.length * perCharacter, height: 12 }
    },
  })
}

const findings = [
  [2, 1, undefined],
  [3, 6, 4],
]
const chartProps = (props: Record<string, unknown>, rows = findings) => ({
  label: 'Findings',
  series: seriesFor(rows),
  points: pointsFor(rows),
  ...props,
})
async function setup(
  props: Record<string, unknown> = {},
  rows: readonly Values[] = findings,
) {
  mounted = mount(GhostBarChart, {
    props: {
      ...chartProps(props),
      ...{ series: seriesFor(rows), points: pointsFor(rows) },
    },
    attachTo: document.body,
  })
  await nextTick()
  return mounted
}
const texts = (wrapper: VueWrapper, part: string) =>
  wrapper.findAll(`[data-part="${part}"]`).map((found) => found.text())

describe('GhostBarChart value labels', () => {
  it.each([
    ['stacked', {}, ['5', '7', '4, incomplete']],
    ['stacked without totals', { totals: false }, []],
    ['grouped', { layout: 'grouped' }, ['2', '1', '3', '6', '4']],
    ['percent', { layout: 'percent' }, []],
    ['one shown series', { hiddenSeries: ['s1'] }, ['2', '1']],
  ])('prints the values of %s', async (_, props, expected) => {
    stubText()
    const wrapper = await setup({ valueLabels: true, ...props })
    expect(texts(wrapper, 'value-label')).toEqual(expected)
  })

  it('names the series of a single bar, not of a stack', async () => {
    stubText()
    const wrapper = await setup({ valueLabels: true, layout: 'grouped' })
    const indices = () =>
      wrapper
        .findAll('[data-part="value-label"]')
        .map((found) => found.attributes('data-series-index'))
    expect(indices()).toEqual(['0', '0', '1', '1', '1'])
    await wrapper.setProps({ layout: 'stacked' })
    await nextTick()
    expect(indices()).toEqual([undefined, undefined, undefined])
    await wrapper.setProps({ hiddenSeries: ['s0'] })
    await nextTick()
    // The place in the full list, also while another one is hidden.
    expect(indices()).toEqual(['1', '1', '1'])
  })

  it('drops all labels when one does not fit, and brings them back', async () => {
    stubText()
    const wrapper = await setup({ valueLabels: true })
    const names = () =>
      wrapper
        .findAll('[role="gridcell"]')
        .map((cell) => cell.attributes('aria-label'))
    const before = names()
    expect(texts(wrapper, 'value-label')).toHaveLength(3)
    stubText(60)
    await wrapper.setProps({
      formatValue: (value: number) => `${String(value)} findings`,
    })
    await nextTick()
    expect(texts(wrapper, 'value-label')).toEqual([])
    stubText()
    await wrapper.setProps({ formatValue: undefined })
    await nextTick()
    expect(texts(wrapper, 'value-label')).toHaveLength(3)
    expect(names()).toEqual(before)
    // The measuring element is gone.
    expect(wrapper.findAll('[data-part="drawing"] > text')).toHaveLength(3)
  })

  it('has none in server markup or without a text size', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => h(GhostBarChart, chartProps({ valueLabels: true })),
      }),
    )
    expect(html).not.toContain('value-label')
    const wrapper = await setup({ valueLabels: true })
    expect(texts(wrapper, 'value-label')).toEqual([])
  })
})

describe('GhostBarChart reference lines and bands', () => {
  const references = {
    referenceLines: [
      { value: 10, label: 'Target' },
      { value: 2, label: 'Minimum' },
    ],
    referenceBands: [{ from: 3, to: 12.5, label: 'Usual' }],
  }

  it('names them once in the summary and once in the caption', async () => {
    const wrapper = await setup({
      ...references,
      valuesTable: 'visible',
      activatable: true,
      hiddenSeries: ['s1'],
    })
    expect(wrapper.get('[data-part="summary"]').text()).toMatch(
      /Press Enter to open a value\. Reference lines: Target at 10, Minimum at 2\. Reference band: Usual from 3 to 12\.5\. Hidden: S1\.$/,
    )
    expect(wrapper.get('caption').text()).toBe(
      'Findings, exact values Reference lines: Target at 10, Minimum at 2. Reference band: Usual from 3 to 12.5.',
    )
    expect(wrapper.get('[role="grid"]').text()).not.toContain('Target')
  })

  it('draws bands behind the bars and lines over them, with a casing', async () => {
    const wrapper = await setup(references)
    const order = wrapper
      .findAll('[data-part="drawing"] [data-part]')
      .map((found) => found.attributes('data-part') ?? '')
      .filter((part) => /reference|series/.test(part))
    expect(order).toEqual([
      'reference-band',
      'reference-band-label',
      'series',
      'series',
      'reference-line-casing',
      'reference-line',
      'reference-label',
      'reference-line-casing',
      'reference-line',
      'reference-label',
    ])
    const ends = (part: string) => {
      const { x1, x2, y1, y2 } = wrapper
        .get(`[data-part="${part}"]`)
        .attributes()
      return { x1, x2, y1, y2 }
    }
    expect(ends('reference-line-casing')).toEqual(ends('reference-line'))
    // Whole numbers keep whole ticks beside a line between them.
    expect(texts(wrapper, 'tick').slice(0, 4)).toEqual(['0', '5', '10', '15'])
  })

  it('reads shares as percents', async () => {
    const wrapper = await setup({
      layout: 'percent',
      referenceLines: [{ value: 0.995, label: 'Goal' }],
      referenceBands: [{ from: 0.2, to: 0.4, label: 'Usual' }],
    })
    expect(wrapper.get('[data-part="summary"]').text()).toContain(
      'Reference line: Goal at 99.5%. Reference band: Usual from 20% to 40%.',
    )
  })

  it('keeps the readout band below the labels of a row chart', async () => {
    const wrapper = await setup({ orientation: 'horizontal', ...references })
    const style = (part: string) =>
      wrapper.get<HTMLElement>(`[data-part="${part}"]`).element.style
    expect(parseFloat(style('readout-band').height)).toBeCloseTo(12.5)
    expect(parseFloat(style('grid').top)).toBeCloseTo((56 / 320) * 100)
  })

  it('warns about entries it drops and lines it cannot show', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const messages = (code: string) =>
      warn.mock.calls.map(String).filter((text) => text.includes(code))
    const wrapper = await setup({
      valueDomain: [0, 10],
      referenceLines: [
        { value: NaN, label: 'A' },
        { value: 3, label: ' ' },
        { value: 11, label: 'High' },
      ],
      referenceBands: [
        { from: 4, to: 4, label: 'B' },
        { from: 1, to: 2, label: '' },
      ],
    })
    expect(messages('GHOST158')).toHaveLength(4)
    expect(messages('GHOST158').join()).toMatch(
      /Lines\[0\] has a value .*NaN.*Lines\[1\] has an empty label.*Bands\[0\] has ends .*from 4 to 4.*Bands\[1\] has an empty label/s,
    )
    expect(messages('GHOST159').join()).toMatch(/"High" at 11 .*\[0, 10\]/)
    expect(texts(wrapper, 'reference-label')).toEqual([])
    expect(wrapper.get('[data-part="summary"]').text()).toContain(
      'Reference line: High at 11.',
    )
  })
})
