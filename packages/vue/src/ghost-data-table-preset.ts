import type { HTMLAttributes } from 'vue'

import type {
  DataTablePaginationState,
  DataTableRowId,
  DataTableSlotRow,
  DataTableSelectAllMatchingOptions,
  DataTableSelection,
  DataTableSelectionCountKind,
} from './ghost-data-table'
import type { GhostEmptyStateHeadingLevel } from './ghost-empty-state'
import type {
  DataTableColumnRow,
  DataTableTableColumnRef,
  GhostDataTableTableProps,
  GhostDataTableTableSlots,
} from './ghost-data-table-table'
import type {
  DataTableRowHeightMode,
  GhostDataTableViewportExposed,
} from './ghost-data-table-viewport'

/*
 * GhostDataTablePreset (GHO-246; spec "Default rendering convenience" and
 * example (a′)). The batteries-included headless renderer: global search,
 * selection and expansion columns, sort buttons, empty row, and detail rows,
 * wired through the same root bindings as GhostDataTableTable and a manual
 * composition. Unstyled; it ships from `@ghostvue/vue` only.
 */

/** Props of the `#detail` slot: the expanded row. */
export interface GhostDataTablePresetDetailSlotProps<TData> {
  /** The app's row record. */
  row: TData
  /** Stable row id from `getRowId`. */
  rowId: DataTableRowId
  /** 0-based index in the app's `data`. */
  rowIndex: number
}

/** Props of the `#search` slot, which replaces the default search field. */
export interface GhostDataTablePresetSearchSlotProps {
  /** Current global filter as text (`''` when cleared). */
  value: string
  /** Commits a global filter through the root (resets the page on server filtering). */
  setValue: (value: string) => void
  /** The preset's `searchLabel`. */
  label: string
  /** `true` while the parent `GhostDataTable` is disabled. */
  disabled: boolean
}

/**
 * State and commands for an opted-in `bulkActions` slot. The slot renders
 * while the selection is non-empty: explicit ids, or any `query` selection.
 */
export interface GhostDataTablePresetBulkActionsSlotProps {
  /**
   * Explicitly selected ids, including selections on other server pages.
   * Treat the IDs as read-only. `[]` for a `query` selection: send
   * `selection` to a bulk action instead.
   */
  selectedRowIds: readonly DataTableRowId[]
  /**
   * Count of all selected IDs. With `enableQuerySelection`, the root's
   * `selectedCount`: `rowCount - excludedIds.length` in `query` mode, worded
   * by `selectedCountKind`.
   */
  selectedCount: number
  /** Clears all selections while selection is enabled and the table is operable. */
  clearSelection: () => void
  /** The selection an action sends. Branch on `mode`. */
  selection: DataTableSelection
  /** `excludedIds.length` in `query` mode; `0` otherwise. */
  excludedCount: number
  /**
   * How exact `selectedCount` is: show "2,300 selected" for `'exact'`,
   * "At least 2,298 selected" for `'atLeast'`, and "About 2,300 selected"
   * for `'estimate'`.
   */
  selectedCountKind: DataTableSelectionCountKind
  /** Whether the visible page is fully selected and more rows match. */
  canSelectAllMatching: boolean
  /**
   * Extends the selection to every row matching the committed filters. If
   * the focused control unmounts as a result, focus moves to the first
   * tabbable element in the bar. Keep one mounted button whose label
   * switches between the opt-in and Clear selection so focus never moves.
   */
  selectAllMatching: (options?: DataTableSelectAllMatchingOptions) => void
}

/** Pager state for an opted-in `footer` slot. */
export interface GhostDataTablePresetFooterSlotProps {
  /** Effective 1-based pagination. */
  pagination: DataTablePaginationState
  /** Effective page count, including one page for an empty result. */
  pageCount: number
  /** Filtered local count or server-supplied total. */
  rowCount: number
  /** Commits a page change through the root and emits its usual events. */
  setPageIndex: (pageIndex: number) => void
}

