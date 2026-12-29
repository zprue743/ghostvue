import type {
  ComputedRef,
  HTMLAttributes,
  MaybeRefOrGetter,
  Ref,
  VNodeChild,
} from 'vue'

import type {
  DataTableGetRowId,
  DataTableRow,
  DataTableRowId,
} from './ghost-data-table'
import type {
  DataTableRowHeightMode,
  DataTableScrollToRowOptions,
} from './ghost-data-table-viewport'

/*
 * Public GhostDataGrid contracts (docs/components/data-grid-spec.md, "Types
 * (exact contracts)"). Row identity reuses DataTable's `DataTableRowId`,
 * `DataTableGetRowId`, and `DataTableRow` rather than duplicating them, and
 * `accessorKey` / `accessorFn` follow the DataTable column conventions.
 */

/** One data cell, identified by stable IDs, never by DOM position or index. */
export interface DataGridCellKey {
  rowId: DataTableRowId
  columnId: string
}

/**
 * Consumer-owned column definition. The grid reads it and never mutates it.
 * `id`, `accessorKey`, `accessorFn`, `cell`, and `meta` follow the DataTable
 * column conventions; the remaining fields are grid-only.
 */
export interface DataGridColumnDef<TData> {
  /** Stable column ID; the column half of every cell key. Unique per grid. */
  id: string
  /** Plain column header text. Also the default editor label prefix. */
  header: string
  accessorKey?: keyof TData & string
  accessorFn?: (row: TData, index: number) => unknown
  /**
   * Display render hook, invoked as `cell(context)`. Never renders the editor.
   * Set `controls` when it renders buttons, inputs or links.
   */
  cell?: (context: DataGridCellContext<TData>) => VNodeChild
  /**
   * Content of the header cell, such as sort and filter controls, invoked as
   * `headerCell(context)`. It replaces the text of `header`, which stays the
   * header's name. Bind `context.controlTabindex` as `tabindex` on every
   * control. Once one column has a `headerCell`, the arrow keys reach all
   * headers, and `Enter` or `F2` moves focus to the first control.
   */
  headerCell?: (context: DataGridHeaderCellContext<TData>) => VNodeChild
  /**
   * Content of this column's cell in a total row below the last row, invoked as
   * `footerCell(context)`. For display only: no buttons, inputs or links. The row
   * is there while a column has a `footerCell` and `data` has a row, and
   * `ArrowDown` in the last row reaches it. The app adds up and formats the values.
   */
  footerCell?: (context: DataGridFooterCellContext<TData>) => VNodeChild
  /**
   * How the app has sorted `data` by this column, for `aria-sort`. The grid
   * itself never sorts. Set `none` on a column that can be sorted.
   * @default undefined (no `aria-sort`)
   */
  sort?: 'asc' | 'desc' | 'none' | undefined
  /** Renders this column's body cells as `rowheader`. At most one column. @default false */
  rowHeader?: boolean
  /** Whether a body cell opens the editor. Evaluated per row. @default false */
  editable?: boolean | ((row: TData, rowId: DataTableRowId) => boolean)
  /**
   * Text the editor opens with, unless the cell's `cellErrors` entry carries
   * `draftText`. Always the baseline for "changed" (E4) and for
   * external-change invalidation (E7). Must be pure and deterministic.
   * @default value == null ? '' : String(value)
   */
  toDraftText?: (value: unknown, row: TData) => string
  /** Accessible name of the editor. @default `${header}, ${rowHeaderText}` */
  editorLabel?: (context: DataGridEditorLabelContext<TData>) => string
  /** `inputmode` for the editor; affects the touch keyboard only. @default 'text' */
  editorInputMode?: DataGridEditorInputMode
  /**
   * Inline alignment of this column's cells, header and total. Reflected as
   * `data-align` on those cells; the grid itself applies no style, and the
   * data grid recipe turns it into `text-align`. `start` and `end` follow the
   * grid's direction, so `end` is the right edge in LTR and the left edge in
   * RTL. Changes appearance only, never reading order or semantics.
   * @default undefined (no `data-align`; cells keep the inherited alignment)
   */
  align?: DataGridColumnAlign | undefined
  /**
   * The column's cells hold controls that the app renders in `cell`. `Enter`
   * or `F2` moves focus from the cell to its first control and `Escape` moves
   * it back. Bind `context.controlTabindex` as `tabindex` on every control.
   * Such a column has no text editor, and `editable` is ignored.
   * @default false
   */
  controls?: boolean
  /** Opaque consumer metadata; the grid never reads it. */
  meta?: Record<string, unknown>
}

