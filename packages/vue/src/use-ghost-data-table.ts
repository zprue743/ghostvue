import {
  clampDataTablePageIndex,
  DEFAULT_DATA_TABLE_PAGE_SIZE,
  filterDataTableRows,
  isActiveDataTableFilter,
  isDataTableColumnSortable,
  mapDataTableRows,
  normalizeDataTablePageSize,
  sortDataTableRows,
} from '@ghostvue/core/table'
import { computed, shallowRef, toValue, watch } from 'vue'

import {
  defaultSelectionAnnouncementLabel,
  filtersMatchSelectionQuery,
  isSendableRowId,
  sameSelection,
  snapshotSelectionQuery,
  type SelectionQuerySnapshot,
} from './data-table-query-selection'
import { logGhostCode } from './dev-codes'
import type {
  DataTableColumnDef,
  DataTableColumnFilter,
  DataTableColumnSort,
  DataTableHeaderSelectionState,
  DataTablePaginationState,
  DataTableQueryState,
  DataTableRow,
  DataTableRowId,
  DataTableSelectAllMatchingOptions,
  DataTableSelection,
  DataTableSelectionAnnouncementContext,
  DataTableSelectionCountKind,
  DataTableSortDirection,
  DataTableToggleRowOptions,
  UseGhostDataTableOptions,
  UseGhostDataTableReturn,
  UseGhostDataTableServerRequestReturn,
} from './ghost-data-table'
import { useControllableState } from './use-controllable-state'

// One shared collator: `localeCompare` without a cached collator re-resolves
// the locale per comparison, which dominates 10k-row sorts. Default locale
// matches `String#localeCompare`; SSR and client locales can still differ.
let compareText: Intl.Collator['compare'] | undefined
function getCompareText(): Intl.Collator['compare'] {
  compareText ??= new Intl.Collator().compare
  return compareText
}

function sameSorting(
  left: readonly DataTableColumnSort[],
  right: readonly DataTableColumnSort[],
): boolean {
  return (
    left.length === right.length &&
    left.every(
      (entry, index) =>
        entry.id === right[index]?.id && entry.desc === right[index].desc,
    )
  )
}

/** Keeps the first (highest-priority) entry per column id, then caps the list. */
function normalizeSorting(
  sorting: readonly DataTableColumnSort[],
  limit: number,
): DataTableColumnSort[] {
  const seen = new Set<string>()
  const next: DataTableColumnSort[] = []
  for (const entry of sorting) {
    if (next.length >= limit) break
    if (seen.has(entry.id)) continue
    seen.add(entry.id)
    next.push(entry)
  }
  return next
}

/** `maxMultiSortColCount` contract: integers of at least 1; `undefined` is unlimited. */
function normalizeMaxSortCount(max: number | undefined): number {
  if (max === undefined) return Number.POSITIVE_INFINITY
  if (!Number.isFinite(max)) return 1
  return Math.max(1, Math.floor(max))
}

function sameColumnFilters(
  left: readonly DataTableColumnFilter[],
  right: readonly DataTableColumnFilter[],
): boolean {
  return (
    left.length === right.length &&
    left.every(
      (entry, index) =>
        entry.id === right[index]?.id &&
        Object.is(entry.value, right[index].value),
    )
  )
}

const EMPTY_IDS: readonly DataTableRowId[] = /* @__PURE__ */ Object.freeze([])

function emptySelection(): DataTableSelection {
  return { mode: 'ids', ids: [] }
}

/*
 * Renderers apply their own `selectionAnnouncementLabel` to the context of
 * the last announced action. Kept off the public return type: the composable
 * contract exposes only the default-labelled `selectionAnnouncement` string.
 */
const selectionAnnouncementContexts = new WeakMap<
  object,
  () => DataTableSelectionAnnouncementContext | undefined
>()

/**
 * Context of the selection announcement currently shown by `table`, or
 * `undefined` when the region is empty. Internal to the DataTable renderers.
 */
export function getDataTableSelectionAnnouncementContext(
  table: object,
): DataTableSelectionAnnouncementContext | undefined {
  return selectionAnnouncementContexts.get(table)?.()
}

/**
 * Headless DataTable state and local processing pipeline (ADR 0014).
 *
 * Processing follows the spec's manual-processing matrix: local sort, then
 * local filter, then the page slice, each stage skipped when its `manual*`
 * flag is `true`. With `manualPagination`, sorting and filtering are
 * page-local (they only reorder or narrow the rows in `data`). Each stage is
 * memoized separately, so paging never re-sorts and selection or expansion
 * never re-runs sort or filter callbacks.
 *
 * Every v-model dimension uses {@link useControllableState}. `onStateChange`
 * fires at most once per action, only when the action changes a dimension
 * owned by the server (its `manual*` flag is `true`), and carries the full
 * query after reset rules.
 */
