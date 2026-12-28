/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { getDataTableColumnSizing } from './data-table-column-sizing'

/*
 * What the default renderers draw for `columnWidths` and `pinnedColumns`
 * (DataTable spec "Column widths and pins"). Geometry is checked in
 * tests/e2e/ghost-data-table-widths.spec.ts.
 */

const CONTROL = 'var(--ghost-data-table-control-column-size, 48px)'
const ids = ['a', 'b', 'c', 'd']

describe('getDataTableColumnSizing', () => {
  it('draws nothing until a rendered column has a width or a pin', () => {
    expect(getDataTableColumnSizing(ids, 0, undefined, undefined)).toBe(
      undefined,
    )
    expect(getDataTableColumnSizing(ids, 2, {}, {})).toBeUndefined()
    expect(getDataTableColumnSizing(ids, 0, { hidden: 90 }, {})).toBeUndefined()
    // Stored layouts can hold anything.
    const broken = { a: Number.NaN, b: -1, c: 0, d: '90' }
    expect(
      getDataTableColumnSizing(
        ids,
        0,
        broken as unknown as Record<string, number>,
        {},
      ),
    ).toBeUndefined()
  })

  it('gives columns without a width 160 px and fits the table to its columns', () => {
    expect(getDataTableColumnSizing(ids, 0, { b: 90.5 }, {})).toMatchObject({
      cols: ['160px', '90.5px', '160px', '160px'],
      tableStyle: { tableLayout: 'fixed', inlineSize: '570.5px' },
    })
    expect(getDataTableColumnSizing(['a'], 2, { a: 100 }, {})).toMatchObject({
      cols: [
        `calc(0px + 1 * ${CONTROL})`,
        `calc(0px + 1 * ${CONTROL})`,
        '100px',
      ],
      tableStyle: { inlineSize: `calc(100px + 2 * ${CONTROL})` },
    })
  })

  it('offsets each pinned column by the pinned ones between it and its edge', () => {
    const widths = { a: 100, b: 110, c: 120, d: 130 }
    const sizing = getDataTableColumnSizing(ids, 1, widths, {
      a: 'start',
      b: 'start',
      c: 'end',
      d: 'end',
    })
    expect(sizing?.pinned).toEqual({ start: 210, end: 250 })
    expect(Object.fromEntries(sizing?.cells ?? [])).toEqual({
      0: {
        'data-pinned': 'start',
        style: { position: 'sticky', 'inset-inline-start': '0px' },
      },
      a: {
        'data-pinned': 'start',
        style: {
          position: 'sticky',
          'inset-inline-start': `calc(0px + 1 * ${CONTROL})`,
        },
      },
      b: {
        'data-pinned': 'start',
        style: {
          position: 'sticky',
          'inset-inline-start': `calc(100px + 1 * ${CONTROL})`,
        },
      },
      c: {
        'data-pinned': 'end',
        style: { position: 'sticky', 'inset-inline-end': '130px' },
      },
      d: {
        'data-pinned': 'end',
        style: { position: 'sticky', 'inset-inline-end': '0px' },
      },
    })
  })

  it('pins selection and details columns only with a start column', () => {
    const sizing = getDataTableColumnSizing(ids, 2, {}, { d: 'end' })
    expect([...(sizing?.cells.keys() ?? [])]).toEqual(['d'])
    expect(sizing?.cols).toHaveLength(6)
  })

  it('keeps the widths while pins are switched off', () => {
    const sizing = getDataTableColumnSizing(
      ids,
      0,
      { a: 90 },
      { a: 'start' },
      true,
    )
    expect(sizing?.cells.size).toBe(0)
    expect(sizing?.pinned).toEqual({ start: 90, end: 0 })
    expect(sizing?.cols[0]).toBe('90px')
  })
})
