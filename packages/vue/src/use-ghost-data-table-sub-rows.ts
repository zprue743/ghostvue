import {
  filterDataTableRows,
  sortDataTableRows,
  type DataTableRow,
} from '@ghostvue/core/table'
import {
  computed,
  shallowRef,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
} from 'vue'

import { getCompareText } from './data-table-compare-text'
import type {
  DataTableColumnDef,
  DataTableColumnFilter,
  DataTableColumnSort,
  DataTableGetRowId,
  DataTableRowId,
} from './ghost-data-table'
import { useControllableState } from './use-controllable-state'

/*
 * Nested rows for a DataTable (DataTable spec "Nested rows"). A separate
 * import: it turns nested records into the flat list that `GhostDataTable`
 * shows, and the table itself does not know about it. The table keeps the
 * sorting and filter state and marks its headers; with `manualSorting` and
 * `manualFiltering` it leaves the work to this composable.
 */

export interface UseGhostDataTableSubRowsOptions<TData> {
  /** The top-level records. Never changed or sorted in place. */
  data: MaybeRefOrGetter<readonly TData[]>
  /** The columns given to `GhostDataTable`. */
  columns: MaybeRefOrGetter<readonly DataTableColumnDef<TData>[]>
  /**
   * As on `GhostDataTable`. Ids are unique in the whole tree. Read them from
   * the record, not from the index, which changes when a row opens.
   */
  getRowId: DataTableGetRowId<TData>
  /** The records below a row, or nothing. Never changed or sorted in place. */
  getSubRows: (row: TData) => readonly TData[] | undefined
  /** The sorting that the table is bound to. */
  sorting?: MaybeRefOrGetter<readonly DataTableColumnSort[] | undefined>
  /** The column filters that the table is bound to. */
  columnFilters?: MaybeRefOrGetter<readonly DataTableColumnFilter[] | undefined>
  /** The global filter that the table is bound to. */
  globalFilter?: MaybeRefOrGetter<unknown>
  /** Controlled ids of the open rows. */
  openRowIds?: MaybeRefOrGetter<readonly DataTableRowId[] | undefined>
  /** Open rows at the start when uncontrolled. Later changes are ignored. */
  defaultOpenRowIds?: MaybeRefOrGetter<readonly DataTableRowId[] | undefined>
  /**
   * Receives the requested open rows: a new array, once per action. Not called
   * while a filter is active, because opening and closing is then temporary.
   */
  onOpenRowIdsChange?: (rowIds: DataTableRowId[]) => void
}

export interface DataTableSubRowInfo {
  /** 0 for a top-level row. */
  depth: number
  /** Whether the row has sub-rows to show. Without a match below it, not. */
  hasSubRows: boolean
  /** Whether its sub-rows are shown, once the rows above it are open. */
  open: boolean
}

/** Attributes for the app's own button that opens and closes a row. */
export interface DataTableSubRowToggleProps {
  type: 'button'
  'aria-expanded': 'true' | 'false'
  onClick: () => void
}

export interface UseGhostDataTableSubRowsReturn<TData> {
  /** The visible rows in order, for the table's `data`. */
  data: ComputedRef<readonly TData[]>
  /**
   * Every matching record without sub-rows, whether the rows above it are open
   * or not. Add these up for a total, so that nothing counts twice.
   */
  leafRows: ComputedRef<readonly TData[]>
  /** An unknown id gives depth 0, without sub-rows and closed. */
  getRowInfo: (rowId: DataTableRowId) => DataTableSubRowInfo
  /** Bind it to a button whose name says what it opens. */
  getToggleProps: (rowId: DataTableRowId) => DataTableSubRowToggleProps
  /** While a filter is active, the change lasts until the filter changes. */
  setRowOpen: (rowId: DataTableRowId, open: boolean) => void
  /** Opens every row that has sub-rows. */
  openAll: () => void
  /** Closes every row. Move focus first if it is inside a row that closes. */
  closeAll: () => void
}

/** A record with its place in the tree. */
interface TreeRow<TData> extends DataTableRow<TData> {
  depth: number
  parent: TreeRow<TData> | undefined
  children: TreeRow<TData>[]
}

/** The rows below one row, or the top-level rows, that the filters keep. */
type KeptRows<TData> = ReadonlyMap<
  TreeRow<TData> | undefined,
  readonly TreeRow<TData>[]
>

function isSameList(a: readonly unknown[], b: readonly unknown[]): boolean {
  return a.length === b.length && a.every((item, i) => Object.is(item, b[i]))
}

/**
 * Turns nested records into the rows that a `GhostDataTable` shows: sorted
 * among their siblings, with the rows above a match kept, and without what is
 * inside a closed row. Give the table `manualSorting` and `manualFiltering`,
 * and the same `sorting`, `columnFilters` and `globalFilter`.
 */
