/*
 * What a DataTable shows for a query: the order, the matching rows and the
 * page. The stages are separate so that `useGhostDataTable` can cache each one
 * and a server can run them on the query it receives.
 */
function hasAccessor(column) {
    return column.accessorKey !== undefined || column.accessorFn !== undefined;
}
/**
 * Wraps consumer rows by reference with their `getRowId` result and source
 * index. Rows are never copied or mutated (spec: consumer data ownership).
 * `rowIndex` is the index in the array that was passed in, before any sort,
 * filter, or page step, so accessors always see the source index.
 */
export function mapDataTableRows(data, getRowId) {
    return data.map((row, rowIndex) => ({
        row,
        rowId: getRowId(row, rowIndex),
        rowIndex,
    }));
}
/** The value of one cell; `rowIndex` is the row's index in the source data. */
export function getDataTableCellValue(column, row, rowIndex) {
    if (column.accessorFn)
        return column.accessorFn(row, rowIndex);
    if (column.accessorKey !== undefined)
        return row[column.accessorKey];
    return undefined;
}
/** Sorting needs a value source: an accessor or a column `sortFn`. */
export function isDataTableColumnSortable(column) {
    return (column.enableSorting !== false &&
        (column.sortFn !== undefined || hasAccessor(column)));
}
/**
 * Global-filter participation (default filtering contract): the column has an
 * accessor and `enableColumnFilter !== false`. The global filter never calls
 * `filterFn`; that predicate only serves the column's own filter entry.
 */
export function isGlobalFilterColumn(column) {
    return column.enableColumnFilter !== false && hasAccessor(column);
}
/** `undefined`, `null`, and `''` clear a global or column filter. */
export function isActiveDataTableFilter(value) {
    return value !== undefined && value !== null && value !== '';
}
const isMissing = (value) => value === null || value === undefined;
/**
 * The value one row sorts by. `NaN` and invalid dates have no order, and one
 * of them that ties with every value leaves the other rows unsorted, so the
 * default comparator gets them as missing. A `sortFn` orders whole rows and
 * may handle them itself, so its columns keep the accessor value.
 */
function getSortValue(column, entry) {
    const value = getDataTableCellValue(column, entry.row, entry.rowIndex);
    if (column.sortFn)
        return value;
    const order = value instanceof Date ? value.getTime() : value;
    return Number.isNaN(order) ? undefined : value;
}
/** Numbers and bigints, then dates, text, booleans, and anything else. */
function getTypeRank(value) {
    const type = typeof value;
    if (type === 'number' || type === 'bigint')
        return 0;
    if (type === 'string')
        return 2;
    if (value instanceof Date)
        return 1;
    return type === 'boolean' ? 3 : 4;
}
/**
 * Default comparator for present values, which {@link getSortValue} keeps free
 * of `NaN` and invalid dates. Types are ranked before values are compared, so
 * every pair in a mixed column agrees on one order: with a fallback to text
 * for mixed pairs, `2`, `10` and `'15'` form a cycle and the visible order
 * depends on the order of `data`.
 */
export function compareDataTableValues(a, b, compareText) {
    const rank = getTypeRank(a);
    const rankDelta = rank - getTypeRank(b);
    if (rankDelta !== 0)
        return rankDelta;
    // `<` on two dates calls `valueOf` per comparison, ten times slower.
    if (rank === 1)
        return a.getTime() - b.getTime();
    if (rank === 2 || rank === 4) {
        return compareText(String(a), String(b));
    }
    // Numbers, bigints and booleans. Relational operators compare a number with
    // a bigint exactly, where a conversion would round.
    if (a < b)
        return -1;
    return Number(a > b);
}
function indexColumns(columns) {
    return new Map(columns.map((column) => [column.id, column]));
}
/**
 * Missing-value tier for one column comparison, or `undefined` when neither
 * value is missing (or `sortUndefined: false` defers to the comparator).
 * `'first'` / `'last'` are absolute positions that do not flip with `desc`.
 */
function compareMissing(leftMissing, rightMissing, sortUndefined, hasSortFn, direction) {
    if (!leftMissing && !rightMissing)
        return undefined;
    if (leftMissing && rightMissing)
        return 0;
    if (sortUndefined === 'first')
        return leftMissing ? -1 : 1;
    if (sortUndefined === 'last')
        return leftMissing ? 1 : -1;
    if (!hasSortFn)
        return (leftMissing ? -1 : 1) * direction;
    return undefined;
}
/**
 * Stable single-column sort. Returns `rows` itself when there is nothing to
 * sort so downstream computeds keep their reference. `null` and `undefined`
 * are both treated as missing for `sortUndefined` (the filtering contract
 * treats them alike too). `'first'` / `'last'` are absolute positions that do
 * not flip with `desc`; `false` compares missing values as the smallest value.
 */