/** Touch keyboard hint for a column's editor. */
export type DataGridEditorInputMode = 'text' | 'numeric' | 'decimal'

/** Inline alignment of a column's header and body cells, in logical terms. */
export type DataGridColumnAlign = 'start' | 'end'

export interface DataGridCellContext<TData> {
  row: TData
  rowId: DataTableRowId
  /** Index of `row` in the `data` array that was passed in. */
  rowIndex: number
  column: DataGridColumnDef<TData>
  /** Runtime value is unknown, as in DataTable. */
  getValue: () => unknown
  /** Result of `column.editable` for this row. */
  editable: boolean
  /** Message of the matching `cellErrors` entry, if any. */
  error: string | undefined
  /** Bind as `tabindex` on every control in a `controls` cell. */
  controlTabindex: 0 | -1
}

export interface DataGridHeaderCellContext<TData> {
  column: DataGridColumnDef<TData>
  /** The column's `header`, which names the header cell. */
  label: string
  /** Bind as `tabindex` on every control in the header. */
  controlTabindex: 0 | -1
}

export interface DataGridFooterCellContext<TData> {
  column: DataGridColumnDef<TData>
  /** Every row in `data`, in its order, also those that are not in the page. */
  rows: readonly DataTableRow<TData>[]
}

export interface DataGridEditorLabelContext<TData> {
  row: TData
  rowId: DataTableRowId
  column: DataGridColumnDef<TData>
  /** Display text of this row's `rowHeader` cell, if the grid has one. */
  rowHeaderText: string | undefined
}

/** The single proposal the grid emits for a changed draft. */
export interface DataGridEditRequest {
  readonly rowId: DataTableRowId
  readonly columnId: string
  /** Accessor value captured when the editor opened; by reference, never cloned. */
  readonly previousValue: unknown
  /** The editor's text at submission, exactly as typed (not trimmed). */
  readonly draftText: string
}

/** App-controlled rejection or validation message shown on one cell. */
export interface DataGridCellError extends DataGridCellKey {
  /** Complete, localized sentence. Shown visibly and announced once. */
  message: string
  /**
   * Text the editor opens with while this entry is present, usually the
   * rejected `DataGridEditRequest.draftText`. Read only when the editor opens,
   * used exactly as given (not trimmed, not passed through `toDraftText`), and
   * never announced. When absent, the editor opens from the current value.
   *
   * Building entries with `{ ...request, message }` copies the request's
   * `draftText` into the entry; list `rowId`, `columnId`, and `message`
   * instead to keep reopening from the current value.
   * @default undefined
   */
  draftText?: string | undefined
}

export interface UseGhostDataGridOptions<TData> {
  /** Consumer-owned rows in display order. Read by reference; never mutated. */
  data: MaybeRefOrGetter<readonly TData[]>
  /** Consumer-owned columns in reading order. Never mutated. */
  columns: MaybeRefOrGetter<readonly DataGridColumnDef<TData>[]>
  /** Required in every build; there is no index fallback. */
  getRowId: DataTableGetRowId<TData>
  /** @default [] */
  cellErrors?: MaybeRefOrGetter<readonly DataGridCellError[] | undefined>
  /**
   * Whether typing on an editable cell opens its editor.
   * See {@link GhostDataGridProps.editOnType}.
   * @default false
   */
  editOnType?: MaybeRefOrGetter<boolean | undefined>
  /** Called when a person confirms a changed cell. Save the value here. */
  onEditRequest?: (request: DataGridEditRequest) => void
  /** See {@link GhostDataGridProps.ranges}. */
  ranges?: MaybeRefOrGetter<UseGhostDataGridRangesReturn | undefined>
}

/** Options of {@link useGhostDataGridRowWindow}. */
export interface UseGhostDataGridRowWindowOptions {
  /**
   * Height of a row in pixels. With `rowHeightMode: 'measured'` it is a guess
   * that counts until the first rows are measured.
   */
  rowHeight: MaybeRefOrGetter<number>
  /**
   * `'fixed'`: every row is exactly `rowHeight` tall, which your CSS has to make
   * true. `'measured'`: for rows that wrap or show an error below the value.
   * @default 'fixed'
   */
  rowHeightMode?: DataTableRowHeightMode | undefined
  /**
   * Rows mounted past each edge of the visible ones. A whole number of at least 1.
   * @default 5
   */
  overscan?: MaybeRefOrGetter<number> | undefined
  /**
   * Rows in the server's HTML, and in the first render in the browser.
   * @default 20
   */
  initialRowCount?: number | undefined
}

