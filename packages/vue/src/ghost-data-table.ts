import type { ComputedRef, MaybeRefOrGetter, VNodeChild } from 'vue'

import type { dataTableSpacerKeys } from './data-table-spacer-keys'

/*
 * Phase-one DataTable contracts (docs/components/data-table-spec.md §Types,
 * ADR 0014). The `DataTable*` names mirror the spec verbatim so the later
 * GhostDataTable root, renderer, and column helpers share one vocabulary.
 */

/** Stable primary key for selection, expansion, and reactivity-safe maps */
export type DataTableRowId = string | number

/** Direction of a column in the current sort; `false` is unsorted. */
export type DataTableSortDirection = 'asc' | 'desc' | false

/**
 * One sorting entry. Array order is priority: `sorting[0]` is the primary
 * sort. Only the first entry is honored unless `enableMultiSort` is `true`.
 */
export interface DataTableColumnSort {
  id: string
  desc: boolean
}

/**
 * One column filter. Inactive when `value` is `undefined`, `null`, or `''`
 * (see the default filtering contract in the DataTable spec).
 */
export interface DataTableColumnFilter {
  id: string
  value: unknown
}

export interface DataTablePaginationState {
  /** 1-based page index (matches GhostPagination) */
  pageIndex: number
  pageSize: number
}

/** Snapshot of every dimension that can trigger a server refetch */
export interface DataTableQueryState {
  sorting: DataTableColumnSort[]
  columnFilters: DataTableColumnFilter[]
  globalFilter: unknown
  pagination: DataTablePaginationState
}

/**
 * Consumer-owned column definition. The composable reads it but never mutates
 * it. `enableSorting` and `enableColumnFilter` default to enabled when the
 * column has an accessor; set either to `false` to opt the column out.
 */
export interface DataTableColumnDef<TData> {
  id: string
  header?: string
  accessorKey?: keyof TData & string
  accessorFn?: (row: TData, index: number) => unknown
  /** Headless render hook; Vue accepts VNodeChild from setup render functions */
  /** Render hook: invoke as `cell(context)` — not a Vue component (`<component :is>`) */
  cell?: (context: DataTableCellContext<TData>) => VNodeChild
  enableSorting?: boolean
  enableColumnFilter?: boolean
  /**
   * Placement of `null` / `undefined` values while sorting. Without a
   * `sortFn`, `NaN` and invalid dates are placed the same way.
   * @default 'last'
   */
  sortUndefined?: 'first' | 'last' | false
  /**
   * Local comparator; replaces the default value comparator for this column.
   * The default puts numbers and bigints first, then dates, text, booleans,
   * and other values, and compares values only within one of these groups.
   */
  sortFn?: (rowA: TData, rowB: TData, columnId: string) => number
  /** Local predicate; replaces the default column-filter matcher for this column. */
  filterFn?: (row: TData, columnId: string, filterValue: unknown) => boolean
  /** Opaque consumer metadata; the composable never reads it. */
  meta?: Record<string, unknown>
}

export interface DataTableCellContext<TData> {
  /** The app's row record. */
  row: TData
  /** Stable row id from `getRowId`. */
  rowId: DataTableRowId
  /** 0-based index in the app's `data`. */
  rowIndex: number
  /** Definition of the cell's column. */
  column: DataTableColumnDef<TData>
  /** Runtime value is unknown; use accessorKey for typed access in templates */
  getValue: () => unknown
}

/** Required row identity callback; there is no index fallback in any build. */
export type DataTableGetRowId<TData> = (
  row: TData,
  index: number,
) => DataTableRowId

export interface DataTableStateChangePayload {
  /**
   * Monotonic id minted by the table for this emit (including `retry()`).
   * Pass it to {@link UseGhostDataTableServerRequestReturn.begin} and gate
   * every response write with `isLatest(requestId)`. Consumers never mint ids.
   */
  requestId: number
  /** What the user last changed */
  trigger: keyof DataTableQueryState
  /** Full query after reset/coalescence rules; sole source for server fetches */
  query: DataTableQueryState
}

/**
 * One entry of a DataTable row model. Field names match
 * {@link DataTableCellContext} so renderers can spread them into cell contexts.
 */
export interface DataTableRow<TData> {
  /** The consumer row object (never cloned or mutated). */
  row: TData
  /** `getRowId(row, rowIndex)`. */
  rowId: DataTableRowId
  /** Index of `row` in the `data` array that was passed in. */
  rowIndex: number
}

/** Header select-all state over the select-all target (see the DataTable spec). */
export interface DataTableHeaderSelectionState {
  /** Every row in the target set is selected (and the set is not empty). */
  allSelected: boolean
  /** Some, but not all, rows in the target set are selected (`indeterminate`). */
  someSelected: boolean
}

/*
 * Query-wide server selection (spec "Query-wide server selection
 * amendment", decisions QS1-QS10). A `query` selection describes the rows
 * instead of listing them: the server filters that define membership plus
 * the ids the operator excluded. Only the server can expand it.
 */

/**
 * Filters that define query-selection membership. Sorting and pagination are
 * left out because they do not change which rows match. A deep, frozen
 * snapshot taken by `selectAllMatching()`; it never shares references with
 * the committed filters.
 */
export interface DataTableSelectionQuery {
  /**
   * Active entries of the committed `columnFilters`, in order. Values hold
   * only primitives, frozen arrays, and frozen plain objects: each `Date` is
   * stored as its ISO 8601 string (`toISOString()`).
   */
  readonly columnFilters: readonly DataTableColumnFilter[]
  /**
   * The committed `globalFilter`, with `undefined` and `''` normalized to
   * `null` so the snapshot round-trips through JSON unchanged.
   */
  readonly globalFilter: unknown
}

/** Explicit ids: the `selectedRowIds` contract. */
export interface DataTableIdSelection {
  mode: 'ids'
  ids: readonly DataTableRowId[]
}

