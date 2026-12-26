/** @vitest-environment node */

import type { ChartSlot } from '@ghostvue/core/chart-parts'
import { describe, expect, it } from 'vitest'

import type { ChartMove } from './chart-model'
import type { GhostScatterChartPoint } from './ghost-scatter-chart'
import {
  SCATTER_GEOMETRY,
  createScatterMoves,
  fitScale,
  insideCell,
  layoutScatter,
  markAt,
  markRadius,
  readScatterGeometry,
  overlappingMarks,
  repairScatterStop,
  scatterIndex,
  scatterRows,
  type ScatterIndex,
  type ScatterIssue,
  type ScatterMark,
} from './scatter-chart-model'

/* GhostScatterChart model (docs/components/scatter-chart-spec.md, "Test plan"). */

type Entry = readonly [key: string, x: number, y: number, size?: number | null]
const points = (...entries: Entry[]): GhostScatterChartPoint[] =>
  entries.map(([key, x, y, size]) => ({ key, label: key, x, y, size }))
const series = (key: string, ...entries: Entry[]) => ({
  key,
  label: key,
  points: points(...entries),
})
const keysOf = (index: ScatterIndex) =>
  index.points.map(({ observation }) => observation.pointKey)

describe('rows', () => {
  it('orders by x, then y, then as given', () => {
    const [row] = scatterRows([
      series('a', ['1', 5, 9], ['2', 1, 1], ['3', 5, 2], ['4', 5, 9]),
    ])
    expect(row?.points.map(({ observation }) => observation.pointKey)).toEqual([
      '2',
      '3',
      '1',
      '4',
    ])
    expect(row?.points.map(({ place }) => place)).toEqual([0, 1, 2, 3])
  })

  it('drops what cannot be used, and reports it', () => {
    const issues: ScatterIssue[] = []
    const rows = scatterRows(
      [
        series(
          'a',
          ['1', 1, 1, -4],
          ['1', 2, 2],
          ['2', NaN, 1],
          ['3', 1, Infinity],
          ['4', 3, 3, null],
          ['5', 4, 4, 0],
        ),
        series('a', ['6', 1, 1]),
      ],
      (issue) => issues.push(issue),
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]?.points.map(({ size }) => size)).toEqual([
      undefined,
      undefined,
      0,
    ])
    expect(issues).toEqual([
      { kind: 'size', series: 'a', point: '1', value: -4 },
      { kind: 'point', series: 'a', point: '1' },
      { kind: 'number', series: 'a', point: '2', value: NaN },
      { kind: 'number', series: 'a', point: '3', value: Infinity },
      { kind: 'series', series: 'a' },
    ])
  })

  it('keeps equal point keys of two series apart', () => {
    const index = scatterIndex(
      scatterRows([series('a', ['1', 1, 1]), series('b', ['1', 2, 2])]),
    )
    expect(index.pointPosition.size).toBe(2)
  })
})

describe('moves', () => {
  const RIGHT: ChartMove = [0, 1]
  const LEFT: ChartMove = [0, -1]
  const DOWN: ChartMove = [1, 0]
  const UP: ChartMove = [-1, 0]
  const index = scatterIndex(
    scatterRows([
      series('a', ['a1', 1, 1], ['a2', 5, 1], ['a3', 5, 2], ['a4', 9, 1]),
      series('b', ['b1', 4, 1], ['b2', 6, 1]),
      series('c', ['c1', 1, 1], ['c2', 5, 1], ['c3', 20, 1]),
    ]),
  )
  const slotOf = (pointKey: string): ChartSlot => {
    const pointIndex = keysOf(index).indexOf(pointKey)
    const point = index.points[pointIndex]
    return {
      seriesIndex: point?.observation.seriesIndex ?? -1,
      pointIndex,
    }
  }
  /** Keys reached by the moves from a point, in order. */
  const walk = (from: string, ...moves: (ChartMove | 'press')[]) => {
    const { move, reset } = createScatterMoves()
    let slot = slotOf(from)
    return moves.map((step) => {
      if (step === 'press') reset()
      else slot = move(index, slot, step)
      return keysOf(index)[slot.pointIndex]
    })
  }

  it('goes along x within one series and stops at its ends', () => {
    expect(walk('a1', RIGHT, RIGHT, RIGHT, RIGHT)).toEqual([
      'a2',
      'a3',
      'a4',
      'a4',
    ])
    expect(walk('b1', LEFT)).toEqual(['b1'])
    expect(walk('b1', [0, Infinity], [0, -Infinity])).toEqual(['b2', 'b1'])
    expect(walk('b1', [Infinity, Infinity], [-Infinity, -Infinity])).toEqual([
      'c3',
      'a1',
    ])
  })

  it('returns to exactly the point it left, also one that shares its x', () => {
    // Both b points are 1 away from 5, and the earlier one is taken.
    expect(walk('a3', DOWN, UP)).toEqual(['b1', 'a3'])
    expect(walk('a3', DOWN, DOWN, UP, UP)).toEqual(['b1', 'c2', 'b1', 'a3'])
    expect(walk('a4', DOWN, DOWN, DOWN, UP, UP)).toEqual([
      'b2',
      'c2',
      'c2',
      'b2',
      'a4',
    ])
  })

  it('measures anew after another key or a press', () => {
    expect(walk('a3', DOWN, RIGHT, UP)).toEqual(['b1', 'b2', 'a2'])
    // The press is on the point itself, so nothing but the anchor changes.
    expect(walk('a3', DOWN, 'press', UP)).toEqual(['b1', 'b1', 'a2'])
  })
})

