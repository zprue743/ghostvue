import { dataTableSpacerKeys } from './data-table-spacer-keys';
/**
 * Builds row positions in O(n) once per change to the row model or
 * expansion; every lookup afterwards is O(1) (spec: "The expanded-before
 * prefix count is computed once per change … and read in O(1)").
 */
export function createDataTableVirtualPositions(rows, footerRowCount) {
    const count = rows.length;
    const displayIndexById = new Map();
    // expandedBefore[i] = open detail rows at display indices below i.
    const expandedBefore = new Int32Array(count + 1);
    for (let index = 0; index < count; index += 1) {
        const row = rows[index];
        if (row === undefined)
            continue;
        displayIndexById.set(row.rowId, index);
        expandedBefore[index + 1] =
            (expandedBefore[index] ?? 0) + (row.isExpanded ? 1 : 0);
    }
    const openDetailRows = expandedBefore[count] ?? 0;
    const headerRows = 1;
    const rowCount = count === 0
        ? undefined
        : headerRows + count + openDetailRows + footerRowCount;
    return {
        count,
        rowCount,
        displayIndexOf: (rowId) => displayIndexById.get(rowId),
        dataRowIndex: (displayIndex) => headerRows + 1 + displayIndex + (expandedBefore[displayIndex] ?? 0),
        footerRowIndex: (k) => {
            if (count === 0 || !Number.isInteger(k) || k < 0 || k >= footerRowCount) {
                return undefined;
            }
            return headerRows + count + openDetailRows + 1 + k;
        },
    };
}
/** The no-viewport range: the whole set is mounted. */
export function fullDataTableVirtualRange(count) {
    return {
        start: 0,
        end: count,
        pinned: [],
        visibleStart: 0,
        visibleEnd: count,
        count,
    };
}
/** Public range view of a computed window. */
export function toDataTableVirtualRange(window) {
    return {
        start: window.start,
        end: window.end,
        pinned: window.pinned,
        visibleStart: window.visibleStart,
        visibleEnd: window.visibleEnd,
        count: window.count,
    };
}
function spacerItem(spacer) {
    return {
        type: 'spacer',
        key: dataTableSpacerKeys[spacer.position],
        position: spacer.position,
        size: spacer.size,
        spacerProps: {
            'aria-hidden': 'true',
            'data-virtual-spacer': 'true',
            style: { blockSize: `${String(spacer.size)}px` },
        },
    };
}
/**
 * `virtualItems` in DOM order. Without a window, every row and no spacers,
 * so renderers outside a viewport produce phase-one output. With a window,
 * the rows of `[start, end)` and the pinned row in display order, with one
 * spacer per non-empty gap (spec "Window computation", step 5).
 */
export function buildDataTableVirtualItems(rows, window) {
    const rowItem = (displayIndex) => {
        const row = rows[displayIndex];
        return row === undefined
            ? []
            : [{ type: 'row', key: row.rowId, displayIndex, row }];
    };
    if (!window) {
        return rows.map((row, displayIndex) => ({
            type: 'row',
            key: row.rowId,
            displayIndex,
            row,
        }));
    }
    const spacerAt = (position) => {
        const spacer = window.spacers.find((entry) => entry.position === position);
        return spacer ? [spacerItem(spacer)] : [];
    };
    const windowRows = [];
    const end = Math.min(window.end, rows.length);
    for (let index = window.start; index < end; index += 1) {
        windowRows.push(...rowItem(index));
    }
    const pinned = window.pinned[0];
    if (pinned === undefined) {
        return [...spacerAt('before'), ...windowRows, ...spacerAt('after')];
    }
    return pinned < window.start
        ? [
            ...spacerAt('before'),
            ...rowItem(pinned),
            ...spacerAt('between'),
            ...windowRows,
            ...spacerAt('after'),
        ]
        : [
            ...spacerAt('before'),
            ...windowRows,
            ...spacerAt('between'),
            ...rowItem(pinned),
            ...spacerAt('after'),
        ];
}
