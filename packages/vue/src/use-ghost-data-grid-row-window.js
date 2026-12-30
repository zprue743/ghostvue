import { mergeProps, nextTick, onScopeDispose, toValue, watch } from 'vue';
import { registerDataGridExtension, } from './data-grid-extensions';
import { logGhostCode } from './dev-codes';
import { useVirtualList, } from './use-virtual-list';
import { normalizeItemSize, normalizeVirtualCount } from './virtual-window';
/*
 * Mounts only the rows of a grid that are near the visible ones
 * (docs/components/data-grid-spec.md#grid-row-window). The grid keeps the active
 * cell, focus and keys. The window decides which rows are mounted, keeps the
 * reader's place when the rows change, and scrolls to a row.
 */
/** More rows than fit on a screen, for the warning below. */
const TOO_MANY_ROWS = 200;
/** How long a stylesheet may take before the warnings below. */
const WARNING_DELAY = 1000;
/**
 * How much of the viewport the rows of a section cover while they stick to an
 * edge. CSS can set `position: sticky` on the section, its row or the cells. A
 * pinned column is sticky too, but only sideways.
 */
function getCoveredSize(section, edge) {
    const row = section?.rows[0];
    for (const element of [section, row, row?.cells[0]]) {
        if (!section || !element)
            return 0;
        const style = getComputedStyle(element);
        if (style.position === 'sticky' && style[edge] !== 'auto')
            return section.offsetHeight;
    }
    return 0;
}
const getTop = (element) => element.getBoundingClientRect().top;
const getFootSize = (row) => getCoveredSize(row.closest('table')?.tFoot, 'bottom');
/** Brings a row to an edge or the middle of what the sticky rows leave free. */
function getReveal(align) {
    return (row, top, size) => {
        const room = size - getFootSize(row) - row.offsetHeight;
        if (align === 'nearest' && top > -1 && top < room + 1)
            return 0;
        // Rounded away from the row, so snapping does not leave its edge clipped. A
        // row taller than the viewport shows its start.
        const by = room < 0 || align === 'start' || (align === 'nearest' && top < 0)
            ? Math.floor(top)
            : align === 'center'
                ? Math.round(top - room / 2)
                : Math.ceil(top - room);
        // Engines snap the position to whole pixels, or to those of the screen, which
        // are the larger ones on a page that is zoomed out. Less has no effect.
        return Math.abs(by) < 1 / devicePixelRatio ? 0 : by;
    };
}
const revealNearest = getReveal('nearest');
/** Leaves a tall row alone while it fills the viewport. */
const revealCovered = (row, top, size) => top <= 0 && top + row.offsetHeight >= size - getFootSize(row)
    ? 0
    : revealNearest(row, top, size);
/**
 * Lets a `GhostDataGrid` mount only the rows near the visible ones, for hundreds of
 * rows or more. Pass the result to the grid's `rowWindow`, and give its scrolling
 * element a height with `viewportAttrs`. Finding text in the page and printing
 * reach only the mounted rows.
 */