function sortRowsByColumn(rows, sort, column, compareText) {
    const direction = sort.desc ? -1 : 1;
    const sortUndefined = column.sortUndefined ?? 'last';
    const withAccessor = hasAccessor(column);
    const { sortFn } = column;
    // Decorate once so accessors run O(n) times instead of O(n log n).
    const decorated = rows.map((entry) => ({
        entry,
        value: withAccessor ? getSortValue(column, entry) : undefined,
    }));
    decorated.sort((left, right) => {
        if (withAccessor) {
            const missing = compareMissing(isMissing(left.value), isMissing(right.value), sortUndefined, sortFn !== undefined, direction);
            if (missing !== undefined)
                return missing;
        }
        const result = sortFn
            ? sortFn(left.entry.row, right.entry.row, column.id)
            : compareDataTableValues(left.value, right.value, compareText);
        return result * direction;
    });
    return decorated.map(({ entry }) => entry);
}
/**
 * Stable sort by every entry in `sorting`, in priority order. Entries whose
 * column is unknown or cannot sort are skipped. One active column takes the
 * single-column path unchanged. Several columns decorate each row once with
 * one value per active column (`O(n * k)` accessor calls), then compare
 * column by column until one differs; full ties keep `rows` order. Returns
 * `rows` itself when nothing sorts. `compareText` decides the language of the
 * order, because the machine's own language differs between a server and a
 * browser.
 */
export function sortDataTableRows(rows, columns, sorting, compareText) {
    if (rows.length < 2 || sorting.length === 0)
        return rows;
    const columnsById = indexColumns(columns);
    const active = [];
    for (const sort of sorting) {
        const column = columnsById.get(sort.id);
        if (!column || !isDataTableColumnSortable(column))
            continue;
        active.push({
            sort,
            column,
            direction: sort.desc ? -1 : 1,
            sortUndefined: column.sortUndefined ?? 'last',
            withAccessor: hasAccessor(column),
        });
    }
    const [only] = active;
    if (!only)
        return rows;
    if (active.length === 1) {
        return sortRowsByColumn(rows, only.sort, only.column, compareText);
    }
    const decorated = rows.map((entry) => ({
        entry,
        values: active.map(({ column, withAccessor }) => withAccessor ? getSortValue(column, entry) : undefined),
    }));
    decorated.sort((left, right) => {
        // Indexed loop: the comparator runs O(n log n) times, so no iterators.
        for (let index = 0; index < active.length; index += 1) {
            const item = active[index];
            if (!item)
                continue;
            const { column, direction, sortUndefined, withAccessor } = item;
            const leftValue = left.values[index];
            const rightValue = right.values[index];
            if (withAccessor) {
                const missing = compareMissing(isMissing(leftValue), isMissing(rightValue), sortUndefined, column.sortFn !== undefined, direction);
                if (missing !== undefined) {
                    if (missing !== 0)
                        return missing;
                    continue;
                }
            }
            const result = column.sortFn
                ? column.sortFn(left.entry.row, right.entry.row, column.id)
                : compareDataTableValues(leftValue, rightValue, compareText);
            if (result !== 0)
                return result * direction;
        }
        return 0;
    });
    return decorated.map(({ entry }) => entry);
}
function matchesText(cellValue, needle) {
    return String(cellValue).toLowerCase().includes(needle);
}
function compileColumnFilter(column, filterValue) {
    const { filterFn } = column;
    if (filterFn) {
        return {
            column,
            test: (entry) => filterFn(entry.row, column.id, filterValue),
        };
    }
    if (typeof filterValue === 'string') {
        const needle = filterValue.toLowerCase();
        return {
            column,
            test: (entry) => {
                const value = getDataTableCellValue(column, entry.row, entry.rowIndex);
                return !isMissing(value) && matchesText(value, needle);
            },
        };
    }
    return {
        column,
        test: (entry) => {
            const value = getDataTableCellValue(column, entry.row, entry.rowIndex);
            return !isMissing(value) && value === filterValue;
        },
    };
}
/**
 * Default filtering contract (approved, DataTable spec): global filter first
 * (OR across participating columns), then active column filters (AND).
 * Returns `rows` itself when no filter is active.
 */