/** Every row matching `query` on the server, minus `excludedIds`. */
export interface DataTableQuerySelection {
  mode: 'query'
  query: DataTableSelectionQuery
  /** Rows the operator unchecked after opting in, in the order they were excluded. */
  excludedIds: readonly DataTableRowId[]
  /** `rowCount` when the operator opted in. Never updated afterwards. */
  matchCount: number
  /** `rowCountExact` when the operator opted in. */
  matchCountExact: boolean
  /**
   * Opaque app token passed to `selectAllMatching()`, such as a request or
   * audit correlation id. It must not change which rows the action touches.
   */
  queryKey?: string
}

/**
 * Selection model of a table with `enableQuerySelection`. Branch on `mode`:
 * an `ids` selection is a complete list, a `query` selection is a
 * description only the server can expand.
 */
export type DataTableSelection = DataTableIdSelection | DataTableQuerySelection

/**
 * How exact `selectedCount` is. `'exact'` for explicit ids and for a query
 * selection with no exclusions and an exact `rowCount`; `'atLeast'` once a
 * row is excluded (an excluded row may have left the query since);
 * `'estimate'` when `rowCountExact` is `false`.
 */
export type DataTableSelectionCountKind = 'exact' | 'atLeast' | 'estimate'

/** Options of `selectAllMatching()`. */
export interface DataTableSelectAllMatchingOptions {
  /** Stored on the selection as opaque correlation metadata; never compared. */
  queryKey?: string
}

/** Input of `selectionAnnouncementLabel`. */
export interface DataTableSelectionAnnouncementContext {
  /**
   * `page-selected`: a user action made the visible page fully selected and
   * every matching row can be selected. `all-matching`:
   * `selectAllMatching()` ran. `cleared`: the selection was cleared through
   * `clearSelection()` or `resetRowSelection()`. `filter-changed`: a filter
   * committed through the table cleared a query selection.
   */
  reason: 'page-selected' | 'all-matching' | 'cleared' | 'filter-changed'
  /** `selectedCount` after the action. */
  count: number
  /** Current `rowCount`. */
  matchCount: number
  /** How exact `count` is (`selectedCountKind`). */
  countKind: DataTableSelectionCountKind
  /** `rowCountExact`, which describes `matchCount`. */
  matchCountExact: boolean
}

/** Options shared by every {@link useGhostDataTable} configuration. */
export interface UseGhostDataTableBaseOptions<TData> {
  /**
   * Consumer-owned rows. Read by reference only: never cloned, deep-watched, or
   * mutated. A new array reference re-runs processing and the pruning and
   * clamping rules.
   */
  data: MaybeRefOrGetter<readonly TData[]>
  /** Consumer-owned column definitions. Not mutated. */
  columns: MaybeRefOrGetter<readonly DataTableColumnDef<TData>[]>
  /** Required in every build; there is no index fallback. */
  getRowId: DataTableGetRowId<TData>
  /** When `true`, `data` arrives globally sorted; local sorting is skipped. @default false */
  manualSorting?: MaybeRefOrGetter<boolean | undefined>
  /** When `true`, `data` arrives globally filtered; local filtering is skipped. @default false */
  manualFiltering?: MaybeRefOrGetter<boolean | undefined>
  /** Optional page-count override; otherwise `max(1, ceil(rowCount / pageSize))`. */
  pageCount?: MaybeRefOrGetter<number | undefined>
  /** When `false`, selection APIs are inert. @default false */
  enableRowSelection?: MaybeRefOrGetter<boolean | undefined>
  /** When `false`, expansion APIs are inert. @default false */
  enableRowExpansion?: MaybeRefOrGetter<boolean | undefined>
  /** When `false`, expanding one row collapses the others. @default true */
  allowMultipleExpanded?: MaybeRefOrGetter<boolean | undefined>
  /** Busy flag for renderers (`aria-busy`). Does not affect processing. @default false */
  loading?: MaybeRefOrGetter<boolean | undefined>
  /** Makes sort, selection, and expansion toggles inert. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>
  /**
   * Opts the table into multi-column sorting. When `false`, `sorting` is
   * capped to one entry exactly as in single-column sorting. @default false
   */
  enableMultiSort?: MaybeRefOrGetter<boolean | undefined>
  /**
   * Cap on simultaneously sorted columns while `enableMultiSort` is `true`.
   * Values below 1 or non-finite values normalize to 1; fractions floor.
   * `undefined` allows every sortable column.
   */
  maxMultiSortColCount?: MaybeRefOrGetter<number | undefined>