export interface UseGhostDataGridRowWindowReturn {
  /**
   * Scrolls the grid to a row, by default the least distance that shows it. Moves
   * no focus. Returns `false` for an unknown row, and until a grid is mounted.
   */
  scrollToRow: (
    rowId: DataTableRowId,
    options?: Pick<DataTableScrollToRowOptions, 'align'>,
  ) => boolean
}

/** A rectangle of selected cells. */
export interface DataGridRange {
  /** The corner where the selection started. */
  readonly anchor: DataGridCellKey
  /** The opposite corner, which is the active cell. */
  readonly active: DataGridCellKey
  /** The rows it covers, in display order. */
  readonly rowIds: readonly DataTableRowId[]
  /** The columns it covers, in reading order. */
  readonly columnIds: readonly string[]
}

/** One proposal for all cells that a paste or a cut changes. */
export interface DataGridRangeEditRequest {
  readonly source: 'paste' | 'cut'
  /**
   * The cells whose text changes, row by row. Each has the shape of the grid's
   * `editRequest`. Accept all of them or none.
   */
  readonly edits: readonly DataGridEditRequest[]
}

/**
 * Built-in texts of {@link useGhostDataGridRanges}, all announcements. The two
 * refusals also go to `onReject`, to be shown.
 */
export interface GhostDataGridRangesMessages {
  /** A range was selected. "3 rows, 2 columns selected" */
  rangeSelected: (rows: number, columns: number) => string
  /** Cells were copied or cut. "6 cells copied" */
  copied: (cells: number) => string
  /** The pasted cells don't fit. "Not pasted: the copied cells need more rows or columns." */
  pasteTooLarge: string
  /** A cell can't be edited. "Not changed: this would change cells that can't be edited." */
  editProtected: string
}

export interface UseGhostDataGridRangesOptions {
  /**
   * Called once for a paste or a cut that changes a cell. Check and save all
   * values together here. Without it, cells can be selected and copied only.
   */
  onEditRequest?: (request: DataGridRangeEditRequest) => void
  /**
   * Called when a paste or a cut changes nothing because it can't change every
   * cell, with the finished sentence that says why. The grid only speaks it, so
   * show it on the page too, but not in a live region, or it is spoken twice.
   */
  onReject?: (message: string) => void
  /** Replaces built-in texts, for example with translations. */
  messages?: MaybeRefOrGetter<Partial<GhostDataGridRangesMessages> | undefined>
}

export interface UseGhostDataGridRangesReturn {
  /** The selected range, or `null` while only the active cell is selected. */
  range: ComputedRef<DataGridRange | null>
  /**
   * Selects the rectangle between two cells and makes `active` the active cell.
   * Focus outside the grid stays where it is. Returns `false` when a corner does
   * not exist. Call it from a control outside the grid: a press on one in a cell
   * or header makes that active, which clears the range.
   */
  selectRange: (anchor: DataGridCellKey, active: DataGridCellKey) => boolean
  /** Leaves only the active cell selected. */
  clearRange: () => void
  /**
   * What copying would put on the clipboard: for a total its text as shown, and
   * nothing while a header is active.
   */
  getText: () => string
  /**
   * Does what pasting this text would do. Returns `false` when it is rejected,
   * which calls `onReject`, or when there is no text or no active cell, which
   * does not. A total can't be changed, so pasting there is rejected.
   */
  pasteText: (text: string) => boolean
}