describe('Tab stop after a data change', () => {
  const before = scatterIndex(
    scatterRows([
      series('a', ['1', 1, 1], ['2', 2, 1], ['3', 3, 1]),
      series('b', ['1', 1, 1]),
      series('c', ['1', 1, 1], ['2', 2, 1]),
    ]),
  )
  const stopAfter = (
    seriesIndex: number,
    pointIndex: number,
    next: ScatterIndex,
  ) => {
    const row = before.series[seriesIndex]
    const point = before.points[pointIndex]
    const stop = repairScatterStop(
      {
        seriesKey: row?.key ?? '',
        pointKey: point?.key ?? '',
        seriesIndex,
        pointIndex,
      },
      next,
      before,
    )
    const reached = stop && next.points[stop.pointIndex]?.observation
    expect(stop?.pointKey).toBe(next.points[stop?.pointIndex ?? -1]?.key)
    return reached && `${reached.seriesKey}${reached.pointKey}`
  }
  const next = (...rows: ReturnType<typeof series>[]) =>
    scatterIndex(scatterRows(rows).filter((row) => row.points.length > 0))

  it('keeps the point where it now is', () => {
    expect(
      stopAfter(0, 0, next(series('z', ['1', 0, 0]), series('a', ['1', 9, 1]))),
    ).toBe('a1')
  })
  it('takes the point now at the same place of the series, or its last', () => {
    expect(stopAfter(0, 1, next(series('a', ['1', 1, 1], ['3', 3, 1])))).toBe(
      'a3',
    )
    expect(stopAfter(0, 2, next(series('a', ['1', 1, 1])))).toBe('a1')
  })
  it('goes to the next series that is left, or else to the one before', () => {
    const a = series('a', ['1', 1, 1])
    const c = series('c', ['1', 1, 1])
    expect(stopAfter(1, 3, next(a, c))).toBe('c1')
    // The series is still there and has lost its last point.
    expect(stopAfter(1, 3, next(a, series('b'), c))).toBe('c1')
    expect(stopAfter(2, 5, next(a))).toBe('a1')
    expect(stopAfter(2, 5, next())).toBeUndefined()
  })
})

describe('scales', () => {
  it('fits the values with round ends, without 0', () => {
    expect(fitScale([41, 58], undefined, 400, 40)).toMatchObject({
      domain: [40, 58],
      ticks: [40, 42, 44, 46, 48, 50, 52, 54, 56, 58],
    })
    expect(fitScale([-3.2, 4.1], undefined, 100, 50).domain).toEqual([-5, 5])
  })
  it('puts one value, or equal ones, in the middle', () => {
    for (const value of [0, 3, 120, 0.3, -7.25, 1e12]) {
      const { domain, ticks } = fitScale([value, value], undefined, 400, 40)
      expect((domain[0] + domain[1]) / 2).toBeCloseTo(value, 9)
      expect(ticks).toEqual([domain[0], value, domain[1]])
      expect(domain[0]).toBeLessThan(value)
    }
  })
  it('uses a fixed domain as given, and ignores one that is no range', () => {
    expect(fitScale([5], [0, 10], 100, 50)).toMatchObject({
      domain: [0, 10],
      fixed: true,
    })
    expect(fitScale([5, 9], [10, 0], 100, 50).fixed).toBe(false)
  })
})