export function useGhostDataTableSubRows<TData>(
  options: UseGhostDataTableSubRowsOptions<TData>,
): UseGhostDataTableSubRowsReturn<TData> {
  const saved = useControllableState<readonly DataTableRowId[]>({
    prop: () => toValue(options.openRowIds),
    defaultValue: () => toValue(options.defaultOpenRowIds) ?? [],
    onChange: (rowIds) => options.onOpenRowIdsChange?.([...rowIds]),
  })
  const savedIds = computed(() => new Set(saved.value))

  /** Every record, each one before the records below it. */
  const allRows = computed(() => {
    const rows: TreeRow<TData>[] = []
    const add = (
      records: readonly TData[],
      parent: TreeRow<TData> | undefined,
    ): void => {
      records.forEach((row, rowIndex) => {
        const entry: TreeRow<TData> = {
          row,
          rowId: options.getRowId(row, rowIndex),
          rowIndex,
          depth: parent ? parent.depth + 1 : 0,
          parent,
          children: [],
        }
        rows.push(entry)
        parent?.children.push(entry)
        add(options.getSubRows(row) ?? [], entry)
      })
    }
    add(toValue(options.data), undefined)
    return rows
  })
  const rowsById = computed(
    () => new Map(allRows.value.map((entry) => [entry.rowId, entry])),
  )

  /** `undefined` while no filter is active. */
  const matches = computed(() => {
    const rows = allRows.value
    const matching = filterDataTableRows(rows, toValue(options.columns), {
      columnFilters: toValue(options.columnFilters) ?? [],
      globalFilter: toValue(options.globalFilter),
    })
    // The same array comes back when no filter took part.
    return matching === rows
      ? undefined
      : new Set<DataTableRow<TData>>(matching)
  })

  const keptRows = computed((): KeptRows<TData> => {
    const kept = new Map<TreeRow<TData> | undefined, TreeRow<TData>[]>()
    // From the end, so that a row comes after all the rows below it.
    for (const entry of [...allRows.value].reverse()) {
      if (matches.value && !matches.value.has(entry) && !kept.has(entry)) {
        continue
      }
      const siblings = kept.get(entry.parent)
      if (siblings) siblings.push(entry)
      else kept.set(entry.parent, [entry])
    }
    for (const siblings of kept.values()) siblings.reverse()
    return kept
  })

  /*
   * A filter opens the rows above a match, and a person can close them until
   * the filter changes. These closed rows belong to one filter: the array below
   * keeps its identity while the filter stays the same, also when an app passes
   * a new but equal list on every render.
   */
  const filterValues = computed((previous?: readonly unknown[]) => {
    const next = [
      toValue(options.globalFilter),
      ...(toValue(options.columnFilters) ?? []).flatMap(({ id, value }) => [
        id,
        value,
      ]),
    ]
    return previous && isSameList(previous, next) ? previous : next
  })
  const closedInFilter = shallowRef<{
    filter: readonly unknown[]
    ids: ReadonlySet<DataTableRowId>
  }>()
  const closedIds = computed(() =>
    closedInFilter.value?.filter === filterValues.value
      ? closedInFilter.value.ids
      : undefined,
  )

  const hasSubRows = (entry: TreeRow<TData>): boolean =>
    keptRows.value.has(entry)
  const isOpen = computed(() => {
    // Read without a filter too. Otherwise nothing notices that a filter ended,
    // and the rows closed in it stay closed when the same filter comes back.
    const closed = closedIds.value
    return (entry: TreeRow<TData>): boolean =>
      hasSubRows(entry) &&
      (matches.value
        ? !closed?.has(entry.rowId)
        : savedIds.value.has(entry.rowId))
  })

  const visibleRecords = computed(() => {
    const records: TData[] = []
    const isRowOpen = isOpen.value
    const add = (parent: TreeRow<TData> | undefined): void => {
      const siblings = sortDataTableRows(
        keptRows.value.get(parent) ?? [],
        toValue(options.columns),
        toValue(options.sorting) ?? [],
        getCompareText(),
      )
      for (const { row, rowId } of siblings) {
        records.push(row)
        const entry = rowsById.value.get(rowId)
        if (entry && isRowOpen(entry)) add(entry)
      }
    }
    add(undefined)
    return records
  })

  const leafRows = computed(() =>
    allRows.value
      .filter(
        (entry) =>
          entry.children.length === 0 && (matches.value?.has(entry) ?? true),
      )
      .map(({ row }) => row),
  )

  function getRowInfo(rowId: DataTableRowId): DataTableSubRowInfo {
    const entry = rowsById.value.get(rowId)
    return {
      depth: entry?.depth ?? 0,
      hasSubRows: !!entry && hasSubRows(entry),
      open: !!entry && isOpen.value(entry),
    }
  }

  function setOpenIds(ids: ReadonlySet<DataTableRowId>): void {
    if (!isSameList([...ids], saved.value)) saved.value = [...ids]
  }

  function closeInFilter(ids: Iterable<DataTableRowId>): void {
    closedInFilter.value = { filter: filterValues.value, ids: new Set(ids) }
  }

  function setRowOpen(rowId: DataTableRowId, open: boolean): void {
    const isFiltering = matches.value !== undefined
    const ids = new Set(isFiltering ? closedIds.value : savedIds.value)
    // The filter remembers the closed rows, the saved state the open ones.
    if (open === isFiltering) ids.delete(rowId)
    else ids.add(rowId)
    if (isFiltering) closeInFilter(ids)
    else setOpenIds(ids)
  }

  const parentIds = (): DataTableRowId[] =>
    allRows.value.filter(hasSubRows).map(({ rowId }) => rowId)

  return {
    data: visibleRecords,
    leafRows,
    getRowInfo,
    getToggleProps: (rowId) => ({
      type: 'button',
      'aria-expanded': getRowInfo(rowId).open ? 'true' : 'false',
      onClick: () => {
        setRowOpen(rowId, !getRowInfo(rowId).open)
      },
    }),
    setRowOpen,
    openAll: () => {
      if (matches.value) closeInFilter([])
      else setOpenIds(new Set([...saved.value, ...parentIds()]))
    },
    closeAll: () => {
      if (matches.value) closeInFilter(parentIds())
      else setOpenIds(new Set())
    },
  }
}
