/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { teamSeries, weeks } from '../test-fixtures/line-chart-weekly-closures'
import type {
  LineChartReferenceLine,
  LineChartSeries,
} from './ghost-line-chart'
import {
  DEFAULT_GEOMETRY,
  applyMove,
  computeYScale,
  createFrame,
  defaultLineChartMessages,
  indexLineChart,
  insideMarkerBox,
  inspectAt,
  keepReferenceLines,
  layoutReferenceLines,
  layoutReferencePoints,
  moveForKey,
  niceStep,
  observationAt,
  placeDirectLabels,
  pointRatios,
  readGeometry,
  repairTabStop,
  resolveLineChartMessages,
  resolvePress,
  seriesCues,
  linePath,
  seriesRuns,
  slotStop,
  xTickIndices,
  type LineChartFrame,
  type LineChartMarkerCenters,
} from './line-chart-model'

const points = weeks.slice(0, 6)
const sixWeekSeries = () =>
  teamSeries().map((entry) => ({
    ...entry,
    values: entry.values.filter((value) =>
      points.some((point) => point.key === value.pointKey),
    ),
  }))

function centersFor(
  frame: LineChartFrame,
  values: readonly (readonly (number | undefined)[])[],
): LineChartMarkerCenters {
  return values.map((row) =>
    row.map((value, pointIndex) =>
      value === undefined
        ? undefined
        : { x: frame.x(pointIndex), y: frame.y(value).y },
    ),
  )
}

function fixtureFrame(width = 960, height = 320, count = weeks.length) {
  const index = indexLineChart(teamSeries(), weeks.slice(0, count))
  const scale = computeYScale(index.values, undefined, height - 68)
  const frame = createFrame({
    width,
    height,
    geometry: DEFAULT_GEOMETRY,
    dir: 'ltr',
    directLabels: true,
    pointCount: count,
    domain: scale.domain,
  })
  return { index, frame, centers: centersFor(frame, index.values) }
}

describe('indexLineChart', () => {
  it('builds a dense table with missing slots from sparse values', () => {
    const index = indexLineChart(teamSeries(), weeks)
    expect(index.values.map((row) => row.slice(0, 6))).toEqual([
      [4, 5, undefined, 6, 3, 0],
      [2, 1, 3, 0, 3, 0],
    ])
    expect(index.values.every((row) => row.length === 52)).toBe(true)
    expect(index.issues).toEqual([])
  })

  it('passes the original records through unchanged', () => {
    const series = sixWeekSeries()
    const index = indexLineChart(series, points)
    expect(index.series[0]).toBe(series[0])
    expect(index.points[3]).toBe(points[3])
    const observation = observationAt(index, 1, 3)
    expect(observation).toMatchObject({
      seriesKey: 'design',
      pointKey: '2027-W04',
      value: 0,
      seriesIndex: 1,
      pointIndex: 3,
    })
    expect(observation.series).toBe(series[1])
  })

  it('drops duplicates first-wins and reports each', () => {
    const series: LineChartSeries[] = [
      {
        key: 'a',
        label: 'A',
        values: [
          { pointKey: 'p1', value: 1 },
          { pointKey: 'p1', value: 9 },
        ],
      },
      { key: 'a', label: 'A again', values: [{ pointKey: 'p1', value: 5 }] },
    ]
    const index = indexLineChart(series, [
      { key: 'p1', label: 'One' },
      { key: 'p1', label: 'One again' },
    ])
    expect(index.series.map((entry) => entry.label)).toEqual(['A'])
    expect(index.points.map((entry) => entry.label)).toEqual(['One'])
    expect(index.values).toEqual([[1]])
    expect(index.issues).toEqual([
      { kind: 'duplicate-point', key: 'p1' },
      { kind: 'duplicate-value', seriesKey: 'a', pointKey: 'p1' },
      { kind: 'duplicate-series', key: 'a' },
    ])
  })

  it('drops unknown points and non-finite values, leaving the slot missing', () => {
    const index = indexLineChart(
      [
        {
          key: 'a',
          label: 'A',
          values: [
            { pointKey: 'nowhere', value: 1 },
            { pointKey: 'p1', value: Number.NaN },
            { pointKey: 'p2', value: Infinity },
          ],
        },
      ],
      [
        { key: 'p1', label: 'One' },
        { key: 'p2', label: 'Two' },
      ],
    )
    expect(index.values).toEqual([[undefined, undefined]])
    expect(index.issues.map((issue) => issue.kind)).toEqual([
      'unknown-point',
      'non-finite',
      'non-finite',
    ])
  })
})

describe('seriesRuns', () => {
  it('splits lines at gaps and isolates single values', () => {
    expect(seriesRuns([4, 5, undefined, 6, 3, 0])).toEqual([
      [0, 1],
      [3, 4, 5],
    ])
    expect(seriesRuns([undefined, 2, undefined, 3, 4])).toEqual([[1], [3, 4]])
  })

  it('draws nothing for an all-missing series', () => {
    expect(seriesRuns([undefined, undefined])).toEqual([])
  })
})

describe('linePath', () => {
  const run = [
    { x: 10, y: 50 },
    { x: 30, y: 20 },
    { x: 50, y: 80 },
  ]

  it('joins the points with straight lines', () => {
    expect(linePath(run, false)).toBe('M 10 50 L 30 20 L 50 80')
  })

  it('holds each value until the next point and ends at the last', () => {
    expect(linePath(run, true)).toBe('M 10 50 H 30 V 20 H 50 V 80')
  })

  it('steps toward the start side when the points run right to left', () => {
    expect(linePath([...run].reverse(), true)).toBe(
      'M 50 80 H 30 V 20 H 10 V 50',
    )
  })
})

