import { ref } from 'vue'

import {
  useGhostDataTable,
  useGhostDataTableServerRequest,
  type DataTableCellContext,
  type DataTableColumnDef,
  type DataTableRowId,
  type DataTableSelection,
  type DataTableSelectionAnnouncementContext,
  type DataTableSelectionCountKind,
  type DataTableSortAnnouncementEntry,
  type DataTableSortButtonOptions,
  type DataTableSortDescriptionContext,
  type DataTableStateChangePayload,
  type UseGhostDataTableReturn,
  type UseGhostDataTableServerRequestReturn,
} from '../src'

import { markUsed } from './mark-used'

interface Invoice {
  id: string
  customer: string
  amount: number
}

const data = ref<Invoice[]>([
  { id: 'inv-1', customer: 'ACME Corp', amount: 1200 },
])

const columns: DataTableColumnDef<Invoice>[] = [
  { id: 'customer', header: 'Customer', accessorKey: 'customer' },
  {
    id: 'amount',
    accessorFn: (row) => row.amount,
    cell: ({ row, getValue }) =>
      `${row.amount.toFixed(2)} ${String(getValue())}`,
  },
]

const badColumn: DataTableColumnDef<Invoice> = {
  id: 'missing',
  // @ts-expect-error accessorKey must name a key of the row type
  accessorKey: 'total',
}

const table: UseGhostDataTableReturn<Invoice> = useGhostDataTable({
  data,
  columns,
  getRowId: (row) => row.id,
  onStateChange: (payload: DataTableStateChangePayload) => {
    const id: number = payload.requestId
    markUsed(id)
  },
})

const firstRow: Invoice | undefined = table.getRowModel()[0]?.row
const firstId: DataTableRowId | undefined = table.getRowModel()[0]?.rowId

// Generic cell contexts keep `getValue(): unknown` (spec getValue typing policy).
declare const context: DataTableCellContext<Invoice>
// @ts-expect-error getValue is unknown in generic contexts
const typedValue: number = context.getValue()

// @ts-expect-error getRowId is required in every build
useGhostDataTable({ data, columns })

// @ts-expect-error rowCount is required when manualPagination is true
useGhostDataTable({
  data,
  columns,
  getRowId: (row) => row.id,
  manualPagination: true,
})

const manualFlag = ref(true)
// @ts-expect-error rowCount is required when manualPagination may be true
useGhostDataTable({
  data,
  columns,
  getRowId: (row) => row.id,
  manualPagination: manualFlag,
})

useGhostDataTable({
  data,
  columns,
  getRowId: (row) => row.id,
  manualPagination: manualFlag,
  rowCount: 250,
})

// Server request guard pairs with table-minted ids only (spec Async behavior).
const serverRequest: UseGhostDataTableServerRequestReturn =
  useGhostDataTableServerRequest()
useGhostDataTable({
  data,
  columns,
  getRowId: (row) => row.id,
  manualPagination: true,
  manualFiltering: true,
  rowCount: 250,
  onStateChange: ({ requestId }) => {
    serverRequest.begin(requestId)
    const current: boolean = serverRequest.isLatest(requestId)
    markUsed(current)
  },
})
// @ts-expect-error requestId is the numeric id from stateChange, not a string
serverRequest.begin('request-1')

// Multi-column sort (spec "Multi-column sort specification").
const multiSort = useGhostDataTable({
  data,
  columns,
  getRowId: (row) => row.id,
  enableMultiSort: true,
  maxMultiSortColCount: 2,
})
multiSort.toggleSorting('amount', true)
multiSort.toggleSorting('amount')
multiSort.clearSorting()
const rank: number = multiSort.getSortIndex('amount')
const multiEnabled: boolean = multiSort.enableMultiSort.value
// @ts-expect-error the multi flag is a boolean, not an event
multiSort.toggleSorting('amount', new MouseEvent('click'))
useGhostDataTable({
  data,
  columns,
  getRowId: (row) => row.id,
  // @ts-expect-error maxMultiSortColCount is a number
  maxMultiSortColCount: '2',
})

const sortButtonOptions: DataTableSortButtonOptions = {
  label: 'Amount',
  describedById: 'amount-rank',
}
const describe = (context: DataTableSortDescriptionContext): string =>
  `${context.label} ${context.direction} ${String(context.priority)}/${String(context.total)}`
const announce = (entries: readonly DataTableSortAnnouncementEntry[]): string =>
  entries.map((entry) => `${entry.label} ${entry.direction}`).join(', ')

markUsed(rank)
markUsed(multiEnabled)
markUsed(sortButtonOptions)
markUsed(describe)
markUsed(announce)
markUsed(badColumn)
markUsed(typedValue)
markUsed(firstRow)
markUsed(firstId)

// Query-wide server selection (spec "Query-wide server selection amendment").
const selectionModel = ref<DataTableSelection>({ mode: 'ids', ids: [] })
const queryTable = useGhostDataTable({
  data,
  columns,
  getRowId: (row) => row.id,
  enableRowSelection: true,
  manualPagination: true,
  manualFiltering: true,
  rowCount: 2300,
  rowCountExact: false,
  enableQuerySelection: true,
  selection: selectionModel,
  onSelectionChange: (next: DataTableSelection) => {
    selectionModel.value = next
  },
})
queryTable.selectAllMatching()
queryTable.selectAllMatching({ queryKey: 'audit-1' })
// @ts-expect-error queryKey is an opaque string
queryTable.selectAllMatching({ queryKey: 1 })
const canOptIn: boolean = queryTable.canSelectAllMatching.value
const countKind: DataTableSelectionCountKind =
  queryTable.selectedCountKind.value
const selectedTotal: number = queryTable.selectedCount.value
const liveText: string = queryTable.selectionAnnouncement.value

const current = queryTable.selection.value
// @ts-expect-error excludedIds exists only on a narrowed query selection
markUsed(current.excludedIds)
// @ts-expect-error ids exists only on a narrowed id selection
markUsed(current.ids)
if (current.mode === 'query') {
  const excluded: readonly DataTableRowId[] = current.excludedIds
  const matchCount: number = current.matchCount
  const exact: boolean = current.matchCountExact
  const key: string | undefined = current.queryKey
  const filters: readonly { id: string; value: unknown }[] =
    current.query.columnFilters
  // @ts-expect-error the stored selection is read-only
  current.excludedIds[0] = 'inv-2'
  markUsed([excluded, matchCount, exact, key, filters])
} else {
  const ids: readonly DataTableRowId[] = current.ids
  markUsed(ids)
}

useGhostDataTable({
  data,
  columns,
  getRowId: (row) => row.id,
  // @ts-expect-error a selection needs a mode discriminant
  defaultSelection: { ids: [] },
})

const selectionLabel = (context: DataTableSelectionAnnouncementContext) =>
  `${context.reason} ${String(context.count)} ${context.countKind}`

markUsed(canOptIn)
markUsed(countKind)
markUsed(selectedTotal)
markUsed(liveText)
markUsed(selectionLabel)
