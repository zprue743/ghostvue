import { effectScope, nextTick, ref, shallowRef, toValue } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type {
  DataTableColumnDef,
  DataTableColumnFilter,
  DataTablePaginationState,
  DataTableRowId,
  DataTableStateChangePayload,
  UseGhostDataTableOptions,
  UseGhostDataTableReturn,
} from './ghost-data-table'
import { useGhostDataTable } from './use-ghost-data-table'

interface Invoice {
  id: string
  customer?: string | null | undefined
  amount: number
  status?: string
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

const getRowId = (row: Invoice): string => row.id

const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'customer', accessorKey: 'customer' },
  { id: 'amount', accessorKey: 'amount' },
  { id: 'status', accessorKey: 'status' },
]

function invoices(count: number): Invoice[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `inv-${String(index + 1)}`,
    customer: `Customer ${String(index + 1)}`,
    amount: index + 1,
  }))
}

const ids = (rows: readonly { rowId: DataTableRowId }[]): DataTableRowId[] =>
  rows.map((entry) => entry.rowId)

const sample: Invoice[] = [
  { id: 'inv-1', customer: 'ACME Corp', amount: 1200, status: 'paid' },
  { id: 'inv-2', customer: 'Globex', amount: 980.5, status: 'open' },
  { id: 'inv-3', customer: 'Initech', amount: 42, status: 'paid' },
  { id: 'inv-4', customer: undefined, amount: 7, status: 'void' },
]

describe('useGhostDataTable row models', () => {
  it('derives core, sorted, filtered, pre-pagination, and paginated models', () => {
    const table = setup({
      data: invoices(30),
      columns,
      getRowId,
      defaultSorting: [{ id: 'amount', desc: true }],
      defaultGlobalFilter: 'customer 1',
      defaultPagination: { pageIndex: 2, pageSize: 5 },
    })

    expect(table.getCoreRowModel()).toHaveLength(30)
    expect(table.getCoreRowModel()[0]).toEqual({
      row: expect.objectContaining({ id: 'inv-1' }) as unknown,
      rowId: 'inv-1',
      rowIndex: 0,
    })
    expect(ids(table.getSortedRowModel()).slice(0, 2)).toEqual([
      'inv-30',
      'inv-29',
    ])
    // "Customer 1", "Customer 10".."Customer 19" in descending amount order.
    expect(ids(table.getFilteredRowModel())).toEqual([
      'inv-19',
      'inv-18',
      'inv-17',
      'inv-16',
      'inv-15',
      'inv-14',
      'inv-13',
      'inv-12',
      'inv-11',
      'inv-10',
      'inv-1',
    ])
    expect(table.getPrePaginationRowModel()).toBe(table.getFilteredRowModel())
    expect(ids(table.getRowModel())).toEqual([
      'inv-14',
      'inv-13',
      'inv-12',
      'inv-11',
      'inv-10',
    ])
    expect(table.getPaginationRowModel()).toBe(table.getRowModel())
    expect(table.rowCount.value).toBe(11)
    expect(table.pageCount.value).toBe(3)
  })

  it('never mutates consumer rows, the data array, or column definitions', () => {
    const data = Object.freeze(sample.map((row) => Object.freeze({ ...row })))
    const frozenColumns = Object.freeze(
      columns.map((column) => Object.freeze({ ...column })),
    )
    const table = setup<Invoice>({
      data,
      columns: frozenColumns,
      getRowId,
      defaultSorting: [{ id: 'customer', desc: false }],
      defaultGlobalFilter: 'a',
    })
    expect(() => table.getRowModel()).not.toThrow()
    expect(table.getCoreRowModel()[0]?.row).toBe(data[0])
  })

  it('reports selected rows from the rendered model only', () => {
    const table = setup({
      data: invoices(10),
      columns,
      getRowId,
      enableRowSelection: true,
      defaultSelectedRowIds: ['inv-1', 'inv-9'],
      defaultPagination: { pageIndex: 1, pageSize: 5 },
    })
    expect(ids(table.getSelectedRowModel())).toEqual(['inv-1'])
    expect(table.selectedRowIds.value).toEqual(['inv-1', 'inv-9'])
  })
})

describe('useGhostDataTable manual-processing matrix', () => {
  const page: Invoice[] = [
    { id: 'p-1', customer: 'Zeta', amount: 3 },
    { id: 'p-2', customer: 'Alpha', amount: 1 },
    { id: 'p-3', customer: 'Alpine', amount: 2 },
  ]
  const query = {
    defaultSorting: [{ id: 'customer', desc: false }],
    defaultGlobalFilter: 'al',
  }

  it('local (all false): sorts and filters the full set, then slices', () => {
    const table = setup({
      data: page,
      columns,
      getRowId,
      ...query,
      defaultPagination: { pageIndex: 1, pageSize: 1 },
    })
    expect(ids(table.getPrePaginationRowModel())).toEqual(['p-2', 'p-3'])
    expect(ids(table.getRowModel())).toEqual(['p-2'])
    expect(table.rowCount.value).toBe(2)
    expect(table.pageCount.value).toBe(2)
  })

  it('manualSorting with local pagination: filters but keeps data order', () => {
    const table = setup({
      data: page,
      columns,
      getRowId,
      ...query,
      manualSorting: true,
    })
    expect(ids(table.getRowModel())).toEqual(['p-2', 'p-3'])
  })

  it('manualFiltering with local pagination: sorts but keeps every row', () => {
    const table = setup({
      data: page,
      columns,
      getRowId,
      ...query,
      manualFiltering: true,
    })
    expect(ids(table.getRowModel())).toEqual(['p-2', 'p-3', 'p-1'])
    expect(table.rowCount.value).toBe(3)
  })

  it('manualPagination only: page-local sort then page-local filter', () => {
    const table = setup({
      data: page,
      columns,
      getRowId,
      ...query,
      manualPagination: true,
      rowCount: 300,
      defaultPagination: { pageIndex: 4, pageSize: 3 },
    })
    expect(ids(table.getRowModel())).toEqual(['p-2', 'p-3'])
    expect(table.rowCount.value).toBe(300)
    expect(table.pageCount.value).toBe(100)
    expect(table.pagination.value.pageIndex).toBe(4)
  })

  it('manualPagination + manualSorting: page-local filter only', () => {
    const table = setup({
      data: page,
      columns,
      getRowId,
      ...query,
      manualPagination: true,
      manualSorting: true,
      rowCount: 3,
    })
    expect(ids(table.getRowModel())).toEqual(['p-2', 'p-3'])
  })

  it('manualPagination + manualFiltering: page-local sort only', () => {
    const table = setup({
      data: page,
      columns,
      getRowId,
      ...query,
      manualPagination: true,
      manualFiltering: true,
      rowCount: 3,
    })
    expect(ids(table.getRowModel())).toEqual(['p-2', 'p-3', 'p-1'])
  })

  it('all manual: displays data as-is', () => {
    const table = setup({
      data: page,
      columns,
      getRowId,
      ...query,
      manualPagination: true,
      manualSorting: true,
      manualFiltering: true,
      rowCount: 3,
    })
    expect(table.getRowModel()).toBe(table.getCoreRowModel())
  })

  it('does not slice a server page larger than pageSize', () => {
    const table = setup({
      data: invoices(8),
      columns,
      getRowId,
      manualPagination: true,
      rowCount: 80,
      defaultPagination: { pageIndex: 1, pageSize: 5 },
    })
    expect(table.getRowModel()).toHaveLength(8)
  })

  it('falls back to the loaded page when rowCount is not finite', () => {
    const rowCount = ref(Number.NaN)
    const table = setup({
      data: invoices(4),
      columns,
      getRowId,
      manualPagination: true,
      // A non-finite total (e.g. a failed parse) must not empty the table.
      rowCount,
    })
    expect(table.rowCount.value).toBe(4)
  })
})