describe('layout', () => {
  const layout = (
    entries: Entry[],
    options: Partial<Parameters<typeof layoutScatter>[0]> = {},
  ) =>
    layoutScatter({
      points: scatterRows([series('a', ...entries)]).flatMap((r) => r.points),
      size: { width: 440, height: 268 },
      geometry: SCATTER_GEOMETRY,
      dir: 'ltr',
      sized: false,
      xDomain: undefined,
      yDomain: undefined,
      ...options,
    })

  it('places marks by both numbers', () => {
    const fixed = { xDomain: [0, 10], yDomain: [0, 4] } as const
    // Region: 400 × 200 from (40, 40), with 12 free at each side and 16 at the
    // end, for half of the last label.
    const { region, marks } = layout(
      [
        ['1', 0, 0],
        ['2', 5, 1],
        ['3', 10, 4],
      ],
      fixed,
    )
    expect(region).toEqual({ left: 40, top: 40, width: 400, height: 200 })
    expect(marks.map(({ x, y, r }) => [x, y, r])).toEqual([
      [52, 228, 4],
      [238, 184, 4],
      [424, 52, 4],
    ])
    const rtl = layout(
      [
        ['1', 0, 0],
        ['2', 10, 0],
      ],
      { ...fixed, dir: 'rtl' },
    )
    expect(rtl.region.left).toBe(0)
    expect(rtl.marks.map(({ x }) => x)).toEqual([388, 16])
  })

  it('gives large labels more room, and a bubble the same size', () => {
    const geometry = readScatterGeometry(() => '', 2, 32)
    expect(geometry).toEqual({
      yAxisWidth: 80,
      xAxisHeight: 56,
      tickSpacing: 112,
      readoutBandHeight: 80,
      sizeMax: 40,
      textScale: 2,
    })
    const entries: Entry[] = [
      ['1', 0, 0],
      ['2', 40, 40],
    ]
    const ticks = ({ xTicks, yTicks }: ReturnType<typeof layout>) => [
      xTicks.length,
      yTicks.length,
    ]
    const size = { width: 480, height: 400 }
    const [xBefore = 0, yBefore = 0] = ticks(layout(entries, { size }))
    const [xLarge = 0, yLarge = 0] = ticks(layout(entries, { size, geometry }))
    expect(xLarge).toBeLessThan(xBefore)
    expect(yLarge).toBeLessThan(yBefore)
  })

  it('keeps half the largest bubble free, so none is cut off', () => {
    const { region, marks } = layout(
      [
        ['1', 0, 0, 9],
        ['2', 10, 10, 9],
      ],
      { sized: true, xDomain: [0, 10], yDomain: [0, 10] },
    )
    expect(marks[0]).toMatchObject({ x: region.left + 20, r: 20 })
    expect(marks[1]).toMatchObject({ y: region.top + 20 })
  })

  it('makes the area grow with the size, not the width', () => {
    const radii = layout(
      [
        ['1', 1, 1, 40],
        ['2', 2, 2, 20],
        ['3', 3, 3, 40],
        ['4', 4, 4, 0],
        ['5', 5, 5, null],
        ['6', 6, 6, -2],
        ['7', 7, 7, 0.01],
      ],
      { sized: true },
    ).marks.map(({ r }) => r)
    expect(radii[0]).toBe(20)
    expect(radii[2]).toBe(20)
    expect((radii[1] ?? 0) ** 2 / 20 ** 2).toBeCloseTo(0.5, 9)
    expect(radii.slice(3)).toEqual([3, 3, 3, 3])
    // Only zeros: no size is the largest.
    expect(markRadius(0, 0, 40)).toBe(3)
  })

  it('keeps a point outside a fixed domain at the edge', () => {
    const { marks } = layout(
      [
        ['1', 5, 2],
        ['2', 5, 9],
      ],
      {
        xDomain: [0, 10],
        yDomain: [0, 4],
      },
    )
    expect(marks.map(({ clipped }) => clipped)).toEqual([false, true])
    expect(marks[1]?.y).toBe(52)
  })
})

describe('pointer', () => {
  const mark = (x: number, y: number, r = 4): ScatterMark => ({
    x,
    y,
    r,
    clipped: false,
  })
  it('takes the nearest mark within 24 pixels', () => {
    const marks = [mark(100, 100), mark(120, 100)]
    expect(markAt(marks, 108, 100)).toBe(0)
    expect(markAt(marks, 112, 100)).toBe(1)
    expect(markAt(marks, 100, 128)).toBe(0)
    expect(markAt(marks, 100, 129)).toBeUndefined()
    expect(markAt([], 0, 0)).toBeUndefined()
  })
  it('takes the smallest bubble it is inside of', () => {
    const marks = [mark(100, 100, 20), mark(110, 100, 8), mark(100, 100, 12)]
    expect(markAt(marks, 104, 100)).toBe(1)
    expect(markAt(marks, 95, 100)).toBe(2)
    expect(markAt(marks, 85, 100)).toBe(0)
  })
  it('gives small marks a box of 24 pixels, and large ones their own', () => {
    expect(insideCell(mark(100, 100), 112, 88)).toBe(true)
    expect(insideCell(mark(100, 100), 113, 100)).toBe(false)
    expect(insideCell(mark(100, 100, 20), 119, 100)).toBe(true)
  })
  it('counts the other marks within 4 pixels', () => {
    const marks = [mark(10, 10), mark(10, 10), mark(14, 10), mark(15, 10)]
    expect(overlappingMarks(marks, 0)).toBe(2)
    expect(overlappingMarks(marks, 3)).toBe(1)
  })
})
