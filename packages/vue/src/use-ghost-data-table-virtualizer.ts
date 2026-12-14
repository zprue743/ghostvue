import {
  computed,
  shallowRef,
  toValue,
  type ComponentPublicInstance,
} from 'vue'

import { buildDataTableVirtualItems } from './data-table-virtual'
import type {
  DataTableFooterRowProps,
  DataTableHeaderRowProps,
  DataTableRow,
  DataTableRowId,
  DataTableVirtualItem,
  UseGhostDataTableReturn,
} from './ghost-data-table'
import type {
  DataTableDetailRowVirtualProps,
  DataTableFocusCatcherProps,
  DataTableRowCountProps,
  DataTableRowVirtualProps,
  DataTableViewportElementProps,
  UseGhostDataTableVirtualizerOptions,
  UseGhostDataTableVirtualizerReturn,
} from './ghost-data-table-viewport'
import {
  useDataTableViewport,
  type DataTableViewportHint,
} from './use-data-table-viewport'

/*
 * Standalone row virtualization (virtualization spec "Standalone
 * composable", escape hatch (3) of the DataTable spec): `useGhostDataTable`
 * without the `GhostDataTable` root. It runs the same internal viewport as
 * `GhostDataTableViewport`, so windowing, anchoring, focus pinning, Tab
 * traversal, and reverse entry behave the same on both paths.
 *
 * The component installs its listeners and the focus catcher itself. Here
 * the consumer binds `viewportProps` (which carries the `scroll`,
 * `focusin`, `focusout`, and `keydown` listeners) and renders
 * `focusCatcherProps` as the scroll element's last child.
 */

function toElement(value: unknown): HTMLElement | null {
  if (typeof HTMLElement !== 'undefined' && value instanceof HTMLElement) {
    return value
  }
  // A component instance passed by a function ref on a component.
  const root: unknown = (value as ComponentPublicInstance | null | undefined)
    ?.$el
  return typeof HTMLElement !== 'undefined' && root instanceof HTMLElement
    ? root
    : null
}

const viewportStyle: DataTableViewportElementProps['style'] = {
  overflow: 'auto',
  overflowAnchor: 'none',
}

const catcherStyle: DataTableFocusCatcherProps['style'] = {
  display: 'block',
  inlineSize: '0',
  blockSize: '0',
  overflow: 'hidden',
  pointerEvents: 'none',
}

/**
 * Opt-in row virtualization for a layout built on `useGhostDataTable`
 * without the `GhostDataTable` root. Bind `viewportProps` and
 * `setViewportElement` on a bounded scroll element, render
 * `focusCatcherProps` as its last child after the table, and render
 * `virtualItems` in the body. Call it in `setup`: it registers lifecycle
 * hooks.
 */
export function useGhostDataTableVirtualizer<TData>(
  table: UseGhostDataTableReturn<TData>,
  options: UseGhostDataTableVirtualizerOptions<TData>,
): UseGhostDataTableVirtualizerReturn<TData> {
  const element = shallowRef<HTMLElement | null>(null)
  const catcher = shallowRef<HTMLElement | null>(null)

  const rowHasTabbable = options.rowHasTabbable
  const hint: DataTableViewportHint | undefined = rowHasTabbable
    ? {
        answer: (displayIndex) => {
          const row = table.getRowModel()[displayIndex]
          // A row that is gone cannot be skipped safely: assume a control.
          return row === undefined ? true : rowHasTabbable(row)
        },
      }
    : undefined

  const viewport = useDataTableViewport({
    context: {
      rowModel: () => table.getRowModel(),
      isRowExpanded: (rowId) => table.isRowExpanded(rowId),
      query: () => table.query.value,
      // The core row model is rebuilt exactly when `data` changes reference,
      // so it stands in for the `data` the root would pass.
      data: () => table.getCoreRowModel(),
      columns: () => toValue(options.columns),
    },
    element,
    catcher,
    rowHeight: () => toValue(options.rowHeight),
    rowHeightMode: () => toValue(options.rowHeightMode) ?? 'fixed',
    overscan: () => toValue(options.overscan),
    initialRowCount: () => toValue(options.initialRowCount),
    footerRowCount: () => toValue(options.footerRowCount),
    tabSearchLimit: () => toValue(options.tabSearchLimit),
    hint: () => hint,
    hintIdentity: () => rowHasTabbable,
  })

  const positions = viewport.positions

  const viewportProps = computed((): DataTableViewportElementProps => {
    const labelledby = toValue(options.labelledby)
    const label = toValue(options.label)
    return {
      ...(labelledby
        ? { 'aria-labelledby': labelledby }
        : label
          ? { 'aria-label': label }
          : {}),
      role: 'region',
      tabindex: 0,
      'data-part': 'viewport',
      style: viewportStyle,
      onScrollPassive: viewport.onScroll,
      onFocusin: viewport.onFocusin,
      onFocusout: viewport.onFocusout,
      onKeydown: viewport.onKeydown,
    }
  })

  function setCatcher(value: unknown): void {
    catcher.value = toElement(value)
  }

  const focusCatcherProps = computed((): DataTableFocusCatcherProps => ({
    ref: setCatcher,
    'data-part': 'focus-catcher',
    tabindex: viewport.catcherTabIndex.value,
    style: catcherStyle,
  }))

  function setViewportElement(value: unknown): void {
    element.value = toElement(value)
  }

  const virtualItems = computed(
    (): DataTableVirtualItem<TData, DataTableRow<TData>>[] =>
      buildDataTableVirtualItems<TData, DataTableRow<TData>>(
        table.getRowModel(),
        viewport.windowState.value.window,
      ),
  )

  function getRowVirtualProps(rowId: DataTableRowId): DataTableRowVirtualProps {
    const displayIndex = positions.value.displayIndexOf(rowId)
    if (displayIndex === undefined) return {}
    return {
      'aria-rowindex': positions.value.dataRowIndex(displayIndex),
      'data-virtual-index': displayIndex,
    }
  }

  function getDetailRowVirtualProps(
    rowId: DataTableRowId,
  ): DataTableDetailRowVirtualProps {
    const displayIndex = positions.value.displayIndexOf(rowId)
    if (displayIndex === undefined) return { 'data-detail-row': 'true' }
    return {
      'data-detail-row': 'true',
      'aria-rowindex': positions.value.dataRowIndex(displayIndex) + 1,
      'data-virtual-index': displayIndex,
    }
  }

  const headerRowProps = computed((): DataTableHeaderRowProps => ({
    'aria-rowindex': 1,
  }))

  const rowCountProps = computed((): DataTableRowCountProps => {
    const rowCount = positions.value.rowCount
    return rowCount === undefined ? {} : { 'aria-rowcount': rowCount }
  })

  function getFooterRowProps(k: number): DataTableFooterRowProps {
    const index = positions.value.footerRowIndex(k)
    return index === undefined ? {} : { 'aria-rowindex': index }
  }

  return {
    viewportProps,
    focusCatcherProps,
    setViewportElement,
    virtualItems,
    virtualRange: viewport.range,
    getRowVirtualProps,
    getDetailRowVirtualProps,
    headerRowProps,
    rowCountProps,
    getFooterRowProps,
    scrollToRow: viewport.scrollToRow,
    scrollToOffset: viewport.scrollToOffset,
    getScrollOffset: viewport.getScrollOffset,
    invalidateTabbableCache: viewport.invalidateTabbableCache,
  }
}
