import {
  computed,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'

import { getCellValue, mapDataTableRows } from './data-table-processing'
import type {
  DataTableGetRowId,
  DataTableRow,
  DataTableRowId,
} from './ghost-data-table'

/*
 * Private keyed row and edit model for the approved GhostDataGrid
 * specification (docs/components/data-grid-spec.md, "State model" and
 * "Consumer data"). It owns cell identity, the remembered active cell, and the
 * single editor draft. It has no DOM, focus, or keyboard knowledge: the
 * renderer translates keys and focus events into these calls and moves real
 * focus when the active cell changes. Nothing here is exported from
 * `@ghostvue/vue` until the public grid ships; the type names match the spec
 * so the public layer can re-export them without renaming.
 */

/** One data cell, identified by stable IDs, never by DOM position or index. */
export interface DataGridCellKey {
  rowId: DataTableRowId
  columnId: string
}

/**
 * The fields of the spec's `DataGridColumnDef` that the model reads. Render
 * fields (`cell`, `editorLabel`, `editorInputMode`) belong to the renderer and
 * are added with it. The model reads columns by reference and never mutates
 * them.
 */
export interface DataGridColumnDef<TData> {
  /** Stable column ID; the column half of every cell key. Unique per grid. */
  id: string
  /** Plain column header text. */
  header: string
  accessorKey?: keyof TData & string
  accessorFn?: (row: TData, index: number) => unknown
  /** Renders this column's body cells as `rowheader`. @default false */
  rowHeader?: boolean
  /** Whether a body cell opens the editor. Evaluated per row. @default false */
  editable?: boolean | ((row: TData, rowId: DataTableRowId) => boolean)
  /**
   * Text the editor opens with. Also the baseline for "changed" (E4) and for
   * external-change invalidation (E7). Must be pure and deterministic.
   * @default value == null ? '' : String(value)
   */
  toDraftText?: (value: unknown, row: TData) => string
  /** Opaque consumer metadata; the model never reads it. */
  meta?: Record<string, unknown>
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
  message: string
}

export interface DataGridEditModelOptions<TData> {
  /** Consumer-owned rows in display order. Read by reference; never mutated. */
  data: MaybeRefOrGetter<readonly TData[]>
  /** Consumer-owned columns in reading order. Never mutated. */
  columns: MaybeRefOrGetter<readonly DataGridColumnDef<TData>[]>
  /** Required; there is no index fallback. */
  getRowId: DataTableGetRowId<TData>
  /** @default [] */
  cellErrors?: MaybeRefOrGetter<readonly DataGridCellError[] | undefined>
  /** Called once per changed submission. The return value is ignored. */
  onEditRequest?: (request: DataGridEditRequest) => void
}

/**
 * State follows a `data` or `columns` change before the next render (a `pre`
 * flush) or at the next method call, whichever comes first; it is never
 * reconciled against a half-applied in-place array mutation.
 */
export interface DataGridEditModel<TData> {
  /** Rows in `data` order, wrapped by reference with ID and source index. */
  rows: ComputedRef<readonly DataTableRow<TData>[]>
  columns: ComputedRef<readonly DataGridColumnDef<TData>[]>
  /** Remembered active cell (the `Tab` target); `null` only for the empty grid. */
  activeCell: Readonly<Ref<DataGridCellKey | null>>
  /** Cell whose editor is open, or `null` in navigation mode. */
  editingCell: Readonly<Ref<DataGridCellKey | null>>
  /** Current editor text; `''` in navigation mode. */
  draftText: Readonly<Ref<string>>
  hasCell: (cell: DataGridCellKey) => boolean
  /** Accessor value of an existing cell; `undefined` for a missing cell. */
  getValue: (cell: DataGridCellKey) => unknown
  /** `false` for a missing cell. */
  isEditable: (cell: DataGridCellKey) => boolean
  /** Message of the first matching `cellErrors` entry for an existing cell. */
  getCellError: (cell: DataGridCellKey) => string | undefined
  /**
   * Makes an existing cell active. Discards an open draft without emitting,
   * like focus leaving the editor (E5). Returns `false` for a missing cell.
   */
  setActiveCell: (cell: DataGridCellKey) => boolean
  /**
   * Opens the editor on `cell` (default: the active cell) and makes it active.
   * The draft starts from the cell's current value, never from an earlier
   * rejected draft (E6). Returns `false` for a missing or read-only cell.
   */
  openEditor: (cell?: DataGridCellKey) => boolean
  /** Replaces the draft while editing; ignored in navigation mode. */
  setDraftText: (text: string) => void
  /**
   * Closes the editor, then emits one request when the draft differs from the
   * opening text (E3, E4). Returns the request, or `null` when nothing was
   * emitted (unchanged draft or navigation mode).
   */
  submitEdit: () => DataGridEditRequest | null
  /** Closes the editor without emitting (`Escape`, focus loss). */
  cancelEdit: () => void
}

interface EditSession {
  cell: DataGridCellKey
  previousValue: unknown
  /** `toDraftText(previousValue, row)` at opening: the E4 and E7 baseline. */
  baselineText: string
}

/** Snapshot of the edited cell that invalidation compares against. */
interface EditedCellState {
  exists: boolean
  editable: boolean
  text: string
}

function isMissing(value: unknown): boolean {
  return value === null || value === undefined
}

/*
 * The spec default `value == null ? '' : String(value)`. `isMissing` is a
 * plain boolean rather than a type guard so `value` stays `unknown`: every
 * other value, objects included, is stringified as the spec states, and a
 * column that holds objects supplies its own `toDraftText`.
 */
function defaultToDraftText(value: unknown): string {
  return isMissing(value) ? '' : String(value)
}

function sameIds<TId>(a: readonly TId[], b: readonly TId[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index])
}