describe('computeYScale', () => {
  it('starts automatic domains at zero and ends on a rounded tick', () => {
    const scale = computeYScale([[4, 5, 6, 3, 13]], undefined, 200)
    expect(scale.domain).toEqual([0, 15])
    expect(scale.ticks).toEqual([0, 5, 10, 15])
    expect(scale.fixed).toBe(false)
  })

  it('extends below zero for negative values', () => {
    const scale = computeYScale([[-3, 4]], undefined, 200)
    expect(scale.domain[0]).toBeLessThan(0)
    expect(scale.domain[0]).toBeLessThanOrEqual(-3)
    expect(scale.ticks).toContain(0)
  })

  it('uses [0, 1] when nothing or only zero is measured', () => {
    expect(computeYScale([[undefined]], undefined, 200).domain).toEqual([0, 1])
    expect(computeYScale([[0, 0]], undefined, 200).domain).toEqual([0, 1])
  })

  it('keeps integer data on integer ticks', () => {
    const scale = computeYScale([[1, 2]], undefined, 400)
    expect(scale.ticks.every((tick) => Number.isInteger(tick))).toBe(true)
  })

  it('allows fractional ticks for fractional data', () => {
    const scale = computeYScale([[0.2, 0.7]], undefined, 200)
    expect(scale.ticks).toEqual([0, 0.2, 0.4, 0.6, 0.8])
  })

  it('places about one tick per 40 pixels', () => {
    const tall = computeYScale([[100]], undefined, 400)
    const short = computeYScale([[100]], undefined, 80)
    expect(tall.ticks.length).toBeGreaterThan(short.ticks.length)
    expect(tall.ticks.length - 1).toBeLessThanOrEqual(10)
    expect(short.ticks.length - 1).toBeLessThanOrEqual(2)
  })

  it('uses a fixed domain as given and ignores an unusable one', () => {
    const fixed = computeYScale([[4, 30]], [0, 20], 200)
    expect(fixed.domain).toEqual([0, 20])
    expect(fixed.fixed).toBe(true)
    expect(computeYScale([[4]], [5, 5], 200).fixed).toBe(false)
    expect(computeYScale([[4]], [0, Number.NaN], 200).fixed).toBe(false)
  })

  it('keeps tiny finite values on a nondegenerate domain with distinct ticks', () => {
    const scale = computeYScale([[1e-13, 2e-13]], undefined, 240)
    expect(scale.domain[0]).toBe(0)
    expect(scale.domain[1]).toBeGreaterThanOrEqual(2e-13)
    expect(new Set(scale.ticks).size).toBe(scale.ticks.length)
    expect(scale.ticks.length).toBeGreaterThan(1)
    const nearPicometre = computeYScale([[1e-12, 3e-12]], undefined, 240)
    expect(new Set(nearPicometre.ticks).size).toBe(nearPicometre.ticks.length)
  })

  it('returns for a fixed domain at the floating-point limit', () => {
    const scale = computeYScale([[1]], [1, 1 + Number.EPSILON], 240)
    expect(scale.domain).toEqual([1, 1 + Number.EPSILON])
    expect(scale.ticks.length).toBeLessThanOrEqual(100)
    for (let i = 1; i < scale.ticks.length; i++) {
      expect(scale.ticks[i]).toBeGreaterThan(scale.ticks[i - 1] ?? -Infinity)
    }
    expect(
      computeYScale([[1e20]], [1e20, 1e20 + 1e5], 240).ticks.length,
    ).toBeLessThanOrEqual(100)
  })

  it('picks steps of 1, 2 or 5 times a power of ten', () => {
    expect(niceStep(0.3, false)).toBe(0.5)
    expect(niceStep(3, false)).toBe(5)
    expect(niceStep(12, false)).toBe(20)
    expect(niceStep(0.3, true)).toBe(1)
    expect(niceStep(100, false)).toBe(100)
  })
})

describe('createFrame', () => {
  it('reserves the readout band above the plotting region', () => {
    const { frame } = fixtureFrame()
    expect(frame.region.top).toBe(DEFAULT_GEOMETRY.readoutBandHeight)
    expect(frame.region.left).toBe(DEFAULT_GEOMETRY.yAxisWidth)
    expect(frame.region.width).toBe(
      960 - DEFAULT_GEOMETRY.yAxisWidth - DEFAULT_GEOMETRY.directLabelWidth,
    )
    expect(frame.region.height).toBe(
      320 - DEFAULT_GEOMETRY.readoutBandHeight - DEFAULT_GEOMETRY.xAxisHeight,
    )
  })

  it('clips values outside a fixed domain to the data edge', () => {
    const frame = createFrame({
      width: 400,
      height: 200,
      geometry: DEFAULT_GEOMETRY,
      dir: 'ltr',
      directLabels: false,
      pointCount: 2,
      domain: [0, 10],
    })
    expect(frame.y(20)).toEqual({ y: frame.y(10).y, clipped: true })
    expect(frame.y(-5)).toEqual({ y: frame.y(0).y, clipped: true })
    expect(frame.y(5).clipped).toBe(false)
  })

  it('mirrors x in RTL', () => {
    const options = {
      width: 400,
      height: 200,
      geometry: DEFAULT_GEOMETRY,
      directLabels: false,
      pointCount: 5,
      domain: [0, 10] as const,
    }
    const ltr = createFrame({ ...options, dir: 'ltr' })
    const rtl = createFrame({ ...options, dir: 'rtl' })
    expect(rtl.x(0)).toBeCloseTo(400 - ltr.x(0))
    expect(rtl.x(0)).toBeGreaterThan(rtl.x(4))
    expect(rtl.region.left + rtl.region.width).toBe(400 - ltr.region.left)
    expect(rtl.nearestPoint(rtl.x(3) + 1)).toBe(3)
  })
})

