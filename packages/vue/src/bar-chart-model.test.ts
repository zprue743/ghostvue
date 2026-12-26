/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { scans, severitySeries } from '../test-fixtures/bar-chart-findings'
import {
  CELL_BOX,
  DEFAULT_GEOMETRY,
  computeValueScale,
  createFrame,
  createRegion,
  defaultBarChartMessages,
  incompleteMarkPath,
  inspectBarAt,
  isBarDomain,
  layoutSegments,
  missingCell,
  readBarChartGeometry,
  resolveBarChartMessages,
  resolveBarPress,
  segmentPath,
  seriesPattern,
  stackPoint,
  stackPoints,
  zeroMarkPath,
  type BarChartFrameOptions,
} from './bar-chart-model'
import { indexChart, observationAt, tickIndices } from './chart-model'
import type { BarChartDirection, BarChartOrientation } from './ghost-bar-chart'

/* docs/components/bar-chart-spec.md, "Test plan", model unit tests. */

type Values = readonly (number | undefined)[]

/**
 * A chart of `rows` (`[series][point]`). At the default geometry a vertical
 * region is 600 × 252 pixels at (40, 40) and a horizontal one 532 × 252 at
 * (96, 40).
 */
function chart(
  rows: readonly Values[],
  options: {
    orientation?: BarChartOrientation
    dir?: BarChartDirection
    width?: number
    height?: number
    domain?: readonly [number, number]
  } = {},
) {
  const { orientation = 'vertical', dir = 'ltr', domain } = options
  const points = (rows[0] ?? []).map((_, i) => ({
    key: `p${String(i)}`,
    label: `P${String(i)}`,
  }))
  const index = indexChart(
    rows.map((row, s) => ({
      key: `s${String(s)}`,
      label: `S${String(s)}`,
      values: row.flatMap((value, i) =>
        value === undefined ? [] : [{ pointKey: `p${String(i)}`, value }],
      ),
    })),
    points,
  )
  const frameOptions: BarChartFrameOptions = {
    width: options.width ?? 640,
    height: options.height ?? 320,
    geometry: DEFAULT_GEOMETRY,
    pointTitleSize: 0,
    valueTitleSize: 0,
    dir,
    orientation,
    pointCount: points.length,
  }
  const stacks = stackPoints(index, orientation)
  const region = createRegion(frameOptions)
  const scale = computeValueScale(
    stacks,
    index.values,
    domain,
    orientation === 'vertical' ? region.height : region.width,
    orientation,
  )
  const frame = createFrame(frameOptions, region, scale.domain)
  return { stacks, scale, frame, segments: layoutSegments(frame, stacks) }
}

const findings = [
  [2, 1, undefined, 0],
  [3, 6, 8, 0],
  [9, 11, 4, 0],
] as const

describe('stacks', () => {
  it('puts the first series at the end of a column and at the start of a row', () => {
    expect(stackPoint([2, 3, 9], 'vertical').segments).toEqual([
      { from: 12, to: 14 },
      { from: 9, to: 12 },
      { from: 0, to: 9 },
    ])
    expect(stackPoint([2, 3, 9], 'horizontal').segments).toEqual([
      { from: 0, to: 2 },
      { from: 2, to: 5 },
      { from: 5, to: 14 },
    ])
  })

  it('stacks negative values on the other side, in reading order', () => {
    const column = stackPoint([-1, 4, -2, 3], 'vertical')
    // Down the screen: 4, 3, baseline, -1, -2.
    expect(column.segments).toEqual([
      { from: 0, to: -1 },
      { from: 3, to: 7 },
      { from: -1, to: -3 },
      { from: 0, to: 3 },
    ])
    expect(column).toMatchObject({ high: 7, low: -3, total: 4 })
    // Along the row: -1, -2, baseline, 4, 3.
    expect(stackPoint([-1, 4, -2, 3], 'horizontal').segments).toEqual([
      { from: -2, to: -3 },
      { from: 0, to: 4 },
      { from: 0, to: -2 },
      { from: 4, to: 7 },
    ])
  })

  it('keeps a zero in its place and marks a missing value', () => {
    expect(stackPoint([2, 0, 5], 'vertical')).toEqual({
      segments: [
        { from: 5, to: 7 },
        { from: 5, to: 5 },
        { from: 0, to: 5 },
      ],
      high: 7,
      low: 0,
      total: 7,
      incomplete: false,
    })
    expect(stackPoint([2, undefined], 'vertical')).toMatchObject({
      segments: [{ from: 0, to: 2 }, undefined],
      total: 2,
      incomplete: true,
    })
    expect(stackPoint([undefined, undefined], 'vertical')).toMatchObject({
      total: undefined,
      incomplete: true,
    })
  })

  it('hides floating-point noise in sums', () => {
    const { high, total } = stackPoint([0.1, 0.2], 'horizontal')
    expect(high).toBe(0.3)
    expect(total).toBe(0.3)
    expect(Object.is(stackPoint([-0.1, 0.1], 'vertical').total, 0)).toBe(true)
  })

  it('keeps every digit of a whole sum', () => {
    expect(stackPoint([1234567890126, 1], 'vertical')).toMatchObject({
      high: 1234567890127,
      total: 1234567890127,
    })
  })
})