/**
 * Props of an opted-in `expandIndicator` slot, which replaces the expand
 * button's default `▸` / `▾` glyph with consumer artwork.
 */
export interface GhostDataTablePresetExpandIndicatorSlotProps {
  /** Whether the row is expanded; changes together with `aria-expanded`. */
  expanded: boolean
}

interface GhostDataTablePresetLayoutSlots {
  /** Start of the toolbar row, before the search field. */
  toolbarStart?: () => unknown
  /** End of the toolbar row, after the search field. */
  toolbarEnd?: () => unknown
  /** Actions for the selected rows. Shown while rows are selected. */
  bulkActions?: (props: GhostDataTablePresetBulkActionsSlotProps) => unknown
  /** Content after the table, such as pagination. */
  footer?: (props: GhostDataTablePresetFooterSlotProps) => unknown
  /**
   * Text under the empty-state title while no rows render. The title stays
   * `emptyTitle`, so the empty row keeps one heading.
   */
  emptyDescription?: () => unknown
  /** Controls in the empty state, such as a button that clears filters. */
  emptyActions?: () => unknown
  /**
   * Decorative artwork inside each row's expand button, in place of the
   * default glyph. The preset wraps it in an `aria-hidden`
   * `data-part="expand-indicator"` span, so the button keeps its
   * `rowExpansionLabel` name and a themed preset drops its painted mark.
   */
  expandIndicator?: (
    props: GhostDataTablePresetExpandIndicatorSlotProps,
  ) => unknown
}

/** Opt-in layout regions of {@link GhostDataTablePreset}. */
export type GhostDataTablePresetLayoutSlotName =
  keyof GhostDataTablePresetLayoutSlots

/**
 * Typed cell slots plus the legacy structure slots and opted-in layout slots.
 * A new layout name keeps its cell signature until it is enabled via `layoutSlots`.
 */
export type GhostDataTablePresetSlots<
  TColumns extends readonly DataTableTableColumnRef[],
  TLayout extends GhostDataTablePresetLayoutSlotName = never,
  THeader extends string = never,
> = Omit<GhostDataTableTableSlots<TColumns, THeader>, NoInfer<TLayout>> &
  Pick<GhostDataTablePresetLayoutSlots, NoInfer<TLayout>> & {
    /** Content of an expanded row's detail `<tr>` (one cell spanning the row). */
    detail?: (
      props: GhostDataTablePresetDetailSlotProps<
        DataTableColumnRow<TColumns[number]>
      >,
    ) => unknown
    /** Rendered before the search field and the table. */
    toolbar?: () => unknown
    /** Replaces the default search field (for example to debounce input). */
    search?: (props: GhostDataTablePresetSearchSlotProps) => unknown
  }

/**
 * Opt-in row virtualization for {@link GhostDataTablePreset}. The preset
 * wraps only its table in a `GhostDataTableViewport` with these settings;
 * the toolbar, search field, and footer stay outside the scroll region. See
 * `GhostDataTableViewportProps` for each field. There is no
 * `footerRowCount`, because the preset renders no `<tfoot>`.
 */
export interface GhostDataTablePresetVirtualization<TData = unknown> {
  rowHeight: number
  /** @default 'fixed' */
  rowHeightMode?: DataTableRowHeightMode
  /** @default 5 */
  overscan?: number
  /** @default 20 */
  initialRowCount?: number
  /** Accessible name of the scroll region. Defaults to the root's name. */
  label?: string
  rowHasTabbable?: ((row: DataTableSlotRow<TData>) => boolean) | undefined
  /** @default 200 */
  tabSearchLimit?: number
  /**
   * `class` and `style` for the viewport element, merged with its own class
   * and functional styles. Give the viewport its bounded block size here.
   * Its role, name, `tabindex`, and listeners are not overridable.
   */
  viewportAttrs?: Pick<HTMLAttributes, 'class' | 'style'>
}