  /**
   * Controlled sorting in priority order. Only the first entry is honored
   * unless `enableMultiSort` is `true`. Omit for uncontrolled.
   */
  sorting?: MaybeRefOrGetter<DataTableColumnSort[] | undefined>
  /** Initial uncontrolled sorting. @default [] */
  defaultSorting?: MaybeRefOrGetter<DataTableColumnSort[] | undefined>
  /** Controlled column filters. Omit for uncontrolled. */
  columnFilters?: MaybeRefOrGetter<DataTableColumnFilter[] | undefined>
  /** Initial uncontrolled column filters. @default [] */
  defaultColumnFilters?: MaybeRefOrGetter<DataTableColumnFilter[] | undefined>
  /** Controlled global filter. Omit for uncontrolled. */
  globalFilter?: MaybeRefOrGetter<unknown>
  /** Initial uncontrolled global filter. @default undefined */
  defaultGlobalFilter?: MaybeRefOrGetter<unknown>
  /**
   * When `false`, a local table shows every filtered and sorted row as one
   * page: `getRowModel()` returns `getPrePaginationRowModel()`, `pageCount`
   * is `1`, `pagination` reads as page 1, and the `pagination` v-model is
   * ignored (page actions neither write it nor emit). Ignored with
   * `manualPagination: true`, where `data` is the server page.
   * @default true
   */
  enablePagination?: MaybeRefOrGetter<boolean | undefined>
  /** Controlled pagination (1-based `pageIndex`). Omit for uncontrolled. */
  pagination?: MaybeRefOrGetter<DataTablePaginationState | undefined>
  /** Initial uncontrolled pagination. @default { pageIndex: 1, pageSize: 10 } */
  defaultPagination?: MaybeRefOrGetter<DataTablePaginationState | undefined>
  /** Controlled selected row ids. Omit for uncontrolled. */
  selectedRowIds?: MaybeRefOrGetter<DataTableRowId[] | undefined>
  /** Initial uncontrolled selected row ids. @default [] */
  defaultSelectedRowIds?: MaybeRefOrGetter<DataTableRowId[] | undefined>
  /** Controlled expanded row ids. Omit for uncontrolled. */
  expandedRowIds?: MaybeRefOrGetter<DataTableRowId[] | undefined>
  /** Initial uncontrolled expanded row ids. @default [] */
  defaultExpandedRowIds?: MaybeRefOrGetter<DataTableRowId[] | undefined>
  /**
   * Turns on the `selection` model and `selectAllMatching()`. Requires
   * `enableRowSelection`, `manualPagination`, and `manualFiltering`;
   * without both manual flags it warns in development and the opt-in stays
   * inert. While `true`, `selection` is the source of truth and
   * `selectedRowIds` is a read-only projection (`[]` in `query` mode).
   * @default false
   */
  enableQuerySelection?: MaybeRefOrGetter<boolean | undefined>
  /** Controlled selection. Read only while `enableQuerySelection` is `true`. */
  selection?: MaybeRefOrGetter<DataTableSelection | undefined>
  /** Initial uncontrolled selection. @default { mode: 'ids', ids: [] } */
  defaultSelection?: MaybeRefOrGetter<DataTableSelection | undefined>
  /**
   * Set to `false` when the server's `rowCount` is an estimate. Query
   * selection counts and default labels then avoid exact numbers, and a
   * `pageCount` override is ignored. `rowCount` still bounds pagination, so
   * it must cover every row already reached plus one while more rows
   * follow. Read only while `enableQuerySelection` is `true`.
   * @default true
   */
  rowCountExact?: MaybeRefOrGetter<boolean | undefined>

  /** `update:sorting` writer. */
  onSortingChange?: (sorting: DataTableColumnSort[]) => void
  /** `update:columnFilters` writer. */
  onColumnFiltersChange?: (columnFilters: DataTableColumnFilter[]) => void
  /** `update:globalFilter` writer. */
  onGlobalFilterChange?: (globalFilter: unknown) => void
  /** `update:pagination` writer. */
  onPaginationChange?: (pagination: DataTablePaginationState) => void
  /** `update:selectedRowIds` writer. */
  onSelectedRowIdsChange?: (selectedRowIds: DataTableRowId[]) => void
  /** `update:expandedRowIds` writer. */
  onExpandedRowIdsChange?: (expandedRowIds: DataTableRowId[]) => void
  /**
   * `update:selection` writer. Selection changes never emit `stateChange`
   * and never cause a fetch.
   */
  onSelectionChange?: (selection: DataTableSelection) => void
  /**
   * Fired once per action that changes the server query (a dimension whose
   * `manual*` flag is `true`), after every `on*Change` writer and reset rule
   * for that action. Fetch from `payload.query` only.
   */
  onStateChange?: (payload: DataTableStateChangePayload) => void
}

/** Local pagination: the composable slices the processed rows itself. */
export interface UseGhostDataTableLocalPaginationOptions<
  TData,
> extends UseGhostDataTableBaseOptions<TData> {
  /** `data` holds the full set; the composable slices pages. @default false */
  manualPagination?: MaybeRefOrGetter<false | undefined>
  /** Ignored for local pagination; derived from the filtered row count. */
  rowCount?: MaybeRefOrGetter<number | undefined>
}

/** Server pagination: `data` holds one page and `rowCount` is required. */
export interface UseGhostDataTableManualPaginationOptions<
  TData,
> extends UseGhostDataTableBaseOptions<TData> {
  /** When `true`, `data` is one page of rows. */
  manualPagination: MaybeRefOrGetter<boolean | undefined>
  /** Total rows matching the query on the server. Required with `manualPagination`. */
  rowCount: MaybeRefOrGetter<number>
}

/**
 * Options for {@link useGhostDataTable}. `rowCount` is required whenever
 * `manualPagination` may be `true` (`pageCount` alone is insufficient).
 */
export type UseGhostDataTableOptions<TData> =
  | UseGhostDataTableLocalPaginationOptions<TData>
  | UseGhostDataTableManualPaginationOptions<TData>

/** State, row models, and actions returned by {@link useGhostDataTable}. */
export interface UseGhostDataTableReturn<TData> {
  /** Authoritative sorting (controlled prop or internal state). */
  sorting: ComputedRef<DataTableColumnSort[]>
  columnFilters: ComputedRef<DataTableColumnFilter[]>
  globalFilter: ComputedRef<unknown>
  /** Effective pagination; `pageIndex` is clamped to `[1, pageCount]`. */
  pagination: ComputedRef<DataTablePaginationState>
  selectedRowIds: ComputedRef<DataTableRowId[]>
  expandedRowIds: ComputedRef<DataTableRowId[]>
  /** Server `rowCount` with `manualPagination`; otherwise the filtered row count. */
  rowCount: ComputedRef<number>
  /** `pageCount` override, or `max(1, ceil(rowCount / pageSize))`. */
  pageCount: ComputedRef<number>
  /** Full current query using the effective (clamped) pagination. */
  query: ComputedRef<DataTableQueryState>
  loading: ComputedRef<boolean>
  disabled: ComputedRef<boolean>
  /**
   * Resolved `enableRowSelection`. Selection is still inert while
   * {@link disabled} is `true`.
   */
  rowSelectionEnabled: ComputedRef<boolean>
  /**
   * Resolved `enableRowExpansion`. Expansion is still inert while
   * {@link disabled} is `true`.
   */
  rowExpansionEnabled: ComputedRef<boolean>
  /** Select-all state over the same id set as {@link toggleAllRowsSelected}. */
  headerSelectionState: ComputedRef<DataTableHeaderSelectionState>