export function filterDataTableRows(rows, columns, { columnFilters, globalFilter }) {
    const columnsById = indexColumns(columns);
    const globalTest = compileGlobalFilter(columns, globalFilter);
    const columnTests = [];
    for (const filter of columnFilters) {
        if (!isActiveDataTableFilter(filter.value))
            continue;
        const column = columnsById.get(filter.id);
        // Unknown ids, opted-out columns, and columns with neither an accessor nor
        // a filterFn cannot be evaluated; treat them as inactive instead of
        // hiding every row.
        if (!column || column.enableColumnFilter === false)
            continue;
        if (!column.filterFn && !hasAccessor(column))
            continue;
        columnTests.push(compileColumnFilter(column, filter.value));
    }
    if (!globalTest && columnTests.length === 0)
        return rows;
    return rows.filter((entry) => (!globalTest || globalTest(entry)) &&
        columnTests.every((filter) => filter.test(entry)));
}
function compileGlobalFilter(columns, globalFilter) {
    if (!isActiveDataTableFilter(globalFilter))
        return undefined;
    const participating = columns.filter(isGlobalFilterColumn);
    const matches = typeof globalFilter === 'string'
        ? ((needle) => (value) => matchesText(value, needle))(globalFilter.toLowerCase())
        : (value) => value === globalFilter;
    return (entry) => participating.some((column) => {
        const value = getDataTableCellValue(column, entry.row, entry.rowIndex);
        // Skip missing cells: String(undefined) would otherwise match 'un'.
        return !isMissing(value) && matches(value);
    });
}
/** Stands for `-0` in a `Map`, which takes it for `0`. `Object.is` does not. */
const negativeZero = Symbol('-0');
/**
 * The values that a filter of one column can offer, with the number of rows
 * for each. It counts the rows that match the global filter and the filters of
 * every other column, but not the column's own filter, which would hide every
 * choice except the picked one.
 *
 * Two values are the same when `Object.is` says so, and two dates when their
 * time is the same. Text is in the order of the machine's language, as in a
 * table that sorts in the browser. An unknown column, or one without an
 * accessor, has no values.
 */
export function getDataTableFilterChoices(data, columns, columnId, query) {
    const column = columns.find((entry) => entry.id === columnId);
    if (!column || !hasAccessor(column))
        return { values: [], missing: 0 };
    const rows = filterDataTableRows(mapDataTableRows(data, (_, index) => index), columns, {
        globalFilter: query.globalFilter,
        columnFilters: query.columnFilters.filter(({ id }) => id !== columnId),
    });
    // One row stands for each value, so that the table's own sort, with the
    // column's `sortFn` and `sortUndefined`, can put the values in order.
    const firstRows = [];
    const choices = new Map();
    const byValue = new Map();
    const byTime = new Map();
    let missing = 0;
    let min = Infinity;
    let max = -Infinity;
    for (const entry of rows) {
        const value = getDataTableCellValue(column, entry.row, entry.rowIndex);
        if (isMissing(value)) {
            missing += 1;
            continue;
        }
        if (typeof value === 'number' && Number.isFinite(value)) {
            min = Math.min(min, value);
            max = Math.max(max, value);
        }
        const isDate = value instanceof Date;
        const key = Object.is(value, -0) ? negativeZero : value;
        const known = isDate ? byTime.get(value.getTime()) : byValue.get(key);
        if (known) {
            known.count += 1;
            continue;
        }
        const choice = { value, count: 1 };
        if (isDate)
            byTime.set(value.getTime(), choice);
        else
            byValue.set(key, choice);
        choices.set(entry.rowId, choice);
        firstRows.push(entry);
    }
    const sorted = sortDataTableRows(firstRows, [{ ...column, enableSorting: true }], [{ id: columnId, desc: false }], new Intl.Collator().compare);
    return {
        values: sorted.flatMap(({ rowId }) => choices.get(rowId) ?? []),
        missing,
        ...(min <= max ? { range: [min, max] } : {}),
    };
}
/*
 * Default page size is not fixed by the DataTable spec; 10 matches the common
 * table-library default and keeps the DOM small when consumers omit it.
 */
export const DEFAULT_DATA_TABLE_PAGE_SIZE = 10;
/** A whole number of at least 1; the default for a size that is not finite. */
export function normalizeDataTablePageSize(pageSize) {
    if (!Number.isFinite(pageSize))
        return DEFAULT_DATA_TABLE_PAGE_SIZE;
    return Math.max(1, Math.floor(pageSize));
}
/** The nearest page that exists; page 1 for an index that is not finite. */
export function clampDataTablePageIndex(pageIndex, pageCount) {
    if (!Number.isFinite(pageIndex))
        return 1;
    return Math.min(pageCount, Math.max(1, Math.floor(pageIndex)));
}
/**
 * The page that a DataTable shows for `pagination` over `rowCount` rows. A
 * page past the end becomes the last page.
 */
export function resolveDataTablePage(pagination, rowCount) {
    const pageSize = normalizeDataTablePageSize(pagination.pageSize);
    const pageCount = Math.max(1, Math.ceil(rowCount / pageSize));
    const pageIndex = clampDataTablePageIndex(pagination.pageIndex, pageCount);
    const start = (pageIndex - 1) * pageSize;
    return {
        pageIndex,
        pageSize,
        pageCount,
        start,
        end: Math.min(rowCount, start + pageSize),
    };
}