describe('value scale', () => {
  it('covers the largest stack and always includes zero', () => {
    expect(chart(findings).scale).toMatchObject({
      domain: [0, 20],
      ticks: [0, 5, 10, 15, 20],
    })
    expect(chart([[-3], [-4]]).scale.domain[1]).toBe(0)
    const mixed = chart([[7], [-3]]).scale.domain
    expect(mixed[0]).toBeLessThanOrEqual(-3)
    expect(mixed[1]).toBeGreaterThanOrEqual(7)
  })

  it('uses whole ticks for whole numbers and [0, 1] without values', () => {
    expect(chart([[1, 2]]).scale.ticks).toEqual([0, 1, 2])
    expect(chart([[0, 0]]).scale.domain).toEqual([0, 1])
    expect(chart([[undefined]]).scale.domain).toEqual([0, 1])
  })

  it('uses a fixed domain only when it includes zero', () => {
    expect(chart(findings, { domain: [0, 100] }).scale.domain).toEqual([0, 100])
    expect(chart(findings, { domain: [5, 100] }).scale.domain).toEqual([0, 20])
    expect(isBarDomain([-5, 5])).toBe(true)
    expect(isBarDomain([0, 5])).toBe(true)
    expect(isBarDomain([-5, 0])).toBe(true)
    expect(isBarDomain([1, 5])).toBe(false)
    expect(isBarDomain([5, 0])).toBe(false)
    expect(isBarDomain([0, Number.POSITIVE_INFINITY])).toBe(false)
    expect(isBarDomain(undefined)).toBe(false)
  })

  it('spaces ticks wider along a row', () => {
    const rows = [[100]]
    const size = { width: 400, height: 400 }
    const vertical = chart(rows, size).scale.ticks
    const horizontal = chart(rows, { ...size, orientation: 'horizontal' }).scale
      .ticks
    expect(horizontal.length).toBeLessThan(vertical.length)
  })
})

