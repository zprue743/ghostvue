import { filterDataTableRows, sortDataTableRows, } from '@ghostvue/core/table';
import { computed, shallowRef, toValue, } from 'vue';
import { getCompareText } from './data-table-compare-text';
import { useControllableState } from './use-controllable-state';
function isSameList(a, b) {
    return a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
}
/**
 * Turns nested records into the rows that a `GhostDataTable` shows: sorted
 * among their siblings, with the rows above a match kept, and without what is
 * inside a closed row. Give the table `manualSorting` and `manualFiltering`,
 * and the same `sorting`, `columnFilters` and `globalFilter`.
 */
export function useGhostDataTableSubRows(options) {
    const saved = useControllableState({
        prop: () => toValue(options.openRowIds),
        defaultValue: () => toValue(options.defaultOpenRowIds) ?? [],
        onChange: (rowIds) => options.onOpenRowIdsChange?.([...rowIds]),
    });
    const savedIds = computed(() => new Set(saved.value));
    /** Every record, each one before the records below it. */
    const allRows = computed(() => {
        const rows = [];
        const add = (records, parent) => {
            records.forEach((row, rowIndex) => {
                const entry = {
                    row,
                    rowId: options.getRowId(row, rowIndex),
                    rowIndex,
                    depth: parent ? parent.depth + 1 : 0,
                    parent,
                    children: [],
                };
                rows.push(entry);
                parent?.children.push(entry);
                add(options.getSubRows(row) ?? [], entry);
            });
        };
        add(toValue(options.data), undefined);
        return rows;
    });
    const rowsById = computed(() => new Map(allRows.value.map((entry) => [entry.rowId, entry])));
    /** `undefined` while no filter is active. */
    const matches = computed(() => {
        const rows = allRows.value;
        const matching = filterDataTableRows(rows, toValue(options.columns), {
            columnFilters: toValue(options.columnFilters) ?? [],
            globalFilter: toValue(options.globalFilter),
        });
        // The same array comes back when no filter took part.
        return matching === rows
            ? undefined
            : new Set(matching);
    });
    const keptRows = computed(() => {
        const kept = new Map();
        // From the end, so that a row comes after all the rows below it.
        for (const entry of [...allRows.value].reverse()) {
            if (matches.value && !matches.value.has(entry) && !kept.has(entry)) {
                continue;
            }
            const siblings = kept.get(entry.parent);
            if (siblings)
                siblings.push(entry);
            else
                kept.set(entry.parent, [entry]);
        }
        for (const siblings of kept.values())
            siblings.reverse();
        return kept;
    });
    /*
     * A filter opens the rows above a match, and a person can close them until
     * the filter changes. These closed rows belong to one filter: the array below
     * keeps its identity while the filter stays the same, also when an app passes
     * a new but equal list on every render.
     */
    const filterValues = computed((previous) => {
        const next = [
            toValue(options.globalFilter),
            ...(toValue(options.columnFilters) ?? []).flatMap(({ id, value }) => [
                id,
                value,
            ]),
        ];
        return previous && isSameList(previous, next) ? previous : next;
    });
    const closedInFilter = shallowRef();
    const closedIds = computed(() => closedInFilter.value?.filter === filterValues.value
        ? closedInFilter.value.ids
        : undefined);
    const hasSubRows = (entry) => keptRows.value.has(entry);
    const isOpen = computed(() => {
        // Read without a filter too. Otherwise nothing notices that a filter ended,
        // and the rows closed in it stay closed when the same filter comes back.
        const closed = closedIds.value;
        return (entry) => hasSubRows(entry) &&
            (matches.value
                ? !closed?.has(entry.rowId)
                : savedIds.value.has(entry.rowId));
    });
    const visibleRecords = computed(() => {
        const records = [];
        const isRowOpen = isOpen.value;
        const add = (parent) => {
            const siblings = sortDataTableRows(keptRows.value.get(parent) ?? [], toValue(options.columns), toValue(options.sorting) ?? [], getCompareText());
            for (const { row, rowId } of siblings) {
                records.push(row);
                const entry = rowsById.value.get(rowId);
                if (entry && isRowOpen(entry))
                    add(entry);
            }
        };
        add(undefined);
        return records;
    });
    const leafRows = computed(() => allRows.value
        .filter((entry) => entry.children.length === 0 && (matches.value?.has(entry) ?? true))
        .map(({ row }) => row));
    function getRowInfo(rowId) {
        const entry = rowsById.value.get(rowId);
        return {
            depth: entry?.depth ?? 0,
            hasSubRows: !!entry && hasSubRows(entry),
            open: !!entry && isOpen.value(entry),
        };
    }
    function setOpenIds(ids) {
        if (!isSameList([...ids], saved.value))
            saved.value = [...ids];
    }
    function closeInFilter(ids) {
        closedInFilter.value = { filter: filterValues.value, ids: new Set(ids) };
    }
    function setRowOpen(rowId, open) {
        const isFiltering = matches.value !== undefined;
        const ids = new Set(isFiltering ? closedIds.value : savedIds.value);
        // The filter remembers the closed rows, the saved state the open ones.
        if (open === isFiltering)
            ids.delete(rowId);
        else
            ids.add(rowId);
        if (isFiltering)
            closeInFilter(ids);
        else
            setOpenIds(ids);
    }
    const parentIds = () => allRows.value.filter(hasSubRows).map(({ rowId }) => rowId);
    return {
        data: visibleRecords,
        leafRows,
        getRowInfo,
        getToggleProps: (rowId) => ({
            type: 'button',
            'aria-expanded': getRowInfo(rowId).open ? 'true' : 'false',
            onClick: () => {
                setRowOpen(rowId, !getRowInfo(rowId).open);
            },
        }),
        setRowOpen,
        openAll: () => {
            if (matches.value)
                closeInFilter([]);
            else
                setOpenIds(new Set([...saved.value, ...parentIds()]));
        },
        closeAll: () => {
            if (matches.value)
                closeInFilter(parentIds());
            else
                setOpenIds(new Set());
        },
    };
}