describe('xTickIndices', () => {
  it('thins 52 weeks at 960 and 375 pixels, always keeping the first', () => {
    const wide = fixtureFrame(960).frame
    const narrow = createFrame({
      width: 375,
      height: 320,
      geometry: DEFAULT_GEOMETRY,
      dir: 'ltr',
      directLabels: false,
      pointCount: 52,
      domain: [0, 15],
    })
    const wideTicks = xTickIndices(wide, 52, 56)
    const narrowTicks = xTickIndices(narrow, 52, 56)
    expect(wideTicks[0]).toBe(0)
    expect(narrowTicks[0]).toBe(0)
    expect(narrowTicks.length).toBeLessThan(wideTicks.length)
    // Labels are at least the minimum spacing apart.
    for (const [frame, ticks] of [
      [wide, wideTicks],
      [narrow, narrowTicks],
    ] as const) {
      expect(frame.x(ticks[1] ?? 0) - frame.x(0)).toBeGreaterThanOrEqual(56)
    }
  })

  it('draws every k-th label when the spacing fits exactly', () => {
    // 0.1 steps add up to noise such as 0.30000000000000004.
    const x = (index: number) => index * 0.1
    expect(xTickIndices({ x }, 10, 0.3)).toEqual([0, 3, 6, 9])
  })

  it('handles one and zero points', () => {
    const { frame } = fixtureFrame(960, 320, 1)
    expect(xTickIndices(frame, 1, 56)).toEqual([0])
    expect(xTickIndices(frame, 0, 56)).toEqual([])
  })
})

describe('points at irregular positions', () => {
  // Days of a month: two readings close together, then a long pause.
  const days = [1, 2, 10, 11, 31]
  const irregular = (dir: 'ltr' | 'rtl', width = 400) =>
    createFrame({
      width,
      height: 200,
      geometry: DEFAULT_GEOMETRY,
      dir,
      directLabels: false,
      pointCount: days.length,
      ratios: pointRatios(days, (day) => day).ratios,
      domain: [0, 10],
    })

  it('makes distance on the axis proportional to position', () => {
    // The same instants as days, and as milliseconds far from zero.
    const start = Date.UTC(2027, 0, 1)
    for (const position of [
      (day: number) => day,
      (day: number) => start + day * 86_400_000,
      (day: number) => day - 100,
    ]) {
      expect(pointRatios(days, position)).toEqual({
        ratios: [0, 1 / 30, 9 / 30, 10 / 30, 1],
      })
    }
    const frame = irregular('ltr')
    const pixelsPerDay = (frame.x(4) - frame.x(0)) / 30
    days.forEach((day, i) => {
      expect(frame.x(i) - frame.x(0)).toBeCloseTo((day - 1) * pixelsPerDay)
    })
    // The ends sit where evenly spaced points have them.
    expect(frame.x(0)).toBe(frame.region.left + 12)
    expect(frame.x(4)).toBe(frame.region.left + frame.region.width - 12)
  })

  it('names the first point that does not grow or is not finite', () => {
    const invalid = (values: readonly number[]) =>
      pointRatios(
        values.map((value, i) => ({ value, i })),
        (point) => point.value,
      ).invalid?.i
    expect(invalid([1, 2, 2, 1])).toBe(2)
    expect(invalid([1, 3, 2])).toBe(2)
    expect(invalid([1, NaN, 3])).toBe(1)
    expect(invalid([NaN])).toBe(0)
    expect(invalid([-Infinity, 1])).toBe(0)
    expect(invalid([1, Infinity])).toBe(1)
    // Finite, but the distance between them is not.
    expect(invalid([-Number.MAX_VALUE, Number.MAX_VALUE])).toBe(1)
    expect(invalid([])).toBeUndefined()
    expect(invalid([5])).toBeUndefined()
  })

  it('finds the nearest point by distance, in both directions', () => {
    for (const dir of ['ltr', 'rtl'] as const) {
      const frame = irregular(dir)
      const forward = dir === 'rtl' ? -1 : 1
      days.forEach((_, i) => {
        expect(frame.nearestPoint(frame.x(i))).toBe(i)
      })
      const middle = (frame.x(3) + frame.x(4)) / 2
      expect(frame.nearestPoint(middle - forward)).toBe(3)
      expect(frame.nearestPoint(middle + forward)).toBe(4)
      expect(frame.nearestPoint(-1000)).toBe(dir === 'rtl' ? 4 : 0)
      expect(frame.nearestPoint(1000)).toBe(dir === 'rtl' ? 0 : 4)
    }
  })

  it('gives a missing value the room halfway to its neighbors', () => {
    const ltr = irregular('ltr')
    const { left, width } = ltr.column(3)
    // Day 10 is 10 pixels before day 11, so the 24 pixel minimum applies there.
    expect(left).toBeCloseTo(ltr.x(3) - 12)
    expect(left + width).toBeCloseTo((ltr.x(3) + ltr.x(4)) / 2)
    const rtl = irregular('rtl')
    const mirrored = rtl.column(3)
    expect(mirrored.left).toBeCloseTo((rtl.x(3) + rtl.x(4)) / 2)
    expect(mirrored.left + mirrored.width).toBeCloseTo(rtl.x(3) + 12)
    // No neighbor on one side: the column ends at the edge of the plot.
    expect(ltr.column(0).left).toBeCloseTo(ltr.region.left)
    const last = ltr.column(4)
    expect(last.left + last.width).toBeCloseTo(
      ltr.region.left + ltr.region.width,
    )
  })

  it('skips labels that are too close to the last one drawn', () => {
    expect(xTickIndices(irregular('ltr'), days.length, 56)).toEqual([0, 2, 4])
    expect(xTickIndices(irregular('rtl'), days.length, 56)).toEqual([0, 2, 4])
    expect(xTickIndices(irregular('ltr', 1200), days.length, 56)).toEqual([
      0, 2, 4,
    ])
  })

  it('centers a single point', () => {
    const frame = createFrame({
      width: 400,
      height: 200,
      geometry: DEFAULT_GEOMETRY,
      dir: 'ltr',
      directLabels: false,
      pointCount: 1,
      ratios: pointRatios([7], (day) => day).ratios,
      domain: [0, 10],
    })
    expect(frame.x(0)).toBe(frame.region.left + frame.region.width / 2)
    expect(frame.nearestPoint(0)).toBe(0)
  })
})

