import { getDataTableCellValue, mapDataTableRows } from '@ghostvue/core/table'
import {
  computed,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'

import type {
  DataGridCellError,
  DataGridCellKey,
  DataGridColumnDef,
  DataGridEditRequest,
} from './ghost-data-grid'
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
 * focus when the active cell changes. `useGhostDataGrid` is the public layer
 * over it; this module itself is not exported from `@ghostvue/vue`.
 */

/*
 * The model reads only the value, identity, and editing fields of
 * `DataGridColumnDef` (`accessorKey`, `accessorFn`, `controls`,
 * `editable`, `toDraftText`); render fields belong to `useGhostDataGrid`.
 */
export type {
  DataGridCellError,
  DataGridCellKey,
  DataGridColumnDef,
  DataGridEditRequest,
}

/** A cell, or a column's header (row `null`) or total (row `false`). */
export interface DataGridPlace {
  rowId: DataTableRowId | null | false
  columnId: string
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
  /** Unique row IDs in display order. */
  rowIds: ComputedRef<readonly DataTableRowId[]>
  /** Unique column IDs in reading order. */
  columnIds: ComputedRef<readonly string[]>
  /** Remembered active cell (the `Tab` target); `null` only for the empty grid. */
  activeCell: Readonly<Ref<DataGridCellKey | null>>
  /** The header or total that is active in place of `activeCell`, or `null`. */
  activeEdge: Readonly<Ref<DataGridPlace | null>>
  /** Cell whose editor is open, or `null` in navigation mode. */
  editingCell: Readonly<Ref<DataGridCellKey | null>>
  /** Current editor text; `''` in navigation mode. */
  draftText: Readonly<Ref<string>>
  /** `false` for a header or total. */
  hasCell: (cell: DataGridPlace) => boolean
  /** Accessor value of an existing cell; `undefined` for a missing cell. */
  getValue: (cell: DataGridCellKey) => unknown
  /** `false` for a missing cell and for a header or total. */
  isEditable: (cell: DataGridPlace) => boolean
  /** Message of the first matching `cellErrors` entry for an existing cell. */
  getCellError: (cell: DataGridCellKey) => string | undefined
  /**
   * Makes an existing cell, header or total active. Discards an open draft
   * without emitting, like focus leaving the editor (E5). Returns `false` for a
   * missing one. A header or total leaves `activeCell` as it is.
   */
  setActiveCell: (cell: DataGridPlace) => boolean
  /** Makes no header or total active. */
  leaveEdge: () => void
  /**
   * Opens the editor on `cell` (default: the active cell) and makes it active.
   * The draft starts from the `draftText` of the cell's first `cellErrors`
   * entry when that is a string, read once at opening; otherwise from the
   * cell's current value through `toDraftText` (E6). The grid itself never
   * remembers a rejected draft. Returns `false` for a missing or read-only
   * cell.
   */
  openEditor: (cell?: DataGridCellKey) => boolean
  /** Replaces the draft while editing; ignored in navigation mode. */
  setDraftText: (text: string) => void
  /**
   * Closes the editor, then emits one request when the draft differs from the
   * stored value's text, `toDraftText(previousValue, row)` (E3, E4). In a
   * session opened from an entry's `draftText`, a draft that differs from
   * that opening text counts as changed too, so an untouched reopened draft
   * proposes again and retyping the stored value proposes once. Returns the
   * request, or `null` when nothing was emitted (unchanged draft or
   * navigation mode).
   */
  submitEdit: () => DataGridEditRequest | null
  /** Closes the editor without emitting (`Escape`, focus loss). */
  cancelEdit: () => void
  /**
   * The request that submitting `text` in the cell's editor would make, or
   * `null` when nothing changes. Emits nothing and leaves an open draft alone.
   */
  getRequest: (
    cell: DataGridCellKey,
    text: string,
  ) => DataGridEditRequest | null
  /** The text of a cell's current value, as its editor shows it. */
  getText: (cell: DataGridCellKey) => string
}

interface EditSession {
  cell: DataGridCellKey
  previousValue: unknown
  /** `toDraftText(previousValue, row)` at opening: the E4 and E7 baseline. */
  baselineText: string
  /**
   * The entry's `draftText` the session opened from, or `undefined` when it
   * opened from the current value. A draft that differs from it is changed
   * as well (Rejected draft text amendment, refining E4).
   */
  openingText: string | undefined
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
export function defaultToDraftText(value: unknown): string {
  return isMissing(value) ? '' : String(value)
}

export function sameIds<TId>(a: readonly TId[], b: readonly TId[]): boolean {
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
    const map = new Map<DataGridPlace['rowId'], DataTableRow<TData>>()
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
  const rowIds = computed(() =>
    [...rowsById.value.values()].map((entry) => entry.rowId),
  )
  const columnIds = computed(() => [...columnsById.value.keys()])

  const firstCell = (): DataGridCellKey | null => {
    const rowId = rowIds.value[0]
    const columnId = columnIds.value[0]
    return rowId === undefined || columnId === undefined
      ? null
      : { rowId, columnId }
  }

  const activeCell = shallowRef<DataGridCellKey | null>(firstCell())
  const activeEdge = shallowRef<DataGridPlace | null>(null)
  const session = shallowRef<EditSession | null>(null)
  const draftText = shallowRef('')
  const editingCell = computed(() => session.value?.cell ?? null)

  const resolve = (cell: DataGridPlace) => {
    const entry = rowsById.value.get(cell.rowId)
    const column = columnsById.value.get(cell.columnId)
    return entry && column ? { entry, column } : null
  }

  const hasCell = (cell: DataGridPlace) => resolve(cell) !== null

  const getValue = (cell: DataGridCellKey): unknown => {
    const resolved = resolve(cell)
    return resolved
      ? getDataTableCellValue(
          resolved.column,
          resolved.entry.row,
          resolved.entry.rowIndex,
        )
      : undefined
  }

  const isEditable = (cell: DataGridPlace): boolean => {
    const resolved = resolve(cell)
    if (!resolved) return false
    const { controls, editable } = resolved.column
    if (controls) return false
    return typeof editable === 'function'
      ? editable(resolved.entry.row, resolved.entry.rowId)
      : editable === true
  }

  const getText = (cell: DataGridCellKey): string => {
    const value = getValue(cell)
    const resolved = resolve(cell)
    return resolved?.column.toDraftText
      ? resolved.column.toDraftText(value, resolved.entry.row)
      : defaultToDraftText(value)
  }

  /* The first matching entry wins, for the message and for `draftText`. */
  const findCellError = (
    cell: DataGridCellKey,
  ): DataGridCellError | undefined => {
    const error = toValue(options.cellErrors)?.find((entry) =>
      sameCell(cell, entry),
    )
    // Entries for cells that no longer exist are ignored (spec: Async behavior).
    return error && hasCell(cell) ? error : undefined
  }

  const getCellError = (cell: DataGridCellKey): string | undefined =>
    findCellError(cell)?.message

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
      text: getText(current.cell),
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
      const edge = activeEdge.value
      if (edge) {
        const columnId = recoverId(
          edge.columnId,
          knownColumnIds,
          nextColumnIds,
          new Set(nextColumnIds),
        )
        activeEdge.value =
          columnId === null || (edge.rowId === false && !nextRowIds.length)
            ? null
            : { ...edge, columnId }
      }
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

  const leaveEdge = () => {
    activeEdge.value = null
  }

  const setActiveCell = ({ rowId, columnId }: DataGridPlace): boolean => {
    reconcile()
    const isEdge = rowId === null || rowId === false
    if (
      !(isEdge ? columnsById.value.has(columnId) : hasCell({ rowId, columnId }))
    )
      return false
    if (session.value) closeEditor()
    if (isEdge) {
      activeEdge.value = { rowId, columnId }
    } else {
      leaveEdge()
      // A copy, so a caller that reuses its key object cannot move the cell.
      activeCell.value = { rowId, columnId }
    }
    return true
  }

  /** What an editor of this cell would open with now. */
  function readSession({ rowId, columnId }: DataGridCellKey): EditSession {
    const cell = { rowId, columnId }
    const previousValue = getValue(cell)
    /*
     * Read once (spec: Rejected draft text amendment, Reopen rule): later
     * changes to the entry never touch the open draft. The text is used as
     * given, and `''` counts as present. The baseline still comes from the
     * stored value, so invalidation and "changed" keep measuring it.
     */
    const stored = findCellError(cell)?.draftText
    return {
      cell,
      previousValue,
      baselineText: getText(cell),
      openingText: typeof stored === 'string' ? stored : undefined,
    }
  }

  /** The request for `text`, or `null` when it changes nothing (E4). */
  function toRequest(
    { cell, previousValue, baselineText, openingText }: EditSession,
    text: string,
  ): DataGridEditRequest | null {
    return text === baselineText &&
      (openingText === undefined || text === openingText)
      ? null
      : Object.freeze({ ...cell, previousValue, draftText: text })
  }

  const openEditor = (cell?: DataGridCellKey): boolean => {
    reconcile()
    const target = cell ?? activeCell.value
    if (!target || !isEditable(target)) return false
    // Reopening the cell already being edited keeps its draft.
    if (session.value && sameCell(session.value.cell, target)) return true
    const opened = readSession(target)
    leaveEdge()
    activeCell.value = opened.cell
    session.value = opened
    draftText.value = opened.openingText ?? opened.baselineText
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
    const request = toRequest(current, text)
    if (request) options.onEditRequest?.(request)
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
    rowIds,
    columnIds,
    // Read-only views: only the model's methods change this state.
    activeCell: computed(() => activeCell.value),
    activeEdge: computed(() => activeEdge.value),
    editingCell,
    draftText: computed(() => draftText.value),
    hasCell,
    getValue,
    isEditable,
    getCellError,
    setActiveCell,
    leaveEdge,
    openEditor,
    setDraftText,
    submitEdit,
    cancelEdit,
    getRequest: (cell, text) => toRequest(readSession(cell), text),
    getText,
  }
}
