/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  bulletChartIssues,
  bulletChartModel,
  type BulletChartInput,
} from './bullet-chart-model'

const parts = (...values: (number | null | undefined)[]) =>
  values.map((value, i) => ({
    key: `s${String(i)}`,
    label: `S${String(i)}`,
    value,
  }))

const segment = (value: number) => ({ key: 's0', label: 'S0', value })

const model = (
  values: (number | null | undefined)[],
  rest: Omit<BulletChartInput, 'segments'> = {},
) => bulletChartModel({ segments: parts(...values), ...rest })

const goal = (value: number) => ({ label: 'Goal', value })

const ranges = [
  { to: 10, label: 'Poor' },
  { to: 30, label: 'Fair' },
  { to: 40, label: 'Good' },
]

describe('the scale and the segments', () => {
  it('places segments end to end, on the scale of the target', () => {
    const { parts: drawn, total, max } = model([18, 9], { target: goal(40) })
    expect(drawn.map(({ from, to }) => [from, to])).toEqual([
      [0, 18],
      [18, 27],
    ])
    expect(total).toBe(27)
    expect(max).toBe(40)
  })

  it.each([
    [[27], {}, 30],
    [[43], { target: goal(40) }, 45],
    [[103], { target: goal(100) }, 120],
    [[3], { ranges }, 40],
    [[0.3], {}, 0.3],
    [[0], {}, 1],
    [[null], {}, 1],
    [[], {}, 1],
    [[-5], {}, 1],
    [[27], { max: 100 }, 100],
    // A `max` that is not usable is as good as none.
    [[27], { max: 0 }, 30],
    [[27], { max: NaN }, 30],
  ])('ends the scale for %j with %j at %d', (values, rest, max) => {
    expect(model(values, rest).max).toBeCloseTo(max)
  })

  it('cuts the bar at a given max and keeps the total', () => {
    const result = model([30, 25], { max: 50 })
    expect(result.parts.map(({ from, to }) => [from, to])).toEqual([
      [0, 30],
      [30, 50],
    ])
    expect(result).toMatchObject({ total: 55, clipped: true })
    expect(model([25, 25], { max: 50 }).clipped).toBe(false)
  })

  it('adds without floating-point noise', () => {
    expect(model([0.1, 0.2], { target: goal(0.3) })).toMatchObject({
      total: 0.3,
      comparison: { state: 'reached', difference: 0 },
    })
  })

  it('keeps the first of two equal keys', () => {
    const result = bulletChartModel({
      segments: [segment(5), segment(9)],
    })
    expect(result.parts).toHaveLength(1)
    expect(result.total).toBe(5)
  })
})

describe('missing and negative values', () => {
  it('tells 0 from missing', () => {
    expect(model([0, 0])).toMatchObject({ total: 0, incomplete: false })
    expect(model([18, null, undefined])).toMatchObject({
      total: 18,
      incomplete: true,
    })
    expect(model([NaN, Infinity])).toMatchObject({
      total: undefined,
      drawable: false,
    })
  })

  it('compares nothing when nothing is measured', () => {
    const result = model([null], { target: goal(40), ranges })
    expect(result.comparison).toBeUndefined()
    expect(result.ranges.map(({ holdsTotal }) => holdsTotal)).toEqual([
      false,
      false,
      false,
    ])
  })

  it('draws and compares nothing with a negative segment', () => {
    const result = model([18, -3], { target: goal(40), ranges })
    expect(result).toMatchObject({
      total: 15,
      drawable: false,
      clipped: false,
      comparison: undefined,
    })
    expect(result.parts.every(({ from, to }) => from === to)).toBe(true)
    expect(result.ranges.some(({ holdsTotal }) => holdsTotal)).toBe(false)
  })
})

describe('the comparison', () => {
  it.each([
    [27, 'remaining', 13],
    [40, 'reached', 0],
    [43, 'over', 3],
    [0, 'remaining', 40],
  ])('of %d with 40 is "%s" by %d', (value, state, difference) => {
    expect(model([value], { target: goal(40) }).comparison).toEqual({
      state,
      difference,
    })
  })

  it('ignores a target that is not finite', () => {
    const result = model([27], { target: goal(NaN) })
    expect(result.target).toBeUndefined()
    expect(result.comparison).toBeUndefined()
  })
})

describe('the range that holds the total', () => {
  it.each([
    [0, 'Poor'],
    [10, 'Poor'],
    [10.5, 'Fair'],
    [30, 'Fair'],
    [40, 'Good'],
    [40.5, undefined],
  ])('for %d is %s', (value, label) => {
    const holding = model([value], { ranges }).ranges.filter(
      ({ holdsTotal }) => holdsTotal,
    )
    expect(holding.map(({ range }) => range.label)).toEqual(
      label === undefined ? [] : [label],
    )
  })

  it('drops ranges that cannot be used', () => {
    const labels = (input: BulletChartInput['ranges']) =>
      model([5], { ranges: input ?? [] }).ranges.map(({ range }) => range.label)
    expect(labels([{ to: NaN, label: 'None' }, ...ranges])).toEqual([
      'Poor',
      'Fair',
      'Good',
    ])
    expect(labels([...ranges, { to: 50, label: 'Fourth' }])).toHaveLength(3)
    expect(labels([...ranges].reverse())).toEqual([])
    expect(labels([...ranges.slice(0, 1), ...ranges])).toEqual([])
  })
})

describe('bulletChartIssues', () => {
  it('reports nothing for usable input', () => {
    expect(
      bulletChartIssues({
        segments: parts(1, null, undefined, -2),
        target: goal(-1),
        max: 3,
        ranges,
      }),
    ).toEqual([])
  })

  it('names everything the model leaves out', () => {
    expect(
      bulletChartIssues({
        segments: [segment(NaN), segment(9)],
        target: goal(Infinity),
        max: -1,
        ranges: [
          { to: 0, label: 'None' },
          { to: 20, label: 'Fair' },
          { to: 10, label: 'Poor' },
        ],
      }),
    ).toEqual([
      'the value of segments[0], because NaN is not a finite number',
      'segments[1], because an earlier one has the key "s0"',
      'target, because its value Infinity is not a finite number',
      'max, because -1 is not a finite number above 0',
      'ranges[0], because its end 0 is not a finite number above 0',
      'every range, because each must end above the one before it',
    ])
    expect(
      bulletChartIssues({
        segments: parts(1),
        ranges: [...ranges, { to: 50, label: 'Fourth' }],
      }),
    ).toEqual(['the ranges after the first 3'])
  })
})