  /** Every `data` row with its id, in source order. */
  getCoreRowModel: () => readonly DataTableRow<TData>[]
  /** Core rows after local sorting (identity when sorting is manual). */
  getSortedRowModel: () => readonly DataTableRow<TData>[]
  /** Sorted rows after local filtering (identity when filtering is manual). */
  getFilteredRowModel: () => readonly DataTableRow<TData>[]
  /** Sort + filter on the processing input, before the pagination slice. */
  getPrePaginationRowModel: () => readonly DataTableRow<TData>[]
  /** Rows to render: the local page slice, or the processed server page. */
  getRowModel: () => readonly DataTableRow<TData>[]
  /** Alias of {@link getRowModel} in phase one (same reference). */
  getPaginationRowModel: () => readonly DataTableRow<TData>[]
  /**
   * Rows of {@link getRowModel} that are selected: listed ids, or loaded rows
   * that are not excluded in `query` mode (display only).
   */
  getSelectedRowModel: () => readonly DataTableRow<TData>[]

  /** Resolved `enableMultiSort`. */
  enableMultiSort: ComputedRef<boolean>
  /** Direction of `columnId` among the active sort entries. */
  getSortDirection: (columnId: string) => DataTableSortDirection
  /** 0-based priority of `columnId` in the active sort (`0` is primary), or `-1`. */
  getSortIndex: (columnId: string) => number
  /** Whether `columnId` can be sorted (accessor or `sortFn`, `enableSorting !== false`). */
  canSort: (columnId: string) => boolean
  /**
   * Commits `sorting` after keeping the first entry per column id and capping
   * it to one entry (or to `maxMultiSortColCount` with `enableMultiSort`).
   */
  setSorting: (sorting: DataTableColumnSort[]) => void
  /**
   * Single-column cycle by default: none → asc → desc → none, and a column
   * that is not the primary sort starts alone, ascending. With
   * `enableMultiSort` and `multi === true`, adds the column at the lowest
   * priority, flips it from asc to desc in place, or removes it from desc.
   * Inert when disabled or when the column cannot sort.
   */
  toggleSorting: (columnId: string, multi?: boolean) => void
  /** Clears every sort entry. No-op when nothing is sorted. */
  clearSorting: () => void
  setColumnFilters: (columnFilters: DataTableColumnFilter[]) => void
  /** Sets (or clears with `undefined` / `null` / `''`) one column filter. */
  setColumnFilter: (columnId: string, value: unknown) => void
  setGlobalFilter: (globalFilter: unknown) => void
  /** Commits pagination; a `pageSize` change resets `pageIndex` to 1. */
  setPagination: (pagination: DataTablePaginationState) => void
  setPageIndex: (pageIndex: number) => void
  setPageSize: (pageSize: number) => void

  /**
   * Effective selection. Without `enableQuerySelection` it is always an
   * `ids` selection that mirrors `selectedRowIds`.
   */
  selection: ComputedRef<DataTableSelection>
  /**
   * `ids.length` in `ids` mode. In `query` mode,
   * `max(0, rowCount - excludedIds.length)` with the current `rowCount`;
   * {@link selectedCountKind} says how exact it is.
   */
  selectedCount: ComputedRef<number>
  /** Always `'exact'` in `ids` mode. See {@link DataTableSelectionCountKind}. */
  selectedCountKind: ComputedRef<DataTableSelectionCountKind>
  /**
   * `true` when query selection is enabled and operable, the selection is in
   * `ids` mode, at least one row is visible and every visible row is
   * selected, the committed filters and visible row ids are JSON-safe, and
   * `rowCount` exceeds the visible row count (or is an estimate).
   */
  canSelectAllMatching: ComputedRef<boolean>
  /**
   * Replaces the selection with a `query` selection built from a frozen
   * snapshot of the committed filters, `rowCount`, and `rowCountExact`.
   * Inert unless {@link canSelectAllMatching}.
   */
  selectAllMatching: (options?: DataTableSelectAllMatchingOptions) => void
  /**
   * Polite live-region text for the last selection action, while
   * `enableQuerySelection` is `true`. Empty on SSR, mount, after prop-driven
   * changes, and once the selection no longer matches the announced state.
   */
  selectionAnnouncement: ComputedRef<string>

  /** In `query` mode, `true` for a loaded row whose id is not excluded. */
  isRowSelected: (rowId: DataTableRowId) => boolean
  /**
   * Toggles (or sets with `value`) one row, or with `{ range: true }` every row
   * from the last toggled one to this one. Inert when selection is off or
   * disabled. In `query` mode, unchecking adds the id to `excludedIds` and
   * checking removes it; inert for a non-finite numeric id.
   */
  toggleRowSelected: (
    rowId: DataTableRowId,
    value?: boolean,
    options?: DataTableToggleRowOptions,
  ) => void
  /**
   * Selects or clears every id in the select-all target (local:
   * pre-pagination rows; server: {@link getRowModel}) without touching ids
   * outside that set. Without `value`, selects unless all are selected. In
   * `query` mode it adds or removes the visible ids in `excludedIds`.
   */
  toggleAllRowsSelected: (value?: boolean) => void
  /** Clears the selection (`{ mode: 'ids', ids: [] }` in either mode). */
  resetRowSelection: () => void

  /** Whether the row with this id is expanded. */
  isRowExpanded: (rowId: DataTableRowId) => boolean
  /** Toggles (or sets with `value`) one row. Inert when expansion is off or disabled. */
  toggleRowExpanded: (rowId: DataTableRowId, value?: boolean) => void

  /** Re-emits `stateChange` with the current query and a fresh `requestId`. */
  retry: () => void
}

/** Return type of {@link useGhostDataTableServerRequest}. */
export interface UseGhostDataTableServerRequestReturn {
  /**
   * Records `requestId` from a `stateChange` payload as the newest request.
   * Call it synchronously at the start of the `stateChange` handler, before
   * awaiting anything, so the newest emit always wins.
   */
  begin: (requestId: number) => void
  /**
   * True while `requestId` is still the newest id passed to `begin`. Gate
   * every response write (`data`, `rowCount`, error) and the `finally` that
   * clears `loading` with it, so a stale request cannot touch newer UI state.
   */
  isLatest: (requestId: number) => boolean
}

