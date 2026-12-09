import type {
  DataTableRowId,
  DataTableSlotRow,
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