describe('placeDirectLabels', () => {
  it('pushes colliding labels apart, keeping series order on ties', () => {
    const placed = placeDirectLabels(
      [
        { seriesIndex: 0, y: 100 },
        { seriesIndex: 1, y: 100 },
        { seriesIndex: 2, y: 50 },
      ],
      16,
      0,
      300,
    )
    expect(placed.get(2)).toBe(50)
    expect(placed.get(0)).toBe(100)
    expect(placed.get(1)).toBe(116)
  })

  it('shifts labels up when they would leave the bottom edge', () => {
    const placed = placeDirectLabels(
      [
        { seriesIndex: 0, y: 290 },
        { seriesIndex: 1, y: 295 },
      ],
      16,
      0,
      300,
    )
    expect(placed.get(1)).toBe(300)
    expect(placed.get(0)).toBe(284)
  })
})

describe('reference lines', () => {
  const line = (value: number, label = 'Limit'): LineChartReferenceLine => ({
    value,
    label,
  })

  /** Scale and layout at the default 640 × 320 size: region 40–292, data 52–280. */
  function layoutAt(
    values: readonly number[],
    lines: readonly LineChartReferenceLine[],
    fixedDomain?: readonly [number, number],
  ) {
    const height = 320 - 68
    const scale = computeYScale([values], fixedDomain, height, lines)
    const frame = createFrame({
      width: 640,
      height: 320,
      geometry: DEFAULT_GEOMETRY,
      dir: 'ltr',
      directLabels: true,
      pointCount: 6,
      domain: scale.domain,
    })
    return { scale, lines: layoutReferenceLines(lines, scale, frame) }
  }

  /** `[line y, label center]` per line, on a domain of one unit per pixel. */
  function labelsAt(ys: readonly number[]) {
    return layoutAt(
      [],
      ys.map((y) => line(280 - y)),
      [0, 228],
    ).lines.map((entry) => [entry.y, entry.labelY])
  }

  it('extends the automatic domain over every reference value', () => {
    expect(layoutAt([0, 6], [line(8)]).scale.domain).toEqual([0, 8])
    expect(layoutAt([0, 6], [line(-3)]).scale.domain).toEqual([-4, 6])
    expect(layoutAt([0, 6], [line(-3), line(8)]).scale.domain).toEqual([-4, 8])
    // A line inside the measured range changes nothing.
    expect(layoutAt([0, 6], [line(4)]).scale).toEqual(
      layoutAt([0, 6], []).scale,
    )
  })

  describe('bands', () => {
    const band = (from: number, to: number, label = 'Normal') => ({
      from,
      to,
      label,
    })
    /** One unit per pixel: the value 0 is at y 280 and 228 at y 52. */
    const frame = createFrame({
      width: 640,
      height: 320,
      geometry: DEFAULT_GEOMETRY,
      dir: 'ltr',
      directLabels: true,
      pointCount: 6,
      domain: [0, 228],
    })
    const place = (
      fixed: boolean,
      bands: readonly ReturnType<typeof band>[],
      lines: readonly LineChartReferenceLine[] = [],
    ) =>
      layoutReferenceLines(
        lines,
        { fixed, domain: [0, 228], ticks: [] },
        frame,
        bands,
      )

    it('spans both ends, with a line at each and the label above the upper one', () => {
      expect(place(false, [band(20, 80)])).toEqual([
        {
          index: 0,
          label: 'Normal',
          y: 200,
          labelY: 188,
          band: { height: 60, ends: [200, 260] },
        },
      ])
    })

    it('is cut to a fixed domain, without a line at the cut', () => {
      expect(
        place(true, [band(100, 400), band(-50, 30), band(-9, 999)]).map(
          (entry) => [entry.y, entry.band],
        ),
      ).toEqual([
        [52, { height: 128, ends: [180] }],
        [250, { height: 30, ends: [250] }],
        [52, { height: 228, ends: [] }],
      ])
    })

    it('is not drawn when no part of it is inside, and keeps the index of others', () => {
      expect(
        place(true, [band(228, 300), band(-5, 0), band(0, 228)]).map(
          (entry) => entry.index,
        ),
      ).toEqual([2])
    })

    it('keeps its label clear of the label of a line', () => {
      const [limit, normal] = place(false, [band(20, 80)], [line(84)])
      expect(limit?.labelY).toBe(184)
      expect(normal?.labelY).toBe(212)
    })
  })

  describe('marked points', () => {
    /** Region 40 to 544; six points from 52 to 532, 96 apart. */
    const frame = (dir: 'ltr' | 'rtl' = 'ltr') =>
      createFrame({
        width: 640,
        height: 320,
        geometry: DEFAULT_GEOMETRY,
        dir,
        directLabels: true,
        pointCount: 6,
        domain: [0, 1],
      })
    const place = (
      at: readonly number[],
      widths: readonly number[],
      dir: 'ltr' | 'rtl' = 'ltr',
    ) =>
      layoutReferencePoints(
        at.map((pointIndex) => ({ label: 'Outage', pointIndex })),
        widths,
        frame(dir),
      ).map(({ x, labelX, labelY, anchor }) => [x, labelX, labelY, anchor])

    it('puts a label after its line, and before it at the end of the plot', () => {
      expect(place([0, 5], [60, 60])).toEqual([
        [52, 56, 48, 'start'],
        [532, 528, 48, 'end'],
      ])
      expect(place([0, 5], [60, 60], 'rtl')).toEqual([
        [588, 584, 48, 'end'],
        [108, 112, 48, 'start'],
      ])
    })

    it('stays on the end side when the label fits on neither', () => {
      expect(place([1], [900])).toEqual([[148, 152, 48, 'start']])
    })

    it('moves a label down for each earlier one it would touch', () => {
      // Labels of 150 pixels at points 96 apart: each reaches the next two.
      expect(place([0, 1, 2], [150, 150, 150]).map((row) => row[2])).toEqual([
        48, 64, 48,
      ])
      expect(place([0, 1, 2], [250, 250, 250]).map((row) => row[2])).toEqual([
        48, 64, 80,
      ])
      // Array order decides, not the order along the axis.
      expect(place([1, 0], [150, 150]).map((row) => row[2])).toEqual([48, 64])
    })

    it('puts every label in the first line on the end side before it is measured', () => {
      expect(place([4, 5, 5], [])).toEqual([
        [436, 440, 48, 'start'],
        [532, 536, 48, 'start'],
        [532, 536, 48, 'start'],
      ])
    })
  })

  it('keeps integer ticks on integer data with a fractional reference value', () => {
    const { scale, lines } = layoutAt([0, 2], [line(0.8)])
    expect(scale.ticks).toEqual([0, 1, 2])
    expect(lines).toHaveLength(1)
    expect(
      layoutAt([-2], [line(0.5)]).scale.ticks.every(Number.isInteger),
    ).toBe(true)
  })

  it('scales to the reference values alone when nothing but 0 is measured', () => {
    expect(layoutAt([], [line(8)]).scale.domain).toEqual([0, 8])
    expect(layoutAt([0, 0, 0, 0], [line(0.005)]).scale.domain).toEqual([
      0, 0.005,
    ])
    expect(layoutAt([], []).scale.domain).toEqual([0, 1])
  })

  it('keeps a fixed domain and drops only lines outside it', () => {
    const lines = [line(0), line(5), line(5.01), line(-1), line(2.5)]
    const fixed = layoutAt([], lines, [0, 5])
    // The ticks do not change either, though 2.5 and 5.01 are fractional.
    expect(fixed.scale).toEqual(layoutAt([], [], [0, 5]).scale)
    expect(fixed.lines.map((entry) => [entry.index, entry.y])).toEqual([
      [0, 280],
      [1, 52],
      [4, 166],
    ])
    // An unusable domain is ignored, so every line is drawn.
    expect(layoutAt([], lines, [5, 0]).lines).toHaveLength(5)
  })

  it('draws a line whose value rounds past the automatic top tick', () => {
    // 0.1 + 0.2 is above 0.3, the tick it rounds to.
    const { scale, lines } = layoutAt([0], [line(0.1 + 0.2)])
    expect(scale.domain).toEqual([0, 0.3])
    expect(lines.map((entry) => entry.y)).toEqual([52])
  })

  it('drops non-finite values and empty labels', () => {
    const kept = line(8, 'Capacity')
    expect(
      keepReferenceLines([
        line(Number.NaN),
        line(Infinity),
        line(4, ' '),
        kept,
        line(8, ''),
        kept,
      ]),
    ).toEqual([kept, kept])
  })

  it('puts a label above its line, or below near the region top', () => {
    // 4 pixels between the line and a 16-pixel box centered on the label.
    expect(labelsAt([166])).toEqual([[166, 154]])
    expect(labelsAt([60])).toEqual([[60, 48]])
    expect(labelsAt([59])).toEqual([[59, 71]])
    expect(labelsAt([52])).toEqual([[52, 64]])
  })

  it('keeps labels of lines 20 pixels apart beside their own lines', () => {
    expect(labelsAt([140, 160, 180])).toEqual([
      [140, 128],
      [160, 148],
      [180, 168],
    ])
  })

  it('keeps the order of two close lines at the region top', () => {
    const ten = line(10, 'Ten')
    const nine = line(9, 'Nine')
    for (const lines of [
      [ten, nine],
      [nine, ten],
    ]) {
      const placed = layoutAt([], lines, [0, 10]).lines
      const [first, second] = ['Ten', 'Nine'].map((label) =>
        placed.find((entry) => entry.label === label),
      )
      expect(first?.labelY).toBe(64)
      expect(first?.y).toBeLessThan(64)
      expect((second?.labelY ?? 0) - 8).toBeGreaterThan(second?.y ?? 0)
      expect((second?.labelY ?? 0) - 64).toBeGreaterThanOrEqual(16)
      // Entries stay in array order.
      expect(placed.map((entry) => entry.index)).toEqual([0, 1])
    }
    // The space above the second line is free, but would swap the labels.
    expect(labelsAt([59, 61])).toEqual([
      [59, 71],
      [61, 87],
    ])
  })

  it('moves labels up at the region bottom, inside it and in line order', () => {
    expect(labelsAt([268, 280])).toEqual([
      [268, 252],
      [280, 268],
    ])
    // Only as far as needed: the first label is already clear.
    expect(labelsAt([240, 268, 280])).toEqual([
      [240, 228],
      [268, 252],
      [280, 268],
    ])
    expect(labelsAt([280, 280, 280]).map(([, label]) => label)).toEqual([
      236, 252, 268,
    ])
  })

  it('stacks the labels of lines with the same value in array order', () => {
    expect(labelsAt([166, 166])).toEqual([
      [166, 154],
      [166, 178],
    ])
  })

  it('writes one and several lines in English', () => {
    const summarize = defaultLineChartMessages.referenceLineSummary
    const capacity = { line: line(8, 'Capacity'), valueText: '8' }
    const minimum = { line: line(2, 'Minimum'), valueText: '2' }
    expect(summarize([capacity])).toBe('Reference line: Capacity at 8.')
    expect(summarize([capacity, minimum])).toBe(
      'Reference lines: Capacity at 8, Minimum at 2.',
    )
  })
})