export function useGhostDataTable<TData>(
  options: UseGhostDataTableOptions<TData>,
): UseGhostDataTableReturn<TData> {
  const manualSorting = computed(() => toValue(options.manualSorting) === true)
  const manualFiltering = computed(
    () => toValue(options.manualFiltering) === true,
  )
  const manualPagination = computed(
    () => toValue(options.manualPagination) === true,
  )
  /*
   * `enablePagination: false` lets a local table show its whole filtered and
   * sorted set as one page (the virtualization spec's V2, for a windowed
   * 10k-row list). A server table always pages: `data` is the server page,
   * so the option is ignored there rather than pretending one page is all.
   */
  const paginationEnabled = computed(
    () => manualPagination.value || toValue(options.enablePagination) !== false,
  )
  const selectionEnabled = computed(
    () => toValue(options.enableRowSelection) === true,
  )
  /*
   * Query-wide selection (spec amendment, QS2). The `selection` model is the
   * source of truth whenever the option is on, so the public shape never
   * flips with the manual flags; the opt-in itself needs a server-paged,
   * server-filtered table, because only then does a server query match what
   * the operator sees.
   */
  const querySelectionEnabled = computed(
    () => toValue(options.enableQuerySelection) === true,
  )
  const querySelectionSupported = computed(
    () =>
      querySelectionEnabled.value &&
      manualPagination.value &&
      manualFiltering.value,
  )
  // Ignored (always exact) unless query selection is on.
  const rowCountExact = computed(
    () =>
      !querySelectionEnabled.value || toValue(options.rowCountExact) !== false,
  )
  const expansionEnabled = computed(
    () => toValue(options.enableRowExpansion) === true,
  )
  const loading = computed(() => toValue(options.loading) === true)
  const disabled = computed(() => toValue(options.disabled) === true)
  const enableMultiSort = computed(
    () => toValue(options.enableMultiSort) === true,
  )
  // Single-column tables keep the phase-one cap of one entry.
  const sortLimit = computed(() =>
    enableMultiSort.value
      ? normalizeMaxSortCount(toValue(options.maxMultiSortColCount))
      : 1,
  )

  const sortingState = useControllableState<DataTableColumnSort[]>({
    prop: () => toValue(options.sorting),
    defaultValue: () => toValue(options.defaultSorting) ?? [],
    onChange: (next) => options.onSortingChange?.(next),
  })
  const columnFiltersState = useControllableState<DataTableColumnFilter[]>({
    prop: () => toValue(options.columnFilters),
    defaultValue: () => toValue(options.defaultColumnFilters) ?? [],
    onChange: (next) => options.onColumnFiltersChange?.(next),
  })
  const globalFilterState = useControllableState<unknown>({
    prop: () => toValue(options.globalFilter),
    defaultValue: () => toValue(options.defaultGlobalFilter),
    onChange: (next) => options.onGlobalFilterChange?.(next),
    // `undefined` is a valid "cleared" global filter, not a request to fall
    // back to uncontrolled state.
    allowControlledUndefined: true,
  })
  const paginationState = useControllableState<DataTablePaginationState>({
    prop: () => toValue(options.pagination),
    defaultValue: () =>
      toValue(options.defaultPagination) ?? {
        pageIndex: 1,
        pageSize: DEFAULT_DATA_TABLE_PAGE_SIZE,
      },
    onChange: (next) => options.onPaginationChange?.(next),
  })
  // With query selection on, `selectedRowIds` is a read-only projection of
  // `selection`, so its props are ignored and this state is never written.
  const selectedState = useControllableState<DataTableRowId[]>({
    prop: () =>
      querySelectionEnabled.value ? undefined : toValue(options.selectedRowIds),
    defaultValue: () =>
      querySelectionEnabled.value
        ? []
        : (toValue(options.defaultSelectedRowIds) ?? []),
    onChange: (next) => options.onSelectedRowIdsChange?.(next),
  })
  const selectionModel = useControllableState<DataTableSelection>({
    prop: () =>
      querySelectionEnabled.value ? toValue(options.selection) : undefined,
    defaultValue: () => toValue(options.defaultSelection) ?? emptySelection(),
    onChange: (next) => options.onSelectionChange?.(next),
  })
  const expandedState = useControllableState<DataTableRowId[]>({
    prop: () => toValue(options.expandedRowIds),
    defaultValue: () => toValue(options.defaultExpandedRowIds) ?? [],
    onChange: (next) => options.onExpandedRowIdsChange?.(next),
  })

  const columns = computed(() => toValue(options.columns))
  const columnsById = computed(() => {
    const map = new Map<string, DataTableColumnDef<TData>>()
    for (const column of columns.value) map.set(column.id, column)
    return map
  })

  const coreRows = computed((): readonly DataTableRow<TData>[] =>
    mapDataTableRows(toValue(options.data), options.getRowId),
  )

  /*
   * The entries that drive processing, headers, and toggles. A controlled or
   * default `sorting` value is not rewritten, so it may hold duplicates or
   * more entries than allowed; reads still honor only the first entry per
   * column, up to the cap (one entry without `enableMultiSort`).
   */
  const activeSorting = computed(() =>
    normalizeSorting(sortingState.value, sortLimit.value),
  )

  // Sort runs before filter (spec matrix order). Filter edits are frequent
  // (typing) and must not trigger a re-sort; sorted output is cached until
  // `data`, `columns`, or `sorting` change.
  const sortedRows = computed(() => {
    if (manualSorting.value) return coreRows.value
    return sortDataTableRows(
      coreRows.value,
      columns.value,
      activeSorting.value,
      getCompareText(),
    )
  })

  const filteredRows = computed(() => {
    if (manualFiltering.value) return sortedRows.value
    return filterDataTableRows(sortedRows.value, columns.value, {
      columnFilters: columnFiltersState.value,
      globalFilter: globalFilterState.value,
    })
  })

  const rowCount = computed(() => {
    if (!manualPagination.value) return filteredRows.value.length
    const total = toValue(options.rowCount)
    // `rowCount` is required by the option types with manualPagination; a
    // missing runtime value falls back to the loaded page instead of
    // inventing an empty result that would clamp the page to 1.
    if (total === undefined || !Number.isFinite(total)) {
      return toValue(options.data).length
    }
    return Math.max(0, Math.floor(total))
  })

  const pageSize = computed(() =>
    normalizeDataTablePageSize(paginationState.value.pageSize),
  )

  const pageCount = computed(() => {
    // Query-wide empty: always one page so GhostPagination shows page 1 of 1.
    // Pagination turned off: the whole set is one page, whatever the override.
    if (rowCount.value === 0 || !paginationEnabled.value) return 1
    const override = toValue(options.pageCount)
    // An estimated total alone sets the page count (spec "Estimated
    // totals"), so the documented lower bounds keep every row reachable.
    if (
      override !== undefined &&
      Number.isFinite(override) &&
      rowCountExact.value
    ) {
      return Math.max(1, Math.floor(override))
    }
    return Math.max(1, Math.ceil(rowCount.value / pageSize.value))
  })

  const pagination = computed((): DataTablePaginationState => {
    const raw = paginationState.value
    const pageIndex = clampDataTablePageIndex(raw.pageIndex, pageCount.value)
    if (pageIndex === raw.pageIndex && pageSize.value === raw.pageSize) {
      return raw
    }
    return { pageIndex, pageSize: pageSize.value }
  })

  const rowModel = computed(() => {
    // Server pages are displayed as processed; the server already paged them.
    if (manualPagination.value) return filteredRows.value
    if (!paginationEnabled.value) return filteredRows.value
    const { pageIndex, pageSize: size } = pagination.value
    const start = (pageIndex - 1) * size
    return filteredRows.value.slice(start, start + size)
  })

  const query = computed((): DataTableQueryState => ({
    // Single-column tables keep sending the stored value unchanged; multi-sort
    // tables send exactly the entries they honor, in priority order.
    sorting: enableMultiSort.value ? activeSorting.value : sortingState.value,
    columnFilters: columnFiltersState.value,
    globalFilter: globalFilterState.value,
    pagination: pagination.value,
  }))

  let requestId = 0
  let lastTrigger: keyof DataTableQueryState = 'pagination'

  // Controlled v-models may not reflect a write until the parent re-renders,
  // so callers pass the next values explicitly instead of re-reading state.
  function emitStateChange(
    trigger: keyof DataTableQueryState,
    overrides: Partial<DataTableQueryState>,
  ): void {
    requestId += 1
    lastTrigger = trigger
    const next = { ...query.value, ...overrides }
    // A filter committed through the table, or one the app edited in place,
    // would change what this request returns: clear a query selection first,
    // so the new rows never render as selected (QS8).
    clearQuerySelectionOnFilterChange(
      next.columnFilters,
      next.globalFilter,
      true,
    )
    options.onStateChange?.({ requestId, trigger, query: next })
  }

  function getSortIndex(columnId: string): number {
    return activeSorting.value.findIndex((entry) => entry.id === columnId)
  }

  function getSortDirection(columnId: string): DataTableSortDirection {
    const sort = activeSorting.value.find((entry) => entry.id === columnId)
    if (!sort) return false
    return sort.desc ? 'desc' : 'asc'
  }

  function canSort(columnId: string): boolean {
    const column = columnsById.value.get(columnId)
    return column !== undefined && isDataTableColumnSortable(column)
  }

  function setSorting(next: DataTableColumnSort[]): void {
    const normalized = normalizeSorting(next, sortLimit.value)
    if (sameSorting(normalized, sortingState.value)) return
    sortingState.value = normalized
    // Sorting never resets the page; the pageCount watcher clamps if needed.
    if (manualSorting.value) {
      emitStateChange('sorting', { sorting: normalized })
    }
  }

  /*
   * Transition rules (spec "Multi-sort transition rules"). The single-column
   * branch is the phase-one cycle when one column is sorted. With several,
   * only the primary advances (asc → desc alone, desc → cleared); any other
   * column starts alone, ascending (approved decision Q2). The multi branch
   * edits one entry and leaves every other entry's direction and rank alone;
   * at the cap a new column is ignored (Q3).
   */
  function toggleSorting(columnId: string, multi = false): void {
    if (disabled.value || !canSort(columnId)) return
    const current = activeSorting.value
    const index = current.findIndex((entry) => entry.id === columnId)
    const entry = index === -1 ? undefined : current[index]

    if (!multi || !enableMultiSort.value) {
      if (index !== 0 || !entry) setSorting([{ id: columnId, desc: false }])
      else if (!entry.desc) setSorting([{ id: columnId, desc: true }])
      else setSorting([])
      return
    }

    if (!entry) {
      if (current.length >= sortLimit.value) return
      setSorting([...current, { id: columnId, desc: false }])
    } else if (!entry.desc) {
      setSorting(
        current.map((item, itemIndex) =>
          itemIndex === index ? { id: columnId, desc: true } : item,
        ),
      )
    } else {
      setSorting(current.filter((_, itemIndex) => itemIndex !== index))
    }
  }

  function clearSorting(): void {
    setSorting([])
  }

  /**
   * Filter reset rule: server filtering (`manualFiltering`) refetches from
   * page 1 and emits one coalesced stateChange carrying both the new filter and
   * page 1. Local and page-local filtering keep `pageIndex`; full-local
   * filtering relies on the pageCount clamp, and page-local filtering on a
   * server page keeps the page with no request.
   */
  function commitFilterChange(
    trigger: 'globalFilter' | 'columnFilters',
    overrides: Partial<DataTableQueryState>,
  ): void {
    if (!manualFiltering.value) return
    const nextPagination: DataTablePaginationState = {
      pageIndex: 1,
      pageSize: pageSize.value,
    }
    // With pagination off the request still reads page 1, but the ignored
    // v-model keeps its stored page for when pagination is turned back on.
    if (paginationEnabled.value && paginationState.value.pageIndex !== 1) {
      paginationState.value = nextPagination
    }
    emitStateChange(trigger, { ...overrides, pagination: nextPagination })
  }

  function setGlobalFilter(next: unknown): void {
    if (Object.is(next, globalFilterState.value)) return
    globalFilterState.value = next
    commitFilterChange('globalFilter', { globalFilter: next })
  }

  function setColumnFilters(next: DataTableColumnFilter[]): void {
    if (sameColumnFilters(next, columnFiltersState.value)) return
    columnFiltersState.value = next
    commitFilterChange('columnFilters', { columnFilters: next })
  }

  function setColumnFilter(columnId: string, value: unknown): void {
    const current = columnFiltersState.value
    const active = isActiveDataTableFilter(value)
    const index = current.findIndex((entry) => entry.id === columnId)
    let next: DataTableColumnFilter[]
    if (index === -1) {
      if (!active) return
      next = [...current, { id: columnId, value }]
    } else if (active) {
      next = current.map((entry, entryIndex) =>
        entryIndex === index ? { id: columnId, value } : entry,
      )
    } else {
      next = current.filter((_, entryIndex) => entryIndex !== index)
    }
    setColumnFilters(next)
  }

  function setPagination(next: DataTablePaginationState): void {
    // With pagination off the v-model is ignored, so page actions neither
    // write it nor change the rows; the stored page survives re-enabling.
    if (!paginationEnabled.value) return
    const raw = paginationState.value
    const nextSize = normalizeDataTablePageSize(next.pageSize)
    const normalized: DataTablePaginationState =
      nextSize !== pageSize.value
        ? { pageIndex: 1, pageSize: nextSize }
        : {
            pageIndex: clampDataTablePageIndex(next.pageIndex, pageCount.value),
            pageSize: nextSize,
          }
    if (
      normalized.pageIndex === raw.pageIndex &&
      normalized.pageSize === raw.pageSize
    ) {
      return
    }
    paginationState.value = normalized
    if (manualPagination.value) {
      emitStateChange('pagination', { pagination: normalized })
    }
  }

  function setPageIndex(pageIndex: number): void {
    setPagination({ pageIndex, pageSize: pageSize.value })
  }

  function setPageSize(size: number): void {
    setPagination({ pageIndex: pagination.value.pageIndex, pageSize: size })
  }

  /*
   * Clamp rule (zprue743, PR #265): after the derived pageCount changes, a stored
   * pageIndex beyond it is written back as pageCount. That covers full-local
   * filter shrink, local `data` refresh (clamp, never an unconditional reset),
   * and server `rowCount` shrink, which also emits exactly one stateChange so
   * the consumer fetches the clamped page. Reads are clamped in `pagination`
   * already, so this only syncs v-models. Not immediate: hydrating an
   * out-of-range page from a URL stays silent.
   */
  watch(pageCount, (count) => {
    const raw = paginationState.value
    // The forced single page of `enablePagination: false` is not a shrink of
    // the real page range: leave the ignored v-model as the consumer set it.
    if (!paginationEnabled.value || raw.pageIndex <= count) return
    const next: DataTablePaginationState = {
      pageIndex: count,
      pageSize: pageSize.value,
    }
    paginationState.value = next
    if (manualPagination.value) {
      emitStateChange('pagination', { pagination: next })
    }
  })

  /*
   * Effective selection. Without query selection it mirrors the legacy
   * `selectedRowIds` state, so every existing path keeps its exact behavior.
   */
  const selection = computed((): DataTableSelection =>
    querySelectionEnabled.value
      ? selectionModel.value
      : { mode: 'ids', ids: selectedState.value },
  )
  const selectedIds = computed((): readonly DataTableRowId[] => {
    const current = selection.value
    return current.mode === 'ids' ? current.ids : EMPTY_IDS
  })
  /*
   * Explicitly selected ids. In `query` mode this is `[]`, never the loaded
   * rows: an app reading it for a bulk action acts on nothing instead of on
   * one page of a 2,300-row selection (QS3).
   */
  const selectedRowIds = computed((): DataTableRowId[] =>
    querySelectionEnabled.value ? [...selectedIds.value] : selectedState.value,
  )
  const selectedSet = computed(() => new Set(selectedIds.value))
  const excludedSet = computed(() => {
    const current = selection.value
    return new Set(current.mode === 'query' ? current.excludedIds : EMPTY_IDS)
  })
  const loadedIdSet = computed(
    () => new Set(coreRows.value.map((entry) => entry.rowId)),
  )
  const expandedSet = computed(() => new Set(expandedState.value))

  function writeIds(next: DataTableRowId[]): void {
    if (querySelectionEnabled.value) {
      selectionModel.value = { mode: 'ids', ids: next }
    } else {
      selectedState.value = next
    }
  }

  // The projection emits whenever it changes, including after a controlled
  // `selection` update, so `update:selectedRowIds` listeners stay in sync.
  watch(
    selectedRowIds,
    (next, previous) => {
      if (!querySelectionEnabled.value) return
      if (
        next.length === previous.length &&
        next.every((id, index) => Object.is(id, previous[index]))
      ) {
        return
      }
      options.onSelectedRowIdsChange?.(next)
    },
    { flush: 'sync' },
  )

  // Local mode selects across pages (all filtered rows); server mode only
  // selects what is visible on the loaded page.
  const selectAllTarget = computed(() =>
    manualPagination.value ? rowModel.value : filteredRows.value,
  )

  /** Visible rows with ids that cannot be sent in a query selection. */
  const hasUnsendableVisibleId = computed(() =>
    rowModel.value.some((entry) => !isSendableRowId(entry.rowId)),
  )

  const headerSelectionState = computed((): DataTableHeaderSelectionState => {
    const current = selection.value
    if (current.mode === 'query') {
      // The checkbox describes the visible rows only (QS6).
      const visible = rowModel.value
      if (visible.length === 0)
        return { allSelected: false, someSelected: false }
      let excluded = 0
      for (const entry of visible) {
        if (excludedSet.value.has(entry.rowId)) excluded += 1
      }
      return {
        allSelected: excluded === 0,
        someSelected: excluded > 0 && excluded < visible.length,
      }
    }
    const target = selectAllTarget.value
    let selected = 0
    for (const entry of target) {
      if (selectedSet.value.has(entry.rowId)) selected += 1
    }
    const allSelected = target.length > 0 && selected === target.length
    return { allSelected, someSelected: selected > 0 && !allSelected }
  })

  const selectionInert = (): boolean =>
    !selectionEnabled.value || disabled.value
  const expansionInert = (): boolean =>
    !expansionEnabled.value || disabled.value

  function snapshotFilters(): SelectionQuerySnapshot {
    return snapshotSelectionQuery(
      columnFiltersState.value,
      globalFilterState.value,
    )
  }

  /*
   * The query that `data` and `rowCount` answer. After a filter change they
   * still describe the previous query until a response replaces either one,
   * so opting in then would pair the new filter with the old total. `loading`
   * cannot tell: it also covers paging, and a failed request clears it while
   * the old rows stay. The `pre` flush reads filters and rows that change
   * together (a route loader) as one update. Taken eagerly, not in a lazy
   * computed, so a nested filter edited in place later never matches it.
   * Skipped while query selection is off, so other tables pay nothing.
   */
  const answeredSnapshot = shallowRef<SelectionQuerySnapshot>()
  watch(
    // Spread, so rows replaced inside one reactive array count as an answer.
    () =>
      querySelectionEnabled.value && [...toValue(options.data), rowCount.value],
    (enabled) => {
      answeredSnapshot.value = enabled ? snapshotFilters() : undefined
    },
    { immediate: true },
  )

  function filtersMatchAnswer(): boolean {
    const answered = answeredSnapshot.value
    return (
      answered?.ok === true &&
      filtersMatchSelectionQuery(
        columnFiltersState.value,
        globalFilterState.value,
        answered.query,
      )
    )
  }

  function pageFullySelected(ids: readonly DataTableRowId[]): boolean {
    const visible = rowModel.value
    if (visible.length === 0) return false
    const set = new Set(ids)
    return visible.every((entry) => set.has(entry.rowId))
  }

  /**
   * `canSelectAllMatching` for a candidate selection. Actions pass the value
   * they just wrote, because a controlled v-model may not reflect it yet.
   */
  function canSelectAllMatchingFor(candidate: DataTableSelection): boolean {
    if (!querySelectionSupported.value || selectionInert()) return false
    if (candidate.mode !== 'ids') return false
    if (!pageFullySelected(candidate.ids)) return false
    if (hasUnsendableVisibleId.value || !filtersMatchAnswer()) return false
    // An estimate cannot prove there are no more rows (QS9).
    return !rowCountExact.value || rowCount.value > rowModel.value.length
  }

  const canSelectAllMatching = computed(() =>
    canSelectAllMatchingFor(selection.value),
  )

  function selectedCountOf(candidate: DataTableSelection): number {
    if (candidate.mode === 'ids') return candidate.ids.length
    return Math.max(0, rowCount.value - candidate.excludedIds.length)
  }

  function countKindOf(
    candidate: DataTableSelection,
  ): DataTableSelectionCountKind {
    if (candidate.mode === 'ids') return 'exact'
    if (!rowCountExact.value) return 'estimate'
    return candidate.excludedIds.length > 0 ? 'atLeast' : 'exact'
  }

  const selectedCount = computed(() => selectedCountOf(selection.value))
  const selectedCountKind = computed(() => countKindOf(selection.value))

  /*
   * Announcements (spec "Announcements"). Only actions record one; props,
   * SSR, and mount never do. The record speaks only while the selection
   * still matches the state it announced, so repeating a transition after
   * any change announces again. A v-model echo matches and keeps the text.
   */
  const announcementRecord = shallowRef<
    | {
        context: DataTableSelectionAnnouncementContext
        selection: DataTableSelection
      }
    | undefined
  >(undefined)

  function announce(
    reason: DataTableSelectionAnnouncementContext['reason'],
    next: DataTableSelection,
  ): void {
    if (!querySelectionEnabled.value) return
    announcementRecord.value = {
      selection: next,
      context: {
        reason,
        count: selectedCountOf(next),
        matchCount: rowCount.value,
        countKind: countKindOf(next),
        matchCountExact: rowCountExact.value,
      },
    }
  }

  const currentAnnouncement = computed(() => {
    const record = announcementRecord.value
    if (
      !record ||
      !querySelectionEnabled.value ||
      !sameSelection(record.selection, selection.value)
    ) {
      return undefined
    }
    return record.context
  })
  // Discard a mismatch for good, so returning to the announced state later
  // stays silent instead of bringing the old text back.
  watch(currentAnnouncement, (context) => {
    if (context === undefined) announcementRecord.value = undefined
  })
  // Turning the option off discards the record at once, so re-enabling it
  // later never brings back stale text.
  watch(
    querySelectionEnabled,
    (enabled) => {
      if (!enabled) announcementRecord.value = undefined
    },
    { flush: 'sync' },
  )
  const selectionAnnouncement = computed(() => {
    const context = currentAnnouncement.value
    return context ? defaultSelectionAnnouncementLabel(context) : ''
  })

  /** Writes an `ids` selection and announces a newly completed page. */
  function commitIds(next: DataTableRowId[]): void {
    // Without query selection nothing announces, so skip the page scan.
    if (!querySelectionEnabled.value) {
      writeIds(next)
      return
    }
    const wasFull = pageFullySelected(selectedIds.value)
    writeIds(next)
    if (wasFull) return
    const candidate: DataTableSelection = { mode: 'ids', ids: next }
    // The only cue that the opt-in exists for a screen-reader user, since
    // the bulk-actions bar sits before the table in the Tab order.
    if (canSelectAllMatchingFor(candidate)) announce('page-selected', candidate)
  }

  function clearQuerySelectionOnFilterChange(
    columnFilters: readonly DataTableColumnFilter[],
    globalFilter: unknown,
    announced: boolean,
  ): void {
    if (!querySelectionEnabled.value) return
    const current = selectionModel.value
    if (current.mode !== 'query') return
    if (
      filtersMatchSelectionQuery(columnFilters, globalFilter, current.query)
    ) {
      return
    }
    const next = emptySelection()
    selectionModel.value = next
    if (announced) announce('filter-changed', next)
  }

  /*
   * Prop-driven filter changes (URL restore, Back) clear a query selection
   * silently: the app owns that navigation. Commits through the table clear
   * (and announce) earlier, in `emitStateChange`, so this finds nothing left.
   */
  watch([() => columnFiltersState.value, () => globalFilterState.value], () => {
    clearQuerySelectionOnFilterChange(
      columnFiltersState.value,
      globalFilterState.value,
      false,
    )
  })

  function isRowSelected(rowId: DataTableRowId): boolean {
    const current = selection.value
    if (current.mode === 'query') {
      // Rows in `data` are the server's answer to the committed query.
      return loadedIdSet.value.has(rowId) && !excludedSet.value.has(rowId)
    }
    return selectedSet.value.has(rowId)
  }

  /**
   * Where the next range starts: the row that `toggleRowSelected` last changed
   * and the state it asked for. `emptied` records that this change itself left
   * nothing selected.
   */
  const rangeStart = shallowRef<
    { rowId: DataTableRowId; selected: boolean; emptied: boolean } | undefined
  >()
  const rangeStartHolds = (): boolean => {
    const start = rangeStart.value
    return !!start && isRowSelected(start.rowId) === start.selected
  }
  /*
   * The start is dropped once anything else changes that row, or empties the
   * selection. Both are transitions, not states: a controlled model reports
   * the toggle itself a tick later, and until then the row has its old state.
   */
  watch(
    [rangeStart, rangeStartHolds, () => selectedCount.value === 0] as const,
    ([start, holds, empty], [previousStart, held, wasEmpty]) => {
      if (!start || start !== previousStart) return
      if ((held && !holds) || (empty && !wasEmpty && !start.emptied)) {
        rangeStart.value = undefined
      } else if (!empty) {
        start.emptied = false
      }
    },
    { flush: 'sync' },
  )
  // A row that left the row model never starts a range, even if it returns.
  watch(
    () => {
      const start = rangeStart.value
      return (
        !!start && !rowModel.value.some((entry) => entry.rowId === start.rowId)
      )
    },
    (gone) => {
      if (gone) rangeStart.value = undefined
    },
  )

  /** Writes one new state to `rowIds` at once. Returns how many changed. */
  function setRowsSelected(
    rowIds: readonly DataTableRowId[],
    select: boolean,
  ): number {
    const current = selection.value
    if (current.mode === 'query') {
      // A non-finite id would reach the server as `null` (spec "Row ids").
      const changed = rowIds.filter(
        (id) => isSendableRowId(id) && excludedSet.value.has(id) === select,
      )
      if (changed.length === 0) return 0
      const included = new Set(changed)
      selectionModel.value = {
        ...current,
        excludedIds: select
          ? current.excludedIds.filter((id) => !included.has(id))
          : [...current.excludedIds, ...changed],
      }
      return changed.length
    }
    const changed = rowIds.filter((id) => selectedSet.value.has(id) !== select)
    if (changed.length === 0) return 0
    const cleared = new Set(changed)
    commitIds(
      select
        ? [...selectedIds.value, ...changed]
        : selectedIds.value.filter((id) => !cleared.has(id)),
    )
    return changed.length
  }

  function toggleRowSelected(
    rowId: DataTableRowId,
    value?: boolean,
    toggleOptions?: DataTableToggleRowOptions,
  ): void {
    if (selectionInert()) return
    const select =
      value ??
      (selection.value.mode === 'query'
        ? excludedSet.value.has(rowId)
        : !selectedSet.value.has(rowId))
    let rowIds = [rowId]
    if (toggleOptions?.range && rangeStartHolds()) {
      const shown = rowModel.value.map((entry) => entry.rowId)
      const ends = [
        shown.indexOf(rangeStart.value?.rowId ?? rowId),
        shown.indexOf(rowId),
      ]
      const first = Math.min(...ends)
      if (first >= 0) rowIds = shown.slice(first, Math.max(...ends) + 1)
    }
    const countBefore = selectedCount.value
    const changed = setRowsSelected(rowIds, select)
    if (changed === 0) return
    rangeStart.value = {
      rowId,
      selected: select,
      emptied: !select && changed === countBefore,
    }
  }

  function toggleAllRowsSelected(value?: boolean): void {
    if (selectionInert()) return
    const query = selection.value.mode === 'query'
    if (query && hasUnsendableVisibleId.value) return
    // Ids outside the target (other server pages, filtered-out rows) stay.
    setRowsSelected(
      (query ? rowModel : selectAllTarget).value.map((entry) => entry.rowId),
      value ?? !headerSelectionState.value.allSelected,
    )
  }

  function resetRowSelection(): void {
    // Also when nothing is selected, which the watcher above cannot see.
    rangeStart.value = undefined
    if (!querySelectionEnabled.value) {
      if (selectedState.value.length > 0) selectedState.value = []
      return
    }
    const current = selectionModel.value
    if (current.mode === 'ids' && current.ids.length === 0) return
    const next = emptySelection()
    selectionModel.value = next
    announce('cleared', next)
  }

  /*
   * Opting in replaces explicit ids (QS7): ids on this page match the query,
   * and ids kept from an earlier filter could not be told apart from matches
   * without an unbounded `includedIds` list.
   */
  function selectAllMatching(
    selectOptions?: DataTableSelectAllMatchingOptions,
  ): void {
    if (!canSelectAllMatching.value) return
    // An in-place edit of a nested filter object does not invalidate the
    // computed above (the snapshot reads raw values), so compare the live
    // filters again: the visible rows would describe a different query.
    const snapshot = snapshotFilters()
    if (!snapshot.ok || !filtersMatchAnswer()) return
    const next: DataTableSelection = {
      mode: 'query',
      query: snapshot.query,
      excludedIds: [],
      matchCount: rowCount.value,
      matchCountExact: rowCountExact.value,
    }
    if (selectOptions?.queryKey !== undefined) {
      next.queryKey = selectOptions.queryKey
    }
    selectionModel.value = next
    announce('all-matching', next)
  }

  // process.env.NODE_ENV stays replaceable in the library build.
  if (process.env.NODE_ENV !== 'production') {
    const reported = new Set<string>()
    const warn = (problem: string, consequence: string): void => {
      if (reported.has(problem)) return
      reported.add(problem)
      logGhostCode('GHOST044', { problem, consequence })
    }
    watch(
      () =>
        [
          querySelectionEnabled.value,
          manualPagination.value,
          manualFiltering.value,
        ] as const,
      ([enabled, pages, filters]) => {
        if (!enabled || (pages && filters)) return
        const missing = [
          pages ? undefined : 'manualPagination',
          filters ? undefined : 'manualFiltering',
        ].filter((name) => name !== undefined)
        warn(
          `enableQuerySelection requires ${missing.join(' and ')}`,
          'selectAllMatching() stays inert until the table is server-paged and server-filtered.',
        )
      },
      { immediate: true },
    )
    watch(
      () =>
        querySelectionEnabled.value &&
        (toValue(options.selectedRowIds) !== undefined ||
          toValue(options.defaultSelectedRowIds) !== undefined),
      (ignored) => {
        if (!ignored) return
        warn(
          'selectedRowIds and defaultSelectedRowIds are ignored while enableQuerySelection is true',
          'Bind v-model:selection instead; selectedRowIds is a read-only projection of it.',
        )
      },
      { immediate: true },
    )
    watch(
      () =>
        querySelectionEnabled.value &&
        !rowCountExact.value &&
        toValue(options.pageCount) !== undefined,
      (ignored) => {
        if (!ignored) return
        warn(
          'pageCount is ignored while rowCountExact is false',
          'The estimated rowCount alone sets the page count; omit pageCount.',
        )
      },
      { immediate: true },
    )
    watch(
      () => (querySelectionSupported.value ? snapshotFilters() : undefined),
      (snapshot) => {
        if (!snapshot || snapshot.ok) return
        warn(
          `the ${snapshot.source} filter holds an unsupported ${snapshot.type} value`,
          'selectAllMatching() is unavailable. Serialize the filter to strings, finite numbers, booleans, null, Dates, arrays, or plain objects first.',
        )
      },
      { immediate: true },
    )
    watch(
      () =>
        querySelectionSupported.value
          ? rowModel.value.find((entry) => !isSendableRowId(entry.rowId))
          : undefined,
      (entry) => {
        if (!entry) return
        warn(
          `row ${String(entry.rowId)} at index ${String(entry.rowIndex)} has a non-finite numeric id`,
          'Query selection cannot send it, so selectAllMatching() and its selection controls are unavailable while it is visible. Use string or finite numeric ids.',
        )
      },
      { immediate: true },
    )
  }

  function isRowExpanded(rowId: DataTableRowId): boolean {
    return expandedSet.value.has(rowId)
  }

  function toggleRowExpanded(rowId: DataTableRowId, value?: boolean): void {
    if (expansionInert()) return
    const expanded = expandedSet.value.has(rowId)
    const next = value ?? !expanded
    if (next === expanded) return
    if (!next) {
      expandedState.value = expandedState.value.filter((id) => id !== rowId)
    } else if (toValue(options.allowMultipleExpanded) === false) {
      expandedState.value = [rowId]
    } else {
      expandedState.value = [...expandedState.value, rowId]
    }
  }

  /*
   * Pruning rule: only when the table owns the full collection end to end
   * (manualPagination and manualFiltering both false). Ids are checked against
   * the new source rows, never the filtered or paged view, so a row hidden by a
   * filter keeps its selection. Server payloads never prune.
   *
   * Watches the core rows, not the `data` reference, so rows removed from a
   * reactive array in place count too. The `pre` flush sees a removal and
   * re-insertion in one tick as no change.
   */
  watch(coreRows, (rows) => {
    if (manualPagination.value || manualFiltering.value) return
    const prune = (
      state: { value: DataTableRowId[] },
      enabled: boolean,
    ): void => {
      if (!enabled || state.value.length === 0) return
      const present = new Set(rows.map((entry) => entry.rowId))
      const next = state.value.filter((id) => present.has(id))
      if (next.length !== state.value.length) state.value = next
    }
    if (querySelectionEnabled.value) {
      const ids = { value: [...selectedIds.value] }
      const before = ids.value.length
      prune(ids, selectionEnabled.value)
      if (ids.value.length !== before) writeIds(ids.value)
    } else {
      prune(selectedState, selectionEnabled.value)
    }
    prune(expandedState, expansionEnabled.value)
  })

  const selectedRows = computed(() =>
    rowModel.value.filter((entry) => isRowSelected(entry.rowId)),
  )

  function retry(): void {
    emitStateChange(lastTrigger, {})
  }

  const getRowModel = (): readonly DataTableRow<TData>[] => rowModel.value

  // Read-only views: writes go through the actions so reset rules and
  // stateChange coalescing cannot be bypassed.
  const result: UseGhostDataTableReturn<TData> = {
    sorting: computed(() => sortingState.value),
    columnFilters: computed(() => columnFiltersState.value),
    globalFilter: computed(() => globalFilterState.value),
    pagination,
    selectedRowIds,
    expandedRowIds: computed(() => expandedState.value),
    rowCount,
    pageCount,
    query,
    loading,
    disabled,
    rowSelectionEnabled: selectionEnabled,
    rowExpansionEnabled: expansionEnabled,
    enableMultiSort,
    headerSelectionState,
    selection,
    selectedCount,
    selectedCountKind,
    canSelectAllMatching,
    selectAllMatching,
    selectionAnnouncement,
    getCoreRowModel: () => coreRows.value,
    getSortedRowModel: () => sortedRows.value,
    getFilteredRowModel: () => filteredRows.value,
    getPrePaginationRowModel: () => filteredRows.value,
    getRowModel,
    getPaginationRowModel: getRowModel,
    getSelectedRowModel: () => selectedRows.value,
    getSortDirection,
    getSortIndex,
    canSort,
    setSorting,
    toggleSorting,
    clearSorting,
    setColumnFilters,
    setColumnFilter,
    setGlobalFilter,
    setPagination,
    setPageIndex,
    setPageSize,
    isRowSelected,
    toggleRowSelected,
    toggleAllRowsSelected,
    resetRowSelection,
    isRowExpanded,
    toggleRowExpanded,
    retry,
  }
  selectionAnnouncementContexts.set(result, () => currentAnnouncement.value)
  return result
}