/*
 * GhostDataTable renderless root (GHO-235). The root renders no element of its
 * own: its default slot receives the bindings from the spec's "Renderless root
 * slot bindings" table, and consumers spread them onto native `GhostTable*`
 * parts (ADR 0014 option A). Every binding is plain attributes; event handlers
 * stay in the consumer template so a `v-bind` never doubles a click handler.
 */

/** Options of `toggleRowSelected` and `row.toggleSelected`. */
export interface DataTableToggleRowOptions {
  /**
   * Applies the change to every row from the last toggled row to this one, as
   * displayed. Without a usable last row, only this row changes.
   * @default false
   */
  range?: boolean
}

/** Accessible-name options for the control prop getters. */
export interface DataTableControlLabelOptions {
  /**
   * Localized accessible name, applied as `aria-label` on the focusable
   * control itself (never a wrapper). Omit when visible text names it.
   */
  label?: string
}

/** Attributes for the `GhostTable` root (`<table>`). */
export interface DataTableTableRootProps {
  'data-ghost-data-table': ''
  /** `'true'` while `loading`; omitted otherwise. */
  'aria-busy'?: 'true'
  'aria-label'?: string
  'aria-labelledby'?: string
  /**
   * Every row of the table (header, data, open detail, and footer rows) while
   * a `GhostDataTableViewport` is registered and the windowed set is not
   * empty. Omitted otherwise.
   */
  'aria-rowcount'?: number
}

/** Attributes for a column `GhostTableHeaderCell`. */
export interface DataTableHeaderCellProps {
  scope: 'col'
  /**
   * Only on the primary sorted column. Secondary columns omit it because
   * `aria-sort` cannot express rank; their buttons describe it instead.
   */
  'aria-sort'?: 'ascending' | 'descending'
  /** Styling hook on every sorted column, primary or not. */
  'data-sort'?: 'asc' | 'desc'
  /** 1-based sort rank on sorted columns while `enableMultiSort` is `true`. */
  'data-sort-priority'?: string
}

/** Attributes for a data `GhostTableRow`. Both flags are independent. */
export interface DataTableRowProps {
  'data-selected'?: 'true'
  'data-expanded'?: 'true'
  /** 1-based row position, only while a `GhostDataTableViewport` is registered. */
  'aria-rowindex'?: number
  /**
   * 0-based display position in the windowed set, only while a viewport is
   * registered. A styling and measurement hook, not a stable id.
   */
  'data-virtual-index'?: number
}

/**
 * Attributes for the expansion detail `GhostTableRow`. `GhostTableRow` keeps
 * its own `data-part="row"`; this only adds `data-detail-row`.
 */
export interface DataTableDetailRowProps {
  /** Target of the expand button's `aria-controls`. */
  id: string
  'data-detail-row': 'true'
  /** Data row's `aria-rowindex` plus one, only while a viewport is registered. */
  'aria-rowindex'?: number
  /** Display position of the parent data row, only while a viewport is registered. */
  'data-virtual-index'?: number
}

/** Attributes for the header `GhostTableRow`. */
export interface DataTableHeaderRowProps {
  /** `1` while a `GhostDataTableViewport` is registered; omitted otherwise. */
  'aria-rowindex'?: number
}

/** Attributes for one `<tfoot>` `GhostTableRow`. */
export interface DataTableFooterRowProps {
  /**
   * Position after the last logical body row, while a viewport is registered
   * and the windowed set is not empty. Omitted otherwise.
   */
  'aria-rowindex'?: number
}

/** Mounted window over the windowed row set, in display positions. */
export interface DataTableVirtualRange {
  /**
   * First display index of the contiguous scrolling window (0-based,
   * inclusive), overscan included and pinned rows excluded.
   */
  start: number
  /** Last display index of that window plus one (exclusive). */
  end: number
  /**
   * Display indices of pinned rows mounted outside `[start, end)`, ascending.
   * Usually empty; at most one entry while one row holds focus.
   */
  pinned: readonly number[]
  /** First display index intersecting the visible area (inclusive). */
  visibleStart: number
  /**
   * One past the last display index intersecting the visible area
   * (exclusive, like `end`). Show `visibleStart + 1` to `visibleEnd` in
   * one-based text: rows 40 to 59 visible give "Rows 41–60".
   */
  visibleEnd: number
  /** Rows in the windowed set (`getRowModel().length`). */
  count: number
}

/**
 * Vue keys of the spacer rows (`dataTableSpacerKeys`). A symbol never equals
 * a consumer `DataTableRowId` (a string or number), so a row whose id is
 * `'before'` cannot share a key with a spacer.
 */
export type DataTableSpacerKeys = typeof dataTableSpacerKeys

/** One of the three `dataTableSpacerKeys` symbols. */
export type DataTableSpacerKey = DataTableSpacerKeys[keyof DataTableSpacerKeys]

/** Attributes for a spacer `GhostTableRow`. Bind them on the `<tr>`. */
export interface DataTableVirtualSpacerProps {
  'aria-hidden': 'true'
  'data-virtual-spacer': 'true'
  style: { blockSize: string }
}

/**
 * A mounted data row in {@link GhostDataTableSlotProps.virtualItems}. `TRow`
 * is the root's slot row; `useGhostDataTableVirtualizer` lists plain
 * {@link DataTableRow} entries instead.
 */
export interface DataTableVirtualRowItem<
  TData,
  TRow extends DataTableRow<TData> = DataTableSlotRow<TData>,
> {
  type: 'row'
  key: DataTableRowId
  /** 0-based position in the windowed set (not `rowIndex`). */
  displayIndex: number
  row: TRow
}

/** A spacer row standing in for unmounted rows. */
export interface DataTableVirtualSpacerItem {
  type: 'spacer'
  /** Stable within one window; see {@link DataTableSpacerKeys}. */
  key: DataTableSpacerKey
  /** Which gap the spacer fills. */
  position: 'before' | 'between' | 'after'
  /** Block size in CSS pixels. */
  size: number
  spacerProps: DataTableVirtualSpacerProps
}

