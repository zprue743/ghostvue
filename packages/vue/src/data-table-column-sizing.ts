import {
  computed,
  onBeforeUnmount,
  shallowRef,
  watch,
  type ComputedRef,
  type CSSProperties,
  type ShallowRef,
} from 'vue'

import type { GhostTableExposed } from './ghost-table'

/*
 * Column widths and pins of the default renderers (DataTable spec "Column
 * widths and pins"). Everything the table draws comes from the two props, so
 * the server renders the same. The browser is read for two things only: pins
 * switch off where they would cover more than half of the scroll container,
 * and the table's own scroll container keeps focus clear of them.
 * Internal: not exported from the package entry.
 */

export type ColumnWidths = Readonly<Record<string, number>>
export type ColumnPins = Readonly<Record<string, 'start' | 'end'>>

/** A width that can be drawn. Stored layouts can hold anything. */
export function isColumnWidth(value: unknown): value is number {
  return typeof value === 'number' && value > 0 && Number.isFinite(value)
}

/** Attributes of a pinned header or body cell. */
export interface DataTablePinnedCellProps {
  'data-pinned': 'start' | 'end'
  style: CSSProperties
}

export interface DataTableColumnSizing {
  tableStyle: CSSProperties
  /** CSS widths for the `<colgroup>`, selection and details columns first. */
  cols: string[]
  /**
   * Attributes by column id, or by index for the selection and details
   * columns. Empty while pins are switched off.
   */
  cells: ReadonlyMap<string | number, DataTablePinnedCellProps>
  /** Pinned data columns in pixels, also while pins are switched off. */
  pinned: { start: number; end: number }
}

/** A length of data columns in pixels plus a number of control columns. */
function length(pixels: number, controls: number): string {
  const control = 'var(--ghost-data-table-control-column-size, 48px)'
  return controls
    ? `calc(${String(pixels)}px + ${String(controls)} * ${control})`
    : `${String(pixels)}px`
}

/** `undefined` while no column in `ids` has a width or a pin. */
export function getDataTableColumnSizing(
  ids: readonly string[],
  controls: number,
  widths: ColumnWidths | undefined,
  pins: ColumnPins | undefined,
  pinsOff = false,
): DataTableColumnSizing | undefined {
  if (!ids.some((id) => (pins?.[id] ? true : isColumnWidth(widths?.[id])))) {
    return undefined
  }
  const cells = new Map<string | number, DataTablePinnedCellProps>()
  const sizes = ids.map((id) => {
    const width = widths?.[id]
    return isColumnWidth(width) ? width : 160
  })

  const pin = (
    key: string | number,
    side: 'start' | 'end',
    offset: string,
  ): void => {
    if (pinsOff) return
    cells.set(key, {
      'data-pinned': side,
      style: { position: 'sticky', [`inset-inline-${side}`]: offset },
    })
  }
  /** Pins the columns of one side, the outermost first. Returns their width. */
  const pinSide = (side: 'start' | 'end', leading: number): number =>
    ids.reduce((offset, _, position) => {
      const index = side === 'start' ? position : ids.length - 1 - position
      const id = ids[index] ?? ''
      if (pins?.[id] !== side) return offset
      pin(id, side, length(offset, leading))
      return offset + (sizes[index] ?? 0)
    }, 0)

  const pinned = { start: pinSide('start', controls), end: pinSide('end', 0) }
  const leading = Array.from({ length: controls }, (_, index) => {
    if (pinned.start) pin(index, 'start', length(0, index))
    return length(0, 1)
  })

  return {
    tableStyle: {
      tableLayout: 'fixed',
      inlineSize: length(
        sizes.reduce((total, size) => total + size, 0),
        controls,
      ),
    },
    cols: [...leading, ...sizes.map((size) => length(size, 0))],
    cells,
    pinned,
  }
}

/** The element whose sideways scrolling a pinned cell sticks to. */
export function scrollContainerOf(table: HTMLElement): HTMLElement {
  let element = table.parentElement
  while (
    element &&
    !/auto|scroll|hidden/.test(getComputedStyle(element).overflowX)
  ) {
    element = element.parentElement
  }
  return element ?? table.ownerDocument.documentElement
}

/**
 * Scrolls a control that `Tab` reached out from under the pinned cells of its
 * row. The scroll padding alone is not enough: Chromium leaves a focused
 * element where it is while any part of it lies inside the padding.
 */
function revealFocused({ target }: FocusEvent): void {
  if (
    target instanceof Element &&
    // jsdom and other non-layout environments lack scrollIntoView.
    'scrollIntoView' in target &&
    // A pressed control must stay under the pointer.
    target.matches(':focus-visible:not(:active, [data-pinned] *)')
  ) {
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}

/**
 * @param table The renderer's `GhostTable`.
 * @param ids The rendered data columns in order.
 * @param controls Number of selection and details columns before them.
 */
export function useDataTableColumnSizing(
  props: Readonly<{
    columnWidths?: ColumnWidths | undefined
    pinnedColumns?: ColumnPins | undefined
  }>,
  table: Readonly<ShallowRef<GhostTableExposed | null>>,
  ids: () => readonly string[],
  controls: () => number = () => 0,
): ComputedRef<DataTableColumnSizing | undefined> {
  const isNarrow = shallowRef(false)
  const sizing = computed(() =>
    getDataTableColumnSizing(
      ids(),
      controls(),
      props.columnWidths,
      props.pinnedColumns,
      isNarrow.value,
    ),
  )

  let observed: HTMLElement | undefined
  let observer: ResizeObserver | undefined

  function update(): void {
    const element = table.value?.element
    const { start = 0, end = 0 } = sizing.value?.pinned ?? {}
    // Once something was pinned, this also undoes it.
    if (!element || !(start + end || observed)) return
    const container = scrollContainerOf(element)
    if (container !== observed) {
      observed = container
      observer?.disconnect()
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(update)
        observer.observe(container)
        // The theme can give the control columns another size.
        observer.observe(element)
      }
    }
    // Added once, however often this runs.
    element.addEventListener('focusin', revealFocused)

    const controlSize = element.rows[0]?.cells[0]?.offsetWidth ?? 0
    const before = start && start + controls() * controlSize
    // Without layout, as in jsdom, the pins stay as asked.
    const { clientWidth } = container
    isNarrow.value = clientWidth > 0 && (before + end) * 2 > clientWidth
    if (
      container.matches(
        '.ghost-table-scroll-container, .ghost-data-table-viewport',
      )
    ) {
      container.style.scrollPaddingInline = isNarrow.value
        ? ''
        : `${String(before)}px ${String(end)}px`
    }
  }

  watch([() => table.value?.element, sizing], update, { flush: 'post' })
  onBeforeUnmount(() => observer?.disconnect())
  return sizing
}
