import { h, toDisplayString, } from 'vue';
import GhostTableCell from './GhostTableCell.vue';
import GhostTableFoot from './GhostTableFoot.vue';
import GhostTableRow from './GhostTableRow.vue';
/** Keeps `ids` order and drops ids the root does not have. */
function pick(items, idOf, ids) {
    if (!ids)
        return [...items];
    const byId = new Map(items.map((item) => [idOf(item), item]));
    return ids.flatMap((id) => {
        const item = byId.get(id);
        return item === undefined ? [] : [item];
    });
}
/** An empty or missing header falls back to the id, so no `<th>` is blank. */
function headerLabel(header, id) {
    return header === undefined || header === '' ? id : header;
}
/**
 * Description for one sorted header, only while more than one column is
 * sorted: with a single sort, `aria-sort` on the `<th>` already says it all,
 * so single-column output matches phase one exactly.
 */
function sortDescription(sort, columnId, label, direction, priority) {
    if (!sort || sort.total < 2 || direction === false || !priority) {
        return undefined;
    }
    return {
        // encodeURIComponent keeps the IDREF free of spaces.
        id: `${sort.baseId}-sort-${encodeURIComponent(columnId)}`,
        text: sort.describe({
            columnId,
            label,
            direction,
            priority,
            total: sort.total,
        }),
    };
}
function renderRow(bindings, row, ids, extendRow) {
    return {
        ...extendRow(row),
        rowId: row.rowId,
        rowProps: bindings.getRowProps(row.rowId),
        cells: pick(row.cells, (cell) => cell.column.id, ids).map((cell) => ({
            columnId: cell.column.id,
            slotProps: () => {
                const value = cell.getValue();
                return {
                    row: cell.row,
                    rowId: cell.rowId,
                    rowIndex: cell.rowIndex,
                    column: cell.column,
                    value,
                    getValue: () => value,
                };
            },
            render: () => {
                const hook = cell.column.cell;
                return hook ? hook(cell) : toDisplayString(cell.getValue());
            },
        })),
    };
}
/**
 * Maps root bindings onto rendered headers and rows. `ids` picks and orders
 * columns (every root column when omitted). `extendRow` adds renderer-specific
 * fields to each body row while the row's typed bindings are still in scope.
 * `sort` turns on multi-sort descriptions and rank badges. `body` picks the
 * body source: `'items'` (`virtualItems`, so only
 * mounted rows build cells), or `'none'` (headers and table props only).
 * `matchingRows` is what a `footerCell` adds up.
 */
export function renderDataTable(bindings, ids, extendRow, sort, body, matchingRows) {
    const headers = pick(bindings.headers, (header) => header.id, ids);
    return {
        tableRootProps: bindings.tableRootProps,
        headerRowProps: bindings.headerRowProps,
        headers: headers.map((header) => {
            const label = headerLabel(header.column.header, header.id);
            const description = sortDescription(sort, header.id, label, header.sortDirection, header.sortPriority);
            return {
                id: header.id,
                label,
                canSort: header.canSort,
                headerCellProps: bindings.getHeaderCellProps(header.id),
                sortButtonProps: bindings.getSortButtonProps(header.id, description ? { describedById: description.id } : undefined),
                sortPriorityBadge: description
                    ? String(header.sortPriority)
                    : undefined,
                sortDescription: description,
                toggleSort: header.toggleSort,
            };
        }),
        foot: bindings.rows.length > 0 &&
            headers.some(({ column }) => column.footerCell)
            ? {
                rowProps: bindings.getFooterRowProps(0),
                isSticky: bindings.isVirtualized,
                cells: headers.map(({ id, column }) => ({
                    id,
                    render: column.footerCell &&
                        (() => column.footerCell?.({ column, rows: matchingRows() })),
                })),
            }
            : undefined,
        items: body === 'items'
            ? bindings.virtualItems.map((item) => item.type === 'spacer'
                ? {
                    type: 'spacer',
                    key: item.key,
                    spacerProps: item.spacerProps,
                }
                : {
                    ...renderRow(bindings, item.row, ids, extendRow),
                    type: 'row',
                    key: item.key,
                })
            : [],
    };
}
/**
 * The header row of the default renderers. `listed` is `headerControls`. A
 * listed header gets its label as `aria-label`, because the control's own name
 * would otherwise join the name that is read for every cell in the column.
 * Called from the template, because the slots object is not reactive.
 */