describe('useGhostDataTable page-local vs global sort', () => {
  it('local sort orders the whole set before slicing the page', () => {
    const table = setup({
      data: invoices(6),
      columns,
      getRowId,
      defaultSorting: [{ id: 'amount', desc: true }],
      defaultPagination: { pageIndex: 1, pageSize: 2 },
    })
    expect(ids(table.getRowModel())).toEqual(['inv-6', 'inv-5'])
  })

  it('page-local sort only reorders the rows in data and does not emit', () => {
    const onStateChange = vi.fn()
    const table = setup({
      data: invoices(3),
      columns,
      getRowId,
      manualPagination: true,
      rowCount: 300,
      onStateChange,
    })
    table.toggleSorting('amount')
    table.toggleSorting('amount')
    expect(ids(table.getRowModel())).toEqual(['inv-3', 'inv-2', 'inv-1'])
    expect(onStateChange).not.toHaveBeenCalled()
  })

  it('manualSorting emits one stateChange per sort action and keeps the page', () => {
    const onStateChange =
      vi.fn<(payload: DataTableStateChangePayload) => void>()
    const table = setup({
      data: invoices(3),
      columns,
      getRowId,
      manualPagination: true,
      manualSorting: true,
      rowCount: 300,
      defaultPagination: { pageIndex: 4, pageSize: 3 },
      onStateChange,
    })
    table.toggleSorting('amount')
    expect(onStateChange).toHaveBeenCalledTimes(1)
    expect(onStateChange.mock.calls[0]?.[0]).toEqual({
      requestId: 1,
      trigger: 'sorting',
      query: {
        sorting: [{ id: 'amount', desc: false }],
        columnFilters: [],
        globalFilter: undefined,
        pagination: { pageIndex: 4, pageSize: 3 },
      },
    })
    expect(ids(table.getRowModel())).toEqual(['inv-1', 'inv-2', 'inv-3'])
  })
})

describe('useGhostDataTable sorting', () => {
  it('cycles none → asc → desc → none and reports the direction', () => {
    const table = setup({ data: sample, columns, getRowId })
    expect(table.getSortDirection('amount')).toBe(false)
    table.toggleSorting('amount')
    expect(table.getSortDirection('amount')).toBe('asc')
    expect(ids(table.getRowModel())).toEqual([
      'inv-4',
      'inv-3',
      'inv-2',
      'inv-1',
    ])
    table.toggleSorting('amount')
    expect(table.getSortDirection('amount')).toBe('desc')
    table.toggleSorting('amount')
    expect(table.sorting.value).toEqual([])
    expect(ids(table.getRowModel())).toEqual([
      'inv-1',
      'inv-2',
      'inv-3',
      'inv-4',
    ])
  })

  it('honors only the first sorting entry (single-column phase one)', () => {
    const table = setup({
      data: sample,
      columns,
      getRowId,
      defaultSorting: [
        { id: 'status', desc: false },
        { id: 'amount', desc: true },
      ],
    })
    expect(ids(table.getRowModel())).toEqual([
      'inv-2',
      'inv-1',
      'inv-3',
      'inv-4',
    ])
    table.setSorting([
      { id: 'amount', desc: false },
      { id: 'status', desc: false },
    ])
    expect(table.sorting.value).toEqual([{ id: 'amount', desc: false }])
  })

  it('places missing values last by default regardless of direction', () => {
    const table = setup({
      data: sample,
      columns,
      getRowId,
      defaultSorting: [{ id: 'customer', desc: true }],
    })
    expect(ids(table.getRowModel())).toEqual([
      'inv-3',
      'inv-2',
      'inv-1',
      'inv-4',
    ])
    table.setSorting([{ id: 'customer', desc: false }])
    expect(ids(table.getRowModel())).toEqual([
      'inv-1',
      'inv-2',
      'inv-3',
      'inv-4',
    ])
  })

  it('supports sortUndefined first and false', () => {
    const first = setup({
      data: sample,
      columns: [
        { id: 'customer', accessorKey: 'customer', sortUndefined: 'first' },
      ],
      getRowId,
      defaultSorting: [{ id: 'customer', desc: true }],
    })
    expect(ids(first.getRowModel())[0]).toBe('inv-4')

    const asValue = setup({
      data: sample,
      columns: [
        { id: 'customer', accessorKey: 'customer', sortUndefined: false },
      ],
      getRowId,
      defaultSorting: [{ id: 'customer', desc: false }],
    })
    expect(ids(asValue.getRowModel())[0]).toBe('inv-4')
    asValue.setSorting([{ id: 'customer', desc: true }])
    expect(ids(asValue.getRowModel()).at(-1)).toBe('inv-4')
  })

  it.each([
    ['last', undefined, ['b', 'd', 'a', 'nan', 'null'], ['a', 'd', 'b']],
    ['first', 'first', ['nan', 'null', 'b', 'd', 'a'], ['nan', 'null', 'a']],
    ['smallest', false, ['nan', 'null', 'b', 'd', 'a'], ['a', 'd', 'b']],
  ] as const)(
    'places NaN and invalid dates like missing values: %s',
    (_name, sortUndefined, ascending, descendingStart) => {
      const data = [
        { id: 'a', count: 3, when: new Date(3) },
        { id: 'nan', count: NaN, when: new Date(NaN) },
        { id: 'b', count: 1, when: new Date(1) },
        { id: 'null', count: null, when: null },
        { id: 'd', count: 2, when: new Date(2) },
      ]
      const placement = sortUndefined === undefined ? {} : { sortUndefined }
      const table = setup({
        data,
        columns: [
          { id: 'count', accessorKey: 'count', ...placement },
          { id: 'when', accessorKey: 'when', ...placement },
          { id: 'same', accessorFn: () => 1 },
        ],
        getRowId: (row) => row.id,
        enableMultiSort: true,
      })
      for (const id of ['count', 'when']) {
        table.setSorting([{ id, desc: false }])
        expect(ids(table.getRowModel())).toEqual(ascending)
        table.setSorting([{ id, desc: true }])
        expect(ids(table.getRowModel()).slice(0, 3)).toEqual(descendingStart)
        // Several sorted columns take a separate comparator.
        table.setSorting([
          { id: 'same', desc: false },
          { id, desc: false },
        ])
        expect(ids(table.getRowModel())).toEqual(ascending)
      }
    },
  )

  it('sorts every order of a list with two NaN the same, ties broken by the next column', () => {
    const rows = [
      { id: 'nan-b', count: NaN, name: 'b' },
      { id: 'three', count: 3, name: 'c' },
      { id: 'nan-a', count: NaN, name: 'a' },
      { id: 'one', count: 1, name: 'd' },
    ]
    const permute = <T>(items: readonly T[]): T[][] =>
      items.length < 2
        ? [[...items]]
        : items.flatMap((item, index) =>
            permute(items.filter((_, other) => other !== index)).map((rest) => [
              item,
              ...rest,
            ]),
          )
    const orders = permute(rows).map((data) => {
      const table = setup({
        data,
        columns: [
          { id: 'count', accessorKey: 'count' },
          { id: 'name', accessorKey: 'name' },
        ],
        getRowId: (row) => row.id,
        enableMultiSort: true,
        defaultSorting: [
          { id: 'count', desc: true },
          { id: 'name', desc: false },
        ],
      })
      return ids(table.getRowModel()).join()
    })
    expect(orders).toHaveLength(24)
    expect([...new Set(orders)]).toEqual(['three,one,nan-a,nan-b'])
  })

  it('leaves NaN to a column sortFn and keeps equal infinities tied', () => {
    const table = setup({
      data: [
        { id: 'a', count: Infinity },
        { id: 'nan', count: NaN },
        { id: 'b', count: Infinity },
        { id: 'c', count: 1 },
      ],
      columns: [
        { id: 'count', accessorKey: 'count' },
        {
          id: 'custom',
          accessorKey: 'count',
          sortFn: (left, right) =>
            (Number.isNaN(left.count) ? 0 : left.count) -
              (Number.isNaN(right.count) ? 0 : right.count) || 0,
        },
      ],
      getRowId: (row) => row.id,
    })
    table.setSorting([{ id: 'count', desc: false }])
    expect(ids(table.getRowModel())).toEqual(['c', 'a', 'b', 'nan'])
    table.setSorting([{ id: 'custom', desc: false }])
    expect(ids(table.getRowModel())).toEqual(['nan', 'c', 'a', 'b'])
  })

  it('compares dates, numbers, booleans, and strings with default comparators', () => {
    interface Row {
      id: string
      when: Date
      flag: boolean
      label: string
    }
    const rows: Row[] = [
      { id: 'a', when: new Date('2026-03-01'), flag: true, label: 'b' },
      { id: 'b', when: new Date('2026-01-01'), flag: false, label: 'a' },
      { id: 'c', when: new Date('2026-02-01'), flag: true, label: 'C' },
    ]
    const table = setup<Row>({
      data: rows,
      columns: [
        { id: 'when', accessorKey: 'when' },
        { id: 'flag', accessorKey: 'flag' },
        { id: 'label', accessorFn: (row) => row.label },
      ],
      getRowId: (row) => row.id,
      defaultSorting: [{ id: 'when', desc: false }],
    })
    expect(ids(table.getRowModel())).toEqual(['b', 'c', 'a'])
    table.setSorting([{ id: 'flag', desc: false }])
    expect(ids(table.getRowModel())).toEqual(['b', 'a', 'c'])
    table.setSorting([{ id: 'label', desc: false }])
    expect(ids(table.getRowModel())).toEqual(['b', 'a', 'c'])
  })

  it('uses sortFn and ignores columns that cannot sort', () => {
    const sortFn = vi.fn((a: Invoice, b: Invoice) => b.amount - a.amount)
    const table = setup({
      data: sample,
      columns: [
        { id: 'custom', sortFn },
        { id: 'locked', accessorKey: 'amount', enableSorting: false },
        { id: 'display' },
      ],
      getRowId,
      defaultSorting: [{ id: 'custom', desc: false }],
    })
    expect(ids(table.getRowModel())).toEqual([
      'inv-1',
      'inv-2',
      'inv-3',
      'inv-4',
    ])
    expect(sortFn).toHaveBeenCalled()
    expect(table.canSort('custom')).toBe(true)
    expect(table.canSort('locked')).toBe(false)
    expect(table.canSort('display')).toBe(false)
    expect(table.canSort('missing')).toBe(false)

    table.toggleSorting('locked')
    expect(table.sorting.value).toEqual([{ id: 'custom', desc: false }])
    table.setSorting([{ id: 'locked', desc: true }])
    expect(ids(table.getRowModel())).toEqual([
      'inv-1',
      'inv-2',
      'inv-3',
      'inv-4',
    ])
  })

  it('ignores sort toggles while disabled', () => {
    const disabled = ref(true)
    const table = setup({ data: sample, columns, getRowId, disabled })
    table.toggleSorting('amount')
    expect(table.sorting.value).toEqual([])
    expect(table.disabled.value).toBe(true)
  })
})