describe('frame', () => {
  it('reserves the axes and the readout band', () => {
    expect(chart(findings).frame.region).toEqual({
      left: 40,
      top: 40,
      width: 600,
      height: 252,
    })
    expect(chart(findings, { orientation: 'horizontal' }).frame.region).toEqual(
      { left: 96, top: 40, width: 532, height: 252 },
    )
    expect(
      chart(findings, { orientation: 'horizontal', dir: 'rtl' }).frame.region
        .left,
    ).toBe(12)
    expect(chart(findings, { dir: 'rtl' }).frame.region.left).toBe(0)
  })

  it('gives labels of twice the size twice the room, and not the bars', () => {
    const geometry = readBarChartGeometry(
      (property) =>
        property === '--ghost-bar-chart-value-axis-size' ? '3rem' : '',
      2,
      10,
    )
    expect(geometry).toMatchObject({
      valueAxisSize: 30,
      tickSpacing: 112,
      barMaxSize: DEFAULT_GEOMETRY.barMaxSize,
      readoutBandHeight: 80,
    })
    const region = createRegion({
      width: 640,
      height: 320,
      geometry,
      pointTitleSize: 0,
      valueTitleSize: 0,
      dir: 'ltr',
      orientation: 'horizontal',
      pointCount: 4,
    })
    // 96 pixels for row labels and 12 past the last tick, doubled.
    expect(region).toEqual({ left: 192, top: 80, width: 424, height: 210 })
  })

  it.each([
    ['horizontal', 90],
    // Point labels stand below a column chart, where the width is no limit.
    ['vertical', 40],
  ] as const)(
    'leaves half of a narrow chart for the bars: %s',
    (orientation, left) => {
      const region = createRegion({
        width: 180,
        height: 320,
        geometry: readBarChartGeometry(() => '', 1, 16),
        pointTitleSize: 0,
        valueTitleSize: 0,
        dir: 'ltr',
        orientation,
        pointCount: 4,
      })
      expect(region.left).toBe(left)
    },
  )

  it('reads geometry properties over the orientation defaults', () => {
    const geometry = readBarChartGeometry(
      (property) =>
        property === '--ghost-bar-chart-point-axis-size' ? '150px' : '',
      1,
      16,
    )
    expect(geometry).toEqual({ ...DEFAULT_GEOMETRY, pointAxisSize: 150 })
    const region = createRegion({
      width: 640,
      height: 320,
      geometry,
      pointTitleSize: 16,
      valueTitleSize: 0,
      dir: 'ltr',
      orientation: 'horizontal',
      pointCount: 1,
    })
    expect(region.left).toBe(166)
  })

  it('limits the thickness of a bar', () => {
    expect(chart([[1]]).frame.thickness).toBe(48)
    // 600 / 26 is about 23 pixels per point.
    const many = Array.from({ length: 26 }, () => 1)
    expect(chart([many]).frame.thickness).toBeCloseTo((600 / 26) * 0.75)
    expect(chart([Array.from({ length: 900 }, () => 1)]).frame.thickness).toBe(
      1,
    )
  })

  it('mirrors points in a column chart and values in a row chart', () => {
    const columns = chart(findings, { dir: 'rtl' })
    expect(columns.frame.locate(599, 292)).toEqual({ value: 0, point: 1 })
    const rows = chart(findings, { dir: 'rtl', orientation: 'horizontal' })
    expect(
      rows.frame.place({
        valueStart: 0,
        valueSize: 10,
        pointStart: 0,
        pointSize: 5,
      }),
    ).toEqual({ left: 534, top: 40, width: 10, height: 5 })
  })

  it('survives a plot without room', () => {
    const { frame, segments } = chart(findings, { width: 0, height: 0 })
    expect(frame.region.width).toBe(0)
    expect(frame.space).toBe(0)
    expect(inspectBarAt(frame, segments, 0, 0).pointIndex).toBe(0)
  })

  it('thins point labels and keeps the first', () => {
    expect(tickIndices(26, 600 / 26, 56)).toEqual([
      0, 3, 6, 9, 12, 15, 18, 21, 24,
    ])
    expect(tickIndices(4, 63, 16)).toEqual([0, 1, 2, 3])
  })
})