describe('press resolution', () => {
  it('resolves to the nearest point and the nearest measured series', () => {
    const { frame, centers } = fixtureFrame()
    const platformWeek4 = centers[0]?.[3]
    if (!platformWeek4) throw new Error('missing marker')
    expect(
      inspectAt(frame, centers, platformWeek4.x + 2, platformWeek4.y - 3),
    ).toEqual({ seriesIndex: 0, pointIndex: 3 })
    const designWeek4 = centers[1]?.[3]
    if (!designWeek4) throw new Error('missing marker')
    expect(inspectAt(frame, centers, designWeek4.x, designWeek4.y)).toEqual({
      seriesIndex: 1,
      pointIndex: 3,
    })
  })

  it('inspects the only measured series at a gap', () => {
    const { frame, centers } = fixtureFrame()
    // Week 3: only Design is measured, so a press anywhere there reaches it.
    expect(inspectAt(frame, centers, frame.x(2), 0)).toEqual({
      seriesIndex: 1,
      pointIndex: 2,
    })
  })

  it('inspects the first series where nothing is measured', () => {
    const index = indexLineChart(
      [
        { key: 'a', label: 'A', values: [{ pointKey: 'p2', value: 1 }] },
        { key: 'b', label: 'B', values: [] },
      ],
      [
        { key: 'p1', label: 'One' },
        { key: 'p2', label: 'Two' },
      ],
    )
    const frame = createFrame({
      width: 400,
      height: 200,
      geometry: DEFAULT_GEOMETRY,
      dir: 'ltr',
      directLabels: false,
      pointCount: 2,
      domain: [0, 1],
    })
    const centers = centersFor(frame, index.values)
    expect(inspectAt(frame, centers, frame.x(0), 100)).toEqual({
      seriesIndex: 0,
      pointIndex: 0,
    })
  })

  it('sends exact ties to the earlier series', () => {
    const { frame, centers } = fixtureFrame()
    const tie = centers[0]?.[4]
    if (!tie) throw new Error('missing marker')
    expect(resolvePress(frame, centers, tie.x, tie.y, undefined)).toEqual({
      seriesIndex: 0,
      pointIndex: 4,
      rule: 3,
    })
  })

  it('keeps the focused series inside its box, as at the week 5 tie', () => {
    const { frame, centers } = fixtureFrame()
    const tie = centers[1]?.[4]
    if (!tie) throw new Error('missing marker')
    expect(
      resolvePress(frame, centers, tie.x, tie.y, {
        seriesIndex: 1,
        pointIndex: 4,
      }),
    ).toEqual({ seriesIndex: 1, pointIndex: 4, rule: 1 })
  })

  it('lets a second tap 3 pixels off at 5-pixel spacing land on the focused value', () => {
    const { frame, centers } = fixtureFrame(375)
    const step = frame.x(1) - frame.x(0)
    expect(step).toBeGreaterThan(4)
    expect(step).toBeLessThan(7)
    const focused = { seriesIndex: 0, pointIndex: 3 }
    const center = centers[0]?.[3]
    if (!center) throw new Error('missing marker')
    const press = resolvePress(frame, centers, center.x + 3, center.y, focused)
    expect(press).toEqual({ ...focused, rule: 1 })
    // Without focus the same press resolves by proximity to the neighbour.
    expect(
      resolvePress(frame, centers, center.x + 3, center.y, undefined)
        .pointIndex,
    ).not.toBe(3)
  })

  it('does not keep a focused missing slot where another series is measured', () => {
    const { frame, centers } = fixtureFrame()
    const design = centers[1]?.[2]
    if (!design) throw new Error('missing marker')
    // Platform, Week 3 is missing and focused; Design is measured at Week 3.
    expect(
      resolvePress(frame, centers, design.x, design.y, {
        seriesIndex: 0,
        pointIndex: 2,
      }),
    ).toEqual({ seriesIndex: 1, pointIndex: 2, rule: 3 })
  })

  it('keeps a focused missing slot at its own point when nothing is measured there', () => {
    const index = indexLineChart(
      [
        { key: 'a', label: 'A', values: [{ pointKey: 'p1', value: 1 }] },
        { key: 'b', label: 'B', values: [{ pointKey: 'p1', value: 2 }] },
      ],
      [
        { key: 'p1', label: 'One' },
        { key: 'p2', label: 'Two' },
      ],
    )
    const frame = createFrame({
      width: 400,
      height: 200,
      geometry: DEFAULT_GEOMETRY,
      dir: 'ltr',
      directLabels: false,
      pointCount: 2,
      domain: [0, 2],
    })
    const centers = centersFor(frame, index.values)
    expect(
      resolvePress(frame, centers, frame.x(1), 60, {
        seriesIndex: 1,
        pointIndex: 1,
      }),
    ).toEqual({ seriesIndex: 1, pointIndex: 1, rule: 2 })
  })

  it('tests the 24×24 activation box', () => {
    const { centers } = fixtureFrame()
    const center = centers[0]?.[3]
    if (!center) throw new Error('missing marker')
    const slot = { seriesIndex: 0, pointIndex: 3 }
    expect(insideMarkerBox(centers, slot, center.x + 12, center.y - 12)).toBe(
      true,
    )
    expect(insideMarkerBox(centers, slot, center.x + 13, center.y)).toBe(false)
    expect(
      insideMarkerBox(centers, { seriesIndex: 0, pointIndex: 2 }, 0, 0),
    ).toBe(false)
  })
})

