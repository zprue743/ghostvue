import {
  useGhostDataGrid,
  useGhostDataGridRanges,
  useGhostDataGridRowWindow,
  type DataGridCellError,
  type DataGridCellKey,
  type DataGridColumnAlign,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type DataGridFooterCellContext,
  type DataGridHeaderCellContext,
  type DataGridRange,
  type DataTableColumnDef,
  type DataTableRow,
  type DataTableRowId,
  type UseGhostDataGridRangesReturn,
  type UseGhostDataGridReturn,
  type UseGhostDataGridRowWindowOptions,
  type UseGhostDataGridRowWindowReturn,
} from '../src'

import { markUsed } from './mark-used'

/*
 * Compile-time contract for the public GhostDataGrid types
 * (docs/components/data-grid-spec.md, "Types (exact contracts)"). Each
 * `@ts-expect-error` fails vue-tsc as an unused directive if the error it
 * guards against stops being reported.
 */

interface Task {
  id: string
  name: string
  estimate: number
  done: boolean
}

const columns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    // `editable` and `toDraftText` callbacks receive the row type.
    editable: (task, rowId) => {
      const id: DataTableRowId = rowId
      markUsed(id)
      return !task.done
    },
    toDraftText: (value, task) => `${String(value)} (${task.name})`,
    editorLabel: ({ row, rowHeaderText }) =>
      `Estimate, ${rowHeaderText ?? row.name}`,
    editorInputMode: 'numeric',
    cell: ({ getValue, editable, error }) => {
      // @ts-expect-error getValue() is unknown until the application narrows it
      const days: number = getValue()
      markUsed(days, editable, error)
      return `${String(getValue())} days`
    },
  },
  // @ts-expect-error accessorKey must name a field of the row type
  { id: 'owner', header: 'Owner', accessorKey: 'owner' },
  // @ts-expect-error editorInputMode is text, numeric, or decimal
  { id: 'notes', header: 'Notes', editorInputMode: 'email' },
]

// `align` is optional, takes the logical edges, and accepts a computed
// `undefined` under `exactOptionalPropertyTypes`.
const numeric = columns.length > 1
const align: DataGridColumnAlign | undefined = numeric ? 'end' : undefined
const aligned: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', align: 'start' },
  { id: 'estimate', header: 'Estimate', align: 'end' },
  { id: 'computed', header: 'Computed', align },
  { id: 'none', header: 'None', align: undefined },
  // @ts-expect-error align is logical: start or end, not right
  { id: 'right', header: 'Right', align: 'right' },
  // @ts-expect-error center is not supported
  { id: 'center', header: 'Center', align: 'center' },
]
markUsed(aligned)

// A `controls` column renders the app's own controls. The cell context hands
// each one its `tabindex`.
const withControls: DataGridColumnDef<Task>[] = [
  {
    id: 'actions',
    header: 'Actions',
    controls: true,
    cell: ({ controlTabindex }) => {
      const tabindex: 0 | -1 = controlTabindex
      // @ts-expect-error controlTabindex is a number, not a string
      const text: string = controlTabindex
      markUsed(tabindex, text)
      return null
    },
  },
  // @ts-expect-error controls is a flag for the whole column, not per row
  { id: 'status', header: 'Status', controls: (task: Task) => task.done },
]
markUsed(withControls)

// A `headerCell` renders the app's own controls in the header.
const withHeaderControls: DataGridColumnDef<Task>[] = [
  {
    id: 'estimate',
    header: 'Estimate',
    sort: 'asc',
    headerCell: (context) => {
      const typed: DataGridHeaderCellContext<Task> = context
      const tabindex: 0 | -1 = typed.controlTabindex
      const label: string = typed.label
      const column: DataGridColumnDef<Task> = typed.column
      // @ts-expect-error a header has no row
      markUsed(typed.row)
      markUsed(tabindex, label, column)
      return null
    },
  },
  { id: 'task', header: 'Task', sort: numeric ? 'desc' : undefined },
  { id: 'done', header: 'Done', sort: 'none' },
  // @ts-expect-error sort is asc, desc or none, not the ARIA value
  { id: 'aria', header: 'Aria', sort: 'ascending' },
]
markUsed(withHeaderControls)

// A `footerCell` gets every row, and works in a data table too.
const addUp = ({ rows }: { rows: readonly DataTableRow<Task>[] }) =>
  rows.reduce((sum, { row }) => sum + row.estimate, 0)
const withTotal: DataGridColumnDef<Task>[] = [
  {
    id: 'estimate',
    header: 'Estimate',
    footerCell: (context) => {
      const typed: DataGridFooterCellContext<Task> = context
      const column: DataGridColumnDef<Task> = typed.column
      // @ts-expect-error a total has no row of its own
      markUsed(typed.rowId)
      markUsed(column)
      return addUp(typed)
    },
  },
]
const tableColumn: DataTableColumnDef<Task> = {
  id: 'estimate',
  header: 'Estimate',
  footerCell: addUp,
}
markUsed(withTotal, tableColumn)