describe('segments and cells', () => {
  it('leaves a gap on the side nearer the baseline', () => {
    const { segments } = chart(findings)
    const [critical, high, medium] = segments[0] ?? []
    // 12.6 pixels per finding.
    expect(medium).toMatchObject({ start: 0, drawnStart: 0 })
    expect(medium?.drawnLength).toBeCloseTo(113.4)
    expect(high?.drawnStart).toBeCloseTo(114.4)
    expect(high?.drawnLength).toBeCloseTo(36.8)
    expect(critical?.start).toBeCloseTo(151.2)
  })

  it('keeps the gap on the baseline side below the baseline too', () => {
    const { segments } = chart([[-5], [-5]])
    const [first, second] = segments[0] ?? []
    expect(first?.drawnLength).toBe(first?.length)
    expect(second?.drawnStart).toBe(second?.start)
    expect(second?.drawnLength).toBeCloseTo((second?.length ?? 0) - 1)
  })

  it('has no gap beside a segment that is too short', () => {
    // 0.2 of 100 is about half a pixel.
    const { segments } = chart([[50], [0.2]], { domain: [0, 100] })
    const [large] = segments[0] ?? []
    expect(large?.drawnLength).toBe(large?.length)
  })

  it('grows a thin cell around its segment and keeps it in the region', () => {
    const { segments } = chart(findings)
    const thin = segments[1]?.[0]
    expect(thin?.length).toBeCloseTo(12.6)
    expect(thin?.cell.valueSize).toBe(CELL_BOX)
    expect((thin?.cell.valueStart ?? 0) + CELL_BOX / 2).toBeCloseTo(
      (thin?.start ?? 0) + 6.3,
    )
    // A zero at the baseline: its box is moved up into the region.
    expect(segments[3]?.[2]?.cell).toMatchObject({
      valueStart: 0,
      valueSize: CELL_BOX,
    })
    // At the top of a full column the box is moved down.
    const full = chart([[1], [99]], { domain: [0, 100] })
    const top = full.segments[0]?.[0]?.cell
    expect((top?.valueStart ?? 0) + (top?.valueSize ?? 0)).toBeCloseTo(252)
  })

  it('gives thin bars a 24-pixel cell', () => {
    const { segments, frame } = chart([Array.from({ length: 40 }, () => 1)])
    expect(frame.thickness).toBeLessThan(CELL_BOX)
    expect(segments[0]?.[0]?.cell.pointSize).toBe(CELL_BOX)
  })

  it('covers the whole band for a missing value', () => {
    const { frame, segments } = chart(findings)
    expect(segments[2]?.[0]).toBeUndefined()
    expect(missingCell(frame, 2)).toEqual({
      valueStart: 0,
      valueSize: 252,
      pointStart: 300,
      pointSize: 150,
    })
  })

  it('cuts off segments past a fixed domain', () => {
    const { segments } = chart([[4], [8]], { domain: [0, 10] })
    // 8 fits; 8 to 12 is cut at 10.
    expect(segments[0]?.[1]?.clipped).toBe(false)
    expect(segments[0]?.[0]?.clipped).toBe(true)
    expect(segments[0]?.[0]?.length).toBeCloseTo(50.4)
    // Wholly outside: nothing to draw, and the cell sits at the edge.
    const outside = chart([[4], [12]], { domain: [0, 10] }).segments[0]?.[0]
    expect(outside).toMatchObject({ length: 0, clipped: true })
    expect(outside?.cell.valueStart).toBe(252 - CELL_BOX)
    // A zero at the edge is not outside.
    expect(
      chart([[0], [10]], { domain: [0, 10] }).segments[0]?.[0]?.clipped,
    ).toBe(false)
  })

  it('marks a small value outside a very wide fixed domain', () => {
    const { segments } = chart([[-1, 5]], { domain: [0, 1e12] })
    expect(segments[0]?.[0]).toMatchObject({ length: 0, clipped: true })
    expect(segments[1]?.[0]?.clipped).toBe(false)
  })

  it('draws segments and marks', () => {
    const { frame, segments, stacks } = chart(findings)
    const medium = segments[0]?.[2]
    if (!medium) throw new Error('missing segment')
    expect(segmentPath(frame, 0, medium)).toBe(
      'M 91.5 179.1 h 47 v 112.4 h -47 Z',
    )
    // The zero line rests on the baseline, inside the region.
    expect(zeroMarkPath(frame, 3)).toBe('M 541 289 h 48 v 3 h -48 Z')
    const third = stacks[2]
    if (!third) throw new Error('missing stack')
    // 12 × 12.6 above the baseline, plus 3.
    expect(incompleteMarkPath(frame, 2, third)).toBe('M 391 137.8 h 48')
    const rows = chart(findings, { orientation: 'horizontal' })
    expect(incompleteMarkPath(rows.frame, 2, third)).toMatch(/ v /)
  })
})

