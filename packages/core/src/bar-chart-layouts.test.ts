/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  BAR_CHART_GEOMETRY,
  CELL_BOX,
  SHARE_DOMAIN,
  computeValueScale,
  createBarChartFrame,
  createBarChartRegion,
  layoutSegments,
  missingCell,
  stackPoints,
  type BarChartFrameOptions,
  zeroMarkPath,
} from './bar-chart-model.js'
import { indexChart, shareValues } from './chart-model.js'
import type {
  LineChartDirection,
  BarChartLayout,
  BarChartOrientation,
  BarChartSeries,
} from './chart-types.js'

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
  dir: LineChartDirection = 'ltr',
  width = 640,
) {
  const index = indexChart(seriesFor(rows), pointsFor(rows))
  const options: BarChartFrameOptions = {
    width,
    height: 320,
    geometry: BAR_CHART_GEOMETRY,
    pointTitleSize: 0,
    valueTitleSize: 0,
    dir,
    orientation,
    pointCount: index.points.length,
    slots: layout === 'grouped' ? rows.length : 1,
  }
  const stacks = stackPoints(index, orientation, layout)
  const region = createBarChartRegion(options)
  const scale = computeValueScale(
    stacks,
    index.values,
    layout === 'percent' ? SHARE_DOMAIN : undefined,
    orientation === 'vertical' ? region.height : region.width,
    orientation,
  )
  const frame = createBarChartFrame(options, region, scale.domain)
  return { stacks, scale, frame, segments: layoutSegments(frame, stacks) }
}

describe('grouped slots', () => {
  /* Two points of 300 pixels; three slots of 48 pixels around each center. */
  const rows = [
    [2, undefined],
    [-3, 6],
    [0, 4],
  ]

  it.each([
    ['vertical', 'ltr', [102, 150, 198]],
    ['vertical', 'rtl', [498, 450, 402]],
    ['horizontal', 'ltr', [31.5, 63, 94.5]],
    ['horizontal', 'rtl', [31.5, 63, 94.5]],
  ] as const)(
    'keeps a slot for each series at each point: %s, %s',
    (orientation, dir, centers) => {
      const { frame, segments } = model(rows, 'grouped', orientation, dir)
      const { region } = frame
      const along = (pointIndex: number, seriesIndex: number) => {
        const box = frame.place(
          segments[pointIndex]?.[seriesIndex]?.cell ??
            missingCell(frame, pointIndex, seriesIndex),
        )
        return orientation === 'vertical'
          ? box.left - region.left + box.width / 2
          : box.top - region.top + box.height / 2
      }
      expect([0, 1, 2].map((s) => along(0, s))).toEqual(centers)
      // A missing value leaves its slot empty and the others where they were.
      const step = along(1, 0) - along(0, 0)
      expect([0, 1, 2].map((s) => along(1, s))).toEqual(
        centers.map((center) => center + step),
      )
    },
  )

  it('starts every bar at zero and scales to single values', () => {
    const { stacks, scale, frame, segments } = model(rows, 'grouped')
    expect(stacks[0]?.segments).toEqual([
      { from: 0, to: 2 },
      { from: 0, to: -3 },
      { from: 0, to: 0 },
    ])
    expect(stacks[1]?.segments[0]).toBeUndefined()
    // The sum at the second point is 10.
    expect(scale.domain).toEqual([-4, 6])
    const perUnit = frame.valueLength / 10
    const lengths = segments.map((entries) =>
      entries.map((segment) => segment && Math.round(segment.length / perUnit)),
    )
    expect(lengths).toEqual([
      [2, 3, 0],
      [undefined, 6, 4],
    ])
  })

  it('takes three quarters of the space, at most 48 and at least 1 pixel a bar', () => {
    const wide = model(rows, 'grouped').frame
    expect([wide.slotSize, wide.thickness]).toEqual([48, 47])
    const narrow = model(rows, 'grouped', 'vertical', 'ltr', 80).frame
    expect(narrow.slotSize).toBeCloseTo((narrow.space * 0.75) / 3)
    const crowded = model(
      rows.map(() => Array.from({ length: 400 }, () => 1)),
      'grouped',
    ).frame
    expect([crowded.slotSize, crowded.thickness]).toEqual([1, 1])
  })

  it('draws a single series as the stacked layout does', () => {
    const one = [[2, undefined, 5]]
    const grouped = model(one, 'grouped')
    const stacked = model(one, 'stacked')
    expect(grouped.segments).toEqual(stacked.segments)
    expect(missingCell(grouped.frame, 1, 0)).toEqual(
      missingCell(stacked.frame, 1),
    )
  })

  it('marks a zero in its own slot', () => {
    const { frame } = model(rows, 'grouped')
    const start = (path: string) => Number(/[\d.]+/.exec(path)?.[0])
    expect(
      start(zeroMarkPath(frame, 0, 2)) - start(zeroMarkPath(frame, 0, 0)),
    ).toBe(96)
  })
})

describe('shares', () => {
  it.each([
    ['of the measured values', [2, 6, 0], [0.25, 0.75, 0]],
    ['without a missing value', [1, undefined, 3], [0.25, undefined, 0.75]],
    ['of one value', [7], [1]],
    ['not when everything is zero', [0, 0], undefined],
    ['not with a negative value', [4, -1], undefined],
    ['not when nothing is measured', [undefined], undefined],
    ['not when the sum is too large', [1e308, 1e308], undefined],
  ])('exist %s', (_, values, expected) => {
    expect(shareValues(values)).toEqual(expected)
  })

  it('fills the bar exactly and never calls it cut off', () => {
    const thirds = Array.from({ length: 49 }, (_, i) => [i % 2 ? 0.1 : 0.7])
    const { frame, scale, stacks, segments } = model(thirds, 'percent')
    expect(scale.domain).toEqual([0, 1])
    expect(stacks[0]?.high).toBeCloseTo(1)
    const lengths = (segments[0] ?? []).map((segment) => segment?.length ?? 0)
    expect(lengths.reduce((sum, length) => sum + length)).toBeCloseTo(
      frame.valueLength,
    )
    expect(segments[0]?.some((segment) => segment?.clipped)).toBe(false)
  })

  it('keeps cells of a point without shares on the baseline', () => {
    const { stacks, segments } = model([[4], [-1]], 'percent')
    expect(stacks[0]).toMatchObject({ total: 3, high: 0, low: 0 })
    expect(segments[0]?.map((segment) => segment?.cell)).toEqual([
      expect.objectContaining({ valueStart: 0, valueSize: CELL_BOX }),
      expect.objectContaining({ valueStart: 0, valueSize: CELL_BOX }),
    ])
  })
})