// @ts-expect-error cellErrors entries require a message
const missingMessage: DataGridCellError = {
  rowId: 'build',
  columnId: 'estimate',
}
markUsed(missingMessage)

// `draftText` is optional, accepts an explicit `undefined` under
// `exactOptionalPropertyTypes`, and reads back as `string | undefined`.
const withDraftText: DataGridCellError = {
  rowId: 'build',
  columnId: 'estimate',
  message: 'Not saved.',
  draftText: '12',
}
const withoutDraftText: DataGridCellError = {
  rowId: 'build',
  columnId: 'estimate',
  message: 'Not saved.',
}
const explicitUndefined: DataGridCellError = {
  rowId: 'build',
  columnId: 'estimate',
  message: 'Not saved.',
  draftText: undefined,
}
const readDraftText: string | undefined = withDraftText.draftText
// @ts-expect-error draftText may be absent, so it is not always a string
const requiredDraftText: string = withoutDraftText.draftText
const wrongDraftText: DataGridCellError = {
  rowId: 'build',
  columnId: 'estimate',
  message: 'Not saved.',
  // @ts-expect-error draftText is text, not the parsed value
  draftText: 12,
}
markUsed(explicitUndefined, readDraftText, requiredDraftText, wrongDraftText)

const grid: UseGhostDataGridReturn<Task> = useGhostDataGrid<Task>({
  data: [] as readonly Task[],
  columns,
  getRowId: (task) => task.id,
  cellErrors: [{ rowId: 'build', columnId: 'estimate', message: 'Not saved.' }],
  editOnType: () => numeric,
  onEditRequest: (request) => {
    const rowId: DataTableRowId = request.rowId
    const columnId: string = request.columnId
    const previous: unknown = request.previousValue
    const text: string = request.draftText
    markUsed(rowId, columnId, previous, text)
    // @ts-expect-error proposals are read-only
    request.draftText = ''
  },
})

// A paste or a cut is one request, whose edits have the shape of `editRequest`.
const ranges: UseGhostDataGridRangesReturn = useGhostDataGridRanges({
  onEditRequest: (request) => {
    const source: 'paste' | 'cut' = request.source
    const edits: readonly DataGridEditRequest[] = request.edits
    markUsed(source, edits)
    // @ts-expect-error proposals are read-only
    request.edits = []
  },
  onReject: (message) => {
    const text: string = message
    markUsed(text)
  },
  messages: () => ({
    copied: (cells) => `${String(cells)} cells`,
    pasteTooLarge: 'Too large',
  }),
})
const range: DataGridRange | null = ranges.range.value
useGhostDataGrid<Task>({ data: [], columns, getRowId: ({ id }) => id, ranges })
// Also without any option, to only select and copy.
useGhostDataGridRanges()
useGhostDataGridRanges({
  messages: {
    // @ts-expect-error this text does not depend on anything
    pasteTooLarge: () => 'Too large',
  },
})
markUsed(range, ranges.getText(), ranges.pasteText('1'))
// @ts-expect-error only the composable changes the range
ranges.range.value = null

const rowWindowOptions: UseGhostDataGridRowWindowOptions = {
  rowHeight: () => 40,
  rowHeightMode: 'measured',
  overscan: 10,
  initialRowCount: 30,
}
const rowWindow: UseGhostDataGridRowWindowReturn =
  useGhostDataGridRowWindow(rowWindowOptions)
const shown: boolean = rowWindow.scrollToRow('build', { align: 'center' })
markUsed(shown, rowWindow.scrollToRow(1))
// @ts-expect-error a row window needs the height of a row
useGhostDataGridRowWindow({})
// @ts-expect-error `auto` is no place in the viewport
rowWindow.scrollToRow('build', { align: 'auto' })
// @ts-expect-error custom markup mounts every row
useGhostDataGrid<Task>({ data: [], columns, getRowId: String, rowWindow })

const key: DataGridCellKey = { rowId: 'build', columnId: 'estimate' }
const moved: boolean = grid.focusCell(key)
const controlTabindex: 0 | -1 = grid.getControlTabindex(key)
const headerProps: Record<string, unknown> = grid.getHeaderCellProps('estimate')
const footerProps: Record<string, unknown> = grid.getFooterCellProps('estimate')
markUsed(footerProps)
const headerTabindex: 0 | -1 = grid.getHeaderControlTabindex('estimate')
markUsed(moved, controlTabindex, headerProps, headerTabindex)

// @ts-expect-error focusCell needs a column ID
grid.focusCell({ rowId: 'build' })

// @ts-expect-error the active cell is read-only state
grid.activeCell.value = null

// @ts-expect-error getRowId is required: there is no index fallback
useGhostDataGrid<Task>({ data: [], columns })
