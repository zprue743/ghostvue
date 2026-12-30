import { computed, shallowRef, toValue, watch } from 'vue';
import { sameIds } from './data-grid-edit-model';
import { CONTROL, registerDataGridExtension, } from './data-grid-extensions';
import { readCellText, writeCellText } from './data-grid-range-text';
import { useConfigMessages } from './ghost-config-provider';
/*
 * Selecting, copying, cutting and pasting rectangles of cells in one grid
 * (docs/components/data-grid-spec.md#grid-ranges). The grid keeps the active
 * cell, focus and navigation. This module adds the opposite corner, and moves
 * the active cell only through the grid. So whatever else moves the active cell
 * ends the range, and there is still one Tab stop.
 */
/** How long a range stays the same before its size is spoken. */
const ANNOUNCE_DELAY = 500;
/** How close to the edge of the visible cells a drag scrolls, in pixels. */
const EDGE = 16;
/** Time between two steps of a drag that scrolls. */
const STEP_DELAY = 60;
const plural = (count, unit) => `${String(count)} ${unit}${count === 1 ? '' : 's'}`;
const defaultMessages = {
    rangeSelected: (rows, columns) => `${plural(rows, 'row')}, ${plural(columns, 'column')} selected`,
    copied: (cells) => `${plural(cells, 'cell')} copied`,
    pasteTooLarge: 'Not pasted: the copied cells need more rows or columns.',
    editProtected: 'Not changed: this would change cells that can’t be edited.',
};
/** The IDs from one to the other, or none when either is missing. */
function between(ids, a, b) {
    const from = ids.indexOf(a);
    const to = ids.indexOf(b);
    return from < 0 || to < 0
        ? []
        : ids.slice(Math.min(from, to), Math.max(from, to) + 1);
}
const sameCell = (a, b) => a.rowId === b?.rowId && a.columnId === b.columnId;
/** The active cell, unless a header or total is active in its place. */
const getActiveCell = (grid) => grid.activeEdge.value ? null : grid.activeCell.value;
const isFocused = (grid, place) => grid.getCellElement(place)?.matches(':focus') ?? false;
/** The active cell, if it has focus itself and not an editor or control in it. */
function getFocusedCell(grid) {
    const active = getActiveCell(grid);
    return active && isFocused(grid, active) ? active : null;
}
/** jsdom has no `innerText`. */
const readShownText = ({ innerText, textContent }) => (innerText ?? textContent ?? '').trim();
/** Also a column that the app's own CSS keeps in place. */
function isPinned(grid, cell) {
    const element = grid.getCellElement(cell);
    return !!element && getComputedStyle(element).position === 'sticky';
}
/** The cell of the grid that holds an element. */
function findCell(grid, target) {
    if (!(target instanceof Node))
        return null;
    for (const [rowId, row] of grid.rowElements) {
        if (!row.contains(target))
            continue;
        for (const columnId of grid.columnIds.value) {
            const cell = { rowId, columnId };
            if (grid.getCellElement(cell)?.contains(target))
                return cell;
        }
    }
    return null;
}
/** The cell that a press is on, if no editor or control in it takes the press. */
function findPressedCell(grid, { target }) {
    const cell = findCell(grid, target);
    return cell &&
        target instanceof Element &&
        target.closest(CONTROL) === grid.getCellElement(cell)
        ? cell
        : null;
}
/** Where a key leads from a cell. A range has no headers and no totals. */
function findNextCell(grid, from, { key, ctrlKey = false, metaKey = false, altKey = false, }) {
    const rowIds = grid.rowIds.value;
    const columnIds = grid.columnIds.value;
    const target = grid.getTarget({ key, ctrlKey, metaKey, altKey, shiftKey: false }, rowIds.indexOf(from.rowId), columnIds.indexOf(from.columnId));
    if (!target)
        return null;
    const rowId = rowIds[Math.min(Math.max(target.row, 0), rowIds.length - 1)];
    const columnId = columnIds[target.column];
    return rowId === undefined || columnId === undefined
        ? null
        : { rowId, columnId };
}
/**
 * Lets people select a rectangle of cells in a `GhostDataGrid`, and copy, cut and
 * paste it as spreadsheets do. Pass the result to the grid's `ranges`.
 */
