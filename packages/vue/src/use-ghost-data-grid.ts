import { getDataTableCellValue } from '@ghostvue/core/table'
import {
  computed,
  nextTick,
  shallowRef,
  toValue,
  watch,
  watchPostEffect,
  type ComputedRef,
} from 'vue'

import { logGhostCode } from './dev-codes'
import {
  CONTROL,
  getDataGridExtension,
  type DataGridMountedRows,
} from './data-grid-extensions'
import {
  defaultToDraftText,
  useDataGridEditModel,
  type DataGridPlace,
} from './data-grid-edit-model'
import {
  countFullyVisibleDataGridRows,
  getDataGridNavigationTarget,
  getDataGridPageStep,
  intersectDataGridRanges,
  type DataGridNavigationKeyEvent,
  type DataGridPosition,
  type DataGridVerticalRange,
} from './data-grid-navigation'
import type {
  DataGridCellContext,
  DataGridCellKey,
  DataGridColumnDef,
  UseGhostDataGridOptions,
  UseGhostDataGridReturn,
  UseGhostDataGridRowWindowReturn,
} from './ghost-data-grid'
import type { DataTableRow, DataTableRowId } from './ghost-data-table'
import { isImeComposing } from './is-ime-composing'
import { resolveTextDirection } from './text-direction'
import { useGhostId } from './use-ghost-id'

/*
 * DOM, focus, and keyboard layer for GhostDataGrid
 * (docs/components/data-grid-spec.md). Identity, recovery, the draft, and
 * invalidation live in the private edit model; this layer translates keys,
 * presses, and focus events into model calls and keeps real DOM focus on the
 * model's target:
 *
 * - navigation mode: the active cell (roving tabindex, one page Tab stop);
 * - edit mode: the editor, which is then the only Tab stop (E8);
 * - entered cell: a control that the app rendered in a `controls` cell, whose
 *   controls are then the only Tab stops;
 * - header row: once a column has a `headerCell`, its header cells work like
 *   cells with controls, and an active one is the Tab stop;
 * - empty grid: the grid element itself.
 *
 * Focus is only ever moved by a user action on the grid, by `focusCell`, or to
 * restore focus that was inside the grid before an update. It is never moved
 * into the grid by an update while focus is elsewhere.
 *
 * With a row window (`GhostDataGrid` only), a row without an element is out of
 * view, not removed: rows are looked up in the data, and the row of the active cell
 * is always mounted.
 */

/** Stands for rows that are not mounted. */
export type DataGridSpace = Extract<
  DataGridMountedRows['rows']['value'][number],
  { type: 'space' }
>

/** What only `GhostDataGrid` passes, because it renders the rows itself. */
export interface DataGridControllerOptions<
  TData,
> extends UseGhostDataGridOptions<TData> {
  rowWindow?: () => UseGhostDataGridRowWindowReturn | undefined
}

/** Rendering helpers shared with `GhostDataGrid`; not part of the public return. */
export interface DataGridController<
  TData,
> extends UseGhostDataGridReturn<TData> {
  /** At least one row and one column: otherwise the grid is the empty grid. */
  hasDataCell: ComputedRef<boolean>
  /** The first `rowHeader` column, if any. */
  rowHeaderColumn: ComputedRef<DataGridColumnDef<TData> | undefined>
  getCellContext: (
    entry: DataTableRow<TData>,
    column: DataGridColumnDef<TData>,
  ) => DataGridCellContext<TData>
  /** Display text used when a column has no `cell` render hook. */
  getCellText: (
    entry: DataTableRow<TData>,
    column: DataGridColumnDef<TData>,
  ) => string
  getCellError: (cell: DataGridCellKey) => string | undefined
  /** SSR-stable ID of a cell's error text element. */
  getCellErrorId: (cell: DataGridCellKey) => string
  isEditingCell: (cell: DataGridCellKey) => boolean
  /** Call after a cell's content rendered: its focused control may be gone. */
  settleControl: () => void
  /** The row window, if the grid got one. */
  mountedRows: DataGridMountedRows | undefined
  /** Whether there is a total row. */
  hasTotal: ComputedRef<boolean>
  /** What the body renders in order: rows, and the space of the others. */
  bodyRows: ComputedRef<readonly (DataTableRow<TData> | DataGridSpace)[]>
  /** Whether the grid moves focus to a cell that it does not scroll to. */
  isScrollKept: () => boolean
}

type ElementRef = (value: unknown) => void

/**
 * The column's styling hooks for its header and body cells. The ID goes out
 * raw, so a selector written against `column.id` matches. An `align` value
 * outside the type (an untyped caller's `'right'`) renders no hook, so
 * `data-align` only ever holds a documented value.
 */
export function getDataGridColumnHooks<TData>(
  column: DataGridColumnDef<TData> | undefined,
): Record<string, string | undefined> {
  const align = column?.align
  return {
    'data-column-id': column?.id,
    'data-align': align === 'start' || align === 'end' ? align : undefined,
  }
}

const sameCell = (a: DataGridPlace | null, b: DataGridPlace | null) =>
  a !== null && b !== null && a.rowId === b.rowId && a.columnId === b.columnId

/* Accepts native elements and component instances (their root element). */
function toElement(value: unknown): HTMLElement | null {
  if (typeof HTMLElement === 'undefined' || !value) return null
  if (value instanceof HTMLElement) return value
  const root = (value as { $el?: unknown }).$el
  return root instanceof HTMLElement ? root : null
}

function hasModifier(event: DataGridNavigationKeyEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey
}

const getControls = (cell: HTMLElement | null) => [
  ...(cell?.querySelectorAll<HTMLElement>(CONTROL) ?? []),
]

/* The cell has a `tabindex` itself, so a press on its own content stops there. */
const isOnControl = (event: Event) =>
  event.target instanceof Element &&
  event.target.closest(CONTROL) !== event.currentTarget

const isDisabled = (control: HTMLElement) => control.matches(':disabled')

