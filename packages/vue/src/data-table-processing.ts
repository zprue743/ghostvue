import type {
  DataTableColumnDef,
  DataTableColumnFilter,
  DataTableColumnSort,
  DataTableGetRowId,
  DataTableRow,
} from './ghost-data-table'

/*
 * Pure local-processing stages for useGhostDataTable. Kept framework-free so
 * the composable can memoize each stage in its own computed and the stages can
 * be reasoned about (and benchmarked) without Vue.
 */

/*
 * The value-source fields shared by DataTable and DataGrid column definitions.
 * Both column types resolve values through `getCellValue`, so the precedence
 * (`accessorFn` over `accessorKey`) and the `(row, sourceIndex)` arguments
 * cannot drift between the two components.
 */
export type DataTableAccessorColumn<TData> = Pick<
  DataTableColumnDef<TData>,
  'accessorKey' | 'accessorFn'
>

export function hasAccessor<TData>(
  column: DataTableAccessorColumn<TData>,
): boolean {
  return column.accessorKey !== undefined || column.accessorFn !== undefined
}

/**
 * Wraps consumer rows by reference with their `getRowId` result and source
 * index. Rows are never copied or mutated (spec: consumer data ownership).
 * `rowIndex` is the index in the array that was passed in, before any sort,
 * filter, or page step, so accessors always see the source index.
 */
export function mapDataTableRows<TData>(
  data: readonly TData[],
  getRowId: DataTableGetRowId<TData>,
): DataTableRow<TData>[] {
  return data.map((row, rowIndex) => ({
    row,
    rowId: getRowId(row, rowIndex),
    rowIndex,
  }))
}

export function getCellValue<TData>(
  column: DataTableAccessorColumn<TData>,
  row: TData,
  rowIndex: number,
): unknown {
  if (column.accessorFn) return column.accessorFn(row, rowIndex)
  if (column.accessorKey !== undefined) return row[column.accessorKey]
  return undefined
}

/** Sorting needs a value source: an accessor or a column `sortFn`. */
export function isColumnSortable<TData>(
  column: DataTableColumnDef<TData>,
): boolean {
  return (
    column.enableSorting !== false &&
    (column.sortFn !== undefined || hasAccessor(column))
  )
}

/**
 * Global-filter participation (default filtering contract): the column has an
 * accessor and `enableColumnFilter !== false`. The global filter never calls
 * `filterFn`; that predicate only serves the column's own filter entry.
 */
export function participatesInGlobalFilter<TData>(
  column: DataTableColumnDef<TData>,
): boolean {
  return column.enableColumnFilter !== false && hasAccessor(column)
}

/** `undefined`, `null`, and `''` clear a global or column filter. */
export function isActiveFilterValue(value: unknown): boolean {
  return value !== undefined && value !== null && value !== ''
}

const isMissing = (value: unknown): value is null | undefined =>
  value === null || value === undefined

// One shared collator: `localeCompare` without a cached collator re-resolves
// the locale per comparison, which dominates 10k-row sorts. Default locale
// matches `String#localeCompare`; SSR and client locales can still differ.
let collator: Intl.Collator | undefined
function getCollator(): Intl.Collator {
  collator ??= new Intl.Collator()
  return collator
}

/**
 * The value one row sorts by. `NaN` and invalid dates have no order, and one
 * of them that ties with every value leaves the other rows unsorted, so the
 * default comparator gets them as missing. A `sortFn` orders whole rows and
 * may handle them itself, so its columns keep the accessor value.
 */
function getSortValue<TData>(
  column: DataTableColumnDef<TData>,
  entry: DataTableRow<TData>,
): unknown {
  const value = getCellValue(column, entry.row, entry.rowIndex)
  if (column.sortFn) return value
  const order = value instanceof Date ? value.getTime() : value
  return Number.isNaN(order) ? undefined : value
}

/** Numbers and bigints, then dates, text, booleans, and anything else. */
function getTypeRank(value: unknown): number {
  const type = typeof value
  if (type === 'number' || type === 'bigint') return 0
  if (type === 'string') return 2
  if (value instanceof Date) return 1
  return type === 'boolean' ? 3 : 4
}

/**
 * Default comparator for present values, which {@link getSortValue} keeps free
 * of `NaN` and invalid dates. Types are ranked before values are compared, so
 * every pair in a mixed column agrees on one order: with a fallback to text
 * for mixed pairs, `2`, `10` and `'15'` form a cycle and the visible order
 * depends on the order of `data`.
 */
