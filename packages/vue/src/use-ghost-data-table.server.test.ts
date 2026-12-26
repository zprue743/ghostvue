import {
  filterDataTableRows,
  mapDataTableRows,
  resolveDataTablePage,
  sortDataTableRows,
  type DataTableQueryState,
} from '@ghostvue/core/table'
import { effectScope } from 'vue'
import { expect, it } from 'vitest'

import type { DataTableColumnDef } from './ghost-data-table'
import { useGhostDataTable } from './use-ghost-data-table'

/*
 * A server that answers `stateChange` with `@ghostvue/core/table` has to show
 * the rows that a local table shows for the same query and column list.
 */

interface Invoice {
  id: string
  customer: string | null
  amount: unknown
  tags: string[]
}

const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'customer', accessorKey: 'customer', sortUndefined: 'first' },
  { id: 'amount', accessorKey: 'amount' },
  {
    id: 'tags',
    accessorFn: (row) => row.tags.join(' '),
    sortFn: (left, right) => left.tags.length - right.tags.length,
    filterFn: (row, _, value) => row.tags.includes(String(value)),
  },
  { id: 'actions', header: 'Actions' },
]

const amounts = [2, 10n, '15', new Date('2026-01-01'), false, NaN, null]
const data: readonly Invoice[] = Array.from({ length: 42 }, (_, index) => ({
  id: `invoice-${String(index)}`,
  customer: index % 5 === 0 ? null : `Customer ${String((index * 17) % 11)}`,
  amount: amounts[index % amounts.length],
  tags: ['late', 'paid', 'new'].slice(index % 4),
}))
const getRowId = (row: Invoice): string => row.id

const queries: Record<string, DataTableQueryState> = {
  'mixed values, descending': {
    sorting: [{ id: 'amount', desc: true }],
    columnFilters: [],
    globalFilter: undefined,
    pagination: { pageIndex: 2, pageSize: 10 },
  },
  'three sorted columns': {
    sorting: [
      { id: 'tags', desc: true },
      { id: 'customer', desc: false },
      { id: 'amount', desc: false },
    ],
    columnFilters: [],
    globalFilter: '',
    pagination: { pageIndex: 1, pageSize: 25 },
  },
  'filters, and a page past the end': {
    sorting: [{ id: 'customer', desc: false }],
    columnFilters: [
      { id: 'tags', value: 'new' },
      { id: 'actions', value: 'ignored' },
    ],
    globalFilter: 'CUSTOMER 1',
    pagination: { pageIndex: 9, pageSize: 2 },
  },
}

it.each(Object.entries(queries))(
  'shows the rows that a server finds: %s',
  (_, query) => {
    const scope = effectScope()
    const table = scope.run(() =>
      useGhostDataTable<Invoice>({
        data,
        columns,
        getRowId,
        enableMultiSort: true,
        defaultSorting: query.sorting,
        defaultColumnFilters: query.columnFilters,
        defaultGlobalFilter: query.globalFilter,
        defaultPagination: query.pagination,
      }),
    )
    if (!table) throw new Error('useGhostDataTable did not run')

    // The query arrives as JSON.
    const received = JSON.parse(JSON.stringify(query)) as DataTableQueryState
    const matching = filterDataTableRows(
      mapDataTableRows(data, getRowId),
      columns,
      received,
    )
    const page = resolveDataTablePage(received.pagination, matching.length)
    const answer = sortDataTableRows(
      matching,
      columns,
      received.sorting,
      new Intl.Collator().compare,
    ).slice(page.start, page.end)

    expect(answer.length).toBeGreaterThan(0)
    expect(table.getRowModel()).toEqual(answer)
    expect(table.pageCount.value).toBe(page.pageCount)
    expect(table.pagination.value).toEqual({
      pageIndex: page.pageIndex,
      pageSize: page.pageSize,
    })
    scope.stop()
  },
)