describe('useGhostDataTable default filtering contract', () => {
  it('matches the global filter case-insensitively with OR across columns', () => {
    const table = setup({
      data: sample,
      columns,
      getRowId,
      defaultGlobalFilter: 'acme',
    })
    expect(ids(table.getRowModel())).toEqual(['inv-1'])
    table.setGlobalFilter('PAID')
    expect(ids(table.getRowModel())).toEqual(['inv-1', 'inv-3'])
    table.setGlobalFilter('42')
    expect(ids(table.getRowModel())).toEqual(['inv-3'])
  })

  it('treats undefined, null, and empty string as a cleared global filter', () => {
    const table = setup({
      data: sample,
      columns,
      getRowId,
      defaultGlobalFilter: 'zzz',
    })
    expect(table.getRowModel()).toHaveLength(0)
    for (const cleared of ['', null, undefined]) {
      table.setGlobalFilter('zzz')
      table.setGlobalFilter(cleared)
      expect(table.getRowModel()).toHaveLength(4)
    }
  })

  it('skips null and undefined cells instead of matching their string form', () => {
    const table = setup({
      data: [
        ...sample,
        { id: 'inv-5', customer: null, amount: 0, status: 'paid' },
      ],
      columns,
      getRowId,
      defaultGlobalFilter: 'un',
    })
    expect(ids(table.getRowModel())).toEqual([])
    table.setGlobalFilter('ull')
    expect(ids(table.getRowModel())).toEqual([])
  })

  it('uses strict equality for non-string global filters', () => {
    const table = setup({
      data: sample,
      columns,
      getRowId,
      defaultGlobalFilter: 42,
    })
    expect(ids(table.getRowModel())).toEqual(['inv-3'])
    table.setGlobalFilter(4)
    expect(table.getRowModel()).toHaveLength(0)
  })

  it('ignores columns with enableColumnFilter false or no accessor', () => {
    const table = setup({
      data: sample,
      columns: [
        { id: 'customer', accessorKey: 'customer', enableColumnFilter: false },
        { id: 'status', accessorKey: 'status' },
        { id: 'actions', header: 'Actions' },
      ],
      getRowId,
      defaultGlobalFilter: 'globex',
    })
    expect(table.getRowModel()).toHaveLength(0)
    table.setGlobalFilter('open')
    expect(ids(table.getRowModel())).toEqual(['inv-2'])
  })

  it('combines active column filters with AND after the global filter', () => {
    const table = setup({
      data: sample,
      columns,
      getRowId,
      defaultGlobalFilter: 'i',
    })
    table.setColumnFilter('status', 'PAID')
    expect(ids(table.getRowModel())).toEqual(['inv-1', 'inv-3'])
    table.setColumnFilter('customer', 'init')
    expect(ids(table.getRowModel())).toEqual(['inv-3'])
    expect(table.columnFilters.value).toEqual([
      { id: 'status', value: 'PAID' },
      { id: 'customer', value: 'init' },
    ])
    table.setColumnFilter('customer', 'acme')
    expect(ids(table.getRowModel())).toEqual(['inv-1'])
  })

  it('treats empty column filter values as inactive and removes them', () => {
    const table = setup({
      data: sample,
      columns,
      getRowId,
      defaultColumnFilters: [
        { id: 'status', value: '' },
        { id: 'customer', value: null },
        { id: 'amount', value: undefined },
      ],
    })
    expect(table.getRowModel()).toHaveLength(4)
    table.setColumnFilter('status', 'void')
    expect(ids(table.getRowModel())).toEqual(['inv-4'])
    table.setColumnFilter('status', '')
    expect(table.columnFilters.value).toEqual([
      { id: 'customer', value: null },
      { id: 'amount', value: undefined },
    ])
    table.setColumnFilter('unknown', '')
    expect(table.columnFilters.value).toHaveLength(2)
  })

  it('omitted filterFn: substring for strings, equality otherwise, missing cells fail', () => {
    const table = setup({ data: sample, columns, getRowId })
    table.setColumnFilters([{ id: 'customer', value: 'o' }])
    expect(ids(table.getRowModel())).toEqual(['inv-1', 'inv-2'])
    table.setColumnFilters([{ id: 'amount', value: 42 }])
    expect(ids(table.getRowModel())).toEqual(['inv-3'])
    table.setColumnFilters([{ id: 'customer', value: 0 }])
    expect(table.getRowModel()).toHaveLength(0)
  })

  it('uses a column filterFn and ignores filters it cannot evaluate', () => {
    const filterFn = vi.fn(
      (row: Invoice, _columnId: string, value: unknown) =>
        typeof value === 'number' && row.amount >= value,
    )
    const table = setup({
      data: sample,
      columns: [
        { id: 'min', filterFn },
        { id: 'locked', accessorKey: 'status', enableColumnFilter: false },
        { id: 'display' },
      ],
      getRowId,
    })
    table.setColumnFilters([{ id: 'min', value: 100 }])
    expect(ids(table.getRowModel())).toEqual(['inv-1', 'inv-2'])
    expect(filterFn).toHaveBeenCalledWith(sample[0], 'min', 100)
    table.setColumnFilters([
      { id: 'locked', value: 'paid' },
      { id: 'display', value: 'x' },
      { id: 'missing', value: 'x' },
    ])
    expect(table.getRowModel()).toHaveLength(4)
  })
})