export function compareValues(a: unknown, b: unknown): number {
  const rank = getTypeRank(a)
  const rankDelta = rank - getTypeRank(b)
  if (rankDelta !== 0) return rankDelta
  // `<` on two dates calls `valueOf` per comparison, ten times slower.
  if (rank === 1) return (a as Date).getTime() - (b as Date).getTime()
  if (rank === 2 || rank === 4) {
    return getCollator().compare(String(a), String(b))
  }
  // Numbers, bigints and booleans. Relational operators compare a number with
  // a bigint exactly, where a conversion would round.
  if ((a as number) < (b as number)) return -1
  return Number((a as number) > (b as number))
}

/**
 * Missing-value tier for one column comparison, or `undefined` when neither
 * value is missing (or `sortUndefined: false` defers to the comparator).
 * `'first'` / `'last'` are absolute positions that do not flip with `desc`.
 */
function compareMissing(
  leftMissing: boolean,
  rightMissing: boolean,
  sortUndefined: 'first' | 'last' | false,
  hasSortFn: boolean,
  direction: number,
): number | undefined {
  if (!leftMissing && !rightMissing) return undefined
  if (leftMissing && rightMissing) return 0
  if (sortUndefined === 'first') return leftMissing ? -1 : 1
  if (sortUndefined === 'last') return leftMissing ? 1 : -1
  if (!hasSortFn) return (leftMissing ? -1 : 1) * direction
  return undefined
}

/**
 * Stable single-column sort. Returns `rows` itself when there is nothing to
 * sort so downstream computeds keep their reference. `null` and `undefined`
 * are both treated as missing for `sortUndefined` (the filtering contract
 * treats them alike too). `'first'` / `'last'` are absolute positions that do
 * not flip with `desc`; `false` compares missing values as the smallest value.
 */
function sortRowsByColumn<TData>(
  rows: readonly DataTableRow<TData>[],
  sort: DataTableColumnSort,
  column: DataTableColumnDef<TData>,
): readonly DataTableRow<TData>[] {
  const direction = sort.desc ? -1 : 1
  const sortUndefined = column.sortUndefined ?? 'last'
  const withAccessor = hasAccessor(column)
  const { sortFn } = column

  // Decorate once so accessors run O(n) times instead of O(n log n).
  const decorated = rows.map((entry) => ({
    entry,
    value: withAccessor ? getSortValue(column, entry) : undefined,
  }))

  decorated.sort((left, right) => {
    if (withAccessor) {
      const missing = compareMissing(
        isMissing(left.value),
        isMissing(right.value),
        sortUndefined,
        sortFn !== undefined,
        direction,
      )
      if (missing !== undefined) return missing
    }
    const result = sortFn
      ? sortFn(left.entry.row, right.entry.row, column.id)
      : compareValues(left.value, right.value)
    return result * direction
  })

  return decorated.map(({ entry }) => entry)
}

interface ActiveSortColumn<TData> {
  sort: DataTableColumnSort
  column: DataTableColumnDef<TData>
  direction: number
  sortUndefined: 'first' | 'last' | false
  withAccessor: boolean
}

/**
 * Stable sort by every entry in `sorting`, in priority order. Entries whose
 * column is unknown or cannot sort are skipped. One active column takes the
 * single-column path unchanged. Several columns decorate each row once with
 * one value per active column (`O(n * k)` accessor calls), then compare
 * column by column until one differs; full ties keep `rows` order. Returns
 * `rows` itself when nothing sorts.
 */
