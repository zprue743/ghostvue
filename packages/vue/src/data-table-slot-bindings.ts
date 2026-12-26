import { getDataTableCellValue } from '@ghostvue/core/table'
import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue'

import {
  getDataTableHeaderCellProps,
  getDataTableHeaderSelectionCheckboxProps,
  getDataTableRowExpandButtonProps,
  getDataTableRowSelectionCheckboxProps,
  getDataTableSortButtonProps,
  useDataTableDetailRowFocus,
  useDataTableRowMoveFocus,
} from './data-table-interaction'
import { isSendableRowId } from './data-table-query-selection'
import { defaultSortAnnouncementLabel } from './data-table-sort-labels'
import {
  buildDataTableVirtualItems,
  fullDataTableVirtualRange,
  type DataTableVirtualPositions,
  type DataTableVirtualWindowState,
} from './data-table-virtual'
import type {
  DataTableCellContext,
  DataTableColumnDef,
  DataTableControlLabelOptions,
  DataTableDetailRowProps,
  DataTableExpandButtonProps,
  DataTableFooterRowProps,
  DataTableHeaderRowProps,
  DataTableHeader,
  DataTableHeaderCellProps,
  DataTableRowId,
  DataTableRowProps,
  DataTableSelectAllMatchingOptions,
  DataTableSelectionCheckboxProps,
  DataTableSlotRow,
  DataTableSortAnnouncementEntry,
  DataTableSortButtonOptions,
  DataTableSortButtonProps,
  DataTableTableRootProps,
  DataTableToggleRowOptions,
  GhostDataTableSlotProps,
  UseGhostDataTableReturn,
} from './ghost-data-table'

export interface DataTableSlotBindingOptions<TData> {
  columns: MaybeRefOrGetter<readonly DataTableColumnDef<TData>[]>
  /** SSR-stable prefix for detail row ids (`useId`-based). */
  baseId: MaybeRefOrGetter<string>
  ariaLabel?: MaybeRefOrGetter<string | undefined>
  ariaLabelledby?: MaybeRefOrGetter<string | undefined>
  /** Root `isMultiSortEvent`; read only while `enableMultiSort` is `true`. */
  isMultiSortEvent?: () =>
    ((event: MouseEvent | KeyboardEvent) => boolean) | undefined
  /**
   * Entries of the last user-made sort change, or `undefined` before one.
   * The root records them from its `update:sorting` writer, which runs for
   * actions only, never for a controlled prop update.
   */
  sortAnnouncementEntries?: () =>
    readonly DataTableSortAnnouncementEntry[] | undefined
  /**
   * Row positions of the registered `GhostDataTableViewport`, or `undefined`
   * when none is registered. The bindings switch to windowed output while it
   * returns positions (virtualization spec "Root slot binding additions").
   * Positions change with the row model and expansion only, so the `rows`
   * array is not rebuilt on scroll.
   */
  virtualPositions?: () => DataTableVirtualPositions | undefined
  /** The registered viewport's current window; read only with positions. */
  virtualWindow?: () => DataTableVirtualWindowState | undefined
}

const defaultIsMultiSortEvent = (event: MouseEvent | KeyboardEvent): boolean =>
  event.shiftKey

/** Event objects only: a stray argument (or none) keeps the single-column cycle. */
function isSortEvent(value: unknown): value is MouseEvent | KeyboardEvent {
  return typeof Event !== 'undefined' && value instanceof Event
}

/**
 * `encodeURIComponent` keeps ids whitespace-free (an IDREF in `aria-controls`
 * cannot contain spaces) and injective, so `'a b'` and `'a_b'` never collide.
 * The `typeof` tag keeps numeric `1` and string `'1'` apart as well.
 */
function rowIdToken(rowId: DataTableRowId): string {
  return `${typeof rowId === 'number' ? 'n' : 's'}${encodeURIComponent(String(rowId))}`
}

