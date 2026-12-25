import { computed, effectScope, ref } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'

import { compareValues } from './data-table-processing'
import type {
  DataTableColumnDef,
  DataTableColumnSort,
} from './ghost-data-table'
import { useGhostDataTable } from './use-ghost-data-table'

/*
 * Columns that mix value types (DataTable spec "Mixed-type sort order
 * amendment"). The default comparator has to be a consistent order: comparing
 * 2, 10 and '15' pair by pair once formed a cycle, so the visible order and
 * the page boundaries depended on the order of `data`.
 */

interface Entry {
  id: string
  value: unknown
  name?: string
}

const columns: DataTableColumnDef<Entry>[] = [
  { id: 'value', accessorKey: 'value' },
  { id: 'name', accessorKey: 'name' },
]

const ascending: DataTableColumnSort[] = [{ id: 'value', desc: false }]
const descending: DataTableColumnSort[] = [{ id: 'value', desc: true }]

const scopes: ReturnType<typeof effectScope>[] = []

afterEach(() => {
  for (const scope of scopes.splice(0)) scope.stop()
})

function setup(data: readonly Entry[], defaultSorting: DataTableColumnSort[]) {
  const scope = effectScope()
  scopes.push(scope)
  const table = scope.run(() =>
    useGhostDataTable<Entry>({
      data,
      columns,
      getRowId: (row) => row.id,
      enableMultiSort: true,
      defaultSorting,
      defaultPagination: { pageIndex: 1, pageSize: 100 },
    }),
  )
  if (!table) throw new Error('useGhostDataTable did not run')
  return table
}

function sortedIds(data: readonly Entry[], sorting: DataTableColumnSort[]) {
  return setup(data, sorting)
    .getRowModel()
    .map((entry) => entry.rowId)
}

function permutations<T>(items: readonly T[]): T[][] {
  if (items.length < 2) return [[...items]]
  return items.flatMap((item, index) =>
    permutations(items.filter((_, other) => other !== index)).map((rest) => [
      item,
      ...rest,
    ]),
  )
}

// In ascending order; no two of them tie.
const ranked: Entry[] = [
  { id: 'number', value: 2 },
  { id: 'bigint', value: 10n },
  { id: 'date', value: new Date('2026-01-01') },
  { id: 'text', value: '15' },
  { id: 'boolean', value: false },
  { id: 'object', value: { toString: () => 'a' } },
]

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
        const ab = Math.sign(compareValues(a, b))
        if (ab + Math.sign(compareValues(b, a)) !== 0) {
          broken.push(`${String(a)} ${String(b)}`)
        }
        for (const c of values) {
          const bc = Math.sign(compareValues(b, c))
          // Covers a < b < c and ties: a tie on either side keeps the other sign.
          if (ab > 0 || bc > 0) continue
          if (Math.sign(compareValues(a, c)) !== Math.min(ab, bc)) {
            broken.push(`${String(a)} ${String(b)} ${String(c)}`)
          }
        }
      }
    }
    expect(broken).toEqual([])
  })

  it('compares numbers and bigints exactly', () => {
    expect(compareValues(2, 2n)).toBe(0)
    expect(compareValues(2 ** 53, 2n ** 53n)).toBe(0)
    expect(compareValues(2 ** 53, 2n ** 53n + 1n)).toBeLessThan(0)
    expect(compareValues(Infinity, 2n ** 2000n)).toBeGreaterThan(0)
  })
})

describe('useGhostDataTable mixed-type sorting', () => {
  it('sorts 2, 10 and "15" the same from every source order', () => {
    const rows: Entry[] = [
      { id: 'two', value: 2 },
      { id: 'ten', value: 10 },
      { id: 'text', value: '15' },
    ]
    for (const data of permutations(rows)) {
      expect(sortedIds(data, ascending)).toEqual(['two', 'ten', 'text'])
      expect(sortedIds(data, descending)).toEqual(['text', 'ten', 'two'])
    }
  })

  it('ranks numbers, dates, text, booleans and other values from every source order', () => {
    const expected = ranked.map((entry) => entry.id)
    const ascendingOrders = new Set<string>()
    const descendingOrders = new Set<string>()
    for (const data of permutations(ranked)) {
      ascendingOrders.add(sortedIds(data, ascending).join())
      descendingOrders.add(sortedIds(data, descending).join())
    }
    expect([...ascendingOrders]).toEqual([expected.join()])
    expect([...descendingOrders]).toEqual([expected.reverse().join()])
  })

  it('keeps missing values, NaN and invalid dates after every rank in both directions', () => {
    const data: Entry[] = [
      { id: 'nan', value: NaN },
      { id: 'text', value: '15' },
      { id: 'null', value: null },
      { id: 'number', value: 2 },
      { id: 'invalid', value: new Date(NaN) },
    ]
    const missing = ['nan', 'null', 'invalid']
    expect(sortedIds(data, ascending)).toEqual(['number', 'text', ...missing])
    expect(sortedIds(data, descending)).toEqual(['text', 'number', ...missing])
  })

  it('lets the next column, then source order, decide a tie between a number and a bigint', () => {
    const data: Entry[] = [
      { id: 'text', value: '2', name: 'a' },
      { id: 'number', value: 2, name: 'c' },
      { id: 'bigint', value: 2n, name: 'b' },
      { id: 'number-again', value: 2, name: 'c' },
    ]
    expect(
      sortedIds(data, [...ascending, { id: 'name', desc: false }]),
    ).toEqual(['bigint', 'number', 'number-again', 'text'])
    expect(sortedIds(data, ascending)).toEqual([
      'number',
      'bigint',
      'number-again',
      'text',
    ])
  })

  it('shows every row on one page only after a refresh returns another order', () => {
    const data = ref<Entry[]>([...ranked])
    const scope = effectScope()
    scopes.push(scope)
    const table = scope.run(() =>
      useGhostDataTable<Entry>({
        data: computed(() => data.value),
        columns,
        getRowId: (row) => row.id,
        defaultSorting: ascending,
        defaultPagination: { pageIndex: 1, pageSize: 2 },
      }),
    )
    if (!table) throw new Error('useGhostDataTable did not run')
    const seen: unknown[] = []
    for (const [pageIndex, order] of [
      [1, ranked],
      [2, [...ranked].reverse()],
      [3, [...ranked.slice(3), ...ranked.slice(0, 3)]],
    ] as const) {
      data.value = [...order]
      table.setPagination({ pageIndex, pageSize: 2 })
      seen.push(...table.getRowModel().map((entry) => entry.rowId))
    }
    expect(seen).toEqual(ranked.map((entry) => entry.id))
  })
})