/**
 * Members exposed on a {@link GhostDataTablePreset} template ref. With
 * `virtualization` set and the viewport mounted, each delegates to the
 * viewport. Otherwise the preset has no scroll container of its own:
 * `getScrollOffset()` returns `0`, `scrollToRow()` returns `false`, and the
 * others do nothing. None of them scrolls an ancestor or the document.
 */
export type GhostDataTablePresetExposed = Pick<
  GhostDataTableViewportExposed,
  | 'scrollToRow'
  | 'scrollToOffset'
  | 'getScrollOffset'
  | 'invalidateTabbableCache'
>

/** Text of {@link GhostDataTablePreset}. Pass only the members you change. */
export interface GhostDataTablePresetMessages {
  /**
   * Announced after a range changed more than one row. `count` is the number of
   * rows that changed. "3 more rows selected" or "3 rows cleared"
   */
  rangeSelected: (count: number, selected: boolean) => string
}

/** Props for {@link GhostDataTablePreset}. */
export interface GhostDataTablePresetProps<
  TColumns extends readonly DataTableTableColumnRef[],
  TLayout extends GhostDataTablePresetLayoutSlotName = never,
  THeader extends string = never,
> extends GhostDataTableTableProps<TColumns, THeader> {
  /**
   * Opt into the named layout slots on this preset: `toolbarStart`,
   * `toolbarEnd`, `bulkActions`, `footer`, `emptyDescription`,
   * `emptyActions`, and `expandIndicator`. Omit to keep every layout slot
   * name available for cells.
   */
  layoutSlots?: readonly TLayout[]
  /**
   * Visible title of the `GhostEmptyState` shown when no rows render.
   * @default 'No results'
   */
  emptyTitle?: string
  /**
   * Heading level of the empty-state title. Match the page outline (axe
   * `heading-order`): one below the nearest heading above the table.
   * @default 3
   */
  emptyHeadingLevel?: GhostEmptyStateHeadingLevel
  /** Visible label of the default search field. @default 'Search' */
  searchLabel?: string
  /**
   * Accessible name of the selection column header (`aria-label` on the
   * `<th>`, which holds only the select-all checkbox). @default 'Selection'
   */
  selectionHeaderLabel?: string
  /**
   * Accessible name of the expansion column header (visually hidden text in
   * the `<th>`). @default 'Details'
   */
  expansionHeaderLabel?: string
  /**
   * Shows the search field (or `#search` slot). Defaults to `true` when any
   * column takes part in the global filter (an accessor and
   * `enableColumnFilter !== false`).
   */
  showGlobalFilter?: boolean | undefined
  /** Accessible name of the select-all checkbox. @default 'Select all rows' */
  selectAllLabel?: string
  /**
   * Accessible name of a row's selection checkbox.
   * @default (rowId) => `Select row ${rowId}`
   */
  rowSelectionLabel?: (rowId: DataTableRowId) => string
  /**
   * Accessible name of a row's expand button.
   * @default (rowId) => `Show details for ${rowId}`
   */
  rowExpansionLabel?: (rowId: DataTableRowId) => string
  /**
   * Lets people change several rows at once: `Shift`+click or `Shift+Space` on
   * a row checkbox gives every displayed row since the last toggled one the
   * same state. Needs `enableRowSelection` on the root. Rows are not lockable,
   * so a range can include any of them. Say in the page that it works, because
   * nothing in the table shows it.
   * @default false
   */
  enableRangeSelection?: boolean
  /** Replaces the text of announcements. Omitted members keep their default. */
  messages?: Partial<GhostDataTablePresetMessages> | undefined
  /**
   * Opts the table into row virtualization: only the rows near the visible
   * area are mounted. The table must use `table-layout: fixed` and no row
   * spacing, and `viewportAttrs` must give the viewport a bounded block
   * size. Pair it with `enablePagination: false` on the root to scroll the
   * whole local set.
   */
  virtualization?:
    | GhostDataTablePresetVirtualization<DataTableColumnRow<TColumns[number]>>
    | undefined
}