/**
 * Builds the GhostDataTable default-slot bindings on top of a
 * {@link useGhostDataTable} instance. Internal to the root component; the
 * control prop getters delegate to the public interaction helpers in
 * `data-table-interaction.ts` and add the root's generated ids, and this is
 * where focus-on-collapse is installed for the expand buttons.
 *
 * Header models depend only on columns and sorting, so the head stays mounted
 * when the body is empty. Cell contexts are cached per row model, so toggling
 * selection or expansion never re-runs sort, filter, or accessor callbacks.
 */
export function useDataTableSlotBindings<TData>(
  table: UseGhostDataTableReturn<TData>,
  options: DataTableSlotBindingOptions<TData>,
): ComputedRef<GhostDataTableSlotProps<TData>> {
  const columns = computed(() => toValue(options.columns))
  const virtualLayout = (): DataTableVirtualPositions | undefined =>
    options.virtualPositions?.()

  const tableRootProps = computed((): DataTableTableRootProps => {
    const props: DataTableTableRootProps = { 'data-ghost-data-table': '' }
    if (table.loading.value) props['aria-busy'] = 'true'
    const label = toValue(options.ariaLabel)
    if (label) props['aria-label'] = label
    const labelledby = toValue(options.ariaLabelledby)
    if (labelledby) props['aria-labelledby'] = labelledby
    const rowCount = virtualLayout()?.rowCount
    if (rowCount !== undefined) props['aria-rowcount'] = rowCount
    return props
  })

  function isMultiSortEvent(event: unknown): boolean {
    if (!table.enableMultiSort.value || !isSortEvent(event)) return false
    const predicate = options.isMultiSortEvent?.() ?? defaultIsMultiSortEvent
    return predicate(event)
  }

  const headers = computed((): DataTableHeader<TData>[] =>
    columns.value.map((column) => {
      const sortIndex = table.getSortIndex(column.id)
      return {
        id: column.id,
        column,
        canSort: table.canSort(column.id),
        sortDirection: table.getSortDirection(column.id),
        sortIndex,
        sortPriority: sortIndex === -1 ? undefined : sortIndex + 1,
        toggleSort: (event?: MouseEvent | KeyboardEvent) => {
          table.toggleSorting(column.id, isMultiSortEvent(event))
        },
      }
    }),
  )

  /*
   * Cell contexts depend on the rendered row model and columns only. They are
   * built lazily per row and memoized by row id until the row model or the
   * columns change, so a 10k-row windowed set allocates contexts only for the
   * rows that render (virtualization spec "Implementation requirement on
   * phase-one code"). The cache is a plain Map, outside reactivity; the
   * computed only hands out a fresh one per row model.
   */
  const cellCache = computed(() => ({
    // Holding both dependencies drops the cache on a new row model or column
    // set. The columns are copied, not just referenced, so an in-place push,
    // splice, or replacement on a reactive columns array is tracked too.
    rowModel: table.getRowModel(),
    columns: [...columns.value],
    cells: new Map<DataTableRowId, DataTableCellContext<TData>[]>(),
  }))

  function buildCells(entry: {
    row: TData
    rowId: DataTableRowId
    rowIndex: number
  }): DataTableCellContext<TData>[] {
    const cache = cellCache.value.cells
    const cached = cache.get(entry.rowId)
    if (cached) return cached
    const cells = columns.value.map((column) => ({
      row: entry.row,
      rowId: entry.rowId,
      rowIndex: entry.rowIndex,
      column,
      getValue: () => getDataTableCellValue(column, entry.row, entry.rowIndex),
    }))
    cache.set(entry.rowId, cells)
    return cells
  }

  const rowEntryById = computed(
    () => new Map(table.getRowModel().map((entry) => [entry.rowId, entry])),
  )

  function detailRowId(rowId: DataTableRowId): string {
    return `${toValue(options.baseId)}-detail-${rowIdToken(rowId)}`
  }

  function expandButtonId(rowId: DataTableRowId): string {
    return `${toValue(options.baseId)}-expand-${rowIdToken(rowId)}`
  }

  function getDetailRowProps(rowId: DataTableRowId): DataTableDetailRowProps {
    const props: DataTableDetailRowProps = {
      id: detailRowId(rowId),
      'data-detail-row': 'true',
    }
    const layout = virtualLayout()
    const displayIndex = layout?.displayIndexOf(rowId)
    if (layout && displayIndex !== undefined) {
      props['aria-rowindex'] = layout.dataRowIndex(displayIndex) + 1
      props['data-virtual-index'] = displayIndex
    }
    return props
  }

  const rows = computed((): DataTableSlotRow<TData>[] =>
    table.getRowModel().map((entry) => ({
      row: entry.row,
      rowId: entry.rowId,
      rowIndex: entry.rowIndex,
      // A getter, so contexts are built only for rows a template reads.
      get cells() {
        return buildCells(entry)
      },
      isSelected: table.isRowSelected(entry.rowId),
      isExpanded: table.isRowExpanded(entry.rowId),
      toggleSelected: (value, toggleOptions) => {
        table.toggleRowSelected(entry.rowId, value, toggleOptions)
      },
      toggleExpanded: () => {
        table.toggleRowExpanded(entry.rowId)
      },
      detailRowProps: getDetailRowProps(entry.rowId),
    })),
  )

  function getHeaderCellProps(columnId: string): DataTableHeaderCellProps {
    return getDataTableHeaderCellProps(table, columnId)
  }

  function getRowProps(rowId: DataTableRowId): DataTableRowProps {
    const props: DataTableRowProps = {}
    if (table.isRowSelected(rowId)) props['data-selected'] = 'true'
    if (table.isRowExpanded(rowId)) props['data-expanded'] = 'true'
    const layout = virtualLayout()
    const displayIndex = layout?.displayIndexOf(rowId)
    if (layout && displayIndex !== undefined) {
      props['aria-rowindex'] = layout.dataRowIndex(displayIndex)
      props['data-virtual-index'] = displayIndex
    }
    return props
  }

  const headerRowProps = computed((): DataTableHeaderRowProps =>
    virtualLayout() ? { 'aria-rowindex': 1 } : {},
  )

  function getFooterRowProps(k: number): DataTableFooterRowProps {
    const index = virtualLayout()?.footerRowIndex(k)
    return index === undefined ? {} : { 'aria-rowindex': index }
  }

  const virtualWindow = (): DataTableVirtualWindowState | undefined =>
    virtualLayout() ? options.virtualWindow?.() : undefined

  const virtualItems = computed(() =>
    buildDataTableVirtualItems(rows.value, virtualWindow()?.window),
  )

  const virtualRange = computed(
    () =>
      virtualWindow()?.range ?? fullDataTableVirtualRange(rows.value.length),
  )

  function getBodyCellContext(
    rowId: DataTableRowId,
    columnId: string,
  ): DataTableCellContext<TData> {
    const entry = rowEntryById.value.get(rowId)
    const cell = entry
      ? buildCells(entry).find((context) => context.column.id === columnId)
      : undefined
    if (!cell) {
      throw new Error(
        `GhostDataTable: no rendered cell for row "${String(rowId)}" and column "${columnId}".`,
      )
    }
    return cell
  }

  function getSortButtonProps(
    columnId: string,
    controlOptions?: DataTableSortButtonOptions,
  ): DataTableSortButtonProps {
    return getDataTableSortButtonProps(table, columnId, controlOptions)
  }

  const queryMode = (): boolean => table.selection.value.mode === 'query'

  /*
   * In `query` mode a non-finite numeric id cannot reach the server intact,
   * so its checkbox (and the select-all checkbox while it is visible) is
   * disabled; the matching actions are inert in the composable as well.
   */
  function getRowSelectionCheckboxProps(
    rowId: DataTableRowId,
    controlOptions?: DataTableControlLabelOptions,
  ): DataTableSelectionCheckboxProps {
    const props = getDataTableRowSelectionCheckboxProps(
      table,
      rowId,
      controlOptions,
    )
    return queryMode() && !isSendableRowId(rowId)
      ? { ...props, disabled: true }
      : props
  }

  function getHeaderSelectionCheckboxProps(
    controlOptions?: DataTableControlLabelOptions,
  ): DataTableSelectionCheckboxProps {
    const props = getDataTableHeaderSelectionCheckboxProps(
      table,
      controlOptions,
    )
    const blocked =
      queryMode() &&
      table.getRowModel().some((entry) => !isSendableRowId(entry.rowId))
    return blocked ? { ...props, disabled: true } : props
  }

  /*
   * The root owns both ids so focus-on-collapse can find the button, and
   * `aria-controls` always matches `detailRowProps.id`; they override any
   * id a caller smuggles in through the options object.
   */
  function getRowExpandButtonProps(
    rowId: DataTableRowId,
    controlOptions?: DataTableControlLabelOptions,
  ): DataTableExpandButtonProps {
    return getDataTableRowExpandButtonProps(table, rowId, {
      ...controlOptions,
      id: expandButtonId(rowId),
      detailRowId: detailRowId(rowId),
    })
  }

  useDataTableDetailRowFocus(table, { detailRowId, expandButtonId })
  useDataTableRowMoveFocus(table)

  function toggleAllRowsSelected(value?: boolean): void {
    table.toggleAllRowsSelected(value)
  }

  function toggleRowSelected(
    rowId: DataTableRowId,
    value?: boolean,
    toggleOptions?: DataTableToggleRowOptions,
  ): void {
    table.toggleRowSelected(rowId, value, toggleOptions)
  }

  function resetRowSelection(): void {
    table.resetRowSelection()
  }

  function selectAllMatching(
    selectOptions?: DataTableSelectAllMatchingOptions,
  ): void {
    table.selectAllMatching(selectOptions)
  }

  /*
   * Pager bindings come from the composable, not from `data.length`: only
   * the composable knows the filtered count, the server `rowCount`, the
   * `pageCount` override, and the empty → page 1 rule. Writing through
   * `setPageIndex` (rather than mutating the bound pagination object) is what
   * emits the server `stateChange`.
   */
  function setPageIndex(pageIndex: number): void {
    table.setPageIndex(pageIndex)
  }

  function getSortIndex(columnId: string): number {
    return table.getSortIndex(columnId)
  }

  function clearSorting(): void {
    table.clearSorting()
  }

  const sortAnnouncement = computed(() => {
    if (!table.enableMultiSort.value) return ''
    const entries = options.sortAnnouncementEntries?.()
    return entries ? defaultSortAnnouncementLabel(entries) : ''
  })

  return computed(() => ({
    tableRootProps: tableRootProps.value,
    headers: headers.value,
    rows: rows.value,
    headerSelectionState: table.headerSelectionState.value,
    getHeaderCellProps,
    getRowProps,
    getBodyCellContext,
    getSortButtonProps,
    getSortIndex,
    clearSorting,
    sortAnnouncement: sortAnnouncement.value,
    getRowSelectionCheckboxProps,
    getHeaderSelectionCheckboxProps,
    getRowExpandButtonProps,
    toggleAllRowsSelected,
    toggleRowSelected,
    isRowSelected: table.isRowSelected,
    resetRowSelection,
    getSelectedRowModel: table.getSelectedRowModel,
    selection: table.selection.value,
    selectedCount: table.selectedCount.value,
    selectedCountKind: table.selectedCountKind.value,
    canSelectAllMatching: table.canSelectAllMatching.value,
    selectAllMatching,
    selectionAnnouncement: table.selectionAnnouncement.value,
    pagination: table.pagination.value,
    rowCount: table.rowCount.value,
    pageCount: table.pageCount.value,
    setPageIndex,
    virtualItems: virtualItems.value,
    virtualRange: virtualRange.value,
    headerRowProps: headerRowProps.value,
    isVirtualized: virtualLayout() !== undefined,
    getFooterRowProps,
  }))
}
