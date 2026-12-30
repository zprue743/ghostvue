import { computed, mergeProps, onMounted, renderSlot, useAttrs, useTemplateRef, watch, } from 'vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { logGhostCode } from './dev-codes';
import { useDataGridColumnSizing } from './data-grid-column-sizing';
import { useDataGridController } from './use-ghost-data-grid';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /*
     * Headless renderer over `useGhostDataGrid` (docs/components/data-grid-spec.md,
     * "Rendering and customization"): a native `<table role="grid">` followed by
     * a visually hidden polite status element, which cannot live inside the grid.
     *
     * The markup reuses the GhostTable class hooks (`ghost-table`,
     * `ghost-table-row`, `ghost-table-header-cell`, `ghost-table-cell`) so table
     * styling stays consistent, but renders native elements rather than the
     * GhostTable part components: those parts force their own `data-part` values
     * (`root`, `header-cell`), which would overwrite the grid's public styling
     * hooks (`grid`, `columnheader`, `cell`).
     *
     * With a `rowWindow` the table lies in an element that scrolls
     * (docs/components/data-grid-spec.md#grid-row-window).
     *
     * All fallthrough attributes, including `aria-label`, `aria-labelledby`,
     * `class`, and `style`, go to the grid element.
     */
    defineOptions({ inheritAttrs: false });
    const props = withDefaults(defineProps(), {
        cellErrors: () => [],
    });
    const emit = defineEmits();
    const slots = defineSlots();
    const attrs = useAttrs();
    const grid = useDataGridController({
        data: () => props.data,
        columns: () => props.columns,
        getRowId: (row, index) => props.getRowId(row, index),
        cellErrors: () => props.cellErrors,
        editOnType: () => props.editOnType,
        ranges: () => props.ranges,
        rowWindow: () => props.rowWindow,
        onEditRequest: (request) => {
            emit('editRequest', request);
        },
    });
    const bodyRef = useTemplateRef('bodyRef');
    const sizing = useDataGridColumnSizing(props, bodyRef, () => grid.columns.value.map((column) => column.id), grid.isScrollKept);
    const { mountedRows } = grid;
    /**
     * Without a row window there is no element around the table. `renderSlot` keeps
     * what the compiler knows about the table, which makes updates faster.
     */
    const TableOnly = (_props, { slots }) => {
        const { children } = renderSlot(slots, 'default');
        return Array.isArray(children) ? children[0] : undefined;
    };
    const emptyId = useGhostId('ghost-data-grid-empty');
    const gridAttrs = computed(() => {
        const merged = mergeProps(attrs, {
            class: 'ghost-table',
            'data-ghost-table': '',
            ...grid.getGridProps(),
            // An undefined style would become an empty `style` attribute.
            ...(sizing.value && { style: sizing.value.tableStyle }),
            // For a render that changes the content of no cell.
            onVnodeUpdated: grid.settleControl,
        });
        if (!grid.hasDataCell.value) {
            // The focused empty grid describes itself with its empty state.
            const described = attrs['aria-describedby'];
            merged['aria-describedby'] =
                typeof described === 'string' && described
                    ? `${described} ${emptyId.value}`
                    : emptyId.value;
        }
        return merged;
    });
    const isRowHeader = (column) => column === grid.rowHeaderColumn.value;
    const cellOf = (entry, column) => ({ rowId: entry.rowId, columnId: column.id });
    function cellBindings(entry, column) {
        return {
            ...grid.getCellProps(cellOf(entry, column)),
            ...sizing.value?.getCellProps(column.id),
            class: 'ghost-table-cell',
            scope: isRowHeader(column) ? 'row' : undefined,
        };
    }
    /**
     * The content of a cell. Without an entry it is that of a total, which gets the
     * rows, or of a header with controls. It is a component, so an arrow key renders
     * no content again: only new data, new columns and what the content itself reads
     * do.
     */
    const CellContent = ({ entry, column, rows }) => {
        const content = entry
            ? column.cell
                ? column.cell(grid.getCellContext(entry, column))
                : grid.getCellText(entry, column)
            : rows
                ? column.footerCell?.({ column, rows })
                : column.headerCell?.({
                    column,
                    label: column.header,
                    controlTabindex: grid.getHeaderControlTabindex(column.id),
                });
        // The server renders nothing for an empty text, which hydration misses.
        return content === '' ? null : content;
    };
    CellContent.props = ['entry', 'column', 'rows'];
    const totalBindings = (column) => mergeProps(grid.getFooterCellProps(column.id), sizing.value?.getCellProps(column.id) ?? {}, mountedRows?.totalCellProps ?? {});
    if (process.env.NODE_ENV !== 'production') {
        watch(() => props.rowWindow, () => {
            logGhostCode('GHOST166');
        }, { once: true });
        onMounted(() => {
            if (!attrs['aria-label'] && !attrs['aria-labelledby']) {
                logGhostCode('GHOST020');
            }
        });
        let warnedEmpty = false;
        watch(() => !grid.hasDataCell.value && !slots.empty, (missing) => {
            if (!missing || warnedEmpty)
                return;
            warnedEmpty = true;
            logGhostCode('GHOST024');
        }, { immediate: true });
    }
    let __VLS_exposed;
    defineExpose({
        focusCell: grid.focusCell,
    });
    const __VLS_defaults = {
        cellErrors: () => [],
    };
    void __VLS_defaults;
    const __VLS_ctx = {
        ...{},
        ...{},
        ...{},
        ...{},
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        __VLS_withDotValue(mountedRows, {});
        __VLS_withDotValue(sizing, {});
        __VLS_withDotValue(grid, {});
        const __VLS_0 = (mountedRows.value ? 'div' : __VLS_unwrap(TableOnly, {}));
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...(mountedRows.value?.getViewportProps(__VLS_ctx.$attrs, __VLS_ctx.viewportAttrs)),
        }));
        const __VLS_2 = __VLS_1({
            ...(mountedRows.value?.getViewportProps(__VLS_ctx.$attrs, __VLS_ctx.viewportAttrs)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
            ...(__VLS_unwrap(gridAttrs, {})),
        });
        if (sizing.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.colgroup, __VLS_intrinsics.colgroup)({});
            const __VLS_6 = __VLS_tryAsConstant((sizing.value.cols));
            for (const [size, index] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.col)({
                    key: (index),
                    ...{ style: ({ width: size }) },
                });
                // @ts-ignore
                [mountedRows, mountedRows, TableOnly, $attrs, viewportAttrs, gridAttrs, sizing, sizing,];
            }
        }
        if (grid.value.columns.value.length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({
                ...{ class: "ghost-table-head" },
            });
            /** @type {__VLS_StyleScopedClasses['ghost-table-head']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                role: "row",
                ...(mountedRows.value?.getRowProps(null)),
                ...{ class: "ghost-table-row" },
                'data-part': "row",
            });
            /** @type {__VLS_StyleScopedClasses['ghost-table-row']} */ ;
            const __VLS_7 = __VLS_tryAsConstant((grid.value.columns.value));
            for (const [column] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                    key: (column.id),
                    ...({
                        ...grid.value.getHeaderCellProps(column.id),
                        ...sizing.value?.getCellProps(column.id),
                    }),
                    ...{ class: "ghost-table-header-cell" },
                });
                /** @type {__VLS_StyleScopedClasses['ghost-table-header-cell']} */ ;
                if (column.headerCell) {
                    let __VLS_8;
                    /** @ts-ignore @type { | typeof CellContent} */
                    CellContent;
                    // @ts-ignore
                    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
                        // @ts-ignore
                        ...{ 'onVue:updated': {} }, column: (column),
                    }));
                    const __VLS_10 = __VLS_9({
                        ...{ 'onVue:updated': {} },
                        column: (column),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
                    let __VLS_13;
                    const __VLS_14 = {
                        /** @type {typeof __VLS_13.vnodeUpdated} */
                        onVnodeUpdated: (grid.value.settleControl),
                    };
                    void __VLS_14;
                    var __VLS_11;
                    var __VLS_12;
                }
                else {
                    (column.header);
                }
                // @ts-ignore
                [mountedRows, sizing, grid, grid, grid, grid,];
            }
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({
            ref: "bodyRef",
            ...{ class: "ghost-table-body" },
        });
        /** @type {__VLS_StyleScopedClasses['ghost-table-body']} */ ;
        if (grid.value.hasDataCell.value) {
            const __VLS_15 = __VLS_tryAsConstant((grid.value.bodyRows.value));
            for (const [entry, index] of __VLS_vFor(__VLS_nonNull(__VLS_15))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                    key: ('size' in entry ? Symbol.for(entry.key) : entry.rowId),
                    ...('size' in entry
                        ? mountedRows.value?.getSpaceProps(index)
                        : grid.value.getRowProps(entry.rowId)),
                    ...{ class: ('size' in entry ? undefined : 'ghost-table-row') },
                });
                if ('size' in entry) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.td)({
                        ...(mountedRows.value?.getSpaceCellProps(entry.size)),
                    });
                }
                else {
                    const __VLS_16 = __VLS_tryAsConstant((grid.value.columns.value));
                    for (const [column] of __VLS_vFor(__VLS_nonNull(__VLS_16))) {
                        const __VLS_17 = (__VLS_unwrap(isRowHeader, {})(column) ? 'th' : 'td');
                        // @ts-ignore
                        const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
                            // @ts-ignore
                            key: (column.id), ...(cellBindings(entry, column)),
                        }));
                        const __VLS_19 = __VLS_18({
                            key: (column.id),
                            ...(cellBindings(entry, column)),
                        }, ...__VLS_functionalComponentArgsRest(__VLS_18));
                        var __VLS_20;
                        const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
                        if (grid.value.isEditingCell(__VLS_unwrap(cellOf, {})(entry, column))) {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                                ...(grid.value.getEditorProps()),
                            });
                        }
                        else {
                            let __VLS_23;
                            /** @ts-ignore @type { | typeof CellContent} */
                            CellContent;
                            // @ts-ignore
                            const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
                                // @ts-ignore
                                ...{ 'onVue:updated': {} }, entry: (entry), column: (column),
                            }));
                            const __VLS_25 = __VLS_24({
                                ...{ 'onVue:updated': {} },
                                entry: (entry),
                                column: (column),
                            }, ...__VLS_functionalComponentArgsRest(__VLS_24));
                            let __VLS_28;
                            const __VLS_29 = {
                                /** @type {typeof __VLS_28.vnodeUpdated} */
                                onVnodeUpdated: (grid.value.settleControl),
                            };
                            void __VLS_29;
                            var __VLS_26;
                            var __VLS_27;
                        }
                        if (grid.value.getCellError(__VLS_unwrap(cellOf, {})(entry, column))) {
                            (
                            // The text of the cell reads "3 Build estimate not saved: …".
                            ' ');
                        }
                        if (grid.value.getCellError(__VLS_unwrap(cellOf, {})(entry, column))) {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                id: (grid.value.getCellErrorId(__VLS_unwrap(cellOf, {})(entry, column))),
                                'data-part': "cell-error",
                            });
                            (grid.value.getCellError(__VLS_unwrap(cellOf, {})(entry, column)));
                        }
                        // @ts-ignore
                        [mountedRows, mountedRows, grid, grid, grid, grid, grid, grid, grid, grid, grid, grid, grid, isRowHeader, cellOf, cellOf, cellOf, cellOf, cellOf,];
                        // @ts-ignore
                        [];
                    }
                }
                // @ts-ignore
                [];
            }
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                role: "row",
                ...{ class: "ghost-table-row" },
                'data-part': "row",
            });
            /** @type {__VLS_StyleScopedClasses['ghost-table-row']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                id: (__VLS_unwrap(emptyId, {})),
                role: "gridcell",
                colspan: (Math.max(1, grid.value.columns.value.length)),
                ...{ class: "ghost-table-cell" },
                'data-part': "empty",
            });
            /** @type {__VLS_StyleScopedClasses['ghost-table-cell']} */ ;
            const __VLS_31 = __VLS_asFunctionalSlot(slots.empty);
            __VLS_31({});
        }
        if (grid.value.hasTotal.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.tfoot, __VLS_intrinsics.tfoot)({
                ...{ class: "ghost-table-foot" },
            });
            /** @type {__VLS_StyleScopedClasses['ghost-table-foot']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                role: "row",
                ...(mountedRows.value?.getRowProps(false)),
                ...{ class: "ghost-table-row" },
                'data-part': "row",
            });
            /** @type {__VLS_StyleScopedClasses['ghost-table-row']} */ ;
            const __VLS_32 = __VLS_tryAsConstant((grid.value.columns.value));
            for (const [column] of __VLS_vFor(__VLS_nonNull(__VLS_32))) {
                const __VLS_33 = (column.footerCell && __VLS_unwrap(isRowHeader, {})(column) ? 'th' : 'td');
                // @ts-ignore
                const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
                    // @ts-ignore
                    key: (column.id), ...(__VLS_unwrap(totalBindings, {})(column)), ...{ class: "ghost-table-cell" }, scope: (column.footerCell && __VLS_unwrap(isRowHeader, {})(column) ? 'row' : undefined),
                }));
                const __VLS_35 = __VLS_34({
                    key: (column.id),
                    ...(__VLS_unwrap(totalBindings, {})(column)),
                    ...{ class: "ghost-table-cell" },
                    scope: (column.footerCell && __VLS_unwrap(isRowHeader, {})(column) ? 'row' : undefined),
                }, ...__VLS_functionalComponentArgsRest(__VLS_34));
                /** @type {__VLS_StyleScopedClasses['ghost-table-cell']} */ ;
                var __VLS_36;
                const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
                if (column.footerCell) {
                    let __VLS_39;
                    /** @ts-ignore @type { | typeof CellContent} */
                    CellContent;
                    // @ts-ignore
                    const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
                        // @ts-ignore
                        column: (column), rows: (grid.value.rows.value),
                    }));
                    const __VLS_41 = __VLS_40({
                        column: (column),
                        rows: (grid.value.rows.value),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_40));
                }
                // @ts-ignore
                [mountedRows, grid, grid, grid, grid, isRowHeader, isRowHeader, emptyId, totalBindings,];
                // @ts-ignore
                [];
            }
        }
        // @ts-ignore
        [];
        const __VLS_44 = GhostVisuallyHidden || GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
            // @ts-ignore
            role: "status", 'aria-live': "polite", dataPart: "status",
        }));
        const __VLS_46 = __VLS_45({
            role: "status",
            'aria-live': "polite",
            dataPart: "status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_45));
        var __VLS_47;
        const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
        (grid.value.statusMessage.value);
        // @ts-ignore
        [grid,];
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
