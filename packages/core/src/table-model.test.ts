/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  compareDataTableValues,
  filterDataTableRows,
  getDataTableFilterChoices,
  mapDataTableRows,
  resolveDataTablePage,
  sortDataTableRows,
  type DataTableColumnSort,
  type DataTableDataColumn,
  type DataTableQueryState,
} from './table-model.js'

/*
 * The rules that a server and `useGhostDataTable` share. How the composable
 * caches the stages, and the rest of the sorting and filtering contract, is
 * tested in packages/vue.
 */

const compareText = new Intl.Collator('en').compare
const compare = (a: unknown, b: unknown): number =>
  compareDataTableValues(a, b, compareText)

interface Invoice {
  id: string
  customer: string | null
  amount: unknown
}

const columns: DataTableDataColumn<Invoice>[] = [
  { id: 'customer', accessorKey: 'customer' },
  { id: 'amount', accessorKey: 'amount' },
  { id: 'actions' },
]

const invoices: readonly Invoice[] = [
  { id: 'a', customer: 'Zeta', amount: 20 },
  { id: 'b', customer: 'Ähre', amount: '15' },
  { id: 'c', customer: null, amount: 3n },
  { id: 'd', customer: 'Acme', amount: Number.NaN },
  { id: 'e', customer: 'acme 2', amount: 20 },
]

const rows = mapDataTableRows(invoices, (row) => row.id)

function sorted(
  sorting: readonly DataTableColumnSort[],
  collator = compareText,
): unknown[] {
  return sortDataTableRows(rows, columns, sorting, collator).map(
    (entry) => entry.rowId,
  )
}

describe('default comparator over mixed types', () => {
  it('is transitive over every rank', () => {
    const values: unknown[] = [
      -Infinity,
      -1,
      0,
      2,
      2n,
      10,
      // Equal to its bigint neighbour only when the bigint is rounded.
      2 ** 53,
      2n ** 53n,
      2n ** 53n + 1n,
      Infinity,
      new Date(0),
      new Date('2026-01-01'),
      '',
      '10',
      '15',
      '2',
      'n/a',
      false,
      true,
      { toString: () => '15' },
      ['a'],
    ]
    const broken: string[] = []
    for (const a of values) {
      for (const b of values) {
        const ab = Math.sign(compare(a, b))
        if (ab + Math.sign(compare(b, a)) !== 0) {
          broken.push(`${String(a)} ${String(b)}`)
        }
        for (const c of values) {
          const bc = Math.sign(compare(b, c))
          // Covers a < b < c and ties: a tie on either side keeps the other sign.
          if (ab > 0 || bc > 0) continue
          if (Math.sign(compare(a, c)) !== Math.min(ab, bc)) {
            broken.push(`${String(a)} ${String(b)} ${String(c)}`)
          }
        }
      }
    }
    expect(broken).toEqual([])
  })

  it('compares numbers and bigints exactly', () => {
    expect(compare(2, 2n)).toBe(0)
    expect(compare(2 ** 53, 2n ** 53n)).toBe(0)
    expect(compare(2 ** 53, 2n ** 53n + 1n)).toBeLessThan(0)
    expect(compare(Infinity, 2n ** 2000n)).toBeGreaterThan(0)
  })
})

describe('sortDataTableRows', () => {
  it('ranks mixed values and puts missing ones last in both directions', () => {
    expect(sorted([{ id: 'amount', desc: false }])).toEqual([
      'c',
      'a',
      'e',
      'b',
      'd',
    ])
    expect(sorted([{ id: 'amount', desc: true }])).toEqual([
      'b',
      'a',
      'e',
      'c',
      'd',
    ])
  })

  it('decides a tie by the next column', () => {
    expect(
      sorted([
        { id: 'amount', desc: false },
        { id: 'customer', desc: false },
      ]),
    ).toEqual(['c', 'e', 'a', 'b', 'd'])
  })

  it('orders text by the comparator it gets', () => {
    const byCustomer = [{ id: 'customer', desc: false }]
    expect(sorted(byCustomer)).toEqual(['d', 'e', 'b', 'a', 'c'])
    // Swedish has its own letter after Z.
    expect(sorted(byCustomer, new Intl.Collator('sv').compare)).toEqual([
      'd',
      'e',
      'a',
      'b',
      'c',
    ])
  })

  it('skips unknown columns and columns that cannot sort', () => {
    const sorting = [
      { id: 'missing', desc: false },
      { id: 'actions', desc: false },
    ]
    expect(sortDataTableRows(rows, columns, sorting, compareText)).toBe(rows)
  })
})

