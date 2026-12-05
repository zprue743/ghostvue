import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue'

import {
  getDataTableHeaderCellProps,
  getDataTableHeaderSelectionCheckboxProps,
  getDataTableRowExpandButtonProps,
  getDataTableRowSelectionCheckboxProps,
  getDataTableSortButtonProps,
  useDataTableDetailRowFocus,
} from './data-table-interaction'
import { getCellValue } from './data-table-processing'
import { isSendableRowId } from './data-table-query-selection'
import { defaultSortAnnouncementLabel } from './data-table-sort-labels'
import type {
  DataTableCellContext,
  DataTableColumnDef,
  DataTableControlLabelOptions,
  DataTableDetailRowProps,
  DataTableExpandButtonProps,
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

  const tableRootProps = computed((): DataTableTableRootProps => {
    const props: DataTableTableRootProps = { 'data-ghost-data-table': '' }
    if (table.loading.value) props['aria-busy'] = 'true'
    const label = toValue(options.ariaLabel)
    if (label) props['aria-label'] = label
    const labelledby = toValue(options.ariaLabelledby)
    if (labelledby) props['aria-labelledby'] = labelledby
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
   * Cell contexts depend on the rendered row model and columns only. Keyed by
   * row id so `getBodyCellContext` is a map lookup during render.
   */
  const cellsByRowId = computed(() => {
    const map = new Map<DataTableRowId, DataTableCellContext<TData>[]>()
    for (const entry of table.getRowModel()) {
      map.set(
        entry.rowId,
        columns.value.map((column) => ({
          row: entry.row,
          rowId: entry.rowId,
          rowIndex: entry.rowIndex,
          column,
          getValue: () => getCellValue(column, entry.row, entry.rowIndex),
        })),
      )
    }
    return map
  })

  function detailRowId(rowId: DataTableRowId): string {
    return `${toValue(options.baseId)}-detail-${rowIdToken(rowId)}`
  }

  function expandButtonId(rowId: DataTableRowId): string {
    return `${toValue(options.baseId)}-expand-${rowIdToken(rowId)}`
  }

  function getDetailRowProps(rowId: DataTableRowId): DataTableDetailRowProps {
    return { id: detailRowId(rowId), 'data-detail-row': 'true' }
  }

  const rows = computed((): DataTableSlotRow<TData>[] =>
    table.getRowModel().map((entry) => ({
      row: entry.row,
      rowId: entry.rowId,
      rowIndex: entry.rowIndex,
      cells: cellsByRowId.value.get(entry.rowId) ?? [],
      isSelected: table.isRowSelected(entry.rowId),
      isExpanded: table.isRowExpanded(entry.rowId),
      toggleSelected: (value?: boolean) => {
        table.toggleRowSelected(entry.rowId, value)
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
    return props
  }

  function getBodyCellContext(
    rowId: DataTableRowId,
    columnId: string,
  ): DataTableCellContext<TData> {
    const cell = cellsByRowId.value
      .get(rowId)
      ?.find((context) => context.column.id === columnId)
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

  function toggleAllRowsSelected(value?: boolean): void {
    table.toggleAllRowsSelected(value)
  }

  function toggleRowSelected(rowId: DataTableRowId, value?: boolean): void {
    table.toggleRowSelected(rowId, value)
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
  }))
}
