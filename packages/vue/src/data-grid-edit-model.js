import { getDataTableCellValue, mapDataTableRows } from '@ghostvue/core/table';
import { computed, shallowRef, toValue, watch, } from 'vue';
function isMissing(value) {
    return value === null || value === undefined;
}
/*
 * The spec default `value == null ? '' : String(value)`. `isMissing` is a
 * plain boolean rather than a type guard so `value` stays `unknown`: every
 * other value, objects included, is stringified as the spec states, and a
 * column that holds objects supplies its own `toDraftText`.
 */
export function defaultToDraftText(value) {
    return isMissing(value) ? '' : String(value);
}
export function sameIds(a, b) {
    return a.length === b.length && a.every((id, index) => id === b[index]);
}
function sameCell(a, b) {
    return a !== null && a.rowId === b.rowId && a.columnId === b.columnId;
}
/*
 * One axis of the spec's recovery order: keep a surviving ID, else the next
 * surviving ID after it in the pre-update order, else the previous one, else
 * the first new ID. `null` means the axis is empty after the update.
 */
function recoverId(activeId, previousIds, nextIds, nextIdSet) {
    if (nextIdSet.has(activeId))
        return activeId;
    const index = previousIds.indexOf(activeId);
    if (index !== -1) {
        const survives = (id) => nextIdSet.has(id);
        const next = previousIds.slice(index + 1).find(survives);
        if (next !== undefined)
            return next;
        const previous = previousIds.slice(0, index).reverse().find(survives);
        if (previous !== undefined)
            return previous;
    }
    return nextIds[0] ?? null;
}
export function useDataGridEditModel(options) {
    const rows = computed(() => mapDataTableRows(toValue(options.data), options.getRowId));
    const columns = computed(() => toValue(options.columns));
    /*
     * Lookups keep the first occurrence of a duplicate ID ("first occurrence
     * wins for identity"). `Map` compares with SameValueZero, so the row IDs
     * `1` and `'1'` stay distinct, as they do in DataTable selection.
     */
    const rowsById = computed(() => {
        const map = new Map();
        for (const entry of rows.value) {
            if (!map.has(entry.rowId))
                map.set(entry.rowId, entry);
        }
        return map;
    });
    const columnsById = computed(() => {
        const map = new Map();
        for (const column of columns.value) {
            if (!map.has(column.id))
                map.set(column.id, column);
        }
        return map;
    });
    const rowIds = computed(() => [...rowsById.value.values()].map((entry) => entry.rowId));
    const columnIds = computed(() => [...columnsById.value.keys()]);
    const firstCell = () => {
        const rowId = rowIds.value[0];
        const columnId = columnIds.value[0];
        return rowId === undefined || columnId === undefined
            ? null
            : { rowId, columnId };
    };
    const activeCell = shallowRef(firstCell());
    const activeEdge = shallowRef(null);
    const session = shallowRef(null);
    const draftText = shallowRef('');
    const editingCell = computed(() => session.value?.cell ?? null);
    const resolve = (cell) => {
        const entry = rowsById.value.get(cell.rowId);
        const column = columnsById.value.get(cell.columnId);
        return entry && column ? { entry, column } : null;
    };
    const hasCell = (cell) => resolve(cell) !== null;
    const getValue = (cell) => {
        const resolved = resolve(cell);
        return resolved
            ? getDataTableCellValue(resolved.column, resolved.entry.row, resolved.entry.rowIndex)
            : undefined;
    };
    const isEditable = (cell) => {
        const resolved = resolve(cell);
        if (!resolved)
            return false;
        const { controls, editable } = resolved.column;
        if (controls)
            return false;
        return typeof editable === 'function'
            ? editable(resolved.entry.row, resolved.entry.rowId)
            : editable === true;
    };
    const getText = (cell) => {
        const value = getValue(cell);
        const resolved = resolve(cell);
        return resolved?.column.toDraftText
            ? resolved.column.toDraftText(value, resolved.entry.row)
            : defaultToDraftText(value);
    };
    /* The first matching entry wins, for the message and for `draftText`. */
    const findCellError = (cell) => {
        const error = toValue(options.cellErrors)?.find((entry) => sameCell(cell, entry));
        // Entries for cells that no longer exist are ignored (spec: Async behavior).
        return error && hasCell(cell) ? error : undefined;
    };
    const getCellError = (cell) => findCellError(cell)?.message;
    const closeEditor = () => {
        session.value = null;
        draftText.value = '';
    };
    /*
     * Pre-update orders for recovery. Kept here rather than taken from a
     * watcher's old value so `reconcile()` is idempotent and can run on demand.
     */
    let knownRowIds = rowIds.value;
    let knownColumnIds = columnIds.value;
    /** What draft invalidation compares against; `null` in navigation mode. */
    function readEditedCell() {
        const current = session.value;
        if (!current)
            return null;
        if (!hasCell(current.cell)) {
            return { exists: false, editable: false, text: '' };
        }
        return {
            exists: true,
            editable: isEditable(current.cell),
            text: getText(current.cell),
        };
    }
    function reconcile() {
        const nextRowIds = rowIds.value;
        const nextColumnIds = columnIds.value;
        if (!sameIds(knownRowIds, nextRowIds) ||
            !sameIds(knownColumnIds, nextColumnIds)) {
            recoverActiveCell(knownRowIds, knownColumnIds, nextRowIds, nextColumnIds);
            const edge = activeEdge.value;
            if (edge) {
                const columnId = recoverId(edge.columnId, knownColumnIds, nextColumnIds, new Set(nextColumnIds));
                activeEdge.value =
                    columnId === null || (edge.rowId === false && !nextRowIds.length)
                        ? null
                        : { ...edge, columnId };
            }
            knownRowIds = nextRowIds;
            knownColumnIds = nextColumnIds;
        }
        /*
         * Draft invalidation (spec: Draft invalidation). Comparing draft text
         * rather than raw values keeps a draft open across a fresh row object
         * that carries the same value, while a changed source value or a cell
         * that became read-only discards it without emitting. Insertion and
         * reorder keep every surviving key, so they never reach this branch.
         */
        const current = session.value;
        const state = readEditedCell();
        if (current &&
            state &&
            (!state.exists || !state.editable || state.text !== current.baselineText)) {
            closeEditor();
        }
    }
    function recoverActiveCell(previousRowIds, previousColumnIds, nextRowIds, nextColumnIds) {
        const active = activeCell.value;
        if (!active) {
            // Empty to populated: the first body cell becomes the entry target.
            activeCell.value = firstCell();
            return;
        }
        const rowId = recoverId(active.rowId, previousRowIds, nextRowIds, new Set(nextRowIds));
        const columnId = recoverId(active.columnId, previousColumnIds, nextColumnIds, new Set(nextColumnIds));
        const next = rowId === null || columnId === null ? null : { rowId, columnId };
        // Apply the final pair once; never an intermediate cell.
        if (next === null || !sameCell(active, next)) {
            // The edited cell is always the active cell, so moving the active cell
            // means the edited row or column was removed: discard silently.
            if (session.value)
                closeEditor();
            activeCell.value = next;
        }
    }
    const leaveEdge = () => {
        activeEdge.value = null;
    };
    const setActiveCell = ({ rowId, columnId }) => {
        reconcile();
        const isEdge = rowId === null || rowId === false;
        if (!(isEdge ? columnsById.value.has(columnId) : hasCell({ rowId, columnId })))
            return false;
        if (session.value)
            closeEditor();
        if (isEdge) {
            activeEdge.value = { rowId, columnId };
        }
        else {
            leaveEdge();
            // A copy, so a caller that reuses its key object cannot move the cell.
            activeCell.value = { rowId, columnId };
        }
        return true;
    };
    /** What an editor of this cell would open with now. */
    function readSession({ rowId, columnId }) {
        const cell = { rowId, columnId };
        const previousValue = getValue(cell);
        /*
         * Read once (spec: Rejected draft text amendment, Reopen rule): later
         * changes to the entry never touch the open draft. The text is used as
         * given, and `''` counts as present. The baseline still comes from the
         * stored value, so invalidation and "changed" keep measuring it.
         */
        const stored = findCellError(cell)?.draftText;
        return {
            cell,
            previousValue,
            baselineText: getText(cell),
            openingText: typeof stored === 'string' ? stored : undefined,
        };
    }
    /** The request for `text`, or `null` when it changes nothing (E4). */
    function toRequest({ cell, previousValue, baselineText, openingText }, text) {
        return text === baselineText &&
            (openingText === undefined || text === openingText)
            ? null
            : Object.freeze({ ...cell, previousValue, draftText: text });
    }
    const openEditor = (cell) => {
        reconcile();
        const target = cell ?? activeCell.value;
        if (!target || !isEditable(target))
            return false;
        // Reopening the cell already being edited keeps its draft.
        if (session.value && sameCell(session.value.cell, target))
            return true;
        const opened = readSession(target);
        leaveEdge();
        activeCell.value = opened.cell;
        session.value = opened;
        draftText.value = opened.openingText ?? opened.baselineText;
        return true;
    };
    const setDraftText = (text) => {
        reconcile();
        if (session.value)
            draftText.value = text;
    };
    const submitEdit = () => {
        reconcile();
        const current = session.value;
        if (!current)
            return null;
        const text = draftText.value;
        // Close first (E3) so a handler that replaces or reorders `data`
        // synchronously runs against navigation mode, not an open draft.
        closeEditor();
        const request = toRequest(current, text);
        if (request)
            options.onEditRequest?.(request);
        return request;
    };
    const cancelEdit = () => {
        if (session.value)
            closeEditor();
    };
    /*
     * The model reconciles against a *completed* update. Vue reports each
     * index write of an in-place `reverse()` or `sort()` on a reactive array,
     * so a synchronous watcher would see transient states such as
     * `[test, build, test]` and treat a row that is only moving as removed.
     * Instead the `pre` watcher below batches each tick's changes, and every
     * method that reads or changes the editor calls `reconcile()` first, so a
     * submit in the same tick as a removal still never emits a stale draft.
     */
    watch(() => [rowIds.value, columnIds.value, readEditedCell()], reconcile, {
        flush: 'pre',
    });
    return {
        rows,
        columns,
        rowIds,
        columnIds,
        // Read-only views: only the model's methods change this state.
        activeCell: computed(() => activeCell.value),
        activeEdge: computed(() => activeEdge.value),
        editingCell,
        draftText: computed(() => draftText.value),
        hasCell,
        getValue,
        isEditable,
        getCellError,
        setActiveCell,
        leaveEdge,
        openEditor,
        setDraftText,
        submitEdit,
        cancelEdit,
        getRequest: (cell, text) => toRequest(readSession(cell), text),
        getText,
    };
}