export function renderDataTableHeaders(headers, slots, listed, disabled, sizing) {
    const slot = slots['headerControl'];
    return headers.map((header) => {
        const { id, label } = header;
        const control = slot && listed?.includes(id)
            ? () => slot({ columnId: id, label, disabled })
            : undefined;
        return {
            header,
            control,
            cellProps: {
                ...header.headerCellProps,
                ...(control && { 'aria-label': label, 'data-header-control': '' }),
                ...sizing?.cells.get(id),
            },
        };
    });
}
/*
 * A `#<columnId>` slot wins over the column `cell` hook, which wins over the
 * plain value. Slots are looked up at render time because the slot object is
 * not reactive.
 */
export function renderDataTableCell(slots, cell) {
    const slot = slots[cell.columnId];
    return slot ? slot(cell.slotProps()) : cell.render();
}
/*
 * Renders one cell's content (a string, VNode, array, or nothing). The
 * template passes a fresh closure each render, so the cell always updates with
 * the table; reactive reads inside a slot or `cell` hook also re-render just
 * this cell.
 */
export const DataTableCellContent = (cellProps) => cellProps.render();
DataTableCellContent.props = ['render'];
/**
 * The total row. `controls` is the number of selection and details columns,
 * whose cells are empty. The cells stick, not the row, because a pinned cell
 * sticks to two edges.
 */
export const DataTableFoot = ({ foot, sizing, controls = 0 }) => {
    const cell = (key, render) => {
        const pinned = sizing?.cells.get(key);
        return h(GhostTableCell, {
            key,
            ...pinned,
            style: [
                pinned?.style,
                foot.isSticky && { position: 'sticky', insetBlockEnd: 0 },
            ],
        }, () => render && h(DataTableCellContent, { render }));
    };
    return h(GhostTableFoot, null, () => h(GhostTableRow, foot.rowProps, () => [
        ...Array.from({ length: controls }, (_, index) => cell(index)),
        ...foot.cells.map(({ id, render }) => cell(id, render)),
    ]));
};
/**
 * Sort button activation for the default renderers (spec "`Shift+Space`
 * activation and focus stability"). A native button clicks on `Enter`
 * keydown but on `Space` keyup, so a user who lets go of `Shift` just before
 * `Space` gets a click without `shiftKey`. The renderers remember the
 * activating keydown and test that event instead, then forget it on the
 * click or when the button loses focus. Pointer clicks test the click itself.
 */
export function createDataTableSortActivation() {
    const pending = new Map();
    return {
        keydown(columnId, event) {
            if (event.key !== 'Enter' && event.key !== ' ')
                return;
            // Holding Space auto-repeats keydown until the keyup click. Keep the
            // first press so a repeat after Shift is released cannot drop it.
            if (event.repeat && pending.has(columnId))
                return;
            pending.set(columnId, event);
        },
        click(header, event) {
            const keyboardEvent = pending.get(header.id);
            pending.delete(header.id);
            header.toggleSort(keyboardEvent ?? event);
        },
        blur(columnId) {
            pending.delete(columnId);
        },
    };
}
/** A header's label or sort button, and its `#headerControl` beside it. */
export const DataTableHeaderContent = ({ header, activation, control }) => {
    const { id, label, sortPriorityBadge } = header;
    const content = header.canSort
        ? h('button', {
            'data-part': 'sort-button',
            ...header.sortButtonProps,
            onClick: (event) => {
                activation.click(header, event);
            },
            onKeydown: (event) => {
                activation.keydown(id, event);
            },
            onBlur: () => {
                activation.blur(id);
            },
        }, [
            label,
            sortPriorityBadge &&
                h('span', { 'aria-hidden': 'true', 'data-part': 'sort-priority' }, sortPriorityBadge),
        ])
        : label;
    return control
        ? [content, h('span', { 'data-part': 'header-control' }, [control()])]
        : content;
};
DataTableHeaderContent.props = ['header', 'activation', 'control'];
/**
 * Listeners that tell whether `Shift` was held when a row checkbox was
 * activated (spec "Shift range selection"). The change that follows the click
 * takes the answer with `takeHeld`. As for sort buttons, the `Space` keydown decides,
 * because the click comes on keyup, when `Shift` may already be up.
 */
export function createDataTableRangeActivation() {
    let pressed;
    let held = false;
    return {
        listeners: {
            keydown(event) {
                if (event.key === ' ' && !event.repeat)
                    pressed = event.shiftKey;
            },
            click(event) {
                held = pressed ?? event.shiftKey;
                pressed = undefined;
            },
            blur() {
                pressed = undefined;
            },
        },
        takeHeld() {
            const taken = held;
            held = false;
            return taken;
        },
    };
}
