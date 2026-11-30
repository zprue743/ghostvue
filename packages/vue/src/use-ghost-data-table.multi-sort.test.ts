import { effectScope, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type {
  DataTableColumnDef,
  DataTableColumnSort,
  DataTableRowId,
  DataTableStateChangePayload,
  UseGhostDataTableBaseOptions,
  UseGhostDataTableOptions,
  UseGhostDataTableReturn,
} from './ghost-data-table'
import { useGhostDataTable } from './use-ghost-data-table'

/*
 * Multi-column sort contract (DataTable spec "Multi-column sort
 * specification", approved decisions Q1-Q5): ordering, the transition matrix,
 * the cap, normalization, and server queries. Single-column regressions stay
 * in `use-ghost-data-table.test.ts`.
 */

interface Order {
  id: string
  status: string
  customer: string | null
  amount: number
}

const scopes: ReturnType<typeof effectScope>[] = []

afterEach(() => {
  for (const scope of scopes.splice(0)) scope.stop()
})

function setup<TData>(
  options: UseGhostDataTableOptions<TData>,
): UseGhostDataTableReturn<TData> {
  const scope = effectScope()
  scopes.push(scope)
  const table = scope.run(() => useGhostDataTable(options))
  if (!table) throw new Error('useGhostDataTable did not run')
  return table
}

const getRowId = (row: Order): string => row.id

const columns: DataTableColumnDef<Order>[] = [
  { id: 'status', accessorKey: 'status' },
  { id: 'customer', accessorKey: 'customer' },
  { id: 'amount', accessorKey: 'amount' },
  { id: 'notes' },
]

// Ties on status and customer, so secondary and tertiary keys decide order.
const orders: Order[] = [
  { id: 'o1', status: 'paid', customer: 'Globex', amount: 300 },
  { id: 'o2', status: 'open', customer: 'ACME', amount: 100 },
  { id: 'o3', status: 'paid', customer: 'ACME', amount: 200 },
  { id: 'o4', status: 'open', customer: 'Globex', amount: 100 },
  { id: 'o5', status: 'paid', customer: 'ACME', amount: 50 },
  { id: 'o6', status: 'open', customer: 'ACME', amount: 100 },
]

const ids = (table: UseGhostDataTableReturn<Order>): DataTableRowId[] =>
  table.getRowModel().map((entry) => entry.rowId)

function multiTable(
  overrides: Partial<UseGhostDataTableBaseOptions<Order>> = {},
): UseGhostDataTableReturn<Order> {
  return setup<Order>({
    data: orders,
    columns,
    getRowId,
    enableMultiSort: true,
    defaultPagination: { pageIndex: 1, pageSize: 50 },
    ...overrides,
  })
}

describe('useGhostDataTable multi-column ordering', () => {
  it('orders by two columns with mixed directions', () => {
    const table = multiTable({
      defaultSorting: [
        { id: 'status', desc: false },
        { id: 'amount', desc: true },
      ],
    })
    expect(ids(table)).toEqual(['o2', 'o4', 'o6', 'o1', 'o3', 'o5'])
  })

  it('orders by three columns and keeps source order on full ties', () => {
    const table = multiTable({
      defaultSorting: [
        { id: 'status', desc: true },
        { id: 'customer', desc: false },
        { id: 'amount', desc: false },
      ],
    })
    // paid: ACME 50, ACME 200, Globex 300; open: ACME 100 (o2, o6 tie), Globex.
    expect(ids(table)).toEqual(['o5', 'o3', 'o1', 'o2', 'o6', 'o4'])
  })

  it('applies sortUndefined at each column tier without flipping it', () => {
    const data: Order[] = [
      { id: 'a', status: 'open', customer: null, amount: 1 },
      { id: 'b', status: 'open', customer: 'Zeta', amount: 2 },
      { id: 'c', status: 'paid', customer: null, amount: 3 },
      { id: 'd', status: 'open', customer: 'Alpha', amount: 4 },
    ]
    const first = multiTable({
      data,
      columns: [
        { id: 'status', accessorKey: 'status' },
        { id: 'customer', accessorKey: 'customer', sortUndefined: 'first' },
      ],
      defaultSorting: [
        { id: 'status', desc: false },
        { id: 'customer', desc: true },
      ],
    })
    expect(ids(first)).toEqual(['a', 'b', 'd', 'c'])

    const last = multiTable({
      data,
      defaultSorting: [
        { id: 'status', desc: false },
        { id: 'customer', desc: true },
      ],
    })
    expect(ids(last)).toEqual(['b', 'd', 'a', 'c'])
  })

  it('uses a column sortFn in its tier and skips columns that cannot sort', () => {
    const byLength = vi.fn(
      (left: Order, right: Order) =>
        (left.customer ?? '').length - (right.customer ?? '').length,
    )
    const table = multiTable({
      columns: [
        ...columns
          .slice(0, 2)
          .map((column) =>
            column.id === 'customer' ? { ...column, sortFn: byLength } : column,
          ),
        { id: 'amount', accessorKey: 'amount' },
        { id: 'notes' },
      ],
      defaultSorting: [
        { id: 'notes', desc: false },
        { id: 'status', desc: false },
        { id: 'customer', desc: true },
        { id: 'amount', desc: false },
      ],
    })
    // open: Globex (6) before ACME (4), then amount; paid likewise.
    expect(ids(table)).toEqual(['o4', 'o2', 'o6', 'o1', 'o5', 'o3'])
    expect(byLength).toHaveBeenCalled()
  })

  it('keeps the single-column result when multi-sort is off', () => {
    const table = setup<Order>({
      data: orders,
      columns,
      getRowId,
      defaultPagination: { pageIndex: 1, pageSize: 50 },
      defaultSorting: [
        { id: 'amount', desc: false },
        { id: 'status', desc: true },
      ],
    })
    // Only `amount` applies; ties keep source order.
    expect(ids(table)).toEqual(['o5', 'o2', 'o4', 'o6', 'o3', 'o1'])
    expect(table.getSortDirection('status')).toBe(false)
    expect(table.getSortIndex('status')).toBe(-1)
  })
})

describe('useGhostDataTable multi-sort transitions', () => {
  it('appends, flips in place, and removes with multi toggles', () => {
    const table = multiTable()
    table.toggleSorting('status', true)
    table.toggleSorting('amount', true)
    table.toggleSorting('customer', true)
    expect(table.sorting.value).toEqual([
      { id: 'status', desc: false },
      { id: 'amount', desc: false },
      { id: 'customer', desc: false },
    ])
    expect(table.getSortIndex('customer')).toBe(2)

    table.toggleSorting('amount', true)
    expect(table.sorting.value).toEqual([
      { id: 'status', desc: false },
      { id: 'amount', desc: true },
      { id: 'customer', desc: false },
    ])

    table.toggleSorting('amount', true)
    expect(table.sorting.value).toEqual([
      { id: 'status', desc: false },
      { id: 'customer', desc: false },
    ])
    expect(table.getSortIndex('customer')).toBe(1)
  })

  it('promotes the next column when the primary is removed', () => {
    const table = multiTable({
      defaultSorting: [
        { id: 'status', desc: true },
        { id: 'amount', desc: false },
      ],
    })
    table.toggleSorting('status', true)
    expect(table.sorting.value).toEqual([{ id: 'amount', desc: false }])
    expect(table.getSortIndex('amount')).toBe(0)
  })

  it('plain activation on the primary advances asc → desc alone, then clears all', () => {
    const table = multiTable({
      defaultSorting: [
        { id: 'status', desc: false },
        { id: 'amount', desc: true },
      ],
    })
    table.toggleSorting('status')
    expect(table.sorting.value).toEqual([{ id: 'status', desc: true }])

    table.setSorting([
      { id: 'status', desc: true },
      { id: 'amount', desc: true },
    ])
    table.toggleSorting('status')
    expect(table.sorting.value).toEqual([])
  })

  it('plain activation on a secondary or unsorted column starts it alone, ascending', () => {
    const table = multiTable({
      defaultSorting: [
        { id: 'status', desc: false },
        { id: 'amount', desc: true },
      ],
    })
    table.toggleSorting('amount')
    expect(table.sorting.value).toEqual([{ id: 'amount', desc: false }])

    table.setSorting([
      { id: 'status', desc: false },
      { id: 'amount', desc: true },
    ])
    table.toggleSorting('customer')
    expect(table.sorting.value).toEqual([{ id: 'customer', desc: false }])
  })

  it('keeps the phase-one cycle for a sole sort', () => {
    const table = multiTable()
    table.toggleSorting('amount')
    expect(table.sorting.value).toEqual([{ id: 'amount', desc: false }])
    table.toggleSorting('amount')
    expect(table.sorting.value).toEqual([{ id: 'amount', desc: true }])
    table.toggleSorting('amount')
    expect(table.sorting.value).toEqual([])
  })

  it('treats multi toggles as single-column while multi-sort is off', () => {
    const table = setup<Order>({ data: orders, columns, getRowId })
    expect(table.enableMultiSort.value).toBe(false)
    table.toggleSorting('status', true)
    table.toggleSorting('amount', true)
    expect(table.sorting.value).toEqual([{ id: 'amount', desc: false }])
    table.setSorting([
      { id: 'status', desc: false },
      { id: 'amount', desc: false },
    ])
    expect(table.sorting.value).toEqual([{ id: 'status', desc: false }])
  })

  it('stays inert while disabled or for a column that cannot sort', () => {
    const disabled = ref(true)
    const table = multiTable({ disabled })
    table.toggleSorting('status', true)
    expect(table.sorting.value).toEqual([])
    disabled.value = false
    table.toggleSorting('notes', true)
    expect(table.sorting.value).toEqual([])
  })
})

describe('useGhostDataTable maxMultiSortColCount', () => {
  it('ignores a new column at the cap and preserves every direction and rank', () => {
    const onSortingChange = vi.fn()
    const table = multiTable({
      maxMultiSortColCount: 2,
      defaultSorting: [
        { id: 'status', desc: true },
        { id: 'amount', desc: false },
      ],
      onSortingChange,
    })
    table.toggleSorting('customer', true)
    expect(table.sorting.value).toEqual([
      { id: 'status', desc: true },
      { id: 'amount', desc: false },
    ])
    expect(onSortingChange).not.toHaveBeenCalled()

    // Active entries still cycle and can be removed at the cap.
    table.toggleSorting('amount', true)
    expect(table.sorting.value).toEqual([
      { id: 'status', desc: true },
      { id: 'amount', desc: true },
    ])
    table.toggleSorting('status', true)
    expect(table.sorting.value).toEqual([{ id: 'amount', desc: true }])
    table.toggleSorting('customer', true)
    expect(table.sorting.value).toEqual([
      { id: 'amount', desc: true },
      { id: 'customer', desc: false },
    ])
  })

  it('caps setSorting and the honored entries of a controlled value', () => {
    const table = multiTable({
      maxMultiSortColCount: 2,
      sorting: [
        { id: 'status', desc: false },
        { id: 'customer', desc: false },
        { id: 'amount', desc: true },
      ],
    })
    expect(table.getSortIndex('amount')).toBe(-1)
    expect(table.query.value.sorting).toEqual([
      { id: 'status', desc: false },
      { id: 'customer', desc: false },
    ])
  })

  it.each([
    [0, 1],
    [-3, 1],
    [2.7, 2],
    [Number.NaN, 1],
    [Number.POSITIVE_INFINITY, 1],
  ])('normalizes %s to %s', (max, expected) => {
    const table = multiTable({ maxMultiSortColCount: max })
    table.setSorting([
      { id: 'status', desc: false },
      { id: 'customer', desc: false },
      { id: 'amount', desc: false },
    ])
    expect(table.sorting.value).toHaveLength(expected)
  })

  it('allows every sortable column when omitted', () => {
    const table = multiTable()
    table.setSorting([
      { id: 'status', desc: false },
      { id: 'customer', desc: false },
      { id: 'amount', desc: false },
    ])
    expect(table.sorting.value).toHaveLength(3)
  })
})

describe('useGhostDataTable multi-sort normalization and clearing', () => {
  it('keeps the first entry per column in setSorting', () => {
    const table = multiTable()
    table.setSorting([
      { id: 'amount', desc: true },
      { id: 'status', desc: false },
      { id: 'amount', desc: false },
    ])
    expect(table.sorting.value).toEqual([
      { id: 'amount', desc: true },
      { id: 'status', desc: false },
    ])
  })

  it('clearSorting empties the sort and is a no-op when already empty', () => {
    const onSortingChange = vi.fn()
    const table = multiTable({
      defaultSorting: [
        { id: 'status', desc: false },
        { id: 'amount', desc: true },
      ],
      onSortingChange,
    })
    table.clearSorting()
    expect(table.sorting.value).toEqual([])
    expect(onSortingChange).toHaveBeenCalledTimes(1)
    table.clearSorting()
    expect(onSortingChange).toHaveBeenCalledTimes(1)
  })
})

describe('useGhostDataTable multi-sort server queries', () => {
  function serverTable(
    overrides: Partial<UseGhostDataTableBaseOptions<Order>> = {},
  ) {
    const events: DataTableStateChangePayload[] = []
    const table = setup<Order>({
      data: orders.slice(0, 3),
      columns,
      getRowId,
      enableMultiSort: true,
      manualSorting: true,
      manualPagination: true,
      rowCount: 30,
      defaultPagination: { pageIndex: 3, pageSize: 3 },
      onStateChange: (payload) => events.push(payload),
      ...overrides,
    })
    return { table, events }
  }

  it('emits one stateChange per toggle with ordered ids and directions', () => {
    const { table, events } = serverTable()
    table.toggleSorting('status', true)
    table.toggleSorting('amount', true)
    table.toggleSorting('amount', true)
    expect(events.map((event) => event.query.sorting)).toEqual([
      [{ id: 'status', desc: false }],
      [
        { id: 'status', desc: false },
        { id: 'amount', desc: false },
      ],
      [
        { id: 'status', desc: false },
        { id: 'amount', desc: true },
      ],
    ])
    expect(events.every((event) => event.trigger === 'sorting')).toBe(true)
    // Sorting never resets the page.
    expect(
      events.every((event) => event.query.pagination.pageIndex === 3),
    ).toBe(true)
    // The server sorts; local rows keep their order.
    expect(ids(table)).toEqual(['o1', 'o2', 'o3'])
  })

  it('emits one stateChange for clearSorting and none for a no-op', () => {
    const { table, events } = serverTable({
      defaultSorting: [
        { id: 'status', desc: false },
        { id: 'amount', desc: true },
      ],
    })
    table.clearSorting()
    table.clearSorting()
    expect(events).toHaveLength(1)
    expect(events[0]?.query.sorting).toEqual([])
  })

  it('does not emit for a controlled sorting update (URL hydration)', () => {
    const sorting = ref<DataTableColumnSort[]>([])
    const { table, events } = serverTable({ sorting })
    sorting.value = [
      { id: 'customer', desc: false },
      { id: 'amount', desc: true },
    ]
    expect(table.query.value.sorting).toEqual(sorting.value)
    expect(events).toHaveLength(0)
  })

  it('keeps the single-sort server query when multi-sort is off', () => {
    const { table, events } = serverTable({ enableMultiSort: false })
    table.toggleSorting('status', true)
    table.toggleSorting('amount', true)
    expect(events.map((event) => event.query.sorting)).toEqual([
      [{ id: 'status', desc: false }],
      [{ id: 'amount', desc: false }],
    ])
  })
})