/**
 * Stale-response guard for server-mode DataTable fetches. Pair it with the
 * `requestId` that `stateChange` (and `retry()`) mints:
 *
 * ```ts
 * const request = useGhostDataTableServerRequest()
 * async function onStateChange({ requestId, query }: DataTableStateChangePayload) {
 *   request.begin(requestId)
 *   loading.value = true
 *   try {
 *     const page = await fetchInvoices(query)
 *     if (!request.isLatest(requestId)) return
 *     data.value = page.rows
 *     rowCount.value = page.total
 *     error.value = undefined
 *   } catch (cause) {
 *     if (request.isLatest(requestId)) error.value = cause
 *   } finally {
 *     if (request.isLatest(requestId)) loading.value = false
 *   }
 * }
 * ```
 *
 * Ordering is decided by `requestId`, never by which response resolves first,
 * so out-of-order responses and a stale `finally` cannot overwrite rows,
 * totals, error, or `loading` that belong to a newer request.
 *
 * Use one guard per table instance, created next to it. Ids are only
 * monotonic within one `useGhostDataTable` call: a remounted table restarts at
 * 1, so `begin` records the id as given (a running max would reject every
 * request from the new instance). The guard holds a plain number (no
 * reactivity, no lifecycle), so it works outside `setup` and needs no cleanup.
 *
 * Same shape as `useGhostComboboxAsyncSearch` (ADR 0014). It is a separate
 * function rather than a re-export so the DataTable entry does not import the
 * combobox module and each contract can evolve with its own component.
 */
export function useGhostDataTableServerRequest(): UseGhostDataTableServerRequestReturn {
  let latest = 0
  return {
    begin(requestId: number): void {
      latest = requestId
    },
    isLatest(requestId: number): boolean {
      return requestId === latest
    },
  }
}