describe('filterDataTableRows', () => {
  it('takes the filters of a query and of a selection', () => {
    const query: DataTableQueryState = {
      sorting: [],
      columnFilters: [{ id: 'amount', value: 20 }],
      globalFilter: 'ACME',
      pagination: { pageIndex: 1, pageSize: 10 },
    }
    expect(
      filterDataTableRows(rows, columns, query).map((entry) => entry.rowId),
    ).toEqual(['e'])
    expect(
      filterDataTableRows(rows, columns, {
        columnFilters: [],
        globalFilter: null,
      }),
    ).toBe(rows)
  })
})

describe('getDataTableFilterChoices', () => {
  interface Bill {
    status: string | null
    region: string
    total: unknown
  }
  const billColumns: DataTableDataColumn<Bill>[] = [
    {
      id: 'status',
      accessorKey: 'status',
      filterFn: (row, _, value) => row.status === value,
    },
    {
      id: 'region',
      accessorKey: 'region',
      filterFn: (row, _, value) => row.region === value,
    },
    { id: 'total', accessorKey: 'total' },
    { id: 'actions' },
  ]
  const bill = (status: string | null, region: string): Bill => ({
    status,
    region,
    total: 1,
  })
  const bills = [
    bill('Unpaid', 'South'),
    bill('Paid', 'North'),
    bill('Paid', 'South'),
    bill(null, 'North'),
    bill('Unpaid', 'East'),
    bill('Paid', 'North'),
  ]
  const none = { columnFilters: [], globalFilter: null }
  const totals = (
    values: readonly unknown[],
    column: Partial<DataTableDataColumn<Bill>> = {},
  ) =>
    getDataTableFilterChoices(
      values.map((total) => ({ status: 'Paid', region: 'North', total })),
      [{ id: 'total', accessorKey: 'total', ...column }],
      'total',
      none,
    )

  it('leaves out the filter of the column itself and keeps the others', () => {
    const query = {
      columnFilters: [
        { id: 'status', value: 'Paid' },
        { id: 'region', value: 'North' },
      ],
      globalFilter: null,
    }
    expect(
      getDataTableFilterChoices(bills, billColumns, 'status', query),
    ).toEqual({ values: [{ value: 'Paid', count: 2 }], missing: 1 })
    expect(
      getDataTableFilterChoices(bills, billColumns, 'region', query),
    ).toEqual({
      values: [
        { value: 'North', count: 2 },
        { value: 'South', count: 1 },
      ],
      missing: 0,
    })
    expect(
      getDataTableFilterChoices(bills, billColumns, 'status', none),
    ).toEqual({
      values: [
        { value: 'Paid', count: 3 },
        { value: 'Unpaid', count: 2 },
      ],
      missing: 1,
    })
  })

  it('follows the global filter', () => {
    expect(
      getDataTableFilterChoices(bills, billColumns, 'region', {
        columnFilters: [],
        globalFilter: 'unpaid',
      }).values,
    ).toEqual([
      { value: 'East', count: 1 },
      { value: 'South', count: 1 },
    ])
  })

  it('counts missing, NaN and mixed values once, in the order of the table', () => {
    const early = new Date('2026-01-01')
    const values = [
      true,
      Number.NaN,
      '15',
      undefined,
      10,
      new Date('2026-02-01'),
      2n,
      null,
      early,
      Number.NaN,
      10,
      '15',
      new Date(early),
      new Date(Number.NaN),
      new Date(Number.NaN),
      -0,
      0,
      Infinity,
    ]
    const result = totals(values)
    expect(result.missing).toBe(2)
    expect(result.range).toEqual([-0, 10])
    expect(result.values).toEqual([
      { value: -0, count: 1 },
      { value: 0, count: 1 },
      { value: 2n, count: 1 },
      { value: 10, count: 2 },
      { value: Infinity, count: 1 },
      { value: early, count: 2 },
      { value: new Date('2026-02-01'), count: 1 },
      { value: '15', count: 2 },
      { value: true, count: 1 },
      { value: Number.NaN, count: 2 },
      { value: new Date(Number.NaN), count: 2 },
    ])
  })

  it('uses the sortFn of a column, also when people cannot sort it', () => {
    const order = ['Low', 'High']
    expect(
      totals(['High', 'Low', 'High'], {
        enableSorting: false,
        sortFn: (a, b) =>
          order.indexOf(String(a.total)) - order.indexOf(String(b.total)),
      }),
    ).toEqual({
      values: [
        { value: 'Low', count: 1 },
        { value: 'High', count: 2 },
      ],
      missing: 0,
    })
  })

  it('has no range without finite numbers and no values without an accessor', () => {
    expect(totals([Number.NaN, Infinity, '3'])).not.toHaveProperty('range')
    expect(totals([])).toEqual({ values: [], missing: 0 })
    for (const id of ['actions', 'unknown']) {
      expect(getDataTableFilterChoices(bills, billColumns, id, none)).toEqual({
        values: [],
        missing: 0,
      })
    }
  })
})

