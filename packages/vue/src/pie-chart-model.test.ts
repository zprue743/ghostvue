/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { shareText } from './chart-model'
import { pieChartModel, slicePath } from './pie-chart-model'

const slices = (...values: (number | null | undefined)[]) =>
  values.map((value, i) => ({
    key: `s${String(i)}`,
    label: `S${String(i)}`,
    value,
  }))

/** Where the corners of a path are, clockwise from the top, from 0 to 1. */
function turns(path: string): number[] {
  return [
    ...path.matchAll(
      /[ML] ([\d.]+) ([\d.]+)|A \S+ \S+ 0 \d \d ([\d.]+) ([\d.]+)/g,
    ),
  ].map(([, x1, y1, x2, y2]) => {
    const x = Number(x1 ?? x2) - 100
    const y = 100 - Number(y1 ?? y2)
    return (Math.atan2(x, y) / (2 * Math.PI) + 1) % 1
  })
}

describe('pieChartModel', () => {
  it('gives each slice an arc as long as its share', () => {
    const { parts, total, incomplete } = pieChartModel(slices(1200, 540, 60))
    expect(total).toBe(1800)
    expect(incomplete).toBe(false)
    for (const { value, share, from, to } of parts) {
      expect(share).toBeCloseTo((value ?? 0) / 1800)
      expect(to - from).toBeCloseTo(share ?? 0)
    }
    expect(parts.map(({ from }) => from)[0]).toBe(0)
    expect(parts.map(({ to }) => to)[2]).toBeCloseTo(1)
  })

  // Four answers: zero, missing, a total of zero, and a negative value.
  it.each([
    ['a zero', [5, 0], [1, 0], 5, false, [1, 0]],
    ['a missing value', [5, null], [1, undefined], 5, true, [1, 0]],
    ['only zeros', [0, 0], [undefined, undefined], 0, false, [0, 0]],
    [
      'nothing measured',
      [null, NaN],
      [undefined, undefined],
      undefined,
      true,
      [0, 0],
    ],
    ['a negative value', [5, -2], [undefined, undefined], 3, false, [0, 0]],
    ['one part', [5], [1], 5, false, [1]],
  ])('%s', (_name, values, shares, total, incomplete, widths) => {
    const model = pieChartModel(slices(...values))
    expect(model.parts.map(({ share }) => share)).toEqual(shares)
    expect(model.total).toBe(total)
    expect(model.incomplete).toBe(incomplete)
    expect(model.parts.map(({ from, to }) => to - from)).toEqual(widths)
  })

  it('adds without floating-point noise', () => {
    expect(pieChartModel(slices(0.1, 0.2)).total).toBe(0.3)
  })

  it('keeps the first of two equal keys', () => {
    const [first] = slices(5)
    const model = pieChartModel([
      ...slices(5),
      { key: 's0', label: 'B', value: 9 },
    ])
    expect(model.parts.map(({ slice }) => slice)).toEqual([first])
    expect(model.total).toBe(5)
  })
})

describe('the text of a share', () => {
  const text = (value: number, rest: number, locale = 'en-US') => {
    const format = new Intl.NumberFormat(locale, { style: 'percent' })
    const share = pieChartModel(slices(value, rest)).parts[0]?.share ?? NaN
    // Intl separates some percents with a no-break space.
    return shareText(share, (part) => format.format(part)).replace(/\s/, ' ')
  }

  it.each([
    [3, 997, '<1%'],
    [4, 996, '<1%'],
    [5, 995, '1%'],
    [994, 6, '99%'],
    [995, 5, '>99%'],
    [997, 3, '>99%'],
    [0, 1000, '0%'],
    [1000, 0, '100%'],
    [1, 2, '33%'],
  ])('of %d beside %d is %s', (value, rest, expected) => {
    expect(text(value, rest)).toBe(expected)
  })

  it('follows the locale', () => {
    expect(text(3, 997, 'de-DE')).toBe('<1 %')
    expect(text(997, 3, 'de-DE')).toBe('>99 %')
  })
})

describe('slicePath', () => {
  it.each(['donut', 'pie'] as const)(
    'starts and ends a %s slice at its share, with an even gap',
    (shape) => {
      const [start = NaN, end = NaN] = turns(slicePath(0.25, 0.5, shape))
      // A pixel at the rim is about 0.17% of the circle.
      expect(start).toBeCloseTo(0.25 + 1 / (2 * Math.PI * 95.5), 4)
      expect(end).toBeCloseTo(0.5 - 1 / (2 * Math.PI * 95.5), 4)
    },
  )

  it('takes the long way round for more than half', () => {
    expect(slicePath(0, 0.4, 'donut')).toMatch(
      /A 95.5 95.5 0 0 1 .* A 58 58 0 0 0/,
    )
    expect(slicePath(0, 0.6, 'donut')).toMatch(
      /A 95.5 95.5 0 1 1 .* A 58 58 0 1 0/,
    )
  })

  it('draws one part as a full circle, with a hole in a donut', () => {
    expect(slicePath(0, 1, 'pie').match(/M/g)).toHaveLength(1)
    expect(slicePath(0, 1, 'donut').match(/M/g)).toHaveLength(2)
  })

  it.each([1e-6, 0.0005, 0.001, 0.01, 0.4999, 0.5, 0.5001, 0.999, 0.99999])(
    'stays inside its own share of the circle at a width of %d',
    (width) => {
      for (const shape of ['donut', 'pie'] as const) {
        const from = 0.3
        const path = slicePath(from, from + width, shape)
        expect(path).not.toContain('NaN')
        for (const turn of turns(path)) {
          const inside = (turn - from + 1.00001) % 1
          expect(inside).toBeLessThanOrEqual(width + 0.0001)
        }
      }
    },
  )
})