describe('useGhostDataTable pagination', () => {
  it('uses page 1 of 1 when rowCount is 0, even with a pageCount override', async () => {
    const onStateChange = vi.fn()
    const rowCount = ref(100)
    const table = setup({
      data: invoices(10),
      columns,
      getRowId,
      manualPagination: true,
      rowCount,
      pageCount: 10,
      defaultPagination: { pageIndex: 4, pageSize: 10 },
      onStateChange,
    })
    expect(table.pageCount.value).toBe(10)
    rowCount.value = 0
    expect(table.pageCount.value).toBe(1)
    expect(table.pagination.value).toEqual({ pageIndex: 1, pageSize: 10 })
    await nextTick()
    expect(onStateChange).toHaveBeenCalledTimes(1)
  })

  it('uses page 1 of 1 for an empty local data set', () => {
    const table = setup({
      data: [],
      columns,
      getRowId,
      defaultPagination: { pageIndex: 3, pageSize: 10 },
    })
    expect(table.rowCount.value).toBe(0)
    expect(table.pageCount.value).toBe(1)
    expect(table.pagination.value.pageIndex).toBe(1)
    expect(table.getRowModel()).toEqual([])
  })

  it('keeps pageIndex when a page-local filter empties a server page', async () => {
    const onStateChange = vi.fn()
    const onPaginationChange = vi.fn()
    const table = setup({
      data: invoices(25),
      columns,
      getRowId,
      manualPagination: true,
      rowCount: 250,
      defaultPagination: { pageIndex: 4, pageSize: 25 },
      onStateChange,
      onPaginationChange,
    })
    table.setGlobalFilter('no such customer')
    await nextTick()
    expect(table.getRowModel()).toHaveLength(0)
    expect(table.pagination.value.pageIndex).toBe(4)
    expect(onStateChange).not.toHaveBeenCalled()
    expect(onPaginationChange).not.toHaveBeenCalled()
  })

  it('server filter on page 4 resets to page 1 with exactly one stateChange', async () => {
    const onStateChange =
      vi.fn<(payload: DataTableStateChangePayload) => void>()
    const onPaginationChange = vi.fn()
    const onGlobalFilterChange = vi.fn()
    const table = setup({
      data: invoices(25),
      columns,
      getRowId,
      manualPagination: true,
      manualFiltering: true,
      rowCount: 250,
      defaultPagination: { pageIndex: 4, pageSize: 25 },
      onStateChange,
      onPaginationChange,
      onGlobalFilterChange,
    })
    table.setGlobalFilter('acme')
    await nextTick()
    expect(onGlobalFilterChange).toHaveBeenCalledWith('acme')
    expect(onPaginationChange).toHaveBeenCalledWith({
      pageIndex: 1,
      pageSize: 25,
    })
    expect(onStateChange).toHaveBeenCalledTimes(1)
    expect(onStateChange.mock.calls[0]?.[0]).toEqual({
      requestId: 1,
      trigger: 'globalFilter',
      query: {
        sorting: [],
        columnFilters: [],
        globalFilter: 'acme',
        pagination: { pageIndex: 1, pageSize: 25 },
      },
    })
    // Server data is pre-filtered: the page is displayed as delivered.
    expect(table.getRowModel()).toHaveLength(25)
  })

  it('server column filter coalesces with the page reset and the follow-up response', async () => {
    const onStateChange =
      vi.fn<(payload: DataTableStateChangePayload) => void>()
    const data = shallowRef(invoices(25))
    const rowCount = ref(250)
    const table = setup({
      data,
      columns,
      getRowId,
      manualPagination: true,
      manualFiltering: true,
      rowCount,
      defaultPagination: { pageIndex: 4, pageSize: 25 },
      onStateChange,
    })
    table.setColumnFilter('status', 'paid')
    // Server responds to the single request with a smaller result.
    data.value = invoices(10)
    rowCount.value = 10
    await nextTick()
    expect(onStateChange).toHaveBeenCalledTimes(1)
    expect(onStateChange.mock.calls[0]?.[0].trigger).toBe('columnFilters')
    expect(onStateChange.mock.calls[0]?.[0].query.columnFilters).toEqual([
      { id: 'status', value: 'paid' },
    ])
    expect(table.pagination.value.pageIndex).toBe(1)
  })

  it('server filter on page 1 emits once without a pagination write', () => {
    const onStateChange = vi.fn()
    const onPaginationChange = vi.fn()
    const table = setup({
      data: invoices(5),
      columns,
      getRowId,
      manualFiltering: true,
      onStateChange,
      onPaginationChange,
    })
    table.setGlobalFilter('x')
    table.setGlobalFilter('x')
    expect(onStateChange).toHaveBeenCalledTimes(1)
    expect(onPaginationChange).not.toHaveBeenCalled()
  })

  it('full-local filter keeps pageIndex, then clamps to the last valid page', async () => {
    const onPaginationChange = vi.fn()
    const onStateChange = vi.fn()
    const table = setup({
      data: invoices(100),
      columns,
      getRowId,
      defaultPagination: { pageIndex: 4, pageSize: 10 },
      onPaginationChange,
      onStateChange,
    })
    table.setGlobalFilter('customer 1')
    // 12 matches ("Customer 1", "10".."19", "100") → 2 pages.
    expect(table.pagination.value.pageIndex).toBe(2)
    await nextTick()
    expect(onPaginationChange).toHaveBeenCalledTimes(1)
    expect(onPaginationChange).toHaveBeenCalledWith({
      pageIndex: 2,
      pageSize: 10,
    })
    expect(onStateChange).not.toHaveBeenCalled()

    table.setGlobalFilter('customer 10')
    await nextTick()
    expect(table.pagination.value.pageIndex).toBe(1)
  })

  it('keeps the page when a full-local filter still covers it', async () => {
    const table = setup({
      data: invoices(100),
      columns,
      getRowId,
      defaultPagination: { pageIndex: 2, pageSize: 10 },
    })
    table.setGlobalFilter('customer')
    await nextTick()
    expect(table.pagination.value.pageIndex).toBe(2)
  })

  it('clamps (not resets) on a local data reference change', async () => {
    const data = shallowRef(invoices(100))
    const table = setup({
      data,
      columns,
      getRowId,
      defaultPagination: { pageIndex: 8, pageSize: 10 },
    })
    data.value = invoices(95)
    await nextTick()
    expect(table.pagination.value.pageIndex).toBe(8)
    data.value = invoices(55)
    await nextTick()
    expect(table.pagination.value.pageIndex).toBe(6)
  })

  it('emits one stateChange when a server rowCount shrink clamps the page', async () => {
    const onStateChange =
      vi.fn<(payload: DataTableStateChangePayload) => void>()
    const rowCount = ref(250)
    const table = setup({
      data: invoices(25),
      columns,
      getRowId,
      manualPagination: true,
      rowCount,
      defaultPagination: { pageIndex: 8, pageSize: 25 },
      onStateChange,
    })
    rowCount.value = 60
    await nextTick()
    expect(table.pagination.value.pageIndex).toBe(3)
    expect(onStateChange).toHaveBeenCalledTimes(1)
    expect(onStateChange.mock.calls[0]?.[0]).toMatchObject({
      trigger: 'pagination',
      query: { pagination: { pageIndex: 3, pageSize: 25 } },
    })
    rowCount.value = 70
    await nextTick()
    expect(onStateChange).toHaveBeenCalledTimes(1)
  })

  it('does not write or emit when hydrating an out-of-range page', async () => {
    const onStateChange = vi.fn()
    const onPaginationChange = vi.fn()
    const table = setup({
      data: invoices(5),
      columns,
      getRowId,
      manualPagination: true,
      rowCount: 20,
      pagination: { pageIndex: 9, pageSize: 10 },
      onStateChange,
      onPaginationChange,
    })
    await nextTick()
    expect(table.pagination.value.pageIndex).toBe(2)
    expect(onStateChange).not.toHaveBeenCalled()
    expect(onPaginationChange).not.toHaveBeenCalled()
  })

  it('resets to page 1 on pageSize change and clamps page navigation', () => {
    const onStateChange =
      vi.fn<(payload: DataTableStateChangePayload) => void>()
    const table = setup({
      data: invoices(10),
      columns,
      getRowId,
      manualPagination: true,
      rowCount: 100,
      defaultPagination: { pageIndex: 3, pageSize: 10 },
      onStateChange,
    })
    table.setPageSize(20)
    expect(table.pagination.value).toEqual({ pageIndex: 1, pageSize: 20 })
    table.setPageIndex(99)
    expect(table.pagination.value.pageIndex).toBe(5)
    table.setPageIndex(5)
    table.setPageIndex(Number.NaN)
    expect(table.pagination.value.pageIndex).toBe(1)
    table.setPageSize(Number.NaN)
    expect(table.pagination.value).toEqual({ pageIndex: 1, pageSize: 10 })
    table.setPageSize(0)
    expect(table.pagination.value.pageSize).toBe(1)
    expect(
      onStateChange.mock.calls.map(([payload]) => payload.requestId),
    ).toEqual([1, 2, 3, 4, 5])
    expect(
      onStateChange.mock.calls.every(
        ([payload]) => payload.trigger === 'pagination',
      ),
    ).toBe(true)
  })

  it('does not emit stateChange for local pagination or sorting', () => {
    const onStateChange = vi.fn()
    const table = setup({
      data: invoices(30),
      columns,
      getRowId,
      onStateChange,
    })
    table.setPageIndex(2)
    table.toggleSorting('amount')
    table.setGlobalFilter('1')
    expect(onStateChange).not.toHaveBeenCalled()
    expect(table.pagination.value.pageIndex).toBe(2)
  })
})