export interface UseGhostDataGridReturn<TData> {
  /** Rows in display order; same shape as DataTable row models. */
  rows: ComputedRef<readonly DataTableRow<TData>[]>
  columns: ComputedRef<readonly DataGridColumnDef<TData>[]>
  /** Remembered active cell (the `Tab` target); `null` only for the empty grid. */
  activeCell: Readonly<Ref<DataGridCellKey | null>>
  /** Cell whose editor is open, or `null` in navigation mode. */
  editingCell: Readonly<Ref<DataGridCellKey | null>>
  /** Whether a cell can be edited. */
  isEditable: (cell: DataGridCellKey) => boolean
  /** Text for the polite status element rendered beside the grid. */
  statusMessage: Readonly<Ref<string>>
  /** Attribute and listener bags for custom markup. */
  getGridProps: () => Record<string, unknown>
  /** Attributes for a row. */
  getRowProps: (rowId: DataTableRowId) => Record<string, unknown>
  /** Attributes and listeners for a cell. */
  getCellProps: (cell: DataGridCellKey) => Record<string, unknown>
  /** Attributes and listeners for the editor of a cell. */
  getEditorProps: () => Record<string, unknown>
  /**
   * Moves real DOM focus to the cell in navigation mode and makes it the
   * active cell and `Tab` stop. An open editor is discarded without emitting.
   * Never opens the editor. Returns `false` when the cell does not exist.
   */
  focusCell: (cell: DataGridCellKey) => boolean
  /** For custom markup: the value of `controlTabindex` for a cell. */
  getControlTabindex: (cell: DataGridCellKey) => 0 | -1
  /** For custom markup: attributes and listeners for a column's header cell. */
  getHeaderCellProps: (columnId: string) => Record<string, unknown>
  /** For custom markup: the value of `controlTabindex` for a header cell. */
  getHeaderControlTabindex: (columnId: string) => 0 | -1
  /**
   * For custom markup: attributes and listeners for a column's cell in the total
   * row. Render that row, with a cell for every column, while a column has a
   * `footerCell` and there is a row of data.
   */
  getFooterCellProps: (columnId: string) => Record<string, unknown>
}

/** Props for {@link GhostDataGrid}. */
export interface GhostDataGridProps<TData> {
  /** Consumer-owned rows in display order. Never sorted, cloned, or mutated. */
  data: readonly TData[]
  /** Column definitions in reading order. Column IDs must be unique. */
  columns: readonly DataGridColumnDef<TData>[]
  /** Stable row ID, as in DataTable. Row IDs must be unique. */
  getRowId: DataTableGetRowId<TData>
  /**
   * App-controlled messages shown on cells; the grid never adds or clears
   * entries. An entry's optional `draftText` is the text its editor reopens
   * with.
   * @default []
   */
  cellErrors?: readonly DataGridCellError[]
  /**
   * Opens the editor of the active editable cell when the user types. A
   * printable key replaces the text, and `Delete` or `Backspace` starts from
   * empty text. Only `Enter` or `Tab` then proposes the edit. Skip
   * `defaultPrevented` events in single-letter shortcuts of your own.
   * @default false
   */
  editOnType?: boolean
  /**
   * Width in CSS pixels by column id, padding and border included. From the
   * first entry on, the grid has a fixed layout, is as wide as its columns
   * together, and gives a column without an entry 160 pixels. The grid never
   * changes this record.
   */
  columnWidths?: Readonly<Record<string, number>> | undefined
  /**
   * The edge at which a column stays in view, by column id. It does not
   * reorder columns, and it has the same effect on widths as `columnWidths`.
   * While pinned columns would cover more than half of the element that
   * scrolls, none is pinned.
   */
  pinnedColumns?: Readonly<Record<string, 'start' | 'end'>> | undefined
  /**
   * The result of `useGhostDataGridRanges`. People can then select a rectangle
   * of cells with `Shift` or by dragging, and copy, cut and paste it. One result
   * serves one grid.
   * @default undefined (only the active cell is selected)
   */
  ranges?: UseGhostDataGridRangesReturn | undefined
  /**
   * The result of `useGhostDataGridRowWindow`, from the first render on. The grid
   * then scrolls in an element of its own and mounts only the rows near the visible
   * ones, for hundreds of rows or more. Give that element a height with
   * `viewportAttrs`. One result serves one grid.
   * @default undefined (all rows are mounted)
   */
  rowWindow?: UseGhostDataGridRowWindowReturn | undefined
  /**
   * `class` and `style` of the element that scrolls with a `rowWindow`. All other
   * attributes go to the grid.
   */
  viewportAttrs?: Pick<HTMLAttributes, 'class' | 'style'> | undefined
}

/** Events emitted by {@link GhostDataGrid}. */
export interface GhostDataGridEmits {
  /** A changed draft submitted with `Enter`, `Tab`, or `Shift+Tab`; at most once per editor session. */
  editRequest: [request: DataGridEditRequest]
}

/** Slots of {@link GhostDataGrid}. */
export interface GhostDataGridSlots {
  /** Accessible empty-state content shown inside the empty grid. */
  empty?: () => unknown
}

/** Methods available from a template ref to {@link GhostDataGrid}. */
export interface GhostDataGridExposed {
  /**
   * Moves real DOM focus to the cell with these IDs in navigation mode and
   * makes it the `Tab` stop. Discards an open draft without emitting and
   * never opens the editor. Returns `false` when the cell does not exist.
   */
  focusCell: (cell: DataGridCellKey) => boolean
}
