/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  placeReferenceLabels,
  placeValueLabels,
  type BarChartValueLabel,
  valueLabelExtent,
  visibleReferences,
} from './bar-chart-annotations.js'
import {
  BAR_CHART_GEOMETRY,
  computeValueScale,
  createBarChartFrame,
  createBarChartRegion,
  layoutSegments,
  stackPoints,
  type BarChartFrameOptions,
} from './bar-chart-model.js'
import { indexChart } from './chart-model.js'
import type {
  LineChartDirection,
  BarChartOrientation,
  BarChartSeries,
} from './chart-types.js'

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
  dir: LineChartDirection = 'ltr',
  pointCount = 3,
): BarChartFrameOptions {
  return {
    width: 640,
    height: 320,
    geometry: BAR_CHART_GEOMETRY,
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
          createBarChartRegion(frameOptions),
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
    const bare = createBarChartRegion(frameOptions)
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
      const bare = createBarChartRegion(frameOptions)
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
      const bare = createBarChartRegion(frameOptions)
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
    const bare = createBarChartRegion(frameOptions)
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
    const region = createBarChartRegion(frameOptions)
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
    const frame = createBarChartFrame(frameOptions, region, scale.domain)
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