const isRadio = (control: HTMLElement): control is HTMLInputElement =>
  control instanceof HTMLInputElement && control.type === 'radio'

/* Radios are a group when they share a form and a name that is not empty. */
const isSameGroup = (a: HTMLInputElement, b: HTMLInputElement) =>
  a.name !== '' && a.name === b.name && a.form === b.form

/* `Tab` reaches one radio of a group, the checked one if there is one. */
const isTabStop = (control: HTMLElement, all: readonly HTMLElement[]) =>
  control.tabIndex >= 0 &&
  !isDisabled(control) &&
  !(
    isRadio(control) &&
    !control.checked &&
    all.some(
      (other) => isRadio(other) && other.checked && isSameGroup(other, control),
    )
  )

/* Keys that start a composition in whichever input has focus once it begins. */
const startsComposition = (event: KeyboardEvent) =>
  event.key === 'Dead' || event.key === 'Process'

/*
 * Whether a key types text: one character, or several when a layout types two
 * at once. The names of all other keys are longer than one character and ASCII.
 * Windows reports AltGraph as Ctrl and Alt together. `Space` scrolls the page.
 */
const isTypingKey = (event: KeyboardEvent) =>
  event.key !== ' ' &&
  (!hasModifier(event) || event.getModifierState('AltGraph')) &&
  (startsComposition(event) || /^.$|\P{ASCII}/u.test(event.key))

const isClearingKey = (event: KeyboardEvent) =>
  (event.key === 'Delete' || event.key === 'Backspace') &&
  !hasModifier(event) &&
  !event.shiftKey

/* An ancestor clips its descendants when its overflow is anything but visible. */
function clipsContent(element: Element): boolean {
  const { overflowY } = getComputedStyle(element)
  return overflowY !== 'visible'
}

function innerVerticalRange(element: Element): DataGridVerticalRange {
  const top = element.getBoundingClientRect().top + element.clientTop
  return { top, bottom: top + element.clientHeight }
}

/** Maps IDs to their first index, as the model resolves duplicates. */
function firstIndexes<TId>(ids: readonly TId[]): Map<TId, number> {
  const map = new Map<TId, number>()
  ids.forEach((id, index) => {
    if (!map.has(id)) map.set(id, index)
  })
  return map
}