function sameCell(a: DataGridCellKey | null, b: DataGridCellKey): boolean {
  return a !== null && a.rowId === b.rowId && a.columnId === b.columnId
}

/*
 * One axis of the spec's recovery order: keep a surviving ID, else the next
 * surviving ID after it in the pre-update order, else the previous one, else
 * the first new ID. `null` means the axis is empty after the update.
 */
function recoverId<TId extends DataTableRowId>(
  activeId: TId,
  previousIds: readonly TId[],
  nextIds: readonly TId[],
  nextIdSet: ReadonlySet<TId>,
): TId | null {
  if (nextIdSet.has(activeId)) return activeId
  const index = previousIds.indexOf(activeId)
  if (index !== -1) {
    const survives = (id: TId) => nextIdSet.has(id)
    const next = previousIds.slice(index + 1).find(survives)
    if (next !== undefined) return next
    const previous = previousIds.slice(0, index).reverse().find(survives)
    if (previous !== undefined) return previous
  }
  return nextIds[0] ?? null
}

export function useDataGridEditModel<TData>(
  options: DataGridEditModelOptions<TData>,
): DataGridEditModel<TData> {
  const rows = computed(() =>
    mapDataTableRows(toValue(options.data), options.getRowId),
  )
  const columns = computed(() => toValue(options.columns))

  /*
   * Lookups keep the first occurrence of a duplicate ID ("first occurrence
   * wins for identity"). `Map` compares with SameValueZero, so the row IDs
   * `1` and `'1'` stay distinct, as they do in DataTable selection.
   */
  const rowsById = computed(() => {
    const map = new Map<DataTableRowId, DataTableRow<TData>>()
    for (const entry of rows.value) {
      if (!map.has(entry.rowId)) map.set(entry.rowId, entry)
    }
    return map
  })
  const columnsById = computed(() => {
    const map = new Map<string, DataGridColumnDef<TData>>()
    for (const column of columns.value) {
      if (!map.has(column.id)) map.set(column.id, column)
    }
    return map
  })
  const rowIds = computed(() => [...rowsById.value.keys()])
  const columnIds = computed(() => [...columnsById.value.keys()])

  const firstCell = (): DataGridCellKey | null => {
    const rowId = rowIds.value[0]
    const columnId = columnIds.value[0]
    return rowId === undefined || columnId === undefined
      ? null
      : { rowId, columnId }
  }

  const activeCell = shallowRef<DataGridCellKey | null>(firstCell())
  const session = shallowRef<EditSession | null>(null)
  const draftText = shallowRef('')
  const editingCell = computed(() => session.value?.cell ?? null)

  const resolve = (cell: DataGridCellKey) => {
    const entry = rowsById.value.get(cell.rowId)
    const column = columnsById.value.get(cell.columnId)
    return entry && column ? { entry, column } : null
  }

  const hasCell = (cell: DataGridCellKey) => resolve(cell) !== null

  const getValue = (cell: DataGridCellKey): unknown => {
    const resolved = resolve(cell)
    return resolved
      ? getCellValue(
          resolved.column,
          resolved.entry.row,
          resolved.entry.rowIndex,
        )
      : undefined
  }

  const isEditable = (cell: DataGridCellKey): boolean => {
    const resolved = resolve(cell)
    if (!resolved) return false
    const { editable } = resolved.column
    return typeof editable === 'function'
      ? editable(resolved.entry.row, resolved.entry.rowId)
      : editable === true
  }

  const toDraftTextFor = (cell: DataGridCellKey, value: unknown): string => {
    const resolved = resolve(cell)
    if (!resolved) return defaultToDraftText(value)
    const { toDraftText } = resolved.column
    return toDraftText
      ? toDraftText(value, resolved.entry.row)
      : defaultToDraftText(value)
  }

  const getCellError = (cell: DataGridCellKey): string | undefined => {
    // Entries for cells that no longer exist are ignored (spec: Async behavior).
    if (!hasCell(cell)) return undefined
    const errors = toValue(options.cellErrors) ?? []
    return errors.find((error) => sameCell(cell, error))?.message
  }

  const closeEditor = () => {
    session.value = null
    draftText.value = ''
  }

  /*
   * Pre-update orders for recovery. Kept here rather than taken from a
   * watcher's old value so `reconcile()` is idempotent and can run on demand.
   */
  let knownRowIds = rowIds.value
  let knownColumnIds = columnIds.value

  /** What draft invalidation compares against; `null` in navigation mode. */
  function readEditedCell(): EditedCellState | null {
    const current = session.value
    if (!current) return null
    if (!hasCell(current.cell)) {
      return { exists: false, editable: false, text: '' }
    }
    return {
      exists: true,
      editable: isEditable(current.cell),
      text: toDraftTextFor(current.cell, getValue(current.cell)),
    }
  }

  function reconcile(): void {
    const nextRowIds = rowIds.value
    const nextColumnIds = columnIds.value
    if (
      !sameIds(knownRowIds, nextRowIds) ||
      !sameIds(knownColumnIds, nextColumnIds)
    ) {
      recoverActiveCell(knownRowIds, knownColumnIds, nextRowIds, nextColumnIds)
      knownRowIds = nextRowIds
      knownColumnIds = nextColumnIds
    }
    /*
     * Draft invalidation (spec: Draft invalidation). Comparing draft text
     * rather than raw values keeps a draft open across a fresh row object
     * that carries the same value, while a changed source value or a cell
     * that became read-only discards it without emitting. Insertion and
     * reorder keep every surviving key, so they never reach this branch.
     */
    const current = session.value
    const state = readEditedCell()
    if (
      current &&
      state &&
      (!state.exists || !state.editable || state.text !== current.baselineText)
    ) {
      closeEditor()
    }
  }

  function recoverActiveCell(
    previousRowIds: readonly DataTableRowId[],
    previousColumnIds: readonly string[],
    nextRowIds: readonly DataTableRowId[],
    nextColumnIds: readonly string[],
  ): void {
    const active = activeCell.value
    if (!active) {
      // Empty to populated: the first body cell becomes the entry target.
      activeCell.value = firstCell()
      return
    }
    const rowId = recoverId(
      active.rowId,
      previousRowIds,
      nextRowIds,
      new Set(nextRowIds),
    )
    const columnId = recoverId(
      active.columnId,
      previousColumnIds,
      nextColumnIds,
      new Set(nextColumnIds),
    )
    const next =
      rowId === null || columnId === null ? null : { rowId, columnId }
    // Apply the final pair once; never an intermediate cell.
    if (next === null || !sameCell(active, next)) {
      // The edited cell is always the active cell, so moving the active cell
      // means the edited row or column was removed: discard silently.
      if (session.value) closeEditor()
      activeCell.value = next
    }
  }

  const setActiveCell = (cell: DataGridCellKey): boolean => {
    reconcile()
    if (!hasCell(cell)) return false
    if (session.value) closeEditor()
    // Store a copy so a caller that reuses its key object cannot move the cell.
    activeCell.value = { rowId: cell.rowId, columnId: cell.columnId }
    return true
  }

  const openEditor = (cell?: DataGridCellKey): boolean => {
    reconcile()
    const target = cell ?? activeCell.value
    if (!target || !isEditable(target)) return false
    // Reopening the cell already being edited keeps its draft.
    if (session.value && sameCell(session.value.cell, target)) return true
    const key = { rowId: target.rowId, columnId: target.columnId }
    const previousValue = getValue(key)
    const baselineText = toDraftTextFor(key, previousValue)
    activeCell.value = key
    session.value = { cell: key, previousValue, baselineText }
    draftText.value = baselineText
    return true
  }

  const setDraftText = (text: string) => {
    reconcile()
    if (session.value) draftText.value = text
  }

  const submitEdit = (): DataGridEditRequest | null => {
    reconcile()
    const current = session.value
    if (!current) return null
    const text = draftText.value
    // Close first (E3) so a handler that replaces or reorders `data`
    // synchronously runs against navigation mode, not an open draft.
    closeEditor()
    if (text === current.baselineText) return null
    const request: DataGridEditRequest = Object.freeze({
      rowId: current.cell.rowId,
      columnId: current.cell.columnId,
      previousValue: current.previousValue,
      draftText: text,
    })
    options.onEditRequest?.(request)
    return request
  }

  const cancelEdit = () => {
    if (session.value) closeEditor()
  }

  /*
   * The model reconciles against a *completed* update. Vue reports each
   * index write of an in-place `reverse()` or `sort()` on a reactive array,
   * so a synchronous watcher would see transient states such as
   * `[test, build, test]` and treat a row that is only moving as removed.
   * Instead the `pre` watcher below batches each tick's changes, and every
   * method that reads or changes the editor calls `reconcile()` first, so a
   * submit in the same tick as a removal still never emits a stale draft.
   */
  watch(() => [rowIds.value, columnIds.value, readEditedCell()], reconcile, {
    flush: 'pre',
  })

  return {
    rows,
    columns,
    // Read-only views: only the model's methods change this state.
    activeCell: computed(() => activeCell.value),
    editingCell,
    draftText: computed(() => draftText.value),
    hasCell,
    getValue,
    isEditable,
    getCellError,
    setActiveCell,
    openEditor,
    setDraftText,
    submitEdit,
    cancelEdit,
  }
}