export function sortRows<TData>(
  rows: readonly DataTableRow<TData>[],
  sorting: readonly DataTableColumnSort[],
  columnsById: ReadonlyMap<string, DataTableColumnDef<TData>>,
): readonly DataTableRow<TData>[] {
  if (rows.length < 2 || sorting.length === 0) return rows

  const [first] = sorting
  if (sorting.length === 1 && first) {
    const column = columnsById.get(first.id)
    if (!column || !isColumnSortable(column)) return rows
    return sortRowsByColumn(rows, first, column)
  }

  const active: ActiveSortColumn<TData>[] = []
  for (const sort of sorting) {
    const column = columnsById.get(sort.id)
    if (!column || !isColumnSortable(column)) continue
    active.push({
      sort,
      column,
      direction: sort.desc ? -1 : 1,
      sortUndefined: column.sortUndefined ?? 'last',
      withAccessor: hasAccessor(column),
    })
  }
  const [only] = active
  if (!only) return rows
  if (active.length === 1) return sortRowsByColumn(rows, only.sort, only.column)

  const decorated = rows.map((entry) => ({
    entry,
    values: active.map(({ column, withAccessor }) =>
      withAccessor ? getSortValue(column, entry) : undefined,
    ),
  }))

  decorated.sort((left, right) => {
    // Indexed loop: the comparator runs O(n log n) times, so no iterators.
    for (let index = 0; index < active.length; index += 1) {
      const item = active[index]
      if (!item) continue
      const { column, direction, sortUndefined, withAccessor } = item
      const leftValue = left.values[index]
      const rightValue = right.values[index]
      if (withAccessor) {
        const missing = compareMissing(
          isMissing(leftValue),
          isMissing(rightValue),
          sortUndefined,
          column.sortFn !== undefined,
          direction,
        )
        if (missing !== undefined) {
          if (missing !== 0) return missing
          continue
        }
      }
      const result = column.sortFn
        ? column.sortFn(left.entry.row, right.entry.row, column.id)
        : compareValues(leftValue, rightValue)
      if (result !== 0) return result * direction
    }
    return 0
  })

  return decorated.map(({ entry }) => entry)
}

function matchesText(cellValue: unknown, needle: string): boolean {
  return String(cellValue).toLowerCase().includes(needle)
}

interface CompiledFilter<TData> {
  column: DataTableColumnDef<TData>
  test: (entry: DataTableRow<TData>) => boolean
}

function compileColumnFilter<TData>(
  column: DataTableColumnDef<TData>,
  filterValue: unknown,
): CompiledFilter<TData> {
  const { filterFn } = column
  if (filterFn) {
    return {
      column,
      test: (entry) => filterFn(entry.row, column.id, filterValue),
    }
  }
  if (typeof filterValue === 'string') {
    const needle = filterValue.toLowerCase()
    return {
      column,
      test: (entry) => {
        const value = getCellValue(column, entry.row, entry.rowIndex)
        return !isMissing(value) && matchesText(value, needle)
      },
    }
  }
  return {
    column,
    test: (entry) => {
      const value = getCellValue(column, entry.row, entry.rowIndex)
      return !isMissing(value) && value === filterValue
    },
  }
}

/**
 * Default filtering contract (approved, DataTable spec): global filter first
 * (OR across participating columns), then active column filters (AND).
 * Returns `rows` itself when no filter is active.
 */
export function filterRows<TData>(
  rows: readonly DataTableRow<TData>[],
  columns: readonly DataTableColumnDef<TData>[],
  columnsById: ReadonlyMap<string, DataTableColumnDef<TData>>,
  globalFilter: unknown,
  columnFilters: readonly DataTableColumnFilter[],
): readonly DataTableRow<TData>[] {
  const globalTest = compileGlobalFilter(columns, globalFilter)

  const columnTests: CompiledFilter<TData>[] = []
  for (const filter of columnFilters) {
    if (!isActiveFilterValue(filter.value)) continue
    const column = columnsById.get(filter.id)
    // Unknown ids, opted-out columns, and columns with neither an accessor nor
    // a filterFn cannot be evaluated; treat them as inactive instead of
    // hiding every row.
    if (!column || column.enableColumnFilter === false) continue
    if (!column.filterFn && !hasAccessor(column)) continue
    columnTests.push(compileColumnFilter(column, filter.value))
  }

  if (!globalTest && columnTests.length === 0) return rows

  return rows.filter(
    (entry) =>
      (!globalTest || globalTest(entry)) &&
      columnTests.every((filter) => filter.test(entry)),
  )
}

function compileGlobalFilter<TData>(
  columns: readonly DataTableColumnDef<TData>[],
  globalFilter: unknown,
): ((entry: DataTableRow<TData>) => boolean) | undefined {
  if (!isActiveFilterValue(globalFilter)) return undefined
  const participating = columns.filter(participatesInGlobalFilter)
  const matches =
    typeof globalFilter === 'string'
      ? (
          (needle: string) => (value: unknown) =>
            matchesText(value, needle)
        )(globalFilter.toLowerCase())
      : (value: unknown) => value === globalFilter

  return (entry) =>
    participating.some((column) => {
      const value = getCellValue(column, entry.row, entry.rowIndex)
      // Skip missing cells: String(undefined) would otherwise match 'un'.
      return !isMissing(value) && matches(value)
    })
}