export function useDataGridController<TData>(
  options: DataGridControllerOptions<TData>,
): DataGridController<TData> {
  const model = useDataGridEditModel(options)
  const baseId = useGhostId('ghost-data-grid')

  const rowIndexes = computed(() =>
    firstIndexes(model.rows.value.map((entry) => entry.rowId)),
  )
  const columnIndexes = computed(() =>
    firstIndexes(model.columns.value.map((column) => column.id)),
  )
  const hasDataCell = computed(
    () => model.rows.value.length > 0 && model.columns.value.length > 0,
  )
  const rowHeaderColumn = computed(() =>
    model.columns.value.find((column) => column.rowHeader === true),
  )
  /** Whether the header row takes part in the arrow keys. */
  const hasHeaderCells = computed(() =>
    model.columns.value.some((column) => column.headerCell),
  )
  const hasFooterCells = computed(() =>
    model.columns.value.some((column) => column.footerCell),
  )
  const hasTotal = computed(() => hasFooterCells.value && hasDataCell.value)

  // Otherwise the header would take focus back once headers take part again. The
  // same goes for a total. This must not read the rows: each write to a reactive
  // `data` array would map all of them again. The model leaves a total without rows.
  watch(
    [hasHeaderCells, hasFooterCells],
    ([hasHeader, hasFoot]) => {
      const edge = model.activeEdge.value
      if (edge && !(edge.rowId === null ? hasHeader : hasFoot))
        model.leaveEdge()
    },
    { flush: 'sync' },
  )

  /** The Tab stop: the active header or total, or else the active cell. */
  const activePlace = computed<DataGridPlace | null>(
    () => model.activeEdge.value ?? model.activeCell.value,
  )
  /** The column that `ArrowUp` returns to from the empty grid. */
  let lastColumnId = ''
  function setActive(place: DataGridPlace): boolean {
    lastColumnId = place.columnId
    return model.setActiveCell(place)
  }

  /*
   * After `Tab` / `Shift+Tab` from the editor the proposal is already emitted
   * and the model is back in navigation mode, but the editor stays mounted
   * (and the cell out of the Tab order) until the browser's default focus move
   * has left it, so that move starts from the editor and leaves the grid.
   */
  const leavingEditor = shallowRef<DataGridCellKey | null>(null)
  const editingCell = computed(() => {
    const leaving = leavingEditor.value
    return (
      model.editingCell.value ??
      (leaving && model.hasCell(leaving) ? leaving : null)
    )
  })

  /*
   * The cell or header whose controls are the grid's Tab stops: focus is on
   * one of them, or is about to be. `focusedControl` is the last one that had
   * focus, also after the app disabled or removed it.
   */
  const enteredCell = shallowRef<DataGridPlace | null>(null)
  let focusedControl: HTMLElement | null = null
  const isEntered = (cell: DataGridPlace) => sameCell(enteredCell.value, cell)

  const columnOf = (cell: DataGridPlace) =>
    model.columns.value[columnIndexes.value.get(cell.columnId) ?? -1]
  const hasControls = (cell: DataGridPlace) => {
    const column = columnOf(cell)
    return cell.rowId === null
      ? column?.headerCell !== undefined
      : cell.rowId !== false && column?.controls === true
  }

  const statusMessage = shallowRef('')
  function announce(message: string) {
    if (statusMessage.value !== message) {
      statusMessage.value = message
      return
    }
    // Live regions ignore identical text; clear it first.
    statusMessage.value = ''
    void nextTick(() => {
      // Something else may have been said meanwhile.
      statusMessage.value ||= message
    })
  }

  // ---- Element registry -------------------------------------------------

  let gridElement: HTMLElement | null = null
  let editorElement: HTMLInputElement | null = null
  const rowElements = new Map<DataTableRowId, HTMLElement>()
  /** Body cells by row ID, header cells under `null`, totals under `false`. */
  const cellElements = new Map<
    DataGridPlace['rowId'],
    Map<string, HTMLElement>
  >()

  const gridRef: ElementRef = (value) => {
    gridElement = toElement(value)
  }

  function rowRef(rowId: DataTableRowId): ElementRef {
    return (value) => {
      const element = toElement(value)
      const isKnown = rowElements.get(rowId) === element
      if (element) rowElements.set(rowId, element)
      else rowElements.delete(rowId)
      if (!isKnown) mountedRows?.setElement(rowId, element)
    }
  }

  /*
   * Vue calls the newest ref callback with `null` on unmount. A keyed move or
   * a duplicate ID can mount another element for the key first, so only the
   * element this callback registered is removed.
   */
  function cellRef(cell: DataGridPlace): ElementRef {
    let registered: HTMLElement | null = null
    return (value) => {
      const element = toElement(value)
      let byColumn = cellElements.get(cell.rowId)
      if (element) {
        registered = element
        if (!byColumn) {
          byColumn = new Map()
          cellElements.set(cell.rowId, byColumn)
        }
        byColumn.set(cell.columnId, element)
        return
      }
      if (
        byColumn &&
        registered &&
        byColumn.get(cell.columnId) === registered
      ) {
        byColumn.delete(cell.columnId)
        if (byColumn.size === 0) cellElements.delete(cell.rowId)
      }
      registered = null
    }
  }

  const getCellElement = (cell: DataGridPlace) =>
    cellElements.get(cell.rowId)?.get(cell.columnId) ?? null

  const mountedRows = getDataGridExtension(options.rowWindow?.())?.connect({
    ...model,
    hasTotal,
    rowElements,
  })
  const bodyRows = computed(() => {
    const rows = model.rows.value
    return (
      mountedRows?.rows.value.flatMap((item) =>
        item.type === 'space'
          ? item
          : (rows[rowIndexes.value.get(item.key) ?? -1] ?? []),
      ) ?? rows
    )
  })

  const activeDocument = () =>
    typeof document === 'undefined' ? null : document

  // ---- Focus bookkeeping ----------------------------------------------

  /*
   * Set while the grid itself moves focus (Enter / Escape returning to the
   * cell), so the editor's blur is not mistaken for focus leaving it (E5).
   */
  let movingFocus = false
  let isScrollKept = false
  /**
   * The grid scrolls and not the browser, because WebKit does that later, when an
   * app may have sorted the rows. With `follows`, a grid with a row window goes
   * where the cell is by then, and also shows it below a sticky header.
   */
  function moveFocus(
    target: HTMLElement | null,
    follows = false,
    reveals = true,
  ) {
    if (!target) return
    movingFocus = true
    isScrollKept = !reveals
    try {
      target.focus({ preventScroll: true })
    } finally {
      movingFocus = isScrollKept = false
    }
    // jsdom and other non-layout environments lack scrollIntoView.
    if (reveals && 'scrollIntoView' in target) {
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      if (follows) mountedRows?.reveal(activePlace.value)
    }
  }

  const isDropped = (focused: Element | null) =>
    focused === null || focused === focused.ownerDocument.body

  /** The element that should hold focus while focus is inside the grid. */
  function focusTarget(): HTMLElement | null {
    if (editingCell.value && editorElement?.isConnected) return editorElement
    const active = activePlace.value
    if (!active || (active.rowId !== null && !hasDataCell.value))
      return gridElement
    const element = getCellElement(active)
    return isEntered(active) &&
      focusedControl &&
      element?.contains(focusedControl) &&
      !isDisabled(focusedControl)
      ? focusedControl
      : element
  }

  /*
   * Update bookkeeping (spec: Identity and recovery, Draft invalidation).
   * Before Vue patches the DOM, record whether focus is inside the grid and
   * the editor's selection. Moving or removing the focused element can drop
   * focus (and blur the editor) during the patch; that blur is internal, not
   * focus leaving the editor. After the patch, focus that was inside the
   * grid is put back on the model's target: the same cell or editor when it
   * survived, the recovered cell, or the empty grid. Focus that was outside
   * the grid, or that the app moved outside it meanwhile, is never moved.
   */
  let updating = false
  let restoreId = 0
  let focusWasInside = false
  let forceRestore = false
  /** Whether focus that is put back also scrolls to where it goes. */
  let revealsFocus = true
  let savedSelection: {
    start: number | null
    end: number | null
    direction: 'forward' | 'backward' | 'none' | null
  } | null = null

  /** A cell whose row is not mounted gets focus right after the next render. */
  function focusPlace(place: DataGridPlace, scroll: boolean) {
    const element = getCellElement(place)
    if (element) {
      // A pressed cell must stay under the pointer.
      moveFocus(element, scroll, scroll)
      return
    }
    forceRestore = true
    captureFocus()
    // One that already waits runs before the render that this cell needs.
    scheduleRestore()
  }

  /** Only the last one that is scheduled runs. */
  function scheduleRestore() {
    const id = ++restoreId
    // Resolves after this flush, including the DOM patch and post effects.
    void nextTick(() => {
      if (id === restoreId) restoreFocus()
    })
  }

  function captureFocus() {
    const doc = activeDocument()
    if (updating || !doc || !gridElement) return
    const focused = doc.activeElement
    focusWasInside = gridElement.contains(focused)
    savedSelection =
      focused === editorElement && editorElement
        ? {
            start: editorElement.selectionStart,
            end: editorElement.selectionEnd,
            direction: editorElement.selectionDirection,
          }
        : null
    updating = true
    scheduleRestore()
  }

  function restoreFocus() {
    updating = false
    const wasInside = focusWasInside || forceRestore
    const forced = forceRestore
    const selection = savedSelection
    focusWasInside = false
    forceRestore = false
    savedSelection = null
    const doc = activeDocument()
    if (!wasInside || !doc) return
    const target = focusTarget()
    if (target !== focusedControl) enteredCell.value = null
    const focused = doc.activeElement
    if (!target || focused === target) return
    // The app can move focus on in the same update (to an undo button or a
    // dialog, say). Only focus the patch dropped, or left on another part of
    // the grid, is the grid's to restore; `focusCell` asked for it outright.
    if (!forced && !isDropped(focused) && !gridElement?.contains(focused)) {
      // The editor's blur was ignored as part of the patch, so discard here
      // what that focus move would have discarded (E5).
      leavingEditor.value = null
      enteredCell.value = null
      model.cancelEdit()
      return
    }
    moveFocus(target, true, forced || revealsFocus)
    if (target === editorElement && selection) {
      editorElement.setSelectionRange(
        selection.start,
        selection.end,
        selection.direction ?? undefined,
      )
    }
  }

  watch(
    () =>
      [
        activePlace.value,
        model.rows.value,
        model.columns.value,
        editingCell.value,
      ] as const,
    ([active], [previous]) => {
      revealsFocus = mountedRows?.revealsFocus(active, previous) ?? true
      captureFocus()
    },
    { flush: 'pre' },
  )

  // ---- Editing ------------------------------------------------------------

  /*
   * The editor is focused as it mounts, with its whole draft selected (E1), or
   * with the caret after the text that opened it.
   */
  let focusEditorOnMount = false
  let openedByTyping = false
  let initializedSession: DataGridCellKey | null = null
  let initializedElement: HTMLInputElement | null = null

  /*
   * The draft lives in the input, not in rendered state: the bag carries no
   * `value`, so typing re-renders no cell. The input is seeded from the model
   * once per editor session, and again when a new input replaces it in the
   * same session: its cell renders as another element once its column becomes
   * the row header.
   */
  const editorRef: ElementRef = (value) => {
    const element = toElement(value)
    const next = element instanceof HTMLInputElement ? element : null
    if (next !== editorElement) {
      const viewOf = (input: HTMLInputElement | null) =>
        input?.ownerDocument.defaultView
      viewOf(editorElement)?.removeEventListener('keydown', noteEditorTab, true)
      viewOf(next)?.addEventListener('keydown', noteEditorTab, true)
      editorElement = next
    }
    const session = model.editingCell.value
    if (!editorElement || !session) return
    if (initializedSession === session && initializedElement === editorElement)
      return
    initializedSession = session
    initializedElement = editorElement
    editorElement.value = model.draftText.value
    if (focusEditorOnMount) {
      focusEditorOnMount = false
      moveFocus(editorElement, true)
      const end = editorElement.value.length
      editorElement.setSelectionRange(openedByTyping ? end : 0, end)
    }
  }

  /** Opens on the cell's own text, or on `typed` in its place. */
  function openEditor(cell: DataGridCellKey, typed?: string) {
    leavingEditor.value = null
    openedByTyping = typed !== undefined
    focusEditorOnMount = model.openEditor(cell)
    if (typed !== undefined) model.setDraftText(typed)
  }

  function syncDraft() {
    if (editorElement) model.setDraftText(editorElement.value)
  }

  /* Enter: close, return focus to the cell, then propose (E3). */
  function submitToCell() {
    const cell = model.editingCell.value
    if (!cell) return
    syncDraft()
    moveFocus(getCellElement(cell))
    model.submitEdit()
  }

  function cancelToCell() {
    const cell = model.editingCell.value
    if (!cell) return
    moveFocus(getCellElement(cell))
    model.cancelEdit()
  }

  /*
   * A focus trap handles Tab at its edges in the document's capture phase and
   * moves focus before the editor sees the key. Without this the blur would
   * look like any other focus loss and discard the draft (E5). The window's
   * capture phase comes first, so it only notes the key; `onEditorBlur`
   * proposes when that same key is still being dispatched.
   */
  let editorTab: KeyboardEvent | null = null
  function noteEditorTab(event: KeyboardEvent) {
    editorTab =
      isEditorTab(event) && event.composedPath()[0] === editorElement
        ? event
        : null
  }

  const isEditorTab = (event: KeyboardEvent) =>
    event.key === 'Tab' && !hasModifier(event) && !isImeComposing(event)

  /* Tab / Shift+Tab: propose during keydown; the browser moves focus (E8). */
  function submitAndLeave(event: KeyboardEvent) {
    const cell = model.editingCell.value
    if (!cell) return
    syncDraft()
    leavingEditor.value = cell
    model.submitEdit()
    /*
     * A focus trap whose only Tab stop is this editor cancels the key and
     * leaves focus here, in an editor whose edit has ended. Other listeners
     * still have to run, and a microtask can run between them, so look once
     * the key's task is over and return to the cell as `Enter` does.
     */
    setTimeout(() => {
      if (!event.defaultPrevented || leavingEditor.value !== cell) return
      moveFocus(getCellElement(cell))
      leavingEditor.value = null
    }, 0)
  }

  function onEditorKeydown(event: KeyboardEvent) {
    // The input method owns every key of an active composition (G9).
    if (isImeComposing(event)) return
    if (event.key === 'Enter' && !hasModifier(event)) {
      event.preventDefault()
      submitToCell()
    } else if (event.key === 'Escape') {
      // E10: keep an enclosing dialog open.
      event.preventDefault()
      cancelToCell()
    } else if (isEditorTab(event)) {
      submitAndLeave(event)
    }
  }

  function onEditorInput(event: Event) {
    const target = event.target
    if (target instanceof HTMLInputElement) model.setDraftText(target.value)
  }

  function onEditorBlur(event: FocusEvent) {
    if (movingFocus || updating) return
    if (leavingEditor.value) {
      leavingEditor.value = null
      return
    }
    // Window or tab blur: the editor is still the document's focused element.
    const editor = event.target
    if (
      editor instanceof Element &&
      editor.ownerDocument.activeElement === editor
    ) {
      return
    }
    // `eventPhase` is `NONE` again once the key's dispatch is over.
    if (editorTab && editorTab.eventPhase !== Event.NONE) {
      syncDraft()
      model.submitEdit()
      return
    }
    // E5: any other focus move out of the editor discards without emitting.
    model.cancelEdit()
  }

  // ---- Navigation ---------------------------------------------------------

  function readDirection(): 'ltr' | 'rtl' {
    return resolveTextDirection(gridElement)
  }

  /* G2, measured at keypress only: no scroll or resize listeners. */
  function measurePageStep(): number {
    const doc = activeDocument()
    if (!gridElement || !doc) return 1
    const clips: DataGridVerticalRange[] = []
    for (
      let element: Element | null = gridElement;
      element && element !== doc.body && element !== doc.documentElement;
      element = element.parentElement
    ) {
      if (clipsContent(element)) clips.push(innerVerticalRange(element))
    }
    // The body's overflow clips only when the root's is not visible; otherwise
    // CSS propagates it to the viewport, which the last clip already covers.
    if (clipsContent(doc.documentElement) && clipsContent(doc.body)) {
      clips.push(innerVerticalRange(doc.body))
    }
    clips.push({ top: 0, bottom: doc.documentElement.clientHeight })
    // A header and a total can stick over the rows. Their cells tell where, because
    // Firefox gives a row the place that it would have without that.
    const getBox = (part: string) =>
      gridElement?.querySelector(`[data-part=${part}]`)?.getBoundingClientRect()
    clips.push({
      top: getBox('columnheader')?.bottom ?? 0,
      bottom: getBox('footer-cell')?.top ?? Infinity,
    })
    const visible = intersectDataGridRanges(
      { top: -Infinity, bottom: Infinity },
      clips,
    )
    const rows = model.rows.value
    const count = countFullyVisibleDataGridRows(
      rows.length,
      (index) => {
        if (mountedRows) return mountedRows.getRowRange(index)
        const entry = rows[index]
        const element = entry && rowElements.get(entry.rowId)
        if (!element) return { top: Infinity, bottom: Infinity }
        const box = element.getBoundingClientRect()
        return { top: box.top, bottom: box.bottom }
      },
      visible,
    )
    return getDataGridPageStep(count)
  }

  function activate(cell: DataGridPlace, scroll: boolean) {
    setActive(cell)
    leavingEditor.value = null
    focusPlace(cell, scroll)
  }

  /**
   * Where a key leads from a cell, a header (row -1), a total (the row after the
   * last one) or the empty grid.
   */
  function getTarget(
    event: DataGridNavigationKeyEvent,
    row: number,
    column: number,
  ): DataGridPosition | null {
    const paging = event.key === 'PageUp' || event.key === 'PageDown'
    return getDataGridNavigationTarget(
      event,
      { row, column },
      {
        rowCount: model.rows.value.length,
        columnCount: model.columns.value.length,
        firstRow: hasHeaderCells.value ? -1 : 0,
        hasTotal: hasTotal.value,
        direction: readDirection(),
        pageStep: paging && !hasModifier(event) ? measurePageStep() : 1,
      },
    )
  }

  function navigate(
    event: DataGridNavigationKeyEvent & Pick<Event, 'preventDefault'>,
    row: number | undefined,
    column: number | undefined,
  ) {
    if (row === undefined || column === undefined) return
    const target = getTarget(event, row, column)
    if (!target) return
    event.preventDefault()
    const entry = model.rows.value[target.row]
    const columnId = model.columns.value[target.column]?.id
    if (columnId === undefined) return
    if (target.row < 0) activate({ rowId: null, columnId }, true)
    else if (entry) activate({ rowId: entry.rowId, columnId }, true)
    else if (hasTotal.value) activate({ rowId: false, columnId }, true)
    else moveFocus(gridElement)
  }

  /* On the empty grid: up to the header row, if that takes part. */
  function onGridKeydown(event: KeyboardEvent) {
    if (event.target === event.currentTarget && event.key === 'ArrowUp')
      navigate(event, 0, columnIndexes.value.get(lastColumnId) ?? 0)
  }

  // ---- Controls in cells --------------------------------------------------

  /** Whether the `Enter` that entered the cell may still be held down. */
  let enteringKeyHeld = false

  /* The controls become Tab stops first: that tells which one `Tab` reaches. */
  function enterCell(cell: DataGridPlace) {
    focusedControl = null
    enteredCell.value = cell
    void nextTick(() => {
      const element = getCellElement(cell)
      if (activeDocument()?.activeElement === element) {
        const controls = getControls(element)
        for (const control of controls) {
          if (isTabStop(control, controls)) control.focus()
          if (focusedControl) return
        }
      }
      if (!focusedControl) enteredCell.value = null
    })
  }

  /*
   * Runs in the capture phase, because a control may act on the keydown itself
   * and would otherwise do so before the event reaches the cell.
   */
  function onCellKeydownCapture(event: KeyboardEvent) {
    if (!event.repeat) {
      enteringKeyHeld = false
    } else if (enteringKeyHeld && event.key === 'Enter') {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  function onControlKeydown(cell: DataGridPlace, event: KeyboardEvent) {
    const element = event.currentTarget
    if (
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      isImeComposing(event) ||
      !(element instanceof HTMLElement) ||
      // An open popup closes first. Its layer handles the key on the document.
      element.querySelector(
        '[aria-expanded=true]:is([aria-haspopup],[role=combobox])',
      )
    ) {
      return
    }
    // E10: keep an enclosing dialog open.
    event.preventDefault()
    activate(cell, true)
  }

  function onCellFocusin(cell: DataGridPlace, event: FocusEvent) {
    const { target } = event
    if (target === event.currentTarget || !(target instanceof HTMLElement))
      return
    focusedControl = target
    if (isEntered(cell)) return
    setActive(cell)
    enteredCell.value = cell
  }

  function onCellFocusout(event: FocusEvent) {
    const cell = event.currentTarget
    const next = event.relatedTarget
    if (!next) {
      // A press on the page, another window, or a control that went away.
      void nextTick(settleControl)
    } else if (
      next === cell ||
      !(cell instanceof Node && next instanceof Node && cell.contains(next))
    ) {
      enteredCell.value = null
    }
  }

  /*
   * Once focus may have left the entered cell without going anywhere: focus
   * that a disabled or removed control lost goes to the cell. Updates of the
   * grid's own data go through `restoreFocus`.
   */
  function settleControl() {
    if (!enteredCell.value || !focusedControl || updating) return
    const target = focusTarget()
    const focused = activeDocument()?.activeElement ?? null
    if (focused === target) return
    enteredCell.value = null
    if (
      target !== focusedControl &&
      (isDropped(focused) || focused === focusedControl)
    ) {
      // Nobody asked for it, so the reader's place stays.
      moveFocus(target, false, false)
    }
  }

  const canEdit = (cell: DataGridPlace): cell is DataGridCellKey =>
    model.isEditable(cell)

  function onCellKeydown(cell: DataGridPlace, event: KeyboardEvent) {
    // Keys from the editor bubble here; the editor handles its own.
    if (event.target !== event.currentTarget) {
      if (isEntered(cell)) onControlKeydown(cell, event)
      return
    }
    if ((event.key === 'Enter' || event.key === 'F2') && !hasModifier(event)) {
      if (event.shiftKey) return
      if (hasControls(cell)) {
        event.preventDefault()
        enteringKeyHeld = event.key === 'Enter'
        enterCell(cell)
      } else if (canEdit(cell)) {
        event.preventDefault()
        openEditor(cell)
      }
      return
    }
    const clears = isClearingKey(event)
    if (
      (clears || isTypingKey(event)) &&
      toValue(options.editOnType) &&
      canEdit(cell)
    ) {
      // The browser would type into the editor, which has focus by then, but
      // Firefox drops that character. So the grid writes it. A composition is
      // left to the browser and runs in the empty editor.
      const composes = startsComposition(event) || isImeComposing(event)
      if (!composes) event.preventDefault()
      openEditor(cell, clears || composes ? '' : event.key)
      return
    }
    navigate(
      event,
      cell.rowId === null
        ? -1
        : cell.rowId === false
          ? model.rows.value.length
          : rowIndexes.value.get(cell.rowId),
      columnIndexes.value.get(cell.columnId),
    )
  }

  function onCellFocus(cell: DataGridPlace) {
    // Focus arriving by Tab or programmatically keeps the model in step.
    if (!sameCell(activePlace.value, cell)) setActive(cell)
  }

  let pressBeganInEditor = false

  /*
   * G10: a press activates a cell only once it completes as a click. The
   * default mousedown focus is suppressed so a press that is canceled or
   * released outside the cell leaves focus and the active cell unchanged;
   * presses inside the editor keep native caret placement, and presses on a
   * control belong to it.
   */
  function onCellMousedown(cell: DataGridPlace, event: MouseEvent) {
    if (event.button !== 0) return
    const target = event.target
    pressBeganInEditor =
      editorElement !== null &&
      target instanceof Node &&
      editorElement.contains(target)
    if (pressBeganInEditor || (hasControls(cell) && isOnControl(event))) return
    event.preventDefault()
  }

  function onCellClick(cell: DataGridPlace, event: MouseEvent) {
    if (event.button !== 0) return
    // Selecting text by dragging can end on the cell's padding. The browser
    // then sends the click to the cell, but the press never left the editor.
    const selectingText =
      pressBeganInEditor && sameCell(editingCell.value, cell)
    pressBeganInEditor = false
    if (selectingText) return
    const target = event.target
    if (
      editorElement &&
      target instanceof Node &&
      editorElement.contains(target)
    ) {
      return
    }
    if (hasControls(cell) && isOnControl(event)) {
      // Not every browser focuses a pressed button.
      if (!isEntered(cell)) setActive(cell)
      return
    }
    const element = event.currentTarget
    const doc = activeDocument()
    // E2: a press on the already active, focused cell opens its editor.
    if (
      !editingCell.value &&
      sameCell(model.activeCell.value, cell) &&
      doc?.activeElement === element
    ) {
      // `Shift` selects a range, which may end where it already did.
      const selects = event.shiftKey && ranges.value
      if (!selects && canEdit(cell)) openEditor(cell)
      return
    }
    // E5: a press elsewhere discards an open draft; then G10 activation.
    activate(cell, false)
  }

  // ---- Errors and status --------------------------------------------------

  const errorSignature = (
    rowId: DataTableRowId,
    columnId: string,
    message: string,
  ) => `${typeof rowId}:${String(rowId)}\u0000${columnId}\u0000${message}`

  const currentErrorSignatures = () =>
    (toValue(options.cellErrors) ?? [])
      .filter((error) => model.hasCell(error))
      .map((error) => ({
        signature: errorSignature(error.rowId, error.columnId, error.message),
        message: error.message,
      }))

  /*
   * A new `cellErrors` entry is announced once through the polite status
   * element. Entries present at setup, including server-rendered ones, are
   * not announced. Removing an entry forgets it, so the same message added
   * again later is announced again.
   */
  let knownErrors = new Set(
    currentErrorSignatures().map((entry) => entry.signature),
  )
  watch(currentErrorSignatures, (entries) => {
    let latest: string | undefined
    for (const entry of entries) {
      if (!knownErrors.has(entry.signature)) latest = entry.message
    }
    knownErrors = new Set(entries.map((entry) => entry.signature))
    if (latest !== undefined) announce(latest)
  })

  // ---- Development diagnostics --------------------------------------------

  if (process.env.NODE_ENV !== 'production') {
    const warned = new Set<string>()
    const warnOnce = (key: string, report: () => void) => {
      if (warned.has(key)) return
      warned.add(key)
      report()
    }
    watch(
      [model.rows, model.columns],
      ([rows, columns]) => {
        const seenRows = new Set<DataTableRowId>()
        for (const { rowId } of rows) {
          if (seenRows.has(rowId)) {
            warnOnce(`row:${typeof rowId}:${String(rowId)}`, () => {
              logGhostCode('GHOST021', { axis: 'row', id: String(rowId) })
            })
          }
          seenRows.add(rowId)
        }
        const seenColumns = new Set<string>()
        for (const column of columns) {
          if (seenColumns.has(column.id)) {
            warnOnce(`column:${column.id}`, () => {
              logGhostCode('GHOST021', { axis: 'column', id: column.id })
            })
          }
          seenColumns.add(column.id)
        }
        const headers = columns.filter((column) => column.rowHeader === true)
        const [first, other] = headers
        if (first && other) {
          warnOnce(`row-header:${other.id}`, () => {
            logGhostCode('GHOST022', { first: first.id, other: other.id })
          })
        }
        if (!first) {
          for (const column of columns) {
            if (column.editable && !column.editorLabel) {
              warnOnce(`label:${column.id}`, () => {
                logGhostCode('GHOST023', {
                  column: column.id,
                  header: column.header,
                })
              })
            }
          }
        }
      },
      { immediate: true },
    )
    watchPostEffect(() => {
      for (const { id: columnId, controls, editable } of model.columns.value) {
        if (controls && editable) {
          warnOnce(`controls:${columnId}`, () => {
            logGhostCode('GHOST162', { column: columnId })
          })
        }
        const ignoresTabindex = [
          { rowId: null },
          ...(controls ? model.rows.value : []),
        ].some(({ rowId }) => {
          const cell = { rowId, columnId }
          return (
            hasControls(cell) &&
            !isEntered(cell) &&
            getControls(getCellElement(cell)).some(
              (control) => control.tabIndex >= 0 && !isDisabled(control),
            )
          )
        })
        if (ignoresTabindex) {
          warnOnce(`tabindex:${columnId}`, () => {
            logGhostCode('GHOST163', { column: columnId })
          })
        }
      }
    })
  }

  // ---- Ranges ---------------------------------------------------------------

  const ranges = computed(() => getDataGridExtension(toValue(options.ranges)))
  watch(
    ranges,
    (next, _previous, onCleanup) => {
      if (!next) return
      const disconnect = next.connect({
        ...model,
        readPlace: () => [
          activePlace.value,
          editingCell.value,
          enteredCell.value,
        ],
        setActive: (cell) => {
          const isSet = setActive(cell)
          if (isSet) enteredCell.value = null
          return isSet
        },
        activate: (cell) => {
          activate(cell, true)
        },
        getTarget,
        navigate,
        rowElements,
        getCellElement,
        announce,
        statusMessage,
      })
      onCleanup(disconnect)
    },
    { immediate: true, flush: 'sync' },
  )

  // ---- Rendering helpers --------------------------------------------------

  function getCellText(
    entry: DataTableRow<TData>,
    column: DataGridColumnDef<TData>,
  ): string {
    const value = getDataTableCellValue(column, entry.row, entry.rowIndex)
    return column.toDraftText
      ? column.toDraftText(value, entry.row)
      : defaultToDraftText(value)
  }

  const getControlTabindex = (cell: DataGridPlace) => (isEntered(cell) ? 0 : -1)

  const getHeaderControlTabindex = (columnId: string) =>
    getControlTabindex({ rowId: null, columnId })

  function getCellContext(
    entry: DataTableRow<TData>,
    column: DataGridColumnDef<TData>,
  ): DataGridCellContext<TData> {
    const cell = { rowId: entry.rowId, columnId: column.id }
    return {
      row: entry.row,
      rowId: entry.rowId,
      rowIndex: entry.rowIndex,
      column,
      getValue: () => getDataTableCellValue(column, entry.row, entry.rowIndex),
      editable: model.isEditable(cell),
      error: model.getCellError(cell),
      controlTabindex: getControlTabindex(cell),
    }
  }

  /*
   * Positions keep IDs valid for any row ID type and match between server
   * and client rendering of the same data.
   */
  const getCellErrorId = (cell: DataGridCellKey) => {
    const row = String(rowIndexes.value.get(cell.rowId) ?? 'x')
    const column = String(columnIndexes.value.get(cell.columnId) ?? 'x')
    return `${baseId.value}-error-${row}-${column}`
  }

  const isEditingCell = (cell: DataGridPlace) =>
    sameCell(editingCell.value, cell)

  function editorLabel(cell: DataGridCellKey): string {
    const entry = model.rows.value[rowIndexes.value.get(cell.rowId) ?? -1]
    const column = columnOf(cell)
    if (!entry || !column) return ''
    const header = rowHeaderColumn.value
    const rowHeaderText = header ? getCellText(entry, header) : undefined
    if (column.editorLabel) {
      return column.editorLabel({
        row: entry.row,
        rowId: entry.rowId,
        column,
        rowHeaderText,
      })
    }
    return rowHeaderText ? `${column.header}, ${rowHeaderText}` : column.header
  }

  // ---- Attribute bags -----------------------------------------------------

  const getGridProps = (): Record<string, unknown> => ({
    ref: gridRef,
    role: 'grid',
    'data-part': 'grid',
    // The empty grid is the named Tab stop unless a header is active;
    // otherwise the active cell is.
    tabindex: hasDataCell.value ? undefined : activePlace.value ? -1 : 0,
    ...mountedRows?.getGridProps(),
    ...ranges.value?.gridProps,
    ...(!hasDataCell.value &&
      hasHeaderCells.value && {
        onKeydown: onGridKeydown,
        onFocus: model.leaveEdge,
      }),
  })

  const getRowProps = (rowId: DataTableRowId): Record<string, unknown> => ({
    ref: rowRef(rowId),
    role: 'row',
    'data-part': 'row',
    ...mountedRows?.getRowProps(rowId),
  })

  /** What all cells that the arrow keys reach share. */
  function getFocusProps(cell: DataGridPlace, controls: boolean) {
    const isTabStop =
      sameCell(activePlace.value, cell) &&
      !isEntered(cell) &&
      !isEditingCell(cell)
    return {
      ref: cellRef(cell),
      // E8: while editing, the editor is the only Tab stop. In an entered cell
      // the controls are.
      tabindex: isTabStop ? 0 : -1,
      onKeydown: (event: KeyboardEvent) => {
        onCellKeydown(cell, event)
      },
      onFocus: () => {
        onCellFocus(cell)
      },
      onMousedown: (event: MouseEvent) => {
        onCellMousedown(cell, event)
      },
      onClick: (event: MouseEvent) => {
        onCellClick(cell, event)
      },
      ...(controls && {
        onKeydownCapture: onCellKeydownCapture,
        onFocusin: (event: FocusEvent) => {
          onCellFocusin(cell, event)
        },
        onFocusout: onCellFocusout,
      }),
    }
  }

  function getHeaderCellProps(columnId: string): Record<string, unknown> {
    const header = { rowId: null, columnId }
    const column = columnOf(header)
    const controls = hasControls(header)
    const sort = column?.sort
    return {
      role: 'columnheader',
      scope: 'col',
      'aria-sort':
        sort === 'asc' ? 'ascending' : sort === 'desc' ? 'descending' : sort,
      // Its controls would otherwise be part of the name of every cell.
      'aria-label': controls ? column?.header : undefined,
      'data-part': 'columnheader',
      ...getDataGridColumnHooks(column),
      ...(hasHeaderCells.value && getFocusProps(header, controls)),
    }
  }

  function getFooterCellProps(columnId: string): Record<string, unknown> {
    const total = { rowId: false, columnId } as const
    const column = columnOf(total)
    return {
      role:
        column?.footerCell && column === rowHeaderColumn.value
          ? 'rowheader'
          : 'gridcell',
      'aria-readonly': 'true',
      'data-part': 'footer-cell',
      ...getDataGridColumnHooks(column),
      ...getFocusProps(total, false),
    }
  }

  function getCellProps(cell: DataGridCellKey): Record<string, unknown> {
    const column = columnOf(cell)
    const controls = column?.controls === true
    const active = sameCell(model.activeCell.value, cell)
    const editing = isEditingCell(cell)
    const editable = model.isEditable(cell)
    const error = model.getCellError(cell)
    const key = { rowId: cell.rowId, columnId: cell.columnId }
    return {
      role:
        column && column === rowHeaderColumn.value ? 'rowheader' : 'gridcell',
      // The grid cannot tell whether controls change anything.
      'aria-readonly': editable || controls ? undefined : 'true',
      'aria-describedby': error ? getCellErrorId(key) : undefined,
      'data-part': 'cell',
      ...getDataGridColumnHooks(column),
      'data-active': active ? 'true' : undefined,
      'data-editing': editing ? 'true' : undefined,
      'data-readonly': editable ? undefined : 'true',
      'data-invalid': error ? 'true' : undefined,
      // Left out without ranges, or it would remove the app's own attribute.
      ...(ranges.value && { 'aria-selected': ranges.value.isSelected(key) }),
      ...getFocusProps(key, controls),
    }
  }

  function getEditorProps(): Record<string, unknown> {
    const cell = editingCell.value
    const column = cell ? columnOf(cell) : undefined
    const error = cell ? model.getCellError(cell) : undefined
    return {
      ref: editorRef,
      type: 'text',
      autocomplete: 'off',
      enterkeyhint: 'done',
      inputmode: column?.editorInputMode ?? 'text',
      'aria-label': cell ? editorLabel(cell) : undefined,
      'aria-invalid': error ? 'true' : undefined,
      'aria-describedby': error && cell ? getCellErrorId(cell) : undefined,
      'data-part': 'editor',
      onKeydown: onEditorKeydown,
      onInput: onEditorInput,
      onBlur: onEditorBlur,
    }
  }

  function focusCell(cell: DataGridCellKey): boolean {
    const key = { rowId: cell.rowId, columnId: cell.columnId }
    if (!model.hasCell(key) || !setActive(key)) return false
    enteredCell.value = null
    leavingEditor.value = null
    focusPlace(key, true)
    return true
  }

  return {
    rows: model.rows,
    columns: model.columns,
    activeCell: model.activeCell,
    editingCell,
    isEditable: model.isEditable,
    statusMessage: computed(() => statusMessage.value),
    getGridProps,
    getRowProps,
    getCellProps,
    getEditorProps,
    focusCell,
    getControlTabindex,
    getHeaderCellProps,
    getHeaderControlTabindex,
    getFooterCellProps,
    settleControl,
    mountedRows,
    hasTotal,
    bodyRows,
    isScrollKept: () => isScrollKept,
    hasDataCell,
    rowHeaderColumn,
    getCellContext,
    getCellText,
    getCellError: model.getCellError,
    getCellErrorId,
    isEditingCell,
  }
}

/**
 * State, identity, navigation, and editing engine behind `GhostDataGrid`, for
 * applications that render their own grid markup. Render every row in `rows`
 * order and every column in `columns` order, spread the returned bags on the
 * grid, row, cell, and editor elements, mount one editor input only for
 * `editingCell`, and render `statusMessage` in a polite status element
 * outside the grid element.
 */
export function useGhostDataGrid<TData>(
  options: UseGhostDataGridOptions<TData>,
): UseGhostDataGridReturn<TData> {
  const {
    rows,
    columns,
    activeCell,
    editingCell,
    isEditable,
    statusMessage,
    getGridProps,
    getRowProps,
    getCellProps,
    getEditorProps,
    focusCell,
    getControlTabindex,
    getHeaderCellProps,
    getHeaderControlTabindex,
    getFooterCellProps,
  } = useDataGridController(options)
  return {
    rows,
    columns,
    activeCell,
    editingCell,
    isEditable,
    statusMessage,
    getGridProps,
    getRowProps,
    getCellProps,
    getEditorProps,
    focusCell,
    getControlTabindex,
    getHeaderCellProps,
    getHeaderControlTabindex,
    getFooterCellProps,
  }
}
