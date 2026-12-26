/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  defaultSparklineSummary,
  measuredValue,
  sparklineRuns,
  summarizeSparkline,
} from './sparkline-model'

type Values = (number | undefined)[]
type Domain = readonly [number, number]

/** Every point of every run, as `[x, y]`, in a drawing of 96 by 24. */
function drawn(values: Values, domain?: Domain, rtl = false) {
  return sparklineRuns(values, domain, rtl).map(({ part, d }) => ({
    part,
    points: [...d.matchAll(/[ML] (\S+) (\S+)/g)].map((match) => [
      Number(match[1]),
      Number(match[2]),
    ]),
  }))
}

const dot = (x: number, y: number) => ({
  part: 'point',
  points: [
    [x, y],
    [x, y],
  ],
})

describe('sparklineRuns', () => {
  it('never bridges a gap or draws a missing value as 0', () => {
    expect(drawn([4, 5, undefined, 8])).toEqual([
      {
        part: 'line',
        points: [
          [0, 12],
          [32, 9],
        ],
      },
      dot(96, 0),
    ])
  })

  it('keeps the width of missing values at the start and the end', () => {
    expect(drawn([undefined, 2, 4, undefined, undefined])).toEqual([
      {
        part: 'line',
        points: [
          [24, 12],
          [48, 0],
        ],
      },
    ])
  })

  it.each<[string, Values, Domain | undefined, number[]]>([
    ['all zeros at the bottom', [0, 0], undefined, [24, 24]],
    ['a flat series at its own height', [5, 5], undefined, [0, 0]],
    ['a flat negative series at the bottom', [-5, -5], undefined, [24, 24]],
    ['zero on the scale of values above it', [5, 10], undefined, [12, 0]],
    ['zero on the scale of values below it', [-5, -10], undefined, [12, 24]],
    ['values on both sides of zero', [-5, 0, 5], undefined, [24, 12, 0]],
    ['a fixed domain', [5, 10], [5, 25], [24, 18]],
    ['values outside a fixed domain at the edge', [-9, 99], [0, 10], [24, 0]],
    ['the values when the domain is reversed', [5, 10], [10, 0], [12, 0]],
    ['the values when the domain is flat', [5, 10], [3, 3], [12, 0]],
    ['the values when the domain is not finite', [5, 10], [0, NaN], [12, 0]],
    [
      'values near the limit of numbers',
      [-1.7e308, 1.7e308],
      undefined,
      [24, 0],
    ],
  ])('draws %s', (_name, values, domain, heights) => {
    const [run] = drawn(values, domain)
    expect(run?.points.map(([, y]) => y)).toEqual(heights)
  })

  it('puts the first value on the right in rtl', () => {
    const [run] = drawn([0, 1, 2], undefined, true)
    expect(run?.points.map(([x]) => x)).toEqual([96, 48, 0])
  })

  it('puts a value that is the only position in the middle', () => {
    expect(drawn([3])).toEqual([dot(48, 0)])
  })

  it.each([[[]], [[undefined, undefined]]])(
    'draws nothing for %j',
    (values) => {
      expect(sparklineRuns(values, undefined, false)).toEqual([])
    },
  )
})

describe('measuredValue', () => {
  it.each([
    [4, 4],
    [0, 0],
    [-0, 0],
    [null, undefined],
    [undefined, undefined],
    [NaN, undefined],
    [Infinity, undefined],
    ['7' as unknown as number, undefined],
  ])('reads %s as %s', (value, expected) => {
    expect(measuredValue(value)).toBe(expected)
  })
})

describe('the default summary', () => {
  const text = (values: Values) =>
    defaultSparklineSummary(summarizeSparkline('Closures', values, String))

  it.each<[string, Values]>([
    [
      'from 4 to 6, lowest 4, highest 6, 1 of 4 values missing',
      [4, 5, undefined, 6],
    ],
    [
      'from 4 to 5, lowest 4, highest 5, 1 of 3 values missing, including the latest',
      [4, 5, undefined],
    ],
    [
      'from 5 to 6, lowest 5, highest 6, 1 of 3 values missing',
      [undefined, 5, 6],
    ],
    ['from 3 to 5, lowest -2, highest 9', [3, -2, 9, 5]],
    ['from 0 to 0, lowest 0, highest 0', [0, 0, 0]],
    ['4', [4]],
    [
      '4, 3 of 4 values missing, including the latest',
      [undefined, 4, undefined, undefined],
    ],
    ['4, 1 of 2 values missing', [undefined, 4]],
    ['No data', []],
    ['No data', [undefined, undefined]],
  ])('says "%s"', (expected, values) => {
    expect(text(values)).toBe(`Closures: ${expected}.`)
  })

  it('reports every fact of the values, formatted', () => {
    const values = [3, undefined, 1, 2, undefined]
    expect(
      summarizeSparkline('Closures', values, (value) => `${String(value)} h`),
    ).toEqual({
      label: 'Closures',
      count: 5,
      missing: 2,
      first: '3 h',
      last: '2 h',
      lowest: '1 h',
      highest: '3 h',
      endsMissing: true,
    })
  })
})