describe('resolveDataTablePage', () => {
  it('gives the bounds of a page and shortens the last one', () => {
    expect(resolveDataTablePage({ pageIndex: 2, pageSize: 2 }, 5)).toEqual({
      pageIndex: 2,
      pageSize: 2,
      pageCount: 3,
      start: 2,
      end: 4,
    })
    expect(resolveDataTablePage({ pageIndex: 3, pageSize: 2 }, 5)).toEqual({
      pageIndex: 3,
      pageSize: 2,
      pageCount: 3,
      start: 4,
      end: 5,
    })
  })

  it.each([
    ['past the end', { pageIndex: 9, pageSize: 2 }, 5, 3, 2],
    ['before the start', { pageIndex: -1, pageSize: 2 }, 5, 1, 2],
    ['not a number', { pageIndex: NaN, pageSize: NaN }, 5, 1, 10],
    ['fractions', { pageIndex: 2.9, pageSize: 2.9 }, 5, 2, 2],
    ['a size of zero', { pageIndex: 1, pageSize: 0 }, 5, 1, 1],
  ])('repairs %s', (_, pagination, rowCount, pageIndex, pageSize) => {
    expect(resolveDataTablePage(pagination, rowCount)).toMatchObject({
      pageIndex,
      pageSize,
    })
  })

  it('has one empty page for no rows', () => {
    expect(resolveDataTablePage({ pageIndex: 4, pageSize: 10 }, 0)).toEqual({
      pageIndex: 1,
      pageSize: 10,
      pageCount: 1,
      start: 0,
      end: 0,
    })
  })
})

it('leaves the source rows and their order alone', () => {
  const frozen = invoices.map((row) => Object.freeze({ ...row }))
  Object.freeze(frozen)
  const wrapped = Object.freeze(mapDataTableRows(frozen, (row) => row.id))
  const result = sortDataTableRows(
    filterDataTableRows(wrapped, columns, {
      columnFilters: [],
      globalFilter: 'e',
    }),
    columns,
    [{ id: 'amount', desc: true }],
    compareText,
  )
  expect(result.map((entry) => entry.rowId)).toEqual(['b', 'a', 'e', 'd'])
  expect(wrapped.map((entry) => entry.rowIndex)).toEqual([0, 1, 2, 3, 4])
  for (const entry of result) expect(entry.row).toBe(frozen[entry.rowIndex])
})