/** One entry of `virtualItems`, in DOM order. */
export type DataTableVirtualItem<
  TData,
  TRow extends DataTableRow<TData> = DataTableSlotRow<TData>,
> = DataTableVirtualRowItem<TData, TRow> | DataTableVirtualSpacerItem

/** Options for the sort button helper. */
export interface DataTableSortButtonOptions extends DataTableControlLabelOptions {
  /**
   * Id (or space-separated ids) of a node that describes the column's sort
   * rank and direction, applied as `aria-describedby`. Render that node
   * outside the `<table>` so it never joins a header or cell name. Include
   * any other description ids here too: the helper sets the attribute once.
   */
  describedById?: string
}

/** Attributes for a sort `<button>` inside a header cell. */
export interface DataTableSortButtonProps {
  type: 'button'
  'aria-label'?: string
  'aria-describedby'?: string
  /** Set while the table is disabled or the column cannot sort. */
  disabled?: true
}

/** Input of `sortDescriptionLabel`: one active column in a multi-column sort. */
export interface DataTableSortDescriptionContext {
  columnId: string
  /** Column `header`, or the id when the header is empty. */
  label: string
  direction: 'asc' | 'desc'
  /** 1-based priority rank (1 = primary sort). */
  priority: number
  /** Total active sorted columns. */
  total: number
}

/** One entry of a sort announcement, in priority order. */
export interface DataTableSortAnnouncementEntry {
  columnId: string
  /** Column `header`, or the id when the header is empty. */
  label: string
  direction: 'asc' | 'desc'
  /** 1-based priority rank. */
  priority: number
}

/**
 * Props for a row or header `GhostCheckbox`. `aria-label` falls through to the
 * native checkbox input (the focusable control).
 */
export interface DataTableSelectionCheckboxProps {
  'aria-label'?: string
  /**
   * `true` while selection is not enabled or the table is disabled. Root
   * bindings also disable a `query`-mode control whose row id (or a visible
   * row id, for select-all) is a non-finite number.
   */
  disabled: boolean
}

/**
 * Options for the expand button helper. The root `GhostDataTable` fills `id`
 * and `detailRowId` itself; standalone {@link useGhostDataTable} consumers
 * pass the ids of the elements they render.
 */
export interface DataTableExpandButtonOptions extends DataTableControlLabelOptions {
  /**
   * DOM id for the button. `GhostDataTable` looks the button up by this id to
   * restore focus when the row's detail row collapses, so keep it when
   * spreading the props.
   */
  id?: string
  /** Id of the detail row, used for `aria-controls` while the row is expanded. */
  detailRowId?: string
}

/**
 * The slice of {@link UseGhostDataTableReturn} the interaction prop helpers
 * read. Any `useGhostDataTable` return satisfies it, whatever its row type.
 */
export type DataTableInteractionState = Pick<
  UseGhostDataTableReturn<unknown>,
  | 'disabled'
  | 'canSort'
  | 'getSortDirection'
  | 'getSortIndex'
  | 'enableMultiSort'
  | 'rowSelectionEnabled'
  | 'rowExpansionEnabled'
  | 'isRowExpanded'
>

/** Attributes for a row expand `<button>`. */
export interface DataTableExpandButtonProps {
  type: 'button'
  /** Focus-restore target when the detail row collapses (see the options). */
  id?: string
  'aria-label'?: string
  'aria-expanded': 'true' | 'false'
  /** Detail row id; only while expanded, so it never points at a missing node. */
  'aria-controls'?: string
  /** Set while expansion is not enabled or the table is disabled. */
  disabled?: true
}

/** Column header model. Independent of body rows, so the head survives an empty body. */
export interface DataTableHeader<TData> {
  /** Column id (same as `column.id`). */
  id: string
  /** Consumer column definition (not cloned). */
  column: DataTableColumnDef<TData>
  /** Whether the column can sort (accessor or `sortFn`, `enableSorting !== false`). */
  canSort: boolean
  /** Current direction among the active sort entries. */
  sortDirection: DataTableSortDirection
  /** 0-based index in the active sort, or `-1` when unsorted. */
  sortIndex: number
  /** 1-based rank (`sortIndex + 1`) when sorted; `undefined` when unsorted. */
  sortPriority: number | undefined
  /**
   * Sort toggle that can be an `@click` handler. With `enableMultiSort`, an
   * event that passes `isMultiSortEvent` (default: `Shift` held) uses the
   * multi-sort rules. Without an event, it uses the single-column cycle.
   */
  toggleSort: (event?: MouseEvent | KeyboardEvent) => void
}

/** Body row model passed to the default slot as `rows`. */
export interface DataTableSlotRow<TData> extends DataTableRow<TData> {
  /** One cell context per column, in column order. */
  cells: DataTableCellContext<TData>[]
  isSelected: boolean
  isExpanded: boolean
  /**
   * Toggles, or sets with a boolean (`GhostCheckbox` `update:modelValue`). Pass
   * `{ range: true }` while `Shift` is held to change every row in between.
   */
  toggleSelected: (value?: boolean, options?: DataTableToggleRowOptions) => void
  /** Toggles expansion. Ignores arguments, so it can be an `@click` handler. */
  toggleExpanded: () => void
  /** Bindings for this row's expansion detail `<tr>`. */
  detailRowProps: DataTableDetailRowProps
}

/**
 * Props for {@link GhostDataTable}. The options mirror
 * {@link UseGhostDataTableBaseOptions}; v-model props are controlled when
 * bound and fall back to their `default*` value otherwise.
 */
