import type { ComputedRef, MaybeRefOrGetter } from 'vue'

import type {
  DataTableColumnDef,
  DataTableFooterRowProps,
  DataTableHeaderRowProps,
  DataTableRow,
  DataTableRowId,
  DataTableSlotRow,
  DataTableVirtualItem,
  DataTableVirtualRange,
  GhostDataTableSlotProps,
} from './ghost-data-table'

/*
 * GhostDataTableViewport public contract (docs/components/
 * data-table-virtualization-spec.md, approved V1–V11). The viewport is the
 * vertical scroll container of a virtualized GhostDataTable: it windows the
 * body rows, reports row positions to assistive technology, and keeps Tab
 * order equal to display order across unmounted rows.
 */

/** Row block-size model of {@link GhostDataTableViewport}. */
export type DataTableRowHeightMode = 'fixed' | 'measured'

/** Alignment for {@link GhostDataTableViewportExposed.scrollToRow}. */
export type DataTableScrollAlign = 'start' | 'center' | 'end' | 'nearest'

/** Options for {@link GhostDataTableViewportExposed.scrollToRow}. */
export interface DataTableScrollToRowOptions {
  /** @default 'nearest' */
  align?: DataTableScrollAlign
  /** `'smooth'` becomes `'auto'` under `prefers-reduced-motion: reduce`. @default 'auto' */
  behavior?: 'auto' | 'smooth'
}

/** Options for {@link GhostDataTableViewportExposed.scrollToOffset}. */
export interface DataTableScrollToOffsetOptions {
  /** `'smooth'` becomes `'auto'` under `prefers-reduced-motion: reduce`. @default 'auto' */
  behavior?: 'auto' | 'smooth'
}

/** Props for {@link GhostDataTableViewport}. */
export interface GhostDataTableViewportProps<TData> {
  /**
   * Data-row block size in CSS pixels: exact in `'fixed'` mode, the estimate
   * for unmeasured rows in `'measured'` mode. Values below 1 become 1.
   */
  rowHeight: number
  /**
   * `'fixed'`: every data row is exactly `rowHeight` (consumer CSS makes it
   * true). `'measured'`: rows are measured after mount and cached by row id.
   * Detail rows are always measured.
   * @default 'fixed'
   */
  rowHeightMode?: DataTableRowHeightMode
  /** Extra data rows mounted on each side of the visible rows (minimum 1). @default 5 */
  overscan?: number
  /** Rows rendered before the viewport is measured: on the server and in the first client render (minimum 1). @default 20 */
  initialRowCount?: number
  /** Accessible name of the scroll region. Defaults to the table's name. */
  label?: string
  /** Id of a visible label for the scroll region; wins over `label`. */
  labelledby?: string
  /**
   * Whether a row group (data row plus open detail row) renders a control
   * with an effective `tabindex` of `0` now. Called at search time for
   * unmounted rows during Tab traversal; must be pure and cheap. Return
   * `true` when unsure. Without it, unmounted rows are probed by mounting.
   */
  rowHasTabbable?: ((row: DataTableSlotRow<TData>) => boolean) | undefined
  /** Most empty rows one Tab press may inspect by probing (minimum 1). @default 200 */
  tabSearchLimit?: number
  /**
   * Number of `<tr>` rows rendered in `<tfoot>`, for `aria-rowcount` and
   * the footer rows' `aria-rowindex`. Must be known before mount (SSR).
   * @default 0
   */
  footerRowCount?: number
}

/** Default slot props of {@link GhostDataTableViewport}, windowed from the first render. */
export type GhostDataTableViewportSlotProps<TData> = Pick<
  GhostDataTableSlotProps<TData>,
  | 'virtualItems'
  | 'virtualRange'
  | 'headerRowProps'
  | 'tableRootProps'
  | 'getRowProps'
  | 'getFooterRowProps'
> & {
  /** Always `true` inside a viewport. */
  isVirtualized: true
}

/** Slots of {@link GhostDataTableViewport}. */
export interface GhostDataTableViewportSlots<TData> {
  /** The table. Toolbars, search fields, live regions, and pagers go outside. */
  default?: (props: GhostDataTableViewportSlotProps<TData>) => unknown
}

/** Members exposed on a {@link GhostDataTableViewport} template ref. */
export interface GhostDataTableViewportExposed {
  /** The scroll element after mount. */
  readonly element: HTMLElement | null
  /**
   * Current mounted window. A reactive getter (template refs unwrap refs),
   * so reading it in a computed or template tracks window changes.
   */
  readonly range: DataTableVirtualRange
  /**
   * Scrolls a row of the windowed set into view and mounts it. Returns
   * `false` without scrolling when the id is not in the set.
   */
  scrollToRow: (
    rowId: DataTableRowId,
    options?: DataTableScrollToRowOptions,
  ) => boolean
  /** Sets the scroll offset, clamped to the scrollable range. */
  scrollToOffset: (
    offset: number,
    options?: DataTableScrollToOffsetOptions,
  ) => void
  /** Current scroll offset in pixels (0 before mount). */
  getScrollOffset: () => number
  /**
   * Forgets probe results for the given rows (all rows when omitted) and
   * drops a pending Tab-search continuation. Never mounts, scrolls, or moves
   * focus.
   */
  invalidateTabbableCache: (rowIds?: readonly DataTableRowId[]) => void
}

/*
 * Standalone composable (virtualization spec "Standalone composable"): the
 * same viewport behavior for layouts built on `useGhostDataTable` without
 * the `GhostDataTable` root.
 */