describe('Tab stop', () => {
  const series = sixWeekSeries()

  it('starts at the first series and first point', () => {
    const index = indexLineChart(series, points)
    expect(repairTabStop(undefined, index)).toEqual({
      seriesKey: 'platform',
      pointKey: '2027-W01',
      seriesIndex: 0,
      pointIndex: 0,
    })
  })

  it('follows keys through reorder', () => {
    const index = indexLineChart(series, points)
    const stop = slotStop(index, 1, 3)
    const reordered = indexLineChart(
      [...series].reverse(),
      [...points].reverse(),
    )
    expect(repairTabStop(stop, reordered)).toEqual({
      seriesKey: 'design',
      pointKey: '2027-W04',
      seriesIndex: 0,
      pointIndex: 2,
    })
  })

  it('moves to the series and point now at the same index, clamped', () => {
    const index = indexLineChart(series, points)
    const designWeek6 = slotStop(index, 1, 5)
    const withoutDesign = indexLineChart(series.slice(0, 1), points.slice(0, 4))
    expect(repairTabStop(designWeek6, withoutDesign)).toEqual({
      seriesKey: 'platform',
      pointKey: '2027-W04',
      seriesIndex: 0,
      pointIndex: 3,
    })
  })

  it('is undefined when nothing is charted', () => {
    const index = indexLineChart(series, points)
    expect(
      repairTabStop(slotStop(index, 0, 0), indexLineChart([], points)),
    ).toBeUndefined()
  })

  /** Where a key goes from a slot in 2 series × 52 points. */
  function keyFrom(
    slot: { seriesIndex: number; pointIndex: number },
    key: string,
    { ctrl = false, dir = 'ltr' }: { ctrl?: boolean; dir?: 'ltr' | 'rtl' } = {},
  ) {
    const move = moveForKey(key, ctrl, dir)
    return move && applyMove(slot, move, 2, 52)
  }

  it('maps keys to moves, swapping arrows in RTL', () => {
    const start = { seriesIndex: 1, pointIndex: 10 }
    const at = (seriesIndex: number, pointIndex: number) => ({
      seriesIndex,
      pointIndex,
    })
    expect(keyFrom(start, 'ArrowRight')).toEqual(at(1, 11))
    expect(keyFrom(start, 'ArrowLeft')).toEqual(at(1, 9))
    expect(keyFrom(start, 'ArrowRight', { dir: 'rtl' })).toEqual(at(1, 9))
    expect(keyFrom(start, 'ArrowLeft', { dir: 'rtl' })).toEqual(at(1, 11))
    expect(keyFrom(start, 'ArrowUp')).toEqual(at(0, 10))
    expect(keyFrom(at(0, 10), 'ArrowDown')).toEqual(at(1, 10))
    expect(keyFrom(start, 'Home')).toEqual(at(1, 0))
    expect(keyFrom(start, 'End', { dir: 'rtl' })).toEqual(at(1, 51))
    expect(keyFrom(start, 'Home', { ctrl: true, dir: 'rtl' })).toEqual(at(0, 0))
    expect(keyFrom(at(0, 10), 'End', { ctrl: true })).toEqual(at(1, 51))
    expect(moveForKey(' ', false, 'ltr')).toBeUndefined()
    expect(moveForKey('PageDown', false, 'ltr')).toBeUndefined()
  })

  it('stops at edges', () => {
    const start = { seriesIndex: 0, pointIndex: 0 }
    for (const key of ['ArrowLeft', 'ArrowUp', 'Home']) {
      expect(keyFrom(start, key)).toEqual(start)
    }
    const end = { seriesIndex: 1, pointIndex: 51 }
    for (const key of ['ArrowRight', 'ArrowDown', 'End']) {
      expect(keyFrom(end, key)).toEqual(end)
    }
  })
})