export interface GhostDataTableProps<TData> {
  /** Consumer-owned rows, read by reference only (never cloned or mutated). */
  data: readonly TData[]
  /** Consumer-owned column definitions. Not mutated. */
  columns: readonly DataTableColumnDef<TData>[]
  /** Required in every build; there is no index fallback. */
  getRowId: DataTableGetRowId<TData>
  /** @default false */
  manualSorting?: boolean
  /** @default false */
  manualFiltering?: boolean
  /** When `true`, `data` is one server page and `rowCount` is required. @default false */
  manualPagination?: boolean
  /** Total rows matching the query on the server. Required with `manualPagination`. */
  rowCount?: number
  /** Optional page-count override. Ignored while `enablePagination` is `false`. */
  pageCount?: number
  /**
   * When `false`, a local table renders every filtered and sorted row as one
   * page and ignores the `pagination` v-model (do not render a pager).
   * Ignored with `manualPagination`.
   * @default true
   */
  enablePagination?: boolean
  /** @default false */
  enableRowSelection?: boolean
  /** @default false */
  enableRowExpansion?: boolean
  /** When `false`, expanding one row collapses the others. @default true */
  allowMultipleExpanded?: boolean
  /** Sets `aria-busy="true"` through `tableRootProps`. @default false */
  loading?: boolean
  /** Makes sort, selection, and expansion inert and disables their controls. @default false */
  disabled?: boolean
  /** Opts into multi-column sorting. @default false */
  enableMultiSort?: boolean
  /** Optional cap on sorted columns with `enableMultiSort` (normalized to an integer of at least 1). */
  maxMultiSortColCount?: number
  /**
   * Whether a sort button activation adds to the sort instead of replacing
   * it. Ignored unless `enableMultiSort` is `true`. Pass `() => true` for
   * modifier-free multi-sort, paired with a visible control that calls
   * `clearSorting()`.
   * @default (event) => event.shiftKey
   */
  isMultiSortEvent?: (event: MouseEvent | KeyboardEvent) => boolean
  /** Accessible name for the table, applied through `tableRootProps`. */
  ariaLabel?: string
  /** Id of a visible label for the table, applied through `tableRootProps`. */
  ariaLabelledby?: string

  sorting?: DataTableColumnSort[]
  defaultSorting?: DataTableColumnSort[]
  columnFilters?: DataTableColumnFilter[]
  defaultColumnFilters?: DataTableColumnFilter[]
  globalFilter?: unknown
  defaultGlobalFilter?: unknown
  /**
   * Controlled pagination. `pageIndex` is 1-based, like `GhostPagination`:
   * the first page is `1`.
   */
  pagination?: DataTablePaginationState
  /**
   * Initial uncontrolled pagination. `pageIndex` is 1-based.
   * @default { pageIndex: 1, pageSize: 10 }
   */
  defaultPagination?: DataTablePaginationState
  selectedRowIds?: DataTableRowId[]
  defaultSelectedRowIds?: DataTableRowId[]
  expandedRowIds?: DataTableRowId[]
  defaultExpandedRowIds?: DataTableRowId[]
  /**
   * Opts a server-paged, server-filtered table (`manualPagination` and
   * `manualFiltering`) into query-wide selection: the `selection` v-model
   * and `selectAllMatching()`. While `true`, `selection` is the source of
   * truth, `selectedRowIds` is a read-only projection that is `[]` in
   * `query` mode, and a bound `selectedRowIds` is ignored with a warning.
   * @default false
   */
  enableQuerySelection?: boolean
  /** Controlled selection (`v-model:selection`). Read only with `enableQuerySelection`. */
  selection?: DataTableSelection
  /** Initial uncontrolled selection. @default { mode: 'ids', ids: [] } */
  defaultSelection?: DataTableSelection
  /**
   * Set to `false` when `rowCount` is a server estimate: query selection
   * counts use estimate wording and a `pageCount` override is ignored. Read
   * only with `enableQuerySelection`.
   * @default true
   */
  rowCountExact?: boolean
}

/** Model updates and query events from a DataTable root. */
export interface GhostDataTableEmits {
  'update:sorting': [sorting: DataTableColumnSort[]]
  'update:columnFilters': [columnFilters: DataTableColumnFilter[]]
  'update:globalFilter': [globalFilter: unknown]
  'update:pagination': [pagination: DataTablePaginationState]
  'update:selectedRowIds': [selectedRowIds: DataTableRowId[]]
  'update:expandedRowIds': [expandedRowIds: DataTableRowId[]]
  'update:selection': [selection: DataTableSelection]
  stateChange: [payload: DataTableStateChangePayload]
}