describe('inspection', () => {
  /* Column centers are 115, 265, 415 and 565; 12.6 pixels per finding. */
  const at = (value: number) => 292 - value * 12.6

  it('takes the segment under the pointer, across the whole band', () => {
    const { frame, segments } = chart(findings)
    const inspect = (x: number, y: number) =>
      inspectBarAt(frame, segments, x, y)
    expect(inspect(115, at(1))).toEqual({ seriesIndex: 2, pointIndex: 0 })
    expect(inspect(115, at(10))).toEqual({ seriesIndex: 1, pointIndex: 0 })
    expect(inspect(45, at(13))).toEqual({ seriesIndex: 0, pointIndex: 0 })
    expect(inspect(265, at(17.5))).toEqual({ seriesIndex: 0, pointIndex: 1 })
  })

  it('takes the nearest segment beyond the stack and the nearest band', () => {
    const { frame, segments } = chart(findings)
    const inspect = (x: number, y: number) =>
      inspectBarAt(frame, segments, x, y)
    expect(inspect(115, 45)).toEqual({ seriesIndex: 0, pointIndex: 0 })
    // Critical is missing at scan 3.
    expect(inspect(415, 45)).toEqual({ seriesIndex: 1, pointIndex: 2 })
    expect(inspect(-50, at(1))).toEqual({ seriesIndex: 2, pointIndex: 0 })
    expect(inspect(5000, at(1)).pointIndex).toBe(3)
  })

  it('chooses a zero only when nothing there has length', () => {
    const { frame, segments } = chart(findings)
    expect(inspectBarAt(frame, segments, 565, 200)).toEqual({
      seriesIndex: 0,
      pointIndex: 3,
    })
    const zeroTop = chart([[0], [5]])
    expect(inspectBarAt(zeroTop.frame, zeroTop.segments, 340, 41)).toEqual({
      seriesIndex: 1,
      pointIndex: 0,
    })
    const missing = chart([[undefined], [undefined]])
    expect(inspectBarAt(missing.frame, missing.segments, 340, 100)).toEqual({
      seriesIndex: 0,
      pointIndex: 0,
    })
  })

  it('works along rows, in both directions', () => {
    for (const dir of ['ltr', 'rtl'] as const) {
      const { frame, segments } = chart(findings, {
        orientation: 'horizontal',
        dir,
      })
      // 26.6 pixels per finding from the baseline; rows are 63 pixels.
      const x = (value: number) =>
        dir === 'ltr' ? 96 + value * 26.6 : 544 - value * 26.6
      expect(inspectBarAt(frame, segments, x(1), 70)).toEqual({
        seriesIndex: 0,
        pointIndex: 0,
      })
      expect(inspectBarAt(frame, segments, x(8), 130)).toEqual({
        seriesIndex: 2,
        pointIndex: 1,
      })
    }
  })
})

