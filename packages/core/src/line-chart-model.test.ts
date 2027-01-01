/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  findChartInputIssues,
  indexChart,
  niceStep,
  observationAt,
} from './chart-model.js'
import {
  LINE_CHART_GEOMETRY,
  computeYScale,
  createLineChartFrame,
  keepReferenceLines,
  layoutReferenceLines,
  layoutReferencePoints,
  linePath,
  placeDirectLabels,
  pointRatios,
  seriesRuns,
  type LineChartFrame,
  type LineChartMarkerCenters,
  xTickIndices,
} from './line-chart-model.js'
import type { LineChartReferenceLine, LineChartSeries } from './chart-types.js'

/**
 * The worked fixture of docs/components/line-chart-spec.md: Platform lacks week
 * 3, Design is 0 in week 4, week 5 is a tie and week 6 a shared zero.
 */
const weeks = Array.from({ length: 52 }, (_, i) => ({
  key: `2027-W${String(i + 1).padStart(2, '0')}`,
  label: `Week ${String(i + 1)}`,
}))
const teamSeries = (): LineChartSeries[] =>
  Object.entries({
    platform: [4, 5, undefined, 6, 3, 0],
    design: [2, 1, 3, 0, 3, 0],
  }).map(([key, start]) => ({
    key,
    label: key,
    values: weeks.flatMap((week, i) => {
      const value = i < start.length ? start[i] : (i * 7) % 15
      return value === undefined ? [] : [{ pointKey: week.key, value }]
    }),
  }))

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
  const index = indexChart(teamSeries(), weeks.slice(0, count))
  const scale = computeYScale(index.values, undefined, height - 68, [], 1)
  const frame = createLineChartFrame({
    width,
    height,
    geometry: LINE_CHART_GEOMETRY,
    dir: 'ltr',
    directLabels: true,
    pointCount: count,
    domain: scale.domain,
  })
  return { index, frame, centers: centersFor(frame, index.values) }
}