export function useGhostDataGridRanges(options = {}) {
    const own = useConfigMessages('dataGridRanges', () => toValue(options.messages));
    const getMessages = () => ({ ...defaultMessages, ...own.value });
    const host = shallowRef(null);
    const range = shallowRef(null);
    const selectedRows = computed(() => new Set(range.value?.rowIds));
    const selectedColumns = computed(() => new Set(range.value?.columnIds));
    // ---- The range ------------------------------------------------------------
    let announcement;
    function clearRange() {
        clearTimeout(announcement);
        range.value = null;
    }
    function select(anchor, active) {
        clearRange();
        const grid = host.value;
        if (!grid)
            return;
        const rowIds = between(grid.rowIds.value, anchor.rowId, active.rowId);
        const columnIds = between(grid.columnIds.value, anchor.columnId, active.columnId);
        if (rowIds.length * columnIds.length < 2)
            return;
        range.value = { anchor, active, rowIds, columnIds };
        announcement = setTimeout(() => {
            grid.announce(getMessages().rangeSelected(rowIds.length, columnIds.length));
        }, ANNOUNCE_DELAY);
    }
    // Whatever else is said meanwhile matters more, such as an error of the app.
    watch(() => host.value?.statusMessage.value, () => {
        clearTimeout(announcement);
    }, { flush: 'sync' });
    const getAnchor = (grid) => range.value?.anchor ?? getActiveCell(grid);
    /** Clears a range that no longer covers the same rows and columns. */
    function settle() {
        const grid = host.value;
        const current = range.value;
        if (!grid || !current)
            return;
        const { anchor, active, rowIds, columnIds } = current;
        const isSame = sameIds(between(grid.rowIds.value, anchor.rowId, active.rowId), rowIds) &&
            sameIds(between(grid.columnIds.value, anchor.columnId, active.columnId), columnIds);
        if (!isSame)
            clearRange();
    }
    watch(() => [host.value?.rowIds.value, host.value?.columnIds.value], settle);
    // Every other move of the active cell, and every editor, ends the range.
    watch(() => host.value?.readPlace(), clearRange, { flush: 'sync' });
    function selectRange(anchor, active) {
        const grid = host.value;
        if (!grid?.rowIds.value.includes(anchor.rowId) ||
            !grid.columnIds.value.includes(anchor.columnId) ||
            !grid.setActive(active)) {
            return false;
        }
        // Copies, so a caller that reuses its key objects cannot move the range.
        select({ ...anchor }, { ...active });
        return true;
    }
    // ---- Copy, cut and paste --------------------------------------------------
    /** What copying, cutting and pasting start from: at least the active cell. */
    function getSelected() {
        // The app may have changed the data just before, without a render since. Then
        // the range is not cleared yet, and the active cell may be gone.
        settle();
        const grid = host.value;
        const active = grid && getActiveCell(grid);
        return (range.value ?? {
            rowIds: grid?.rowIds.value.filter((id) => id === active?.rowId) ?? [],
            columnIds: grid?.columnIds.value.filter((id) => id === active?.columnId) ?? [],
        });
    }
    /** The active total. A selected range takes its place. */
    function getTotal() {
        const edge = host.value?.activeEdge.value;
        return edge?.rowId === false && !range.value
            ? (host.value?.getCellElement(edge) ?? null)
            : null;
    }
    function getText() {
        const total = getTotal();
        if (total) {
            const text = readShownText(total);
            return text && writeCellText([[text]]);
        }
        const { rowIds, columnIds } = getSelected();
        return writeCellText(rowIds.map((rowId) => columnIds.map((columnId) => host.value?.getText({ rowId, columnId }) ?? '')));
    }
    function reject(message) {
        host.value?.announce(message);
        options.onReject?.(message);
        return false;
    }
    /** Requests all of these texts, or none when a cell can't be edited. */
    function requestEdits(source, texts, beforeRequest) {
        const grid = host.value;
        if (!grid)
            return false;
        if (!options.onEditRequest ||
            !texts.every(([cell]) => grid.isEditable(cell))) {
            return reject(getMessages().editProtected);
        }
        const edits = texts.flatMap(([cell, text]) => grid.getRequest(cell, text) ?? []);
        beforeRequest?.();
        if (edits.length > 0)
            options.onEditRequest({ source, edits });
        return true;
    }
    function pasteText(text) {
        const grid = host.value;
        const selected = getSelected();
        if (text && getTotal())
            return reject(getMessages().editProtected);
        const [rowId] = selected.rowIds;
        const [columnId] = selected.columnIds;
        // No text is not an empty cell: a picture on the clipboard clears nothing.
        if (!grid || !text || rowId === undefined || columnId === undefined)
            return false;
        const first = { rowId, columnId };
        const rowIds = grid.rowIds.value.slice(grid.rowIds.value.indexOf(rowId));
        const columnIds = grid.columnIds.value.slice(grid.columnIds.value.indexOf(columnId));
        let rows = readCellText(text);
        const fill = rows.length === 1 && rows[0]?.length === 1 ? rows[0] : null;
        // One value fills the range. Everything else is pasted once.
        if (fill)
            rows = selected.rowIds.map(() => selected.columnIds.flatMap(() => fill));
        const texts = [];
        let last = first;
        let width = 0;
        for (const [rowIndex, row] of rows.entries()) {
            width = Math.max(width, row.length);
            const lastRow = rowIds[rowIndex];
            const lastColumn = columnIds[width - 1];
            if (lastRow === undefined || lastColumn === undefined) {
                return reject(getMessages().pasteTooLarge);
            }
            last = { rowId: lastRow, columnId: lastColumn };
            for (const [columnIndex, cellText] of row.entries()) {
                const cell = {
                    rowId: lastRow,
                    columnId: columnIds[columnIndex] ?? lastColumn,
                };
                texts.push([cell, cellText]);
            }
        }
        return requestEdits('paste', texts, () => {
            if (fill)
                return;
            // Before the request, because the app may sort the rows in answer to it.
            // The first cell stays active, so focus does not go to the last one.
            grid.setActive(first);
            select(last, first);
        });
    }
    function onClipboard(event) {
        const grid = host.value;
        const data = event.clipboardData;
        if (!grid || !data || event.defaultPrevented)
            return;
        const total = getTotal();
        if (!total?.matches(':focus') && !getFocusedCell(grid))
            return;
        if (event.type === 'paste') {
            const text = data.getData('text/plain');
            if (!text)
                return;
            event.preventDefault();
            pasteText(text);
            return;
        }
        // The browser copies text that the person has selected on the page.
        if (getSelection()?.isCollapsed === false)
            return;
        const { rowIds, columnIds } = getSelected();
        const text = getText();
        // An empty total leaves what is on the clipboard.
        if (total && !text)
            return;
        // When this fails, nothing below runs, so a cut never loses a value.
        data.setData('text/plain', text);
        event.preventDefault();
        const { copied, editProtected } = getMessages();
        const isDone = event.type === 'copy' ||
            (total
                ? reject(editProtected)
                : requestEdits('cut', rowIds.flatMap((rowId) => columnIds.map((columnId) => [{ rowId, columnId }, '']))));
        if (isDone)
            grid.announce(copied(total ? 1 : rowIds.length * columnIds.length));
    }
    /*
     * On the document, and only while focus is in the grid. Without selected text,
     * Firefox sends these events to where the text cursor last was and not to the
     * focused cell.
     */
    let clipboardListeners;
    function onFocusin() {
        if (clipboardListeners)
            return;
        clipboardListeners = new AbortController();
        const { signal } = clipboardListeners;
        for (const type of ['copy', 'cut', 'paste']) {
            document.addEventListener(type, onClipboard, { signal });
        }
    }
    function onFocusout() {
        clipboardListeners?.abort();
        clipboardListeners = undefined;
    }
    // ---- Selecting by key -----------------------------------------------------
    function onKeydownCapture(event) {
        const grid = host.value;
        if (!grid)
            return;
        // Focus may have been here before the ranges were, or before hydration.
        onFocusin();
        const active = getFocusedCell(grid);
        if (event.key === 'Escape' && active && (range.value || stopDrag)) {
            // E10: keep an enclosing dialog open.
            event.preventDefault();
            stopDrag?.();
            clearRange();
            return;
        }
        if (!event.shiftKey)
            return;
        const { key, ctrlKey, metaKey, altKey } = event;
        const pressed = { key, ctrlKey, metaKey, altKey };
        const edge = grid.activeEdge.value;
        if (edge && isFocused(grid, edge)) {
            // Nothing to select there, so the key moves as it does without `Shift`.
            const preventDefault = () => {
                event.preventDefault();
            };
            grid.navigate({ ...pressed, shiftKey: false, preventDefault }, edge.rowId === null ? -1 : grid.rowIds.value.length, grid.columnIds.value.indexOf(edge.columnId));
            return;
        }
        if (!active)
            return;
        const next = findNextCell(grid, active, pressed);
        const anchor = getAnchor(grid);
        if (!next || !anchor)
            return;
        event.preventDefault();
        // The browser would otherwise copy text selected earlier, not the cells.
        getSelection()?.removeAllRanges();
        grid.activate(next);
        select(anchor, next);
    }
    // ---- Selecting by pointer -------------------------------------------------
    const isSelected = ({ rowId, columnId }) => selectedRows.value.has(rowId) && selectedColumns.value.has(columnId);
    /*
     * The secondary button would focus the pressed cell and so end the range,
     * just before the app opens its context menu for it.
     */
    function onMousedown(event) {
        const grid = host.value;
        const active = grid?.activeCell.value;
        const pressed = grid && findPressedCell(grid, event);
        if (event.button !== 2 || !active || !pressed || !isSelected(pressed))
            return;
        event.preventDefault();
        grid.getCellElement(active)?.focus({ preventScroll: true });
    }
    let stopDrag;
    /** A drag took place, so the click that ends it opens and activates nothing. */
    let wasDragged = false;
    function onPointerdown(event) {
        stopDrag?.();
        wasDragged = false;
        const grid = host.value;
        const pressed = grid && findPressedCell(grid, event);
        const isOnTotal = event.target instanceof Element &&
            event.target.closest('[data-part=footer-cell]') !== null;
        if (!(pressed || isOnTotal) || event.button !== 0)
            return;
        // As every press on a page does, but the grid cancels its mousedown.
        getSelection()?.removeAllRanges();
        // On touch, a drag scrolls.
        if (pressed && event.pointerType !== 'touch')
            startDrag(grid, pressed, event);
    }
    function startDrag(grid, pressed, press) {
        const { currentTarget, pointerId } = press;
        let { clientX, clientY } = press;
        const anchor = (press.shiftKey ? getAnchor(grid) : null) ?? pressed;
        let timer;
        const listeners = new AbortController();
        const { signal } = listeners;
        const findElementAt = (x = 0, y = 0) => document.elementFromPoint(clientX + x, clientY + y);
        function show(cell) {
            grid.activate(cell);
            select(anchor, cell);
        }
        /*
         * One cell further while the pointer is close to the edge of the visible
         * cells or outside. Focusing that cell scrolls it into view, whichever
         * elements scroll, and mounts its row in a long grid.
         */
        function step() {
            const active = grid.activeCell.value;
            const box = active && grid.getCellElement(active)?.getBoundingClientRect();
            if (!box)
                return;
            const pointed = findElementAt();
            const under = findCell(grid, pointed);
            const inner = grid.getCellElement(under ?? active);
            /** In the grid, but not in a cell. */
            const isGap = (element) => !!element?.closest('[data-part=grid]') && element.contains(inner);
            // Between two cells, as with `border-spacing`, is not outside. Where four
            // of them meet, only the diagonals lead to one.
            if (!under &&
                isGap(pointed) &&
                [EDGE, -EDGE].some((by) => [
                    [by, 0],
                    [0, by],
                    [by, by],
                    [by, -by],
                ].some(([x, y]) => findCell(grid, findElementAt(x, y)))))
                return;
            /** Other columns may lie under a pinned one, unless that is selected. */
            const isCovered = (cell) => under !== null && isPinned(grid, cell) && !isPinned(grid, under);
            const isEdge = (x, y) => {
                const element = findElementAt(x, y);
                const near = findCell(grid, element);
                return Number(near ? isCovered(near) : !isGap(element));
            };
            const down = under
                ? isEdge(0, EDGE) - isEdge(0, -EDGE)
                : Number(clientY > box.bottom) - Number(clientY < box.top);
            const right = under
                ? isEdge(EDGE, 0) - isEdge(-EDGE, 0)
                : Number(clientX > box.right) - Number(clientX < box.left);
            let next = under ?? active;
            for (const [direction, back, forward] of [
                [down, 'ArrowUp', 'ArrowDown'],
                [right, 'ArrowLeft', 'ArrowRight'],
            ]) {
                if (direction !== 0) {
                    const key = direction < 0 ? back : forward;
                    const further = findNextCell(grid, next, { key });
                    if (further && !isCovered(further))
                        next = further;
                }
            }
            if (!sameCell(next, active))
                show(next);
        }
        function onMove(move) {
            if (move.pointerId !== pointerId)
                return;
            // The release was lost, for example over another window.
            if ((move.buttons & 1) === 0) {
                stop();
                return;
            }
            clientX = move.clientX;
            clientY = move.clientY;
            const under = findCell(grid, findElementAt());
            if (!wasDragged) {
                // Until it leaves the cell it is a click.
                if (under && sameCell(under, pressed))
                    return;
                wasDragged = true;
                if (currentTarget instanceof Element) {
                    currentTarget.setPointerCapture(pointerId);
                }
                timer = setInterval(step, STEP_DELAY);
                show(pressed);
            }
            if (under && !sameCell(under, grid.activeCell.value))
                show(under);
        }
        function stop() {
            listeners.abort();
            clearInterval(timer);
            stopDrag = undefined;
            // The click follows in the same task, if there is one.
            setTimeout(() => {
                wasDragged = false;
            });
        }
        stopDrag = stop;
        window.addEventListener('pointermove', onMove, { signal });
        for (const type of ['pointerup', 'pointercancel', 'blur']) {
            window.addEventListener(type, stop, { signal });
        }
        // Browsers scroll with a pen as with a finger unless the page takes over.
        if (press.pointerType === 'pen') {
            window.addEventListener('touchmove', (move) => {
                move.preventDefault();
            }, { passive: false, signal });
        }
    }
    /** Where a click with `Shift` selects from, read before the grid moves. */
    let clickAnchor = null;
    function onClickCapture(event) {
        if (wasDragged) {
            event.stopPropagation();
            return;
        }
        const grid = host.value;
        clickAnchor =
            grid && event.shiftKey && findPressedCell(grid, event)
                ? getAnchor(grid)
                : null;
    }
    function onClick() {
        const active = host.value?.activeCell.value;
        if (clickAnchor && active)
            select(clickAnchor, active);
        else
            clearRange();
    }
    const ranges = {
        range: computed(() => range.value),
        selectRange,
        clearRange,
        getText,
        pasteText,
    };
    registerDataGridExtension(ranges, {
        connect(grid) {
            host.value = grid;
            return () => {
                if (host.value !== grid)
                    return;
                stopDrag?.();
                onFocusout();
                host.value = null;
            };
        },
        gridProps: {
            'aria-multiselectable': true,
            onKeydownCapture,
            onFocusin,
            onFocusout,
            onPointerdown,
            onMousedown,
            onClickCapture,
            onClick,
        },
        isSelected,
    });
    return ranges;
}
