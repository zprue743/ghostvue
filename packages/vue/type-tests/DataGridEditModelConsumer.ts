import {
  useDataGridEditModel,
  type DataGridColumnDef,
  type DataGridEditRequest,
} from '../src/data-grid-edit-model'
import type { DataTableRowId } from '../src'

import { markUsed } from './mark-used'

/*
 * Compile-time contract for the private DataGrid edit model
 * (docs/components/data-grid-spec.md §Types). Each `@ts-expect-error` fails
 * vue-tsc as an unused directive if the error it guards against stops being
 * reported.
 */

interface Task {
  id: string
  name: string
  estimate: number
}

const columns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: (row, rowId) => {
      const id: DataTableRowId = rowId
      markUsed(id)
      return row.estimate >= 0
    },
    toDraftText: (value, row) => `${row.name}: ${String(value)}`,
  },
  // @ts-expect-error accessorKey must name a field of the row type
  { id: 'owner', header: 'Owner', accessorKey: 'owner' },
  // @ts-expect-error header is required plain text
  { id: 'notes' },
]

const model = useDataGridEditModel<Task>({
  data: [] as readonly Task[],
  columns,
  getRowId: (row) => row.id,
  onEditRequest: (request) => {
    // The proposal shape: typed row ID, column ID, unknown previous value,
    // and the exact draft text.
    const rowId: DataTableRowId = request.rowId
    const columnId: string = request.columnId
    const previous: unknown = request.previousValue
    const text: string = request.draftText
    markUsed(rowId, columnId, previous, text)

    // @ts-expect-error previousValue is unknown until the application narrows it
    const estimate: number = request.previousValue
    markUsed(estimate)

    // @ts-expect-error proposals are read-only
    request.draftText = 'changed'
  },
})

const request: DataGridEditRequest | null = model.submitEdit()
markUsed(request)

// @ts-expect-error the active cell is read-only outside the model
model.activeCell.value = null

// @ts-expect-error cell keys need a column ID
model.openEditor({ rowId: 'build' })

// @ts-expect-error row IDs are strings or numbers only
model.setActiveCell({ rowId: true, columnId: 'estimate' })

useDataGridEditModel<Task>({
  data: [],
  columns,
  // @ts-expect-error getRowId must return a string or number
  getRowId: (row) => ({ id: row.id }),
})

// @ts-expect-error getRowId is required: there is no index fallback
useDataGridEditModel<Task>({ data: [], columns })
