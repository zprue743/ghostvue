import { computed, toValue } from 'vue';
import { isColumnWidth } from './data-table-column-sizing';
import { useControllableState } from './use-controllable-state';
/** Entries of known columns that `isValid` accepts, or nothing. */
function pickEntries(record, ids, isValid) {
    const entries = ids.flatMap((id) => {
        const value = record?.[id];
        return isValid(value) ? [[id, value]] : [];
    });
    return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}
const isSide = (value) => value === 'start' || value === 'end';
const emptyLayout = () => ({ order: [], hidden: [] });
/**
 * Owns which columns a DataTable renderer shows, in what order, how wide and
 * pinned to which edge, controlled or uncontrolled, and matches a saved layout
 * to columns that changed since it was saved. Changing the layout never changes
 * sorting, filters or selection.
 */
export function useGhostDataTableColumnLayout(options) {
    const stored = useControllableState({
        prop: () => toValue(options.layout),
        defaultValue: () => toValue(options.defaultLayout) ?? emptyLayout(),
        onChange: (layout) => options.onLayoutChange?.(layout),
    });
    const columnsById = computed(() => new Map(toValue(options.columns).map((column) => [column.id, column])));
    const locked = computed(() => new Set(toValue(options.alwaysVisible)));
    const layout = computed(() => {
        const ids = [...columnsById.value.keys()];
        const known = (list) => [...new Set(list)].filter((id) => columnsById.value.has(id));
        const order = known(stored.value.order);
        // A column added since the layout was saved goes where the developer put
        // it: after its neighbor in `columns`, which is in `order` by this point.
        ids.forEach((id, index) => {
            if (order.includes(id))
                return;
            const previous = ids[index - 1];
            order.splice(previous === undefined ? 0 : order.indexOf(previous) + 1, 0, id);
        });
        const widths = pickEntries(stored.value.widths, ids, isColumnWidth);
        const pinned = pickEntries(stored.value.pinned, ids, isSide);
        // Pinned columns are at their edge, so a pinned cell never leaves a gap.
        // `sort` keeps the order within each group.
        const group = (id) => pinned?.[id] === 'start' ? 0 : pinned?.[id] === 'end' ? 2 : 1;
        order.sort((a, b) => group(a) - group(b));
        const hidden = known(stored.value.hidden);
        // A table without columns cannot be used or repaired from its header, so
        // the first column loses its hidden mark rather than only being shown.
        const allHidden = order.every((id) => hidden.includes(id) && !locked.value.has(id));
        return {
            order,
            hidden: allHidden ? hidden.filter((id) => id !== order[0]) : hidden,
            ...(widths ? { widths } : {}),
            ...(pinned ? { pinned } : {}),
        };
    });
    const items = computed(() => {
        const { order, hidden, pinned } = layout.value;
        const isVisible = (id) => locked.value.has(id) || !hidden.includes(id);
        const visibleCount = order.filter(isVisible).length;
        return order.map((id) => {
            const visible = isVisible(id);
            const header = columnsById.value.get(id)?.header;
            return {
                id,
                // An empty header, as on an actions column, would leave no label.
                label: header === undefined || header === '' ? id : header,
                visible,
                canHide: visible && !locked.value.has(id) && visibleCount > 1,
                pinned: pinned?.[id],
            };
        });
    });
    const visibleColumns = computed(() => items.value.flatMap(({ id, visible }) => {
        const column = columnsById.value.get(id);
        return visible && column ? [column] : [];
    }));
    return {
        layout,
        items,
        visibleColumns,
        setColumnVisible(id, visible) {
            const { hidden } = layout.value;
            const item = items.value.find((entry) => entry.id === id);
            // Showing looks at the saved choice, not at `item.visible`: an always
            // visible column can still be saved as hidden.
            if (visible ? !hidden.includes(id) : !item?.canHide)
                return false;
            stored.value = {
                ...layout.value,
                hidden: visible
                    ? hidden.filter((entry) => entry !== id)
                    : [...hidden, id],
            };
            return true;
        },
        moveColumn(id, toIndex) {
            const { order, pinned } = layout.value;
            const from = order.indexOf(id);
            const group = order.filter((entry) => pinned?.[entry] === pinned?.[id]);
            const first = group[0] === undefined ? 0 : order.indexOf(group[0]);
            const to = Math.min(first + group.length - 1, Math.max(first, Math.trunc(toIndex)));
            if (from < 0 || Number.isNaN(to) || from === to)
                return false;
            const next = order.filter((entry) => entry !== id);
            next.splice(to, 0, id);
            stored.value = { ...layout.value, order: next };
            return true;
        },
        setColumnWidths(widths) {
            const next = { ...layout.value };
            delete next.widths;
            const entries = pickEntries(widths, next.order, isColumnWidth);
            stored.value = entries ? { ...next, widths: entries } : next;
        },
        setColumnPinned(id, side) {
            const { pinned: previous, ...rest } = layout.value;
            if (!rest.order.includes(id) || previous?.[id] === side)
                return false;
            const next = pickEntries({ ...previous, [id]: side }, rest.order, isSide);
            stored.value = next ? { ...rest, pinned: next } : rest;
            return true;
        },
        resetLayout() {
            stored.value = emptyLayout();
        },
    };
}
