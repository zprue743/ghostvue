import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref, shallowRef, type EffectScope } from 'vue'

import type {
  DataTableColumnDef,
  DataTableColumnFilter,
  DataTableColumnSort,
  DataTablePaginationState,
  DataTableRowId,
  DataTableSelection,
} from './ghost-data-table'
import { useGhostDataTable } from './use-ghost-data-table'

/*
 * What a range is (DataTable spec "Shift range selection"): where it starts,
 * which rows it covers, and that it writes the selection once.
 */

interface Invoice {
  id: DataTableRowId
  amount: number
}

const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'id', accessorKey: 'id' },
  { id: 'amount', accessorKey: 'amount' },
]

/** Ids 1 to `count`; amounts put them in the order 1, 3, 5, …, 2, 4, 6, …. */
function invoices(count: number, offset = 0): Invoice[] {
  return Array.from({ length: count }, (_, index) => ({
    id: offset + index + 1,
    amount: index % 2 === 0 ? index : count + index,
  }))
}

let scope: EffectScope | undefined
afterEach(() => {
  scope?.stop()
})

interface Options {
  data?: Invoice[]
  pageSize?: number
  server?: boolean
  /** Returns what the parent stores; omit for an uncontrolled table. */
  accept?: (next: DataTableRowId[]) => DataTableRowId[]
  query?: boolean
}

function setup(options: Options = {}) {
  const data = shallowRef(options.data ?? invoices(8))
  const sorting = ref<DataTableColumnSort[]>([])
  const columnFilters = ref<DataTableColumnFilter[]>([])
  const pagination = ref<DataTablePaginationState>({
    pageIndex: 1,
    pageSize: options.pageSize ?? 100,
  })
  const selected = ref<DataTableRowId[]>([])
  const onSelectedRowIdsChange = vi.fn((next: DataTableRowId[]) => {
    if (options.accept) selected.value = options.accept(next)
  })
  const onSelectionChange = vi.fn<(next: DataTableSelection) => void>()
  scope = effectScope()
  const table = scope.run(() =>
    useGhostDataTable<Invoice>({
      data,
      columns,
      getRowId: (row) => row.id,
      enableRowSelection: true,
      sorting,
      columnFilters,
      pagination,
      ...(options.accept ? { selectedRowIds: selected } : {}),
      manualPagination: options.server ?? false,
      manualFiltering: options.server ?? false,
      rowCount: 40,
      enableQuerySelection: options.query ?? false,
      onSelectedRowIdsChange,
      onSelectionChange,
    }),
  )
  if (!table) throw new Error('Expected a table')
  const range = (id: DataTableRowId, value?: boolean) => {
    table.toggleRowSelected(id, value, { range: true })
  }
  return {
    table,
    data,
    sorting,
    columnFilters,
    pagination,
    selected,
    onSelectedRowIdsChange,
    onSelectionChange,
    range,
    ids: () => [...table.selectedRowIds.value],
  }
}

