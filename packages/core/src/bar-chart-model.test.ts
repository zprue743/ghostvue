/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  BAR_CHART_GEOMETRY,
  CELL_BOX,
  computeValueScale,
  createBarChartFrame,
  createBarChartRegion,
  incompleteMarkPath,
  isBarDomain,
  layoutSegments,
  missingCell,
  segmentPath,
  stackPoint,
  stackPoints,
  type BarChartFrameOptions,
  zeroMarkPath,
} from './bar-chart-model.js'
import { indexChart, tickIndices } from './chart-model.js'
import type { LineChartDirection, BarChartOrientation } from './chart-types.js'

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
    dir?: LineChartDirection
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
    geometry: BAR_CHART_GEOMETRY,
    pointTitleSize: 0,
    valueTitleSize: 0,
    dir,
    orientation,
    pointCount: points.length,
  }
  const stacks = stackPoints(index, orientation)
  const region = createBarChartRegion(frameOptions)
  const scale = computeValueScale(
    stacks,
    index.values,
    domain,
    orientation === 'vertical' ? region.height : region.width,
    orientation,
  )
  const frame = createBarChartFrame(frameOptions, region, scale.domain)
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

  it.each(['vertical', 'horizontal'] as const)(
    'has the ticks of a plot of half the length when the text is twice as large, %s',
    (orientation) => {
      const ticks = (length: number, textScale: number) =>
        computeValueScale([], [[1]], [0, 100], length, orientation, textScale)
          .ticks
      expect(ticks(800, 2)).toEqual(ticks(400, 1))
      expect(ticks(800, 2).length).toBeLessThan(ticks(800, 1).length)
    },
  )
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

describe('labels below columns', () => {
  const frameOf = (
    width: number,
    pointCount: number,
    tickWidth?: (index: number) => number,
    more: { dir?: 'rtl'; valueAxisSize?: number } = {},
  ) => {
    const options: BarChartFrameOptions = {
      width,
      height: 200,
      geometry: {
        ...BAR_CHART_GEOMETRY,
        valueAxisSize: more.valueAxisSize ?? BAR_CHART_GEOMETRY.valueAxisSize,
      },
      pointTitleSize: 0,
      valueTitleSize: 0,
      dir: more.dir ?? 'ltr',
      orientation: 'vertical',
      pointCount,
      tickWidth,
    }
    return createBarChartFrame(options, createBarChartRegion(options), [0, 10])
  }
  const centerOf = (frame: ReturnType<typeof frameOf>, index: number) =>
    frame.place({
      valueStart: 0,
      valueSize: 0,
      pointStart: frame.pointCenter(index),
      pointSize: 0,
    }).left
  const lastTick = ({ pointCount, space }: ReturnType<typeof frameOf>) =>
    tickIndices(pointCount, space, BAR_CHART_GEOMETRY.tickSpacing).at(-1) ?? 0

  it('keeps the last one inside, in both directions', () => {
    const plain = frameOf(261, 10)
    expect(lastTick(plain)).toBe(9)
    expect(centerOf(plain, 9) + 24).toBeGreaterThan(261)

    const frame = frameOf(261, 10, () => 48)
    expect(lastTick(frame)).toBe(9)
    expect(centerOf(frame, 9) + 24).toBeLessThanOrEqual(261)
    expect(frame.region.left).toBe(plain.region.left)
    // Presses are found in the narrower region.
    const { point } = frame.locate(centerOf(frame, 9), 100)
    expect(Math.floor(point / frame.space)).toBe(9)

    const rtl = frameOf(261, 10, () => 48, { dir: 'rtl' })
    expect(centerOf(rtl, 9)).toBeCloseTo(261 - centerOf(frame, 9))
  })

  it('keeps the first one inside beside a narrow value axis', () => {
    const frame = frameOf(343, 10, () => 60, { valueAxisSize: 0 })
    expect(centerOf(frame, 0)).toBeGreaterThanOrEqual(30)
  })

  it('changes nothing where they fit, or are not known', () => {
    const plain = frameOf(343, 10)
    expect(frameOf(343, 10, () => 0).region).toEqual(plain.region)
    expect(frameOf(343, 10, () => 24).region).toEqual(plain.region)
    expect(frameOf(343, 0, () => 500).region).toEqual(plain.region)
  })

  it('fits the last one at every width, whichever that is', () => {
    const widthOf = (index: number) => 30 + ((index * 37) % 60)
    for (const pointCount of [1, 2, 5, 13, 52])
      for (let width = 240; width <= 700; width += 7) {
        const frame = frameOf(width, pointCount, widthOf)
        const last = lastTick(frame)
        expect(centerOf(frame, last) + widthOf(last) / 2).toBeLessThanOrEqual(
          width,
        )
      }
  })

  it('leaves the bars half of the room beside a very long one', () => {
    const plain = frameOf(343, 10)
    expect(frameOf(343, 10, () => 5000).region.width).toBeGreaterThanOrEqual(
      plain.region.width / 2,
    )
  })
})
