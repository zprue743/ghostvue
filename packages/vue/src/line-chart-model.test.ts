import { describe, expect, it } from 'vitest'

import { teamSeries, weeks } from '../test-fixtures/line-chart-weekly-closures'
import type { LineChartSeries } from './ghost-line-chart'
import {
  DEFAULT_GEOMETRY,
  applyMove,
  computeYScale,
  createFrame,
  defaultLineChartMessages,
  indexLineChart,
  insideMarkerBox,
  inspectAt,
  moveForKey,
  niceStep,
  observationAt,
  placeDirectLabels,
  readGeometry,
  repairTabStop,
  resolveLineChartMessages,
  resolvePress,
  seriesCues,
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
    const wideTicks = xTickIndices(52, wide.step, 56)
    const narrowTicks = xTickIndices(52, narrow.step, 56)
    expect(wideTicks[0]).toBe(0)
    expect(narrowTicks[0]).toBe(0)
    expect(narrowTicks.length).toBeLessThan(wideTicks.length)
    // Labels are at least the minimum spacing apart.
    expect((wideTicks[1] ?? 0) * wide.step).toBeGreaterThanOrEqual(56)
    expect((narrowTicks[1] ?? 0) * narrow.step).toBeGreaterThanOrEqual(56)
  })

  it('handles one and zero points', () => {
    expect(xTickIndices(1, 0, 56)).toEqual([0])
    expect(xTickIndices(0, 0, 56)).toEqual([])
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
    expect(frame.step).toBeGreaterThan(4)
    expect(frame.step).toBeLessThan(7)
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

  it('maps keys to moves, swapping arrows in RTL', () => {
    expect(moveForKey('ArrowRight', false, 'ltr')).toBe('next-point')
    expect(moveForKey('ArrowRight', false, 'rtl')).toBe('previous-point')
    expect(moveForKey('ArrowLeft', false, 'rtl')).toBe('next-point')
    expect(moveForKey('Home', true, 'rtl')).toBe('first-slot')
    expect(moveForKey('End', false, 'ltr')).toBe('last-point')
    expect(moveForKey(' ', false, 'ltr')).toBeUndefined()
    expect(moveForKey('PageDown', false, 'ltr')).toBeUndefined()
  })

  it('stops at edges', () => {
    const start = { seriesIndex: 0, pointIndex: 0 }
    expect(applyMove(start, 'previous-point', 2, 52)).toEqual(start)
    expect(applyMove(start, 'previous-series', 2, 52)).toEqual(start)
    expect(applyMove(start, 'last-slot', 2, 52)).toEqual({
      seriesIndex: 1,
      pointIndex: 51,
    })
    expect(
      applyMove({ seriesIndex: 1, pointIndex: 51 }, 'next-series', 2, 52),
    ).toEqual({ seriesIndex: 1, pointIndex: 51 })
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

  it('reads geometry variables in pixels and keeps defaults otherwise', () => {
    const values: Record<string, string> = {
      '--ghost-line-chart-readout-band-height': ' 64px',
      '--ghost-line-chart-y-axis-width': '3rem',
    }
    expect(readGeometry((name) => values[name] ?? '')).toEqual({
      ...DEFAULT_GEOMETRY,
      readoutBandHeight: 64,
    })
  })
})