describe('range selection', () => {
  it.each([
    ['uncontrolled', undefined],
    ['controlled', (next: DataTableRowId[]) => next],
  ])('selects both ends and everything between, once (%s)', (_name, accept) => {
    const t = setup(accept ? { accept } : {})
    t.table.toggleRowSelected(8)
    t.table.toggleRowSelected(2)
    t.onSelectedRowIdsChange.mockClear()
    t.range(5)
    expect(t.onSelectedRowIdsChange).toHaveBeenCalledOnce()
    expect(t.ids()).toEqual([8, 2, 3, 4, 5])
    // The end of a range starts the next one, in either direction.
    t.range(1, false)
    expect(t.ids()).toEqual([8])
    expect(t.onSelectedRowIdsChange).toHaveBeenCalledTimes(2)
  })

  it('changes one row without the option, without a start, and for an unknown row', () => {
    const t = setup()
    t.range(3)
    expect(t.ids()).toEqual([3])
    t.table.toggleRowSelected(6)
    expect(t.ids()).toEqual([3, 6])
    t.range(99)
    expect(t.ids()).toEqual([3, 6, 99])
  })

  it('emits nothing for a range that changes nothing, and keeps its start', () => {
    const t = setup()
    t.table.toggleRowSelected(2)
    t.range(4)
    t.onSelectedRowIdsChange.mockClear()
    t.range(3, true)
    t.table.toggleRowSelected(2, true)
    expect(t.onSelectedRowIdsChange).not.toHaveBeenCalled()
    t.range(5)
    expect(t.ids()).toEqual([2, 3, 4, 5])
  })

  it('follows the displayed order after a sort', () => {
    const t = setup()
    t.table.toggleRowSelected(1)
    t.sorting.value = [{ id: 'amount', desc: false }]
    t.range(5)
    expect(t.ids()).toEqual([1, 3, 5])
  })

  it('drops the start when its row is filtered out, paged away or removed', async () => {
    const filtered = setup()
    filtered.table.toggleRowSelected(2)
    filtered.columnFilters.value = [{ id: 'id', value: 7 }]
    filtered.range(7)
    expect(filtered.ids()).toEqual([2, 7])

    // Coming back does not revive the start.
    const paged = setup({ pageSize: 4 })
    paged.table.toggleRowSelected(1)
    paged.pagination.value = { pageIndex: 2, pageSize: 4 }
    await nextTick()
    paged.pagination.value = { pageIndex: 1, pageSize: 4 }
    await nextTick()
    paged.range(3)
    expect(paged.ids()).toEqual([1, 3])

    const removed = setup()
    removed.table.toggleRowSelected(2)
    removed.data.value = removed.data.value.filter(({ id }) => id !== 2)
    await nextTick()
    removed.range(5)
    expect(removed.ids()).toEqual([5])

    const server = setup({ server: true, data: invoices(4) })
    server.table.toggleRowSelected(2)
    server.data.value = invoices(4, 4)
    server.range(7)
    expect(server.ids()).toEqual([2, 7])
  })

  it('drops the start when anything else changes its row', () => {
    const t = setup({ accept: (next) => next })
    t.table.toggleRowSelected(2)
    t.selected.value = []
    t.selected.value = [2]
    t.range(5)
    expect(t.ids()).toEqual([2, 5])

    const all = setup()
    all.table.toggleRowSelected(2)
    all.table.toggleRowSelected(2)
    all.table.toggleAllRowsSelected(true)
    all.range(4)
    expect(all.ids()).toEqual([1, 2, 3, 5, 6, 7, 8])
  })

  it('drops the start when anything but a row toggle empties the selection', () => {
    const t = setup()
    t.table.toggleRowSelected(7)
    t.table.toggleRowSelected(2)
    // The start is a row that is not selected, so clearing does not change it.
    t.table.toggleRowSelected(2)
    t.table.resetRowSelection()
    t.range(5)
    expect(t.ids()).toEqual([5])

    // Emptied by the app after it had filled the selection itself.
    const app = setup({ accept: (next) => next })
    app.table.toggleRowSelected(2)
    app.table.toggleRowSelected(2)
    app.selected.value = [8]
    app.selected.value = []
    app.range(5)
    expect(app.ids()).toEqual([5])
  })

  it('drops the start when an empty selection is cleared', () => {
    const t = setup()
    t.table.toggleRowSelected(2)
    t.table.toggleRowSelected(2)
    t.table.resetRowSelection()
    t.range(5)
    expect(t.ids()).toEqual([5])
  })

  it('keeps the start when a row toggle empties the selection', () => {
    for (const t of [setup(), setup({ accept: (next) => next })]) {
      t.table.toggleRowSelected(2)
      t.table.toggleRowSelected(2)
      t.range(4)
      expect(t.ids()).toEqual([2, 3, 4])
    }
  })

  it('leaves rows the parent filters out unselected, and starts at no refused row', () => {
    const t = setup({ accept: (next) => next.filter((id) => id !== 3) })
    t.table.toggleRowSelected(2)
    t.range(5)
    expect(t.ids()).toEqual([2, 4, 5])
    t.table.toggleRowSelected(3)
    t.range(7)
    expect(t.ids()).toEqual([2, 4, 5, 7])
  })

  it('does nothing while selection is off or the table is disabled', () => {
    scope = effectScope()
    const table = scope.run(() =>
      useGhostDataTable<Invoice>({
        data: invoices(4),
        columns,
        getRowId: (row) => row.id,
        enableRowSelection: true,
        disabled: true,
      }),
    )
    table?.toggleRowSelected(1, true, { range: true })
    expect(table?.selectedRowIds.value).toEqual([])
  })

  it('writes `excludedIds` once with a query selection and skips unsendable ids', async () => {
    const data = invoices(6)
    const t = setup({ server: true, query: true, data })
    t.table.toggleAllRowsSelected(true)
    t.table.selectAllMatching()
    expect(t.table.selection.value.mode).toBe('query')
    const [first, second, , fourth] = data
    if (!first || !second || !fourth) throw new Error('Expected rows')
    t.data.value = [first, second, { id: NaN, amount: 0 }, fourth]
    await nextTick()

    t.table.toggleRowSelected(1)
    t.onSelectionChange.mockClear()
    t.range(4, false)
    expect(t.onSelectionChange).toHaveBeenCalledOnce()
    expect(t.table.selection.value).toMatchObject({ excludedIds: [1, 2, 4] })
    t.range(2, true)
    expect(t.table.selection.value).toMatchObject({ excludedIds: [1] })
  })
})