describe('useGhostDataTable enablePagination', () => {
  it('defaults to paging local rows', () => {
    const table = setup({ data: invoices(30), columns, getRowId })
    expect(table.getRowModel()).toHaveLength(10)
    expect(table.pageCount.value).toBe(3)
  })

  it('shows the whole filtered and sorted set as one page when false', () => {
    const table = setup({
      data: invoices(30),
      columns,
      getRowId,
      enablePagination: false,
      pageCount: 7,
      defaultSorting: [{ id: 'amount', desc: true }],
      defaultPagination: { pageIndex: 2, pageSize: 10 },
    })
    expect(table.getRowModel()).toHaveLength(30)
    expect(table.getRowModel()).toBe(table.getPrePaginationRowModel())
    expect(table.getPaginationRowModel()).toBe(table.getRowModel())
    expect(table.getRowModel()[0]?.rowId).toBe('inv-30')
    expect(table.pageCount.value).toBe(1)
    expect(table.pagination.value).toEqual({ pageIndex: 1, pageSize: 10 })
    expect(table.query.value.pagination).toEqual({ pageIndex: 1, pageSize: 10 })
    expect(table.rowCount.value).toBe(30)

    table.setGlobalFilter('Customer 1')
    // "Customer 1" matches customers 1 and 10–19: 11 rows, still one page.
    expect(table.getRowModel()).toHaveLength(11)
    expect(table.getRowModel()).toBe(table.getPrePaginationRowModel())
  })

  it('ignores the pagination v-model and page actions while false', async () => {
    const onPaginationChange = vi.fn()
    const onStateChange = vi.fn()
    const pagination = ref<DataTablePaginationState>({
      pageIndex: 3,
      pageSize: 10,
    })
    const table = setup({
      data: invoices(30),
      columns,
      getRowId,
      enablePagination: false,
      pagination,
      onPaginationChange,
      onStateChange,
    })
    expect(table.getRowModel()).toHaveLength(30)
    table.setPageIndex(2)
    table.setPageSize(5)
    table.setPagination({ pageIndex: 1, pageSize: 20 })
    // A filter shrink would clamp a paged table; the forced single page must not.
    table.setGlobalFilter('Customer 2')
    await nextTick()
    expect(onPaginationChange).not.toHaveBeenCalled()
    expect(onStateChange).not.toHaveBeenCalled()
    expect(pagination.value).toEqual({ pageIndex: 3, pageSize: 10 })
    expect(table.pagination.value).toEqual({ pageIndex: 1, pageSize: 10 })
  })

  it('restores the stored page when pagination is turned back on', async () => {
    const onPaginationChange = vi.fn()
    const enablePagination = ref(true)
    const table = setup({
      data: invoices(30),
      columns,
      getRowId,
      enablePagination,
      defaultPagination: { pageIndex: 3, pageSize: 10 },
      onPaginationChange,
    })
    expect(ids(table.getRowModel())[0]).toBe('inv-21')
    enablePagination.value = false
    await nextTick()
    expect(table.getRowModel()).toHaveLength(30)
    expect(table.pageCount.value).toBe(1)
    enablePagination.value = true
    await nextTick()
    expect(table.pagination.value.pageIndex).toBe(3)
    expect(ids(table.getRowModel())[0]).toBe('inv-21')
    expect(onPaginationChange).not.toHaveBeenCalled()
  })

  it('keeps the ignored v-model on a server filter change while false', async () => {
    const onPaginationChange = vi.fn()
    const onStateChange =
      vi.fn<(payload: DataTableStateChangePayload) => void>()
    const enablePagination = ref(false)
    const table = setup({
      data: invoices(30),
      columns,
      getRowId,
      manualFiltering: true,
      enablePagination,
      defaultPagination: { pageIndex: 3, pageSize: 10 },
      onPaginationChange,
      onStateChange,
    })
    table.setGlobalFilter('Customer 2')
    await nextTick()
    expect(onPaginationChange).not.toHaveBeenCalled()
    expect(onStateChange).toHaveBeenCalledTimes(1)
    expect(onStateChange.mock.calls[0]?.[0].query).toMatchObject({
      globalFilter: 'Customer 2',
      pagination: { pageIndex: 1, pageSize: 10 },
    })
    enablePagination.value = true
    await nextTick()
    expect(table.pagination.value.pageIndex).toBe(3)
  })

  it('is ignored with manualPagination', () => {
    const onStateChange = vi.fn()
    const table = setup({
      data: invoices(10),
      columns,
      getRowId,
      manualPagination: true,
      rowCount: 100,
      enablePagination: false,
      defaultPagination: { pageIndex: 2, pageSize: 10 },
      onStateChange,
    })
    expect(table.pageCount.value).toBe(10)
    expect(table.pagination.value.pageIndex).toBe(2)
    table.setPageIndex(3)
    expect(table.pagination.value.pageIndex).toBe(3)
    expect(onStateChange).toHaveBeenCalledTimes(1)
  })

  it('keeps local select-all across the whole set while false', () => {
    const table = setup({
      data: invoices(30),
      columns,
      getRowId,
      enableRowSelection: true,
      enablePagination: false,
    })
    table.toggleAllRowsSelected(true)
    expect(table.selectedRowIds.value).toHaveLength(30)
  })
})

