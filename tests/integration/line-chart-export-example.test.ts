import { describe, expect, it } from 'vitest'

import { chartToCsv } from '../../examples/line-chart/export.vue'

/*
 * line-chart/export: the CSV rules of docs/plans/csv-export.md#serializer for
 * the `points` and `series` of a chart, read back with a small parser.
 */

/** RFC 4180: quoted fields may hold commas, quotes and line ends. */
function parse(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  for (const [, quoted, plain = '', end] of text.matchAll(
    /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n)/g,
  )) {
    row.push(quoted?.replaceAll('""', '"') ?? plain)
    if (end !== ',') {
      rows.push(row)
      row = []
    }
  }
  return rows
}

describe('chartToCsv', () => {
  it('reads back quoted labels, zero, a negative number and missing values', () => {
    const points = [
      { key: 'a', label: 'Week 1, "short"' },
      { key: 'b', label: 'Line\nbreak' },
      { key: 'c', label: '=SUM(A1)' },
    ]
    const series = [
      {
        key: 'one',
        label: 'Opened, all',
        values: [
          { pointKey: 'c', value: -3 },
          { pointKey: 'a', value: 0 },
        ],
      },
      {
        key: 'two',
        label: '+Closed',
        values: [
          { pointKey: 'a', value: 1234.5 },
          { pointKey: 'b', value: Number.NaN },
          { pointKey: 'unknown', value: 9 },
        ],
      },
    ]
    const text = chartToCsv('Week', points, series)
    expect(parse(text)).toEqual([
      ['Week', 'Opened, all', "'+Closed"],
      ['Week 1, "short"', '0', '1234.5'],
      ['Line\nbreak', '', ''],
      ["'=SUM(A1)", '-3', ''],
    ])
    expect(text.endsWith('\r\n')).toBe(true)
  })

  it('writes only the header without points', () => {
    expect(chartToCsv('Week', [], [])).toBe('Week\r\n')
  })
})