/** Default slot props of {@link GhostDataTable} (spec: Renderless root slot bindings). */
export interface GhostDataTableSlotProps<TData> {
  /**
   * Bind on `GhostTable`: the table's name, `aria-busy`, and, inside a
   * `GhostDataTableViewport`, `aria-rowcount`.
   */
  tableRootProps: DataTableTableRootProps
  /** Visible columns in order, with their sort state. */
  headers: DataTableHeader<TData>[]
  /** Rows to render, after filtering, sorting and pagination. */
  rows: DataTableSlotRow<TData>[]
  /** Whether all or some of the rendered rows are selected. */
  headerSelectionState: DataTableHeaderSelectionState
  /** Bind on the header cell of a column. */
  getHeaderCellProps: (columnId: string) => DataTableHeaderCellProps
  /**
   * Bind on each data row: selection and expansion hooks and, inside a
   * `GhostDataTableViewport`, `aria-rowindex` and `data-virtual-index`.
   */
  getRowProps: (rowId: DataTableRowId) => DataTableRowProps
  /**
   * Cell context for a row in `rows` and a column id. Throws for an id that is
   * not rendered, which is a template bug rather than a runtime state.
   */
  getBodyCellContext: (
    rowId: DataTableRowId,
    columnId: string,
  ) => DataTableCellContext<TData>
  /** Bind on the sort button of a column. */
  getSortButtonProps: (
    columnId: string,
    options?: DataTableSortButtonOptions,
  ) => DataTableSortButtonProps
  /** 0-based priority of `columnId` in the active sort, or `-1`. */
  getSortIndex: (columnId: string) => number
  /** Clears every sort entry (one `stateChange` with `manualSorting`). */
  clearSorting: () => void
  /**
   * Polite live-region text for the last sort change a user made, while
   * `enableMultiSort` is `true`. Empty on mount, during SSR, and after a
   * controlled `sorting` update, so hydration never announces.
   */
  sortAnnouncement: string
  /** Bind on the checkbox that selects a row. */
  getRowSelectionCheckboxProps: (
    rowId: DataTableRowId,
    options?: DataTableControlLabelOptions,
  ) => DataTableSelectionCheckboxProps
  /** Bind on the checkbox that selects every rendered row. */
  getHeaderSelectionCheckboxProps: (
    options?: DataTableControlLabelOptions,
  ) => DataTableSelectionCheckboxProps
  /** Bind on the button that opens a row's detail. */
  getRowExpandButtonProps: (
    rowId: DataTableRowId,
    options?: DataTableControlLabelOptions,
  ) => DataTableExpandButtonProps
  /** Same id set as `headerSelectionState`; accepts the checkbox's next value. */
  toggleAllRowsSelected: (value?: boolean) => void
  /** Toggles (or sets) one row; see `UseGhostDataTableReturn.toggleRowSelected`. */
  toggleRowSelected: (
    rowId: DataTableRowId,
    value?: boolean,
    options?: DataTableToggleRowOptions,
  ) => void
  /** Whether a row is selected; in `query` mode, a loaded row that is not excluded. */
  isRowSelected: (rowId: DataTableRowId) => boolean
  /** Clears the selection to `{ mode: 'ids', ids: [] }`. */
  resetRowSelection: () => void
  /** Rendered rows that are selected (display only in `query` mode). */
  getSelectedRowModel: () => readonly DataTableRow<TData>[]
  /** Effective selection; send this, not `selectedRowIds`, to a bulk action. */
  selection: DataTableSelection
  /** Selected rows, counted as `UseGhostDataTableReturn.selectedCount`. */
  selectedCount: number
  /** How exact `selectedCount` is. */
  selectedCountKind: DataTableSelectionCountKind
  /** Whether `selectAllMatching()` would extend the selection to every match. */
  canSelectAllMatching: boolean
  /** Extends a fully selected page to every server row matching the filters. */
  selectAllMatching: (options?: DataTableSelectAllMatchingOptions) => void
  /**
   * Polite live-region text from the default selection labels, while
   * `enableQuerySelection` is `true`. Render it in a visually hidden
   * `aria-live="polite"` region outside the `<table>`.
   */
  selectionAnnouncement: string
  /**
   * Effective pagination: `pageIndex` is already clamped to `[1, pageCount]`.
   * Bind `pagination.pageIndex` to `GhostPagination`'s `modelValue`.
   */
  pagination: DataTablePaginationState
  /**
   * Server `rowCount` with `manualPagination`; otherwise the filtered row
   * count. Use it for "N results" text next to the pager.
   */
  rowCount: number
  /**
   * Pages for `GhostPagination`'s `pageCount`: the override, or
   * `max(1, ceil(rowCount / pageSize))`; always `1` when `rowCount` is `0`.
   */
  pageCount: number
  /**
   * Commits a page from `GhostPagination`'s `update:modelValue`. Clamps to
   * `pageCount`, updates the `pagination` v-model, and emits one
   * `stateChange` with `manualPagination`.
   */
  setPageIndex: (pageIndex: number) => void
  /**
   * Mounted rows and spacer rows in DOM order. Without a viewport, every row
   * of `rows` and no spacers. Inside a `GhostDataTableViewport`, render this
   * instead of `rows`, from the viewport's own slot.
   */
  virtualItems: DataTableVirtualItem<TData>[]
  /**
   * Current mounted window. Without a viewport, the whole set
   * (`start: 0`, `end: count`, `pinned: []`).
   */
  virtualRange: DataTableVirtualRange
  /** Bind on the `<thead>` row. Empty without a viewport. */
  headerRowProps: DataTableHeaderRowProps
  /** Whether a `GhostDataTableViewport` is registered. */
  isVirtualized: boolean
  /**
   * Bind on the `k`-th (0-based) `<tfoot>` row. Empty without a viewport, or
   * when `k` is outside `[0, footerRowCount)`.
   */
  getFooterRowProps: (k: number) => DataTableFooterRowProps
}

/** Methods exposed on a `GhostDataTable` template ref. */
export interface GhostDataTableExposed<TData> {
  toggleAllRowsSelected: (value?: boolean) => void
  toggleRowSelected: (
    rowId: DataTableRowId,
    value?: boolean,
    options?: DataTableToggleRowOptions,
  ) => void
  toggleRowExpanded: (rowId: DataTableRowId, value?: boolean) => void
  resetRowSelection: () => void
  /** Re-emits `stateChange` with the current query and a fresh `requestId`. */
  retry: () => void
  setSorting: (sorting: DataTableColumnSort[]) => void
  toggleSorting: (columnId: string, multi?: boolean) => void
  clearSorting: () => void
  setGlobalFilter: (globalFilter: unknown) => void
  setColumnFilter: (columnId: string, value: unknown) => void
  setColumnFilters: (columnFilters: DataTableColumnFilter[]) => void
  setPagination: (pagination: DataTablePaginationState) => void
  setPageIndex: (pageIndex: number) => void
  setPageSize: (pageSize: number) => void
  getRowModel: () => readonly DataTableRow<TData>[]
  getPrePaginationRowModel: () => readonly DataTableRow<TData>[]
  getSelectedRowModel: () => readonly DataTableRow<TData>[]
  isRowSelected: (rowId: DataTableRowId) => boolean
  /** Extends a fully selected page to every server row matching the filters. */
  selectAllMatching: (options?: DataTableSelectAllMatchingOptions) => void
  /** Effective selection. */
  readonly selection: DataTableSelection
  readonly selectedCount: number
  readonly selectedCountKind: DataTableSelectionCountKind
  readonly canSelectAllMatching: boolean
  readonly headerSelectionState: DataTableHeaderSelectionState
  readonly selectionAnnouncement: string
}