describe('messages and cues', () => {
  const index = indexLineChart(teamSeries(), weeks)
  const m = defaultLineChartMessages

  it('names cells with and without a point description', () => {
    expect(m.cellName(observationAt(index, 0, 3), '6')).toBe(
      'Platform, Week 4, Jan 25 to Jan 31: 6',
    )
    expect(m.cellName(observationAt(index, 0, 2), m.noData)).toBe(
      'Platform, Week 3, Jan 18 to Jan 24: No data',
    )
    expect(
      m.cellName(
        {
          ...observationAt(index, 0, 3),
          point: { key: '2027-W04', label: 'Week 4' },
        },
        '6',
      ),
    ).toBe('Platform, Week 4: 6')
  })

  it('summarizes the chart and announces activation outcomes', () => {
    expect(m.summary({ series: index.series, points: index.points })).toBe(
      'Line chart, 2 series: Platform, Design. 52 points from Week 1 to Week 52. Use the arrow keys to inspect values.',
    )
    expect(m.noDataToOpen(observationAt(index, 0, 2))).toBe(
      'No data for Platform, Week 3. There is nothing to open.',
    )
    expect(m.notOpenable(observationAt(index, 0, 3))).toBe(
      'Platform, Week 4 cannot be opened.',
    )
    expect(m.tableButtonContext(observationAt(index, 0, 3))).toBe(
      ', Platform, Week 4',
    )
    expect(m.tableCaption('Weekly issue closures by team')).toBe(
      'Weekly issue closures by team, exact values',
    )
    expect(weeks[51]?.description).toBe('Dec 27 to Jan 2')
  })

  it('merges message overrides over the defaults', () => {
    const merged = resolveLineChartMessages({ noData: 'Keine Daten' })
    expect(merged.noData).toBe('Keine Daten')
    expect(merged.showTable).toBe('Show exact values')
  })

  it('assigns markers and dashes by index, cycling independently', () => {
    const plain = { key: 'k', label: 'K', values: [] }
    expect(seriesCues(plain, 0)).toEqual({ marker: 'circle', dash: 'solid' })
    expect(seriesCues(plain, 4)).toEqual({ marker: 'cross', dash: 'solid' })
    expect(seriesCues(plain, 6)).toEqual({ marker: 'circle', dash: 'dotted' })
    expect(
      seriesCues({ ...plain, marker: 'ring', dash: 'dash-dot' }, 0),
    ).toEqual({ marker: 'ring', dash: 'dash-dot' })
  })

  it('reads geometry variables in px, plain numbers and rem, and keeps defaults otherwise', () => {
    const values: Record<string, string> = {
      '--ghost-line-chart-readout-band-height': ' 64px',
      '--ghost-line-chart-y-axis-width': '3rem',
      '--ghost-line-chart-x-axis-height': '.5rem',
      '--ghost-line-chart-direct-label-width': '80',
      '--ghost-line-chart-tick-spacing': '10em',
    }
    expect(readGeometry((name) => values[name] ?? '', 1, 20)).toEqual({
      ...DEFAULT_GEOMETRY,
      readoutBandHeight: 64,
      yAxisWidth: 60,
      xAxisHeight: 10,
      directLabelWidth: 80,
    })
  })

  it('scales the defaults with the label size, but not a variable that is set', () => {
    const read = (name: string) =>
      name === '--ghost-line-chart-y-axis-width' ? '50px' : ''
    expect(readGeometry(read, 2, 16)).toEqual({
      yAxisWidth: 50,
      xAxisHeight: 56,
      directLabelWidth: 192,
      tickSpacing: 112,
      readoutBandHeight: 80,
      textScale: 2,
    })
  })

  it('spaces y ticks and reference labels by the label size', () => {
    const [small, large] = [1, 2].map(
      (scale) => computeYScale([[100]], undefined, 400, [], scale).ticks.length,
    )
    expect(large).toBeLessThan(small ?? 0)

    const scale = computeYScale([[0, 10]], [0, 10], 252)
    const frame = createFrame({
      width: 640,
      height: 320,
      geometry: DEFAULT_GEOMETRY,
      dir: 'ltr',
      directLabels: true,
      pointCount: 6,
      domain: scale.domain,
    })
    const limits = [
      { value: 5, label: 'Limit' },
      { value: 5, label: 'Goal' },
    ]
    const [first, second] = layoutReferenceLines(limits, scale, frame, [], 32)
    // The 4-pixel gap to the line does not grow; half a label is 16 pixels.
    expect((first?.y ?? 0) - (first?.labelY ?? 0)).toBe(20)
    expect((second?.labelY ?? 0) - (second?.y ?? 0)).toBe(20)
  })
})