describe('press resolution', () => {
  const { frame, segments } = chart(findings)
  const at = (value: number) => 292 - value * 12.6
  const thin = { seriesIndex: 0, pointIndex: 1 }
  const high = { seriesIndex: 1, pointIndex: 1 }

  it('takes the segment under a mouse, focused or not', () => {
    expect(
      resolveBarPress(frame, segments, 265, at(16.8), thin, false),
    ).toEqual({ ...high, inside: true, onFocused: false })
    expect(
      resolveBarPress(frame, segments, 265, at(17.5), thin, false),
    ).toEqual({ ...thin, inside: true, onFocused: true })
  })

  it('reaches a thin segment through its cell box on touch', () => {
    expect(
      resolveBarPress(frame, segments, 265, at(16.8), undefined, true),
    ).toEqual({ ...thin, inside: true, onFocused: false })
    expect(
      resolveBarPress(frame, segments, 265, at(14), undefined, true),
    ).toEqual({ ...high, inside: true, onFocused: false })
  })

  it('keeps the focused value on a second tap inside its cell', () => {
    expect(resolveBarPress(frame, segments, 265, at(16.8), high, true)).toEqual(
      { ...high, inside: true, onFocused: true },
    )
  })

  it('prefers the nearer of two thin segments', () => {
    const thinPair = chart([[1], [1], [40]], { domain: [0, 50] })
    // 5.04 pixels per unit; centers at 41.5 and 40.5.
    const y = (value: number) => 292 - value * 5.04
    const press = (value: number) =>
      resolveBarPress(
        thinPair.frame,
        thinPair.segments,
        340,
        y(value),
        undefined,
        true,
      ).seriesIndex
    expect(press(41.9)).toBe(0)
    expect(press(40.1)).toBe(1)
    expect(press(39.5)).toBe(1)
    expect(press(20)).toBe(2)
  })

  it('is outside when the press is beside the bar or above it', () => {
    expect(
      resolveBarPress(frame, segments, 45, at(5), undefined, false).inside,
    ).toBe(false)
    expect(resolveBarPress(frame, segments, 115, 45, undefined, false)).toEqual(
      { seriesIndex: 0, pointIndex: 0, inside: false, onFocused: false },
    )
  })

  it('keeps a focused missing value where nothing is measured', () => {
    const missing = chart([
      [undefined, 1],
      [undefined, 1],
    ])
    const press = (focused: { seriesIndex: number; pointIndex: number }) =>
      resolveBarPress(missing.frame, missing.segments, 100, 100, focused, false)
    expect(press({ seriesIndex: 1, pointIndex: 0 })).toEqual({
      seriesIndex: 1,
      pointIndex: 0,
      inside: false,
      onFocused: true,
    })
    expect(press({ seriesIndex: 1, pointIndex: 1 })).toEqual({
      seriesIndex: 0,
      pointIndex: 0,
      inside: false,
      onFocused: false,
    })
  })
})

describe('patterns and messages', () => {
  it('assigns patterns by index and accepts an override', () => {
    const series = { key: 'a', label: 'A', values: [] }
    expect(
      Array.from({ length: 7 }, (_, i) => seriesPattern(series, i)),
    ).toEqual([
      'solid',
      'diagonal',
      'dots',
      'crosshatch',
      'reverse-diagonal',
      'stripes',
      'solid',
    ])
    expect(seriesPattern({ ...series, pattern: 'solid' }, 1)).toBe('solid')
  })

  it('has the documented English defaults', () => {
    const messages = defaultBarChartMessages
    const index = indexChart(severitySeries(), scans)
    const high = observationAt(index, 1, 1)
    const total = { value: 18, incomplete: false, text: '18' }
    expect(messages.cellName(high, '6', total)).toBe(
      'High, Scan 2, Dec 2: 6, total 18',
    )
    expect(messages.cellName(high, '6', undefined)).toBe(
      'High, Scan 2, Dec 2: 6',
    )
    expect(
      messages.cellName(observationAt(index, 0, 2), 'No data', {
        value: 12,
        incomplete: true,
        text: messages.incompleteTotal('12'),
      }),
    ).toBe('Critical, Scan 3, Dec 3: No data, total 12, incomplete')
    expect(
      messages.cellName(high, 'No data', {
        value: undefined,
        incomplete: true,
        text: 'No data',
      }),
    ).toBe('High, Scan 2, Dec 2: No data')
    expect(messages.summary({ series: severitySeries(), points: scans })).toBe(
      'Stacked bar chart, 3 series: Critical, High, Medium. 4 points from Scan 1 to Scan 4. Use the arrow keys to inspect values.',
    )
    expect(
      messages.summary({
        series: severitySeries().slice(0, 1),
        points: scans,
      }),
    ).toMatch(/^Bar chart, 1 series: Critical\./)
    expect(messages.tableCaption('Findings')).toBe('Findings, exact values')
    expect(messages.noDataToOpen(high)).toBe(
      'No data for High, Scan 2. There is nothing to open.',
    )
    expect(messages.notOpenable(high)).toBe('High, Scan 2 cannot be opened.')
    expect(resolveBarChartMessages({ total: 'Sum' })).toMatchObject({
      total: 'Sum',
      noData: 'No data',
    })
  })
})
