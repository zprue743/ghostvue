import {
  computed,
  onBeforeUnmount,
  shallowRef,
  watch,
  type ComputedRef,
  type CSSProperties,
  type Ref,
} from 'vue'

import {
  getDataTableColumnSizing,
  scrollContainerOf,
  type ColumnPins,
  type ColumnWidths,
  type DataTablePinnedCellProps,
} from './data-table-column-sizing'

/*
 * Column widths and pins of GhostDataGrid (data-grid-spec.md, "Column widths
 * and pins"). What is drawn comes from the same function as in the data table.
 * Keeping focus clear of the pinned cells differs: the grid's cells take a
 * scroll margin, which works whichever element scrolls, where the table pads
 * its own scroll container.
 * Internal: not exported from the package entry.
 */

export interface DataGridColumnSizing {
  tableStyle: CSSProperties
  /** CSS widths for the `<colgroup>`. */
  cols: string[]
  /** Attributes of a column's header and body cells. */
  getCellProps: (
    columnId: string,
  ) => DataTablePinnedCellProps | { style: CSSProperties } | undefined
}

/**
 * @param body The rendered `<tbody>`.
 * @param ids The rendered columns in order.
 * @param isScrollKept Whether focus moves to a cell that may stay out of view.
 */
export function useDataGridColumnSizing(
  props: Readonly<{
    columnWidths?: ColumnWidths | undefined
    pinnedColumns?: ColumnPins | undefined
  }>,
  body: Readonly<Ref<HTMLElement | null>>,
  ids: () => readonly string[],
  isScrollKept: () => boolean,
): ComputedRef<DataGridColumnSizing | undefined> {
  const isNarrow = shallowRef(false)
  const sizing = computed(() =>
    getDataTableColumnSizing(
      ids(),
      0,
      props.columnWidths,
      props.pinnedColumns,
      isNarrow.value,
    ),
  )

  /**
   * Scrolls the cell or header that got focus, or whose control did, out from
   * under the pinned cells. Browsers can leave it where it is while any part of
   * it is in view.
   */
  function revealFocused({ target }: FocusEvent): void {
    // A pressed cell must stay under the pointer.
    if (
      isScrollKept() ||
      !(target instanceof Element && target.matches(':focus-visible'))
    )
      return
    const cell = target.closest('[data-column-id]')
    // jsdom and other non-layout environments lack scrollIntoView.
    if (cell && 'scrollIntoView' in cell && !cell.matches(':active')) {
      cell.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }

  let observed: HTMLElement | undefined
  let observer: ResizeObserver | undefined

  function update(): void {
    const element = body.value?.parentElement
    const { start = 0, end = 0 } = sizing.value?.pinned ?? {}
    if (!element || !(start + end)) return
    const container = scrollContainerOf(element)
    if (container !== observed) {
      observed = container
      observer?.disconnect()
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(update)
        observer.observe(container)
      }
    }
    // Added once, however often this runs.
    element.addEventListener('focusin', revealFocused)
    // Without layout, as in jsdom, the pins stay as asked.
    const { clientWidth } = container
    isNarrow.value = clientWidth > 0 && (start + end) * 2 > clientWidth
  }

  watch([body, sizing], update, { flush: 'post' })
  onBeforeUnmount(() => observer?.disconnect())

  return computed(() => {
    const value = sizing.value
    if (!value) return undefined
    const { cells, cols, pinned, tableStyle } = value
    const { start, end } = pinned
    const margin = cells.size
      ? {
          style: {
            scrollMarginInline: `${String(start)}px ${String(end)}px`,
          },
        }
      : undefined
    return { tableStyle, cols, getCellProps: (id) => cells.get(id) ?? margin }
  })
}