/** Options for {@link useGhostDataTableVirtualizer}. */
export interface UseGhostDataTableVirtualizerOptions<TData> {
  /**
   * The columns passed to `useGhostDataTable`. Required: a new array
   * reference is how the virtualizer sees a column-set change, which clears
   * measured heights and probe results. Replace the array instead of
   * editing it in place.
   */
  columns: MaybeRefOrGetter<readonly DataTableColumnDef<TData>[]>
  /** See {@link GhostDataTableViewportProps.rowHeight}. */
  rowHeight: MaybeRefOrGetter<number>
  /** See {@link GhostDataTableViewportProps.rowHeightMode}. @default 'fixed' */
  rowHeightMode?: MaybeRefOrGetter<DataTableRowHeightMode | undefined>
  /** See {@link GhostDataTableViewportProps.overscan}. @default 5 */
  overscan?: MaybeRefOrGetter<number | undefined>
  /** See {@link GhostDataTableViewportProps.initialRowCount}. @default 20 */
  initialRowCount?: MaybeRefOrGetter<number | undefined>
  /** Accessible name of the scroll region. Pass this or `labelledby`. */
  label?: MaybeRefOrGetter<string | undefined>
  /** Id of a visible label for the scroll region; wins over `label`. */
  labelledby?: MaybeRefOrGetter<string | undefined>
  /**
   * See {@link GhostDataTableViewportProps.rowHasTabbable}. Receives the
   * row model entry. Called fresh at search time, so it may read refs.
   */
  rowHasTabbable?: ((row: DataTableRow<TData>) => boolean) | undefined
  /** See {@link GhostDataTableViewportProps.tabSearchLimit}. @default 200 */
  tabSearchLimit?: MaybeRefOrGetter<number | undefined>
  /** See {@link GhostDataTableViewportProps.footerRowCount}. @default 0 */
  footerRowCount?: MaybeRefOrGetter<number | undefined>
}

/**
 * Attributes and listeners for the scroll element of a standalone layout.
 * Bind them with `v-bind` together with `:ref="setViewportElement"`, and
 * give the element a bounded block size.
 */
export interface DataTableViewportElementProps {
  role: 'region'
  tabindex: 0
  'aria-label'?: string
  'aria-labelledby'?: string
  'data-part': 'viewport'
  /** Functional styles only; merged with a consumer `style` by `v-bind`. */
  style: { overflow: 'auto'; overflowAnchor: 'none' }
  onScrollPassive: () => void
  onFocusin: (event: FocusEvent) => void
  onFocusout: (event: FocusEvent) => void
  onKeydown: (event: KeyboardEvent) => void
}

/**
 * Attributes for the trailing focus catcher. Render
 * `<span v-bind="focusCatcherProps" />` as the scroll element's last
 * child, after the table. The props carry a function `ref`.
 */
export interface DataTableFocusCatcherProps {
  ref: (element: unknown) => void
  'data-part': 'focus-catcher'
  /** `-1` on the server, in the first client render, and while focus is inside. */
  tabindex: 0 | -1
  style: {
    display: 'block'
    inlineSize: '0'
    blockSize: '0'
    overflow: 'hidden'
    pointerEvents: 'none'
  }
}

/** Position attributes for a data row of a standalone layout. */
export interface DataTableRowVirtualProps {
  /** Omitted when the row is not in the windowed set. */
  'aria-rowindex'?: number
  /** Display position the viewport measures and searches by. */
  'data-virtual-index'?: number
}

/** Position attributes for the open detail row of a standalone layout. */
export interface DataTableDetailRowVirtualProps extends DataTableRowVirtualProps {
  'data-detail-row': 'true'
}

/** Attributes for the `<table>` of a standalone layout. */
export interface DataTableRowCountProps {
  /** Omitted while the windowed set is empty (every row is in the DOM). */
  'aria-rowcount'?: number
}

/** Return value of {@link useGhostDataTableVirtualizer}. */
export interface UseGhostDataTableVirtualizerReturn<TData> {
  /** Attributes and listeners for the scrolling element. */
  viewportProps: ComputedRef<DataTableViewportElementProps>
  /** Attributes for the last child of the scrolling element, which keeps Tab working past the rendered rows. */
  focusCatcherProps: ComputedRef<DataTableFocusCatcherProps>
  /** Template ref for the scroll element (an element or a component instance). */
  setViewportElement: (element: unknown) => void
  /** Rows of the window and spacers in DOM order, like the root's `virtualItems`. */
  virtualItems: ComputedRef<DataTableVirtualItem<TData, DataTableRow<TData>>[]>
  /** The rows to render and the space around them. */
  virtualRange: ComputedRef<DataTableVirtualRange>
  /** Bind on each data row's `<tr>`. */
  getRowVirtualProps: (rowId: DataTableRowId) => DataTableRowVirtualProps
  /** Bind on a row's open detail `<tr>`, so it is measured and searched with its row. */
  getDetailRowVirtualProps: (
    rowId: DataTableRowId,
  ) => DataTableDetailRowVirtualProps
  /** Bind on the header row: `aria-rowindex="1"`. */
  headerRowProps: ComputedRef<DataTableHeaderRowProps>
  /** Bind on the `<table>`. */
  rowCountProps: ComputedRef<DataTableRowCountProps>
  /** Attributes for a footer row. */
  getFooterRowProps: (k: number) => DataTableFooterRowProps
  /** Scrolls to a row. */
  scrollToRow: GhostDataTableViewportExposed['scrollToRow']
  /** Scrolls to an offset in pixels. */
  scrollToOffset: GhostDataTableViewportExposed['scrollToOffset']
  /** The scroll offset in pixels. */
  getScrollOffset: GhostDataTableViewportExposed['getScrollOffset']
  /** Looks for focusable content again, in some rows or in all of them. */
  invalidateTabbableCache: GhostDataTableViewportExposed['invalidateTabbableCache']
}