export function useGhostDataGridRowWindow(options) {
    const isFixed = options.rowHeightMode !== 'measured';
    let list;
    function connect(grid) {
        /*
         * Focus that comes back to a cell, by `Tab`, from its editor or from a dialog,
         * can come to a row under a sticky header, which browsers count as in view. A
         * press or another window is no reason to scroll, and neither is an edit that
         * moved the row away.
         */
        let isPressed = false;
        function onPress() {
            isPressed = true;
            setTimeout(() => {
                isPressed = false;
            });
        }
        function onFocusin({ currentTarget, relatedTarget }) {
            if (!isPressed &&
                relatedTarget instanceof Node &&
                !(currentTarget instanceof Node && currentTarget.contains(relatedTarget)))
                void nextTick(showFocused);
        }
        function onKeyup({ key }) {
            if (/^(Tab|Enter|F2|Escape)$/.test(key))
                void nextTick(showFocused);
        }
        /** Runs once the browser has scrolled to the cell and the grid has rendered. */
        function showFocused() {
            const rowId = grid.activeCell.value?.rowId;
            const row = grid.rowElements.get(rowId ?? '');
            const viewport = row?.closest('[data-part=viewport]');
            if (rowId === undefined || !viewport || !row?.matches(':focus-within'))
                return;
            const box = row.getBoundingClientRect();
            const frame = viewport.getBoundingClientRect();
            if (box.bottom > frame.top && box.top < frame.bottom)
                connected.reveal(rowId, revealCovered);
        }
        const connected = useVirtualList({
            keys: () => grid.rowIds.value,
            enabled: () => true,
            overscan: () => toValue(options.overscan),
            active: () => grid.activeCell.value?.rowId,
            initialCount: normalizeVirtualCount(options.initialRowCount, 20, 1),
            getInset: () => getCoveredSize(connected.start.value?.closest('table')?.tHead, 'top'),
            getItemSize: () => normalizeItemSize(toValue(options.rowHeight)).size,
            isFixed,
        });
        list = connected;
        onScopeDispose(() => {
            if (list === connected)
                list = undefined;
        });
        if (process.env.NODE_ENV !== 'production') {
            checkRows(grid, connected);
        }
        return {
            rows: connected.rows,
            setElement: connected.setElement,
            // Named as the grid is, like the viewport of the data table.
            getViewportProps: (gridAttrs, viewportAttrs = {}) => mergeProps(viewportAttrs, {
                'data-part': 'viewport',
                role: 'region',
                'aria-label': gridAttrs['aria-label'],
                'aria-labelledby': gridAttrs['aria-labelledby'],
                // Firefox makes every element that scrolls a Tab stop.
                tabindex: -1,
                style: { overflow: 'auto' },
                onMousedownCapture: onPress,
                onClickCapture: onPress,
                onFocusin,
                onKeyup,
            }),
            getSpaceProps: (index) => ({
                // The first one marks where the rows start.
                ref: index === 0
                    ? (element) => {
                        connected.start.value = element;
                    }
                    : undefined,
                'aria-hidden': 'true',
                'data-virtual-spacer': '',
            }),
            getSpaceCellProps: (size) => ({
                colspan: grid.columnIds.value.length,
                style: { blockSize: `${String(size)}px`, border: 0, padding: 0 },
            }),
            getGridProps: () => ({
                'aria-rowcount': grid.activeCell.value
                    ? grid.rowIds.value.length + 1 + Number(grid.hasTotal.value)
                    : undefined,
            }),
            getRowProps: (rowId) => ({
                'aria-rowindex': grid.activeCell.value
                    ? (rowId === null
                        ? -1
                        : rowId === false
                            ? grid.rowIds.value.length
                            : connected.indexOf(rowId)) + 2
                    : undefined,
            }),
            // The cells and not the row, because a pinned cell sticks to two edges.
            totalCellProps: { style: { position: 'sticky', insetBlockEnd: 0 } },
            reveal(cell) {
                // Headers and totals are always mounted.
                if (cell && cell.rowId !== null && cell.rowId !== false)
                    connected.reveal(cell.rowId, revealNearest);
            },
            revealsFocus(active, previous) {
                if (active === previous || !previous)
                    return false;
                const { rowId } = previous;
                if (rowId === null || rowId === false || grid.hasCell(previous))
                    return true;
                const row = grid.rowElements.get(rowId);
                const foot = row?.closest('table')?.tFoot?.rows[0]?.cells[0];
                return (connected.isInView(rowId) &&
                    // A row that the total covers whole is out of view.
                    !(foot && getTop(row) >= getTop(foot)));
            },
            getRowRange(index) {
                // Counted from a row that is always mounted. Collapsed borders can move
                // the rows by half a pixel against the space above them.
                const active = grid.activeCell.value?.rowId ?? '';
                const { top = 0 } = grid.rowElements.get(active)?.getBoundingClientRect() ?? {};
                const start = connected.offsetOf(connected.indexOf(active));
                // A CSS zoom or transform changes lengths on the screen only.
                const table = connected.start.value?.closest('table');
                const scale = table
                    ? table.getBoundingClientRect().height / table.offsetHeight
                    : 1;
                const getPosition = (at) => top + (connected.offsetOf(at) - start) * scale;
                return { top: getPosition(index), bottom: getPosition(index + 1) };
            },
        };
    }
    /** Development only: says so when the CSS does not fit the options. */
    function checkRows(grid, { rows }) {
        let timer;
        const warned = new Set();
        const warnOnce = (code, values) => {
            if (warned.has(code))
                return;
            warned.add(code);
            logGhostCode(code, values);
        };
        function check() {
            const count = grid.rowElements.size;
            // Every row is mounted without a layout too, as in jsdom.
            if (document.documentElement.clientHeight === 0)
                return;
            const overscan = toValue(options.overscan) ?? 0;
            if (count > TOO_MANY_ROWS + 2 * overscan)
                warnOnce('GHOST164', { count: String(count) });
            const rowHeight = toValue(options.rowHeight);
            for (const row of isFixed ? grid.rowElements.values() : []) {
                const { height } = row.getBoundingClientRect();
                // Half a pixel is a border that a row shares with the one next to it.
                if (height > 0 && !(Math.abs(height - rowHeight) <= 0.5)) {
                    warnOnce('GHOST165', {
                        measured: height.toFixed(1),
                        expected: String(rowHeight),
                    });
                }
            }
        }
        watch(rows, () => {
            clearTimeout(timer);
            timer = setTimeout(check, WARNING_DELAY);
        }, { flush: 'post' });
        onScopeDispose(() => {
            clearTimeout(timer);
        });
    }
    const rowWindow = {
        scrollToRow(rowId, { align = 'nearest' } = {}) {
            if (!list?.start.value || list.indexOf(rowId) < 0)
                return false;
            list.reveal(rowId, getReveal(align));
            return true;
        },
    };
    registerDataGridExtension(rowWindow, { connect });
    return rowWindow;
}