describe('useGhostDataTable stateChange and retry', () => {
  it('retry re-emits the current query with a fresh requestId', () => {
    const onStateChange =
      vi.fn<(payload: DataTableStateChangePayload) => void>()
    const table = setup({
      data: invoices(10),
      columns,
      getRowId,
      manualPagination: true,
      manualFiltering: true,
      rowCount: 100,
      onStateChange,
    })
    table.retry()
    table.setGlobalFilter('a')
    table.retry()
    const payloads = onStateChange.mock.calls.map(([payload]) => payload)
    expect(payloads.map((payload) => payload.requestId)).toEqual([1, 2, 3])
    expect(payloads[0]?.trigger).toBe('pagination')
    expect(payloads[2]).toEqual({ ...payloads[1], requestId: 3 })
    expect(table.query.value).toEqual(payloads[2]?.query)
  })

  it('builds the query from the next values while v-models are controlled', () => {
    const onStateChange =
      vi.fn<(payload: DataTableStateChangePayload) => void>()
    const onColumnFiltersChange = vi.fn()
    const pagination: DataTablePaginationState = { pageIndex: 4, pageSize: 25 }
    const columnFilters: DataTableColumnFilter[] = []
    const table = setup({
      data: invoices(25),
      columns,
      getRowId,
      manualPagination: true,
      manualFiltering: true,
      rowCount: 250,
      pagination,
      columnFilters,
      onStateChange,
      onColumnFiltersChange,
    })
    table.setColumnFilter('customer', 'acme')
    // The parent has not applied the write yet; state still reads the props.
    expect(table.columnFilters.value).toBe(columnFilters)
    expect(table.pagination.value.pageIndex).toBe(4)
    expect(onColumnFiltersChange).toHaveBeenCalledWith([
      { id: 'customer', value: 'acme' },
    ])
    expect(onStateChange.mock.calls[0]?.[0].query).toEqual({
      sorting: [],
      columnFilters: [{ id: 'customer', value: 'acme' }],
      globalFilter: undefined,
      pagination: { pageIndex: 1, pageSize: 25 },
    })
  })

  it('treats a controlled undefined global filter as cleared, not uncontrolled', () => {
    const globalFilter = ref<unknown>('acme')
    const table = setup({
      data: sample,
      columns,
      getRowId,
      globalFilter,
      onGlobalFilterChange: (value) => {
        globalFilter.value = value
      },
    })
    expect(table.getRowModel()).toHaveLength(1)
    table.setGlobalFilter(undefined)
    expect(table.globalFilter.value).toBeUndefined()
    expect(table.getRowModel()).toHaveLength(4)
  })
})

describe('useGhostDataTable selection', () => {
  it('local select-all targets every filtered row across pages', () => {
    const data = invoices(100).map((row, index) => ({
      ...row,
      status: index % 5 < 2 ? 'match' : 'other',
    }))
    const table = setup({
      data,
      columns,
      getRowId,
      enableRowSelection: true,
      defaultPagination: { pageIndex: 1, pageSize: 25 },
      defaultSelectedRowIds: ['inv-3'],
    })
    table.setColumnFilter('status', 'match')
    expect(table.getPrePaginationRowModel()).toHaveLength(40)
    expect(table.getRowModel()).toHaveLength(25)

    table.toggleAllRowsSelected(true)
    expect(table.selectedRowIds.value).toHaveLength(41)
    expect(table.headerSelectionState.value).toEqual({
      allSelected: true,
      someSelected: false,
    })
    table.setPageIndex(2)
    expect(table.selectedRowIds.value).toHaveLength(41)
    expect(table.getSelectedRowModel()).toHaveLength(15)

    table.toggleAllRowsSelected()
    expect(table.selectedRowIds.value).toEqual(['inv-3'])
    expect(table.headerSelectionState.value).toEqual({
      allSelected: false,
      someSelected: false,
    })
  })

  it('server select-all targets only the processed loaded page', () => {
    const page = invoices(25).map((row, index) => ({
      ...row,
      status: index < 3 ? 'match' : 'other',
    }))
    const table = setup({
      data: page,
      columns,
      getRowId,
      manualPagination: true,
      rowCount: 250,
      enableRowSelection: true,
      defaultSelectedRowIds: ['other-page-id'],
    })
    table.setColumnFilter('status', 'match')
    table.toggleAllRowsSelected()
    expect(table.selectedRowIds.value).toEqual([
      'other-page-id',
      'inv-1',
      'inv-2',
      'inv-3',
    ])
    table.setColumnFilter('status', undefined)
    expect(table.headerSelectionState.value).toEqual({
      allSelected: false,
      someSelected: true,
    })
    table.toggleAllRowsSelected(true)
    table.toggleAllRowsSelected(false)
    expect(table.selectedRowIds.value).toEqual(['other-page-id'])
  })

  it('keeps cross-page server selection across page swaps (1 → 2 → 1)', async () => {
    const pageOne = invoices(5)
    const pageTwo = invoices(10).slice(5)
    const data = shallowRef(pageOne)
    const table = setup({
      data,
      columns,
      getRowId,
      manualPagination: true,
      rowCount: 10,
      defaultPagination: { pageIndex: 1, pageSize: 5 },
      enableRowSelection: true,
      enableRowExpansion: true,
    })
    table.toggleRowSelected('inv-1')
    table.toggleRowExpanded('inv-1')
    table.setPageIndex(2)
    data.value = pageTwo
    await nextTick()
    table.toggleRowSelected('inv-7')
    table.setPageIndex(1)
    data.value = pageOne
    await nextTick()
    expect(table.isRowSelected('inv-1')).toBe(true)
    expect(table.selectedRowIds.value).toEqual(['inv-1', 'inv-7'])
    expect(table.isRowExpanded('inv-1')).toBe(true)
  })

  it('local pruning checks source data rows, not the filtered view', async () => {
    const data = shallowRef(sample)
    const onSelectedRowIdsChange = vi.fn()
    const table = setup({
      data,
      columns,
      getRowId,
      enableRowSelection: true,
      enableRowExpansion: true,
      onSelectedRowIdsChange,
    })
    table.toggleRowSelected('inv-1')
    table.toggleRowExpanded('inv-1')
    table.setGlobalFilter('globex')
    expect(table.getRowModel().map((entry) => entry.rowId)).toEqual(['inv-2'])

    data.value = sample.map((row) => ({ ...row }))
    await nextTick()
    table.setGlobalFilter('')
    expect(table.isRowSelected('inv-1')).toBe(true)
    expect(table.isRowExpanded('inv-1')).toBe(true)
    expect(onSelectedRowIdsChange).toHaveBeenCalledTimes(1)

    data.value = sample.slice(1)
    await nextTick()
    expect(table.isRowSelected('inv-1')).toBe(false)
    expect(table.isRowExpanded('inv-1')).toBe(false)
    expect(onSelectedRowIdsChange).toHaveBeenLastCalledWith([])
  })

  it('server filter + local pagination preserves selection across responses', async () => {
    const data = shallowRef(sample)
    const table = setup({
      data,
      columns,
      getRowId,
      manualFiltering: true,
      enableRowSelection: true,
    })
    table.toggleRowSelected('inv-1')
    table.setGlobalFilter('globex')
    data.value = sample.slice(1, 2)
    await nextTick()
    table.setGlobalFilter('')
    data.value = sample
    await nextTick()
    expect(table.isRowSelected('inv-1')).toBe(true)
  })

  it('server pages never prune selection', async () => {
    const data = shallowRef(sample)
    const table = setup({
      data,
      columns,
      getRowId,
      manualPagination: true,
      rowCount: 40,
      enableRowSelection: true,
      defaultSelectedRowIds: ['inv-1'],
    })
    data.value = []
    await nextTick()
    expect(table.selectedRowIds.value).toEqual(['inv-1'])
  })

  it('is inert when selection is not enabled or the table is disabled', () => {
    const enableRowSelection = ref(false)
    const disabled = ref(false)
    const table = setup({
      data: sample,
      columns,
      getRowId,
      enableRowSelection,
      disabled,
    })
    table.toggleRowSelected('inv-1')
    table.toggleAllRowsSelected()
    expect(table.selectedRowIds.value).toEqual([])
    enableRowSelection.value = true
    disabled.value = true
    table.toggleRowSelected('inv-1')
    expect(table.selectedRowIds.value).toEqual([])
    disabled.value = false
    table.toggleRowSelected('inv-1')
    table.toggleRowSelected('inv-1', true)
    expect(table.selectedRowIds.value).toEqual(['inv-1'])
    table.toggleRowSelected('inv-1', false)
    expect(table.selectedRowIds.value).toEqual([])
  })

  it('resetRowSelection clears every id, including other pages', () => {
    const onSelectedRowIdsChange = vi.fn()
    const table = setup({
      data: sample,
      columns,
      getRowId,
      enableRowSelection: true,
      defaultSelectedRowIds: ['inv-1', 'remote'],
      onSelectedRowIdsChange,
    })
    table.resetRowSelection()
    table.resetRowSelection()
    expect(table.selectedRowIds.value).toEqual([])
    expect(onSelectedRowIdsChange).toHaveBeenCalledTimes(1)
  })

  it('reports an empty header state when the target set is empty', () => {
    const table = setup({
      data: [],
      columns,
      getRowId,
      enableRowSelection: true,
    })
    expect(table.headerSelectionState.value).toEqual({
      allSelected: false,
      someSelected: false,
    })
    table.toggleAllRowsSelected()
    expect(table.selectedRowIds.value).toEqual([])
  })
})

