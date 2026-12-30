import { computed, onBeforeUnmount, shallowRef, watch, } from 'vue';
import { getDataTableColumnSizing, scrollContainerOf, } from './data-table-column-sizing';
/**
 * @param body The rendered `<tbody>`.
 * @param ids The rendered columns in order.
 * @param isScrollKept Whether focus moves to a cell that may stay out of view.
 */
export function useDataGridColumnSizing(props, body, ids, isScrollKept) {
    const isNarrow = shallowRef(false);
    const sizing = computed(() => getDataTableColumnSizing(ids(), 0, props.columnWidths, props.pinnedColumns, isNarrow.value));
    /**
     * Scrolls the cell or header that got focus, or whose control did, out from
     * under the pinned cells. Browsers can leave it where it is while any part of
     * it is in view.
     */
    function revealFocused({ target }) {
        // A pressed cell must stay under the pointer.
        if (isScrollKept() ||
            !(target instanceof Element && target.matches(':focus-visible')))
            return;
        const cell = target.closest('[data-column-id]');
        // jsdom and other non-layout environments lack scrollIntoView.
        if (cell && 'scrollIntoView' in cell && !cell.matches(':active')) {
            cell.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
    }
    let observed;
    let observer;
    function update() {
        const element = body.value?.parentElement;
        const { start = 0, end = 0 } = sizing.value?.pinned ?? {};
        if (!element || !(start + end))
            return;
        const container = scrollContainerOf(element);
        if (container !== observed) {
            observed = container;
            observer?.disconnect();
            if (typeof ResizeObserver !== 'undefined') {
                observer = new ResizeObserver(update);
                observer.observe(container);
            }
        }
        // Added once, however often this runs.
        element.addEventListener('focusin', revealFocused);
        // Without layout, as in jsdom, the pins stay as asked.
        const { clientWidth } = container;
        isNarrow.value = clientWidth > 0 && (start + end) * 2 > clientWidth;
    }
    watch([body, sizing], update, { flush: 'post' });
    onBeforeUnmount(() => observer?.disconnect());
    return computed(() => {
        const value = sizing.value;
        if (!value)
            return undefined;
        const { cells, cols, pinned, tableStyle } = value;
        const { start, end } = pinned;
        const margin = cells.size
            ? {
                style: {
                    scrollMarginInline: `${String(start)}px ${String(end)}px`,
                },
            }
            : undefined;
        return { tableStyle, cols, getCellProps: (id) => cells.get(id) ?? margin };
    });
}