describe('indexChart', () => {
  it('builds a dense table with missing slots from sparse values', () => {
    const index = indexChart(teamSeries(), weeks)
    expect(index.values.map((row) => row.slice(0, 6))).toEqual([
      [4, 5, undefined, 6, 3, 0],
      [2, 1, 3, 0, 3, 0],
    ])
    expect(index.values.every((row) => row.length === 52)).toBe(true)
    expect(findChartInputIssues(teamSeries(), weeks)).toEqual([])
  })

  it('passes the original records through unchanged', () => {
    const series = sixWeekSeries()
    const index = indexChart(series, points)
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
    const twice = [
      { key: 'p1', label: 'One' },
      { key: 'p1', label: 'One again' },
    ]
    const index = indexChart(series, twice)
    expect(index.series.map((entry) => entry.label)).toEqual(['A'])
    expect(index.points.map((entry) => entry.label)).toEqual(['One'])
    expect(index.values).toEqual([[1]])
    expect(findChartInputIssues(series, twice)).toEqual([
      { kind: 'duplicate-point', key: 'p1' },
      { kind: 'duplicate-value', seriesKey: 'a', pointKey: 'p1' },
      { kind: 'duplicate-series', key: 'a' },
    ])
  })

  it('drops unknown points and non-finite values, leaving the slot missing', () => {
    const series: LineChartSeries[] = [
      {
        key: 'a',
        label: 'A',
        values: [
          { pointKey: 'nowhere', value: 1 },
          { pointKey: 'p1', value: Number.NaN },
          { pointKey: 'p2', value: Infinity },
          // Not a repeated value: the one before it was dropped.
          { pointKey: 'p2', value: 3 },
        ],
      },
    ]
    const two = [
      { key: 'p1', label: 'One' },
      { key: 'p2', label: 'Two' },
    ]
    expect(indexChart(series, two).values).toEqual([[undefined, 3]])
    expect(
      findChartInputIssues(series, two).map((issue) => issue.kind),
    ).toEqual(['unknown-point', 'non-finite', 'non-finite'])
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
    const scale = computeYScale([[4, 5, 6, 3, 13]], undefined, 200, [], 1)
    expect(scale.domain).toEqual([0, 15])
    expect(scale.ticks).toEqual([0, 5, 10, 15])
    expect(scale.fixed).toBe(false)
  })

  it('extends below zero for negative values', () => {
    const scale = computeYScale([[-3, 4]], undefined, 200, [], 1)
    expect(scale.domain[0]).toBeLessThan(0)
    expect(scale.domain[0]).toBeLessThanOrEqual(-3)
    expect(scale.ticks).toContain(0)
  })

  it('uses [0, 1] when nothing or only zero is measured', () => {
    expect(computeYScale([[undefined]], undefined, 200, [], 1).domain).toEqual([
      0, 1,
    ])
    expect(computeYScale([[0, 0]], undefined, 200, [], 1).domain).toEqual([
      0, 1,
    ])
  })

  it('keeps integer data on integer ticks', () => {
    const scale = computeYScale([[1, 2]], undefined, 400, [], 1)
    expect(scale.ticks.every((tick) => Number.isInteger(tick))).toBe(true)
  })

  it('allows fractional ticks for fractional data', () => {
    const scale = computeYScale([[0.2, 0.7]], undefined, 200, [], 1)
    expect(scale.ticks).toEqual([0, 0.2, 0.4, 0.6, 0.8])
  })

  it('uses the ends of a fixed domain when a short plot has room for no step', () => {
    const ticks = (domain: [number, number]) =>
      computeYScale([[20]], domain, 60, [], 1).ticks
    // The step is 50, or 20 for the second, and one multiple of it is inside.
    expect(ticks([-20, 30])).toEqual([0, 30])
    expect(ticks([-10, 2])).toEqual([-10, 0])
    expect(ticks([12, 48])).toEqual([12, 48])
    expect(computeYScale([[20]], [-20, 30], 200, [], 1).ticks).toEqual([
      -20, -10, 0, 10, 20, 30,
    ])
  })

  it('places about one tick per 40 pixels', () => {
    const tall = computeYScale([[100]], undefined, 400, [], 1)
    const short = computeYScale([[100]], undefined, 80, [], 1)
    expect(tall.ticks.length).toBeGreaterThan(short.ticks.length)
    expect(tall.ticks.length - 1).toBeLessThanOrEqual(10)
    expect(short.ticks.length - 1).toBeLessThanOrEqual(2)
  })

  it('uses a fixed domain as given and ignores an unusable one', () => {
    const fixed = computeYScale([[4, 30]], [0, 20], 200, [], 1)
    expect(fixed.domain).toEqual([0, 20])
    expect(fixed.fixed).toBe(true)
    expect(computeYScale([[4]], [5, 5], 200, [], 1).fixed).toBe(false)
    expect(computeYScale([[4]], [0, Number.NaN], 200, [], 1).fixed).toBe(false)
  })

  it('keeps tiny finite values on a nondegenerate domain with distinct ticks', () => {
    const scale = computeYScale([[1e-13, 2e-13]], undefined, 240, [], 1)
    expect(scale.domain[0]).toBe(0)
    expect(scale.domain[1]).toBeGreaterThanOrEqual(2e-13)
    expect(new Set(scale.ticks).size).toBe(scale.ticks.length)
    expect(scale.ticks.length).toBeGreaterThan(1)
    const nearPicometre = computeYScale([[1e-12, 3e-12]], undefined, 240, [], 1)
    expect(new Set(nearPicometre.ticks).size).toBe(nearPicometre.ticks.length)
  })

  it('returns for a fixed domain at the floating-point limit', () => {
    const scale = computeYScale([[1]], [1, 1 + Number.EPSILON], 240, [], 1)
    expect(scale.domain).toEqual([1, 1 + Number.EPSILON])
    expect(scale.ticks.length).toBeLessThanOrEqual(100)
    for (let i = 1; i < scale.ticks.length; i++) {
      expect(scale.ticks[i]).toBeGreaterThan(scale.ticks[i - 1] ?? -Infinity)
    }
    expect(
      computeYScale([[1e20]], [1e20, 1e20 + 1e5], 240, [], 1).ticks.length,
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

describe('createLineChartFrame', () => {
  it('reserves the readout band above the plotting region', () => {
    const { frame } = fixtureFrame()
    expect(frame.region.top).toBe(LINE_CHART_GEOMETRY.readoutBandHeight)
    expect(frame.region.left).toBe(LINE_CHART_GEOMETRY.yAxisWidth)
    expect(frame.region.width).toBe(
      960 -
        LINE_CHART_GEOMETRY.yAxisWidth -
        LINE_CHART_GEOMETRY.directLabelWidth,
    )
    expect(frame.region.height).toBe(
      320 -
        LINE_CHART_GEOMETRY.readoutBandHeight -
        LINE_CHART_GEOMETRY.xAxisHeight,
    )
  })

  it('clips values outside a fixed domain to the data edge', () => {
    const frame = createLineChartFrame({
      width: 400,
      height: 200,
      geometry: LINE_CHART_GEOMETRY,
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
      geometry: LINE_CHART_GEOMETRY,
      directLabels: false,
      pointCount: 5,
      domain: [0, 10] as const,
    }
    const ltr = createLineChartFrame({ ...options, dir: 'ltr' })
    const rtl = createLineChartFrame({ ...options, dir: 'rtl' })
    expect(rtl.x(0)).toBeCloseTo(400 - ltr.x(0))
    expect(rtl.x(0)).toBeGreaterThan(rtl.x(4))
    expect(rtl.region.left + rtl.region.width).toBe(400 - ltr.region.left)
    expect(rtl.nearestPoint(rtl.x(3) + 1)).toBe(3)
  })
})

describe('createLineChartFrame with tick widths', () => {
  const frameOf = (
    width: number,
    tickWidth?: (index: number) => number,
    more: { dir?: 'rtl'; pointCount?: number; yAxisWidth?: number } = {},
  ) =>
    createLineChartFrame({
      width,
      height: 200,
      geometry: {
        ...LINE_CHART_GEOMETRY,
        yAxisWidth: more.yAxisWidth ?? LINE_CHART_GEOMETRY.yAxisWidth,
      },
      dir: more.dir ?? 'ltr',
      directLabels: false,
      pointCount: more.pointCount ?? 10,
      domain: [0, 10],
      tickWidth,
    })
  const lastTick = (frame: ReturnType<typeof frameOf>, pointCount = 10) =>
    xTickIndices(frame, pointCount, LINE_CHART_GEOMETRY.tickSpacing).at(-1) ?? 0

  it('keeps the label at the end inside, and the region where it was', () => {
    const plain = frameOf(310)
    const frame = frameOf(310, () => 50)
    expect(lastTick(plain)).toBe(9)
    expect(plain.x(9) + 25).toBeGreaterThan(310)
    expect(frame.x(lastTick(frame)) + 25).toBeLessThanOrEqual(310)
    expect(frame.x(0)).toBe(plain.x(0))
    expect(frame.region).toEqual(plain.region)
    expect(frame.nearestPoint(frame.x(9))).toBe(9)

    const rtl = frameOf(310, () => 50, { dir: 'rtl' })
    expect(rtl.x(9)).toBeCloseTo(310 - frame.x(9))
  })

  it('does not move points whose labels fit, or are not known', () => {
    const plain = frameOf(343)
    expect(frameOf(343, () => 0).x(9)).toBe(plain.x(9))
    expect(frameOf(343, () => 24).x(9)).toBe(plain.x(9))
    // The last label drawn is not at the end of the axis.
    const end = frameOf(343, (index) => (index === 9 ? 500 : 20))
    expect(lastTick(end)).not.toBe(9)
    expect(end.x(9)).toBe(plain.x(9))
  })

  it('keeps the first label inside beside a narrow value axis', () => {
    expect(frameOf(343, () => 60, { yAxisWidth: 0 }).x(0)).toBe(30)
  })

  it('fits the last label at every width, whichever label that is', () => {
    const widthOf = (index: number) => 30 + ((index * 37) % 60)
    for (const pointCount of [2, 5, 13, 52])
      for (let width = 240; width <= 700; width += 7) {
        const frame = frameOf(width, widthOf, { pointCount })
        const last = lastTick(frame, pointCount)
        expect(frame.x(last) + widthOf(last) / 2).toBeLessThanOrEqual(width)
      }
  })

  it('leaves the lines most of the room beside a very long label', () => {
    const frame = frameOf(343, () => 5000)
    expect(frame.x(9) - frame.x(0)).toBeGreaterThanOrEqual(
      frame.region.width / 2,
    )
  })
})

describe('xTickIndices', () => {
  it('thins 52 weeks at 960 and 375 pixels, always keeping the first', () => {
    const wide = fixtureFrame(960).frame
    const narrow = createLineChartFrame({
      width: 375,
      height: 320,
      geometry: LINE_CHART_GEOMETRY,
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
    createLineChartFrame({
      width,
      height: 200,
      geometry: LINE_CHART_GEOMETRY,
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

  it('keeps the column of a missing first or last value inside an even plot', () => {
    for (const dir of ['ltr', 'rtl'] as const) {
      for (const pointCount of [1, 2, 3, 12]) {
        const frame = createLineChartFrame({
          width: 375,
          height: 320,
          geometry: LINE_CHART_GEOMETRY,
          dir,
          directLabels: false,
          pointCount,
          domain: [0, 1],
        })
        const { left, width } = frame.region
        for (const index of [0, pointCount - 1]) {
          const column = frame.column(index)
          expect(column.width).toBeGreaterThanOrEqual(24)
          expect(column.left).toBeGreaterThanOrEqual(left - 1e-9)
          expect(column.left + column.width).toBeLessThanOrEqual(
            left + width + 1e-9,
          )
        }
      }
    }
  })

  it('skips labels that are too close to the last one drawn', () => {
    expect(xTickIndices(irregular('ltr'), days.length, 56)).toEqual([0, 2, 4])
    expect(xTickIndices(irregular('rtl'), days.length, 56)).toEqual([0, 2, 4])
    expect(xTickIndices(irregular('ltr', 1200), days.length, 56)).toEqual([
      0, 2, 4,
    ])
  })

  it('centers a single point', () => {
    const frame = createLineChartFrame({
      width: 400,
      height: 200,
      geometry: LINE_CHART_GEOMETRY,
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
    const labels = [
      { seriesIndex: 0, y: 100 },
      { seriesIndex: 1, y: 100 },
      { seriesIndex: 2, y: 50 },
    ]
    placeDirectLabels(labels, 16, 0, 300)
    expect(labels.map(({ y }) => y)).toEqual([100, 116, 50])
  })

  it('shifts labels up when they would leave the bottom edge', () => {
    const labels = [
      { seriesIndex: 0, y: 290 },
      { seriesIndex: 1, y: 295 },
    ]
    placeDirectLabels(labels, 16, 0, 300)
    expect(labels.map(({ y }) => y)).toEqual([284, 300])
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
    const scale = computeYScale([values], fixedDomain, height, lines, 1)
    const frame = createLineChartFrame({
      width: 640,
      height: 320,
      geometry: LINE_CHART_GEOMETRY,
      dir: 'ltr',
      directLabels: true,
      pointCount: 6,
      domain: scale.domain,
    })
    return { scale, lines: layoutReferenceLines(lines, scale, frame, [], 16) }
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
    const frame = createLineChartFrame({
      width: 640,
      height: 320,
      geometry: LINE_CHART_GEOMETRY,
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
        16,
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
      createLineChartFrame({
        width: 640,
        height: 320,
        geometry: LINE_CHART_GEOMETRY,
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
        16,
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

    it('moves over its line into the region when the label fits on neither side', () => {
      // 300 pixels are too many between 248 and 544, and between 40 and 240.
      expect(place([2], [300])).toEqual([[244, 340, 48, 'end']])
      expect(place([2], [300], 'rtl')).toEqual([[396, 300, 48, 'start']])
      // Wider than the region: from its left edge.
      expect(place([1], [900])).toEqual([[148, 940, 48, 'end']])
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

  it('spaces y ticks and reference labels by the label size', () => {
    const [small, large] = [1, 2].map(
      (scale) => computeYScale([[100]], undefined, 400, [], scale).ticks.length,
    )
    expect(large).toBeLessThan(small ?? 0)

    const scale = computeYScale([[0, 10]], [0, 10], 252, [], 1)
    const frame = createLineChartFrame({
      width: 640,
      height: 320,
      geometry: LINE_CHART_GEOMETRY,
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