describe('useGhostDataTable expansion', () => {
  it('collapses other rows when allowMultipleExpanded is false', () => {
    const table = setup({
      data: sample,
      columns,
      getRowId,
      enableRowExpansion: true,
      allowMultipleExpanded: false,
    })
    table.toggleRowExpanded('inv-1')
    table.toggleRowExpanded('inv-2')
    expect(table.expandedRowIds.value).toEqual(['inv-2'])
    table.toggleRowExpanded('inv-2')
    expect(table.expandedRowIds.value).toEqual([])
  })

  it('allows multiple rows by default and is inert when disabled', () => {
    const disabled = ref(false)
    const table = setup({
      data: sample,
      columns,
      getRowId,
      enableRowExpansion: true,
      disabled,
    })
    table.toggleRowExpanded('inv-1')
    table.toggleRowExpanded('inv-2', true)
    table.toggleRowExpanded('inv-2', true)
    expect(table.expandedRowIds.value).toEqual(['inv-1', 'inv-2'])
    disabled.value = true
    table.toggleRowExpanded('inv-1')
    expect(table.isRowExpanded('inv-1')).toBe(true)
  })

  it('is inert when expansion is not enabled', () => {
    const table = setup({ data: sample, columns, getRowId })
    table.toggleRowExpanded('inv-1')
    expect(table.expandedRowIds.value).toEqual([])
  })
})

describe('useGhostDataTable performance regressions', () => {
  function countingColumns() {
    const sortFn = vi.fn((a: Invoice, b: Invoice) => a.amount - b.amount)
    const filterFn = vi.fn(
      (row: Invoice, _id: string, value: unknown) => row.status === value,
    )
    const accessorFn = vi.fn((row: Invoice) => row.customer)
    const counted: DataTableColumnDef<Invoice>[] = [
      { id: 'amount', accessorKey: 'amount', sortFn },
      { id: 'status', accessorKey: 'status', filterFn },
      { id: 'customer', accessorFn },
    ]
    return { counted, sortFn, filterFn, accessorFn }
  }

  const rows = (): Invoice[] =>
    invoices(1000).map((row, index) => ({
      ...row,
      amount: (index * 7919) % 1000,
      status: index % 2 === 0 ? 'paid' : 'open',
    }))

  it('does not re-sort or re-filter on page change after a local sort', () => {
    const { counted, sortFn, filterFn } = countingColumns()
    const table = setup({
      data: rows(),
      columns: counted,
      getRowId,
      defaultSorting: [{ id: 'amount', desc: false }],
      defaultColumnFilters: [{ id: 'status', value: 'paid' }],
      defaultPagination: { pageIndex: 1, pageSize: 25 },
    })
    expect(table.getRowModel()).toHaveLength(25)
    const sortCalls = sortFn.mock.calls.length
    const filterCalls = filterFn.mock.calls.length
    expect(sortCalls).toBeGreaterThan(0)

    table.setPageIndex(2)
    expect(table.getRowModel()).toHaveLength(25)
    table.setPageIndex(5)
    expect(table.getRowModel()).toHaveLength(25)
    expect(sortFn).toHaveBeenCalledTimes(sortCalls)
    expect(filterFn).toHaveBeenCalledTimes(filterCalls)
  })

  it('runs no sort, filter, or accessor callback when toggling selection or expansion', () => {
    const { counted, sortFn, filterFn, accessorFn } = countingColumns()
    const table = setup({
      data: rows(),
      columns: counted,
      getRowId,
      enableRowSelection: true,
      enableRowExpansion: true,
      defaultSorting: [{ id: 'amount', desc: true }],
      defaultColumnFilters: [{ id: 'status', value: 'open' }],
      defaultGlobalFilter: 'customer',
    })
    const firstRow = table.getRowModel()[0]
    if (!firstRow) throw new Error('expected a visible row')
    const before = [
      sortFn.mock.calls.length,
      filterFn.mock.calls.length,
      accessorFn.mock.calls.length,
    ]

    table.toggleRowSelected(firstRow.rowId)
    table.toggleRowExpanded(firstRow.rowId)
    expect(table.getSelectedRowModel()).toEqual([firstRow])
    expect(table.getRowModel()[0]).toBe(firstRow)
    toValue(table.headerSelectionState)
    table.toggleAllRowsSelected()

    expect([
      sortFn.mock.calls.length,
      filterFn.mock.calls.length,
      accessorFn.mock.calls.length,
    ]).toEqual(before)
  })

  it('does not re-sort while the filter changes', () => {
    const { counted, sortFn } = countingColumns()
    const table = setup({
      data: rows(),
      columns: counted,
      getRowId,
      defaultSorting: [{ id: 'amount', desc: false }],
    })
    table.getRowModel()
    const sortCalls = sortFn.mock.calls.length
    table.setGlobalFilter('customer 1')
    table.getRowModel()
    table.setGlobalFilter('customer 12')
    table.getRowModel()
    expect(sortFn).toHaveBeenCalledTimes(sortCalls)
  })
})

describe('useGhostDataTable misc state', () => {
  it('exposes loading and passes accessor indexes from the source array', () => {
    const accessorFn = vi.fn(
      (row: Invoice, index: number) => `${row.id}:${String(index)}`,
    )
    const table = setup({
      data: sample,
      columns: [{ id: 'label', accessorFn }],
      getRowId,
      loading: true,
      defaultGlobalFilter: 'inv-3:2',
    })
    expect(table.loading.value).toBe(true)
    expect(ids(table.getRowModel())).toEqual(['inv-3'])
  })

  it('ignores no-op sorting and column filter writes', () => {
    const onSortingChange = vi.fn()
    const onColumnFiltersChange = vi.fn()
    const table = setup({
      data: sample,
      columns,
      getRowId,
      defaultSorting: [{ id: 'amount', desc: false }],
      defaultColumnFilters: [{ id: 'status', value: 'paid' }],
      onSortingChange,
      onColumnFiltersChange,
    })
    table.setSorting([{ id: 'amount', desc: false }])
    table.setColumnFilters([{ id: 'status', value: 'paid' }])
    table.setColumnFilter('status', 'paid')
    expect(onSortingChange).not.toHaveBeenCalled()
    expect(onColumnFiltersChange).not.toHaveBeenCalled()
  })
})

/*
 * GHO-237 filter pagination reset acceptance. Each case drives v-models the
 * way a parent component does (controlled refs written back from `on*Change`)
 * and then applies the server response, so a follow-up clamp or pagination
 * request would show up here even though the action itself coalesces.
 */
