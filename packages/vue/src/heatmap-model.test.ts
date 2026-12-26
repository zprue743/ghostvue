/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  defaultHeatmapMessages,
  heatmapScale,
  isValidThresholds,
} from './heatmap-model'

type Domain = readonly [number, number]

function legend(
  values: readonly (number | undefined)[],
  domain?: Domain,
  thresholds?: readonly number[],
): string[] {
  return heatmapScale([values], domain, thresholds).levels.map((level) =>
    defaultHeatmapMessages.level(
      level,
      level.from === undefined ? undefined : String(level.from),
      level.to === undefined ? undefined : String(level.to),
    ),
  )
}

function levelsOf(
  values: readonly number[],
  domain?: Domain,
  thresholds?: readonly number[],
): (number | undefined)[] {
  const scale = heatmapScale([values], domain, thresholds)
  return values.map((value) => scale.levelOf(value)?.index)
}

describe('heatmap levels', () => {
  it.each<[string, number[], string[]]>([
    [
      'a range from zero',
      [0, 42, 310],
      ['0 to under 100', '100 to under 200', '200 to under 300', '300 to 400'],
    ],
    [
      'a range far from zero, without forcing zero into it',
      [1010, 1045],
      [
        '1010 to under 1020',
        '1020 to under 1030',
        '1030 to under 1040',
        '1040 to 1050',
      ],
    ],
    [
      'negative values',
      [-7, 12],
      [
        '-10 to under -5',
        '-5 to under 0',
        '0 to under 5',
        '5 to under 10',
        '10 to 15',
      ],
    ],
    [
      'a range whose round ends need the next step',
      [19, 101],
      ['0 to under 50', '50 to under 100', '100 to 150'],
    ],
    [
      'fractions, without floating-point noise',
      [0.1, 0.62],
      ['0 to under 0.2', '0.2 to under 0.4', '0.4 to under 0.6', '0.6 to 0.8'],
    ],
    ['small counts, with whole ends', [0, 1, 2], ['0 to under 1', '1 to 2']],
    ['equal values', [42, 42], ['42']],
    ['only zeros', [0, 0], ['0']],
  ])('divides %s', (_name, values, expected) => {
    expect(legend(values)).toEqual(expected)
  })

  it('has two to five levels that cover every value, whatever the range', () => {
    for (let low = -30; low < 30; low += 1.7) {
      for (let width = 0.013; width < 9000; width *= 1.31) {
        const { levels } = heatmapScale(
          [[low, low + width]],
          undefined,
          undefined,
        )
        const first = levels[0]
        const last = levels[levels.length - 1]
        expect(levels.length).toBeGreaterThanOrEqual(2)
        expect(levels.length).toBeLessThanOrEqual(5)
        // Floating-point noise in a value adds no level.
        expect(first?.from).toBeLessThanOrEqual(low + 1e-9)
        expect(last?.to).toBeGreaterThanOrEqual(low + width - 1e-9)
        const sizes = levels.map(({ from = 0, to = 0 }) => to - from)
        for (const size of sizes) expect(size).toBeCloseTo(sizes[0] ?? 0, 6)
      }
    }
  })

  it('gives a value on an end to the higher level, except the end of the last', () => {
    expect(levelsOf([0, 99.9, 100, 200, 399, 400])).toEqual([0, 0, 1, 2, 3, 3])
    expect(levelsOf([0, 5])).toEqual([0, 4])
  })

  it('stays usable at the limits of floating point', () => {
    for (const values of [
      [-Number.MAX_VALUE, Number.MAX_VALUE],
      [1, 1 + Number.EPSILON],
      [0, Number.MIN_VALUE],
      [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER + 2],
    ]) {
      const { levels, levelOf } = heatmapScale([values], undefined, undefined)
      expect(levels.length).toBeGreaterThan(0)
      expect(levels.length).toBeLessThanOrEqual(5)
      for (const value of values) expect(levelOf(value)).toBeDefined()
    }
  })

  it('has no level without a value', () => {
    expect(legend([undefined])).toEqual([])
    expect(legend([], [0, 10], [5])).toEqual([])
  })
})

describe('fixed ranges', () => {
  it('cuts the first and last level at the ends of the range', () => {
    expect(legend([5, 65], [0, 70])).toEqual([
      '0 to under 20',
      '20 to under 40',
      '40 to under 60',
      '60 to 70',
    ])
    expect(legend([5], [3, 47])).toEqual([
      '3 to under 10',
      '10 to under 20',
      '20 to under 30',
      '30 to under 40',
      '40 to 47',
    ])
  })

  it('opens the levels that hold values from outside', () => {
    expect(legend([-3, 65], [0, 70])[0]).toBe('Under 20')
    expect(legend([-3, 65], [0, 70])[3]).toBe('60 to 70')
    expect(legend([5, 71], [0, 70])[3]).toBe('60 or more')
    expect(levelsOf([-3, 0, 70, 71], [0, 70])).toEqual([0, 0, 3, 3])
  })

  it('does not follow the data', () => {
    expect(legend([5], [0, 70])).toEqual(legend([5, 65], [0, 70]))
  })

  it('ignores a range that is not two rising numbers', () => {
    for (const domain of [
      [10, 10],
      [10, 0],
      [0, Infinity],
      [NaN, 1],
    ] as Domain[])
      expect(legend([0, 310], domain)).toEqual(legend([0, 310]))
  })
})

describe('own thresholds', () => {
  it('are open below and above, and win over the range', () => {
    const expected = ['Under 200', '200 to under 500', '500 or more']
    expect(legend([1], undefined, [200, 500])).toEqual(expected)
    expect(legend([1], [0, 10], [200, 500])).toEqual(expected)
    expect(levelsOf([199, 200, 499, 500], undefined, [200, 500])).toEqual([
      0, 1, 1, 2,
    ])
    expect(legend([1], undefined, [50])).toEqual(['Under 50', '50 or more'])
  })

  it.each([
    ['empty', []],
    ['too long', [1, 2, 3, 4, 5]],
    ['not finite', [1, Infinity]],
    ['not a number', [NaN]],
    ['not rising', [2, 2]],
    ['falling', [2, 1]],
  ])('are ignored when the list is %s', (_name, thresholds) => {
    expect(isValidThresholds(thresholds)).toBe(false)
    expect(legend([0, 310], undefined, thresholds)).toEqual(legend([0, 310]))
  })
})

describe('summary', () => {
  const entries = (...labels: string[]) =>
    labels.map((label) => ({ key: label, label, values: [] }))

  it('says the rows, the columns and the range', () => {
    expect(
      defaultHeatmapMessages.summary({
        series: entries('Monday', 'Tuesday', 'Sunday'),
        points: entries('00:00', '23:00'),
        lowest: '0',
        highest: '310',
      }),
    ).toBe(
      'Heatmap, 3 rows: Monday to Sunday. 2 columns: 00:00 to 23:00. Values from 0 to 310. Use the arrow keys to inspect values.',
    )
  })

  it('has its own words for one row, one value and none', () => {
    const one = { series: entries('Monday'), points: entries('00:00') }
    expect(
      defaultHeatmapMessages.summary({ ...one, lowest: '4', highest: '4' }),
    ).toBe(
      'Heatmap, 1 row: Monday. 1 column: 00:00. Every value is 4. Use the arrow keys to inspect values.',
    )
    expect(
      defaultHeatmapMessages.summary({
        ...one,
        lowest: undefined,
        highest: undefined,
      }),
    ).toBe(
      'Heatmap, 1 row: Monday. 1 column: 00:00. Use the arrow keys to inspect values.',
    )
  })
})