describe('useGhostDataTable filter pagination reset', () => {
  function controlledServerTable(options: {
    manualPagination: boolean
    pageIndex: number
  }) {
    const onStateChange =
      vi.fn<(payload: DataTableStateChangePayload) => void>()
    const onPaginationChange = vi.fn<(next: DataTablePaginationState) => void>()
    const pagination = ref<DataTablePaginationState>({
      pageIndex: options.pageIndex,
      pageSize: 10,
    })
    const globalFilter = ref<unknown>('')
    const columnFilters = ref<DataTableColumnFilter[]>([])
    const data = shallowRef(invoices(options.manualPagination ? 10 : 50))
    const rowCount = ref(250)
    const shared = {
      data,
      columns,
      getRowId,
      manualFiltering: true,
      pagination,
      globalFilter,
      columnFilters,
      onStateChange,
      onPaginationChange: (next: DataTablePaginationState) => {
        onPaginationChange(next)
        pagination.value = next
      },
      onGlobalFilterChange: (next: unknown) => {
        globalFilter.value = next
      },
      onColumnFiltersChange: (next: DataTableColumnFilter[]) => {
        columnFilters.value = next
      },
    }
    const table = options.manualPagination
      ? setup({ ...shared, manualPagination: true, rowCount })
      : setup(shared)
    return {
      table,
      data,
      rowCount,
      pagination,
      onStateChange,
      onPaginationChange,
    }
  }

  it('server filter on server page 4: one filter stateChange for page 1, none after the response', async () => {
    const { table, data, rowCount, pagination, onStateChange } =
      controlledServerTable({ manualPagination: true, pageIndex: 4 })

    table.setGlobalFilter('acme')
    await nextTick()
    // The consumer fetches page 1 and the narrower result shrinks pageCount.
    data.value = invoices(3)
    rowCount.value = 3
    await nextTick()

    expect(onStateChange).toHaveBeenCalledTimes(1)
    expect(onStateChange.mock.calls[0]?.[0]).toEqual({
      requestId: 1,
      trigger: 'globalFilter',
      query: {
        sorting: [],
        columnFilters: [],
        globalFilter: 'acme',
        pagination: { pageIndex: 1, pageSize: 10 },
      },
    })
    expect(pagination.value).toEqual({ pageIndex: 1, pageSize: 10 })
    expect(table.pagination.value).toEqual({ pageIndex: 1, pageSize: 10 })
    expect(table.pageCount.value).toBe(1)
  })

  it('server column filter on server page 4 coalesces the reset into the filter request', async () => {
    const { table, data, rowCount, onStateChange, onPaginationChange } =
      controlledServerTable({ manualPagination: true, pageIndex: 4 })

    table.setColumnFilter('status', 'paid')
    await nextTick()
    data.value = invoices(8)
    rowCount.value = 8
    await nextTick()

    expect(onPaginationChange).toHaveBeenCalledTimes(1)
    expect(
      onStateChange.mock.calls.map(([payload]) => [
        payload.trigger,
        payload.query.pagination.pageIndex,
        payload.query.columnFilters,
      ]),
    ).toEqual([['columnFilters', 1, [{ id: 'status', value: 'paid' }]]])
  })

  it('server filter with local pagination resets a later local page to page 1', async () => {
    const { table, data, pagination, onStateChange, onPaginationChange } =
      controlledServerTable({ manualPagination: false, pageIndex: 3 })
    expect(table.pagination.value.pageIndex).toBe(3)

    table.setGlobalFilter('customer 1')
    await nextTick()
    data.value = invoices(12)
    await nextTick()

    expect(pagination.value.pageIndex).toBe(1)
    expect(onPaginationChange).toHaveBeenCalledTimes(1)
    expect(onStateChange).toHaveBeenCalledTimes(1)
    expect(onStateChange.mock.calls[0]?.[0]).toMatchObject({
      trigger: 'globalFilter',
      query: { pagination: { pageIndex: 1, pageSize: 10 } },
    })
    // Server rows are already filtered: local pagination slices them as-is.
    expect(ids(table.getRowModel())).toHaveLength(10)
    expect(table.pageCount.value).toBe(2)
  })

  it('emits one stateChange per committed filter value (debouncing is consumer-owned)', () => {
    const { table, onStateChange } = controlledServerTable({
      manualPagination: true,
      pageIndex: 1,
    })
    for (const value of ['a', 'ac', 'acm', 'acm', 'acme']) {
      table.setGlobalFilter(value)
    }
    expect(
      onStateChange.mock.calls.map(([payload]) => payload.query.globalFilter),
    ).toEqual(['a', 'ac', 'acm', 'acme'])
  })

  it('page-local column filter on server page 4 keeps the page and emits nothing', async () => {
    const onStateChange = vi.fn()
    const onPaginationChange = vi.fn()
    const table = setup({
      data: sample,
      columns,
      getRowId,
      manualPagination: true,
      rowCount: 40,
      defaultPagination: { pageIndex: 4, pageSize: 4 },
      onStateChange,
      onPaginationChange,
    })
    table.setColumnFilter('status', 'paid')
    await nextTick()
    expect(ids(table.getRowModel())).toEqual(['inv-1', 'inv-3'])
    expect(table.pagination.value.pageIndex).toBe(4)
    table.setColumnFilter('status', 'refunded')
    await nextTick()
    expect(table.getRowModel()).toHaveLength(0)
    expect(table.pagination.value.pageIndex).toBe(4)
    expect(onStateChange).not.toHaveBeenCalled()
    expect(onPaginationChange).not.toHaveBeenCalled()
  })

  it('full-local column filter keeps the page, clamps on shrink, and does not jump back when cleared', async () => {
    const onStateChange = vi.fn()
    const onPaginationChange = vi.fn()
    const table = setup({
      data: invoices(100),
      columns,
      getRowId,
      defaultPagination: { pageIndex: 9, pageSize: 10 },
      onStateChange,
      onPaginationChange,
    })

    // 12 matches ("Customer 1", "10".."19", "100") → 2 pages, so page 9 clamps.
    table.setColumnFilter('customer', 'customer 1')
    await nextTick()
    expect(table.pagination.value.pageIndex).toBe(2)
    expect(onPaginationChange).toHaveBeenLastCalledWith({
      pageIndex: 2,
      pageSize: 10,
    })

    // Widening the result never restores the pre-filter page.
    table.setColumnFilter('customer', '')
    await nextTick()
    expect(table.pagination.value.pageIndex).toBe(2)
    expect(onPaginationChange).toHaveBeenCalledTimes(1)
    expect(onStateChange).not.toHaveBeenCalled()
  })

  it('server filter + local pagination: selection on several pages survives a filter cycle', async () => {
    const onSelectedRowIdsChange = vi.fn()
    const all = invoices(30)
    const data = shallowRef(all)
    const table = setup({
      data,
      columns,
      getRowId,
      manualFiltering: true,
      enableRowSelection: true,
      defaultPagination: { pageIndex: 1, pageSize: 10 },
      onSelectedRowIdsChange,
    })
    table.toggleRowSelected('inv-2')
    table.setPageIndex(3)
    table.toggleRowSelected('inv-25')

    // Server answers with a subset that excludes both selected rows.
    table.setGlobalFilter('customer 1')
    data.value = all.filter((row) => row.customer?.startsWith('Customer 1'))
    await nextTick()
    expect(table.pagination.value.pageIndex).toBe(1)
    expect(table.headerSelectionState.value).toEqual({
      allSelected: false,
      someSelected: false,
    })

    // An empty server response must not prune either.
    table.setGlobalFilter('nothing')
    data.value = []
    await nextTick()

    table.setGlobalFilter('')
    data.value = all.map((row) => ({ ...row }))
    await nextTick()

    expect(table.selectedRowIds.value).toEqual(['inv-2', 'inv-25'])
    expect(table.isRowSelected('inv-25')).toBe(true)
    expect(table.headerSelectionState.value.someSelected).toBe(true)
    expect(onSelectedRowIdsChange).toHaveBeenCalledTimes(2)
  })
})
