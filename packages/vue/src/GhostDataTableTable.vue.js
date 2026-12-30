import { computed, inject, useAttrs, useSlots, useTemplateRef, } from 'vue';
import GhostTable from './GhostTable.vue';
import GhostTableBody from './GhostTableBody.vue';
import GhostTableCell from './GhostTableCell.vue';
import GhostTableHead from './GhostTableHead.vue';
import GhostTableHeaderCell from './GhostTableHeaderCell.vue';
import GhostTableRow from './GhostTableRow.vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { useDataTableColumnSizing } from './data-table-column-sizing';
import { DataTableCellContent as CellContent, DataTableFoot as TotalRow, DataTableHeaderContent as HeaderContent, createDataTableSortActivation, renderDataTable, renderDataTableCell, renderDataTableHeaders, } from './data-table-render';
import { defaultSelectionAnnouncementLabel } from './data-table-query-selection';
import { defaultSortAnnouncementLabel, defaultSortDescriptionLabel, } from './data-table-sort-labels';
import { ghostDataTableContextKey, } from './ghost-data-table-table';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /*
     * Default renderer for example (a): maps the parent GhostDataTable's headers
     * and rows onto native GhostTable parts. It reads the root's slot bindings,
     * so headers, `aria-sort`, sort buttons, and row data attributes follow the
     * same contract as a manual composition. Attributes such as `class`, `style`,
     * or `aria-label` are forwarded to GhostTable.
     *
     * A sortable header renders a native sort button named by its visible text;
     * `aria-sort` stays on the `<th>` (getHeaderCellProps), never the button.
     * The rendering model is shared with GhostDataTablePreset
     * (`data-table-render.ts`).
     *
     * With `enableMultiSort` on the root, the rank descriptions and the polite
     * live region render after the table, never inside it: text in a `<th>`
     * would join the header name and be re-read for every cell in the column.
     * The rank badge inside each button is `aria-hidden` for the same reason.
     *
     * With `enableQuerySelection` on the root, a polite selection live region
     * renders after the table for the same reason. It is mounted from the start
     * (an inserted live region is often not announced) and is empty until a
     * selection action.
     */
    defineOptions({ inheritAttrs: false });
    const props = withDefaults(defineProps(), {
        sortDescriptionLabel: defaultSortDescriptionLabel,
        sortAnnouncementLabel: defaultSortAnnouncementLabel,
        selectionAnnouncementLabel: defaultSelectionAnnouncementLabel,
    });
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    // Runtime lookup by column id (see renderCell); `defineSlots` carries the types.
    const slots = useSlots();
    const attrs = useAttrs();
    const context = inject(ghostDataTableContextKey, null);
    if (!context) {
        throw new Error('GhostDataTableTable must be used inside GhostDataTable');
    }
    const table = context;
    // useId-based, so description ids match across SSR and hydration.
    const baseId = useGhostId('ghost-data-table-table');
    const rendered = computed(() => {
        const ids = props.columns?.map((column) => column.id);
        const sort = table.enableMultiSort()
            ? {
                baseId: baseId.value,
                total: table.sortCount(),
                describe: props.sortDescriptionLabel,
            }
            : undefined;
        return table.withBindings((bindings, matchingRows) => renderDataTable(bindings, ids, () => ({}), sort, 'items', matchingRows));
    });
    const tableRef = useTemplateRef('tableRef');
    const sizing = useDataTableColumnSizing(props, tableRef, () => rendered.value.headers.map((header) => header.id));
    const sortDescriptions = computed(() => rendered.value.headers.flatMap((header) => header.sortDescription ? [header.sortDescription] : []));
    const sortAnnouncement = computed(() => {
        const entries = table.sortAnnouncementEntries();
        return entries ? props.sortAnnouncementLabel(entries) : '';
    });
    const selectionAnnouncement = computed(() => {
        const context = table.selectionAnnouncementContext();
        return context ? props.selectionAnnouncementLabel(context) : '';
    });
    const tableProps = computed(() => ({
        ...rendered.value.tableRootProps,
        ...attrs,
        ...(props.scrollLabel === undefined
            ? {}
            : { scrollLabel: props.scrollLabel }),
        ...(sizing.value ? { style: [attrs.style, sizing.value.tableStyle] } : {}),
    }));
    const sortActivation = createDataTableSortActivation();
    function renderCell(cell) {
        // With header controls, the name belongs to the header on this table.
        return cell.columnId === 'headerControl' && props.headerControls?.length
            ? cell.render()
            : renderDataTableCell(slots, cell);
    }
    const __VLS_defaults = {
        sortDescriptionLabel: defaultSortDescriptionLabel,
        sortAnnouncementLabel: defaultSortAnnouncementLabel,
        selectionAnnouncementLabel: defaultSelectionAnnouncementLabel,
    };
    void __VLS_defaults;
    const __VLS_ctx = {
        ...{},
        ...{},
        ...{},
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        __VLS_withDotValue(sizing, {});
        __VLS_withDotValue(rendered, {});
        __VLS_withDotValue(table, {});
        const __VLS_0 = GhostTable || GhostTable;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ref: "tableRef", ...(__VLS_unwrap(tableProps, {})), containHorizontal: (__VLS_ctx.containHorizontal),
        }));
        const __VLS_2 = __VLS_1({
            ref: "tableRef",
            ...(__VLS_unwrap(tableProps, {})),
            containHorizontal: (__VLS_ctx.containHorizontal),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        if (sizing.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.colgroup, __VLS_intrinsics.colgroup)({});
            const __VLS_6 = __VLS_tryAsConstant((sizing.value.cols));
            for (const [size, index] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.col)({
                    key: (index),
                    ...{ style: ({ width: size }) },
                });
                // @ts-ignore
                [tableProps, containHorizontal, sizing, sizing,];
            }
        }
        const __VLS_7 = GhostTableHead || GhostTableHead;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        }));
        const __VLS_9 = __VLS_8({}, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        const __VLS_13 = GhostTableRow || GhostTableRow;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            ...(rendered.value.headerRowProps),
        }));
        const __VLS_15 = __VLS_14({
            ...(rendered.value.headerRowProps),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        const __VLS_19 = __VLS_tryAsConstant((__VLS_unwrap(renderDataTableHeaders, {})(rendered.value.headers, __VLS_unwrap(slots, {}), __VLS_ctx.headerControls, table.value.disabled(), sizing.value)));
        for (const [{ header, control, cellProps }] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
            const __VLS_20 = GhostTableHeaderCell || GhostTableHeaderCell;
            // @ts-ignore
            const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
                // @ts-ignore
                key: (header.id), ...(cellProps), dataColumnId: (header.id),
            }));
            const __VLS_22 = __VLS_21({
                key: (header.id),
                ...(cellProps),
                dataColumnId: (header.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_21));
            var __VLS_23;
            const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
            let __VLS_26;
            /** @ts-ignore @type { | typeof HeaderContent} */
            HeaderContent;
            // @ts-ignore
            const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
                // @ts-ignore
                header: (header), activation: (__VLS_unwrap(sortActivation, {})), control: (control),
            }));
            const __VLS_28 = __VLS_27({
                header: (header),
                activation: (__VLS_unwrap(sortActivation, {})),
                control: (control),
            }, ...__VLS_functionalComponentArgsRest(__VLS_27));
            // @ts-ignore
            [sizing, rendered, rendered, renderDataTableHeaders, slots, headerControls, table, sortActivation,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        const __VLS_31 = GhostTableBody || GhostTableBody;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        }));
        const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        const __VLS_37 = __VLS_tryAsConstant((rendered.value.items));
        for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_37))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (item.key),
            });
            if (item.type === 'spacer') {
                const __VLS_38 = GhostTableRow || GhostTableRow;
                // @ts-ignore
                const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
                    // @ts-ignore
                    ...(item.spacerProps),
                }));
                const __VLS_40 = __VLS_39({
                    ...(item.spacerProps),
                }, ...__VLS_functionalComponentArgsRest(__VLS_39));
                var __VLS_41;
                const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
                const __VLS_44 = GhostTableCell;
                // @ts-ignore
                const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
                    // @ts-ignore
                    colspan: (rendered.value.headers.length),
                }));
                const __VLS_46 = __VLS_45({
                    colspan: (rendered.value.headers.length),
                }, ...__VLS_functionalComponentArgsRest(__VLS_45));
                // @ts-ignore
                [rendered, rendered,];
            }
            else {
                const __VLS_49 = GhostTableRow || GhostTableRow;
                // @ts-ignore
                const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
                    // @ts-ignore
                    ...(item.rowProps),
                }));
                const __VLS_51 = __VLS_50({
                    ...(item.rowProps),
                }, ...__VLS_functionalComponentArgsRest(__VLS_50));
                var __VLS_52;
                const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
                const __VLS_55 = __VLS_tryAsConstant((item.cells));
                for (const [cell] of __VLS_vFor(__VLS_nonNull(__VLS_55))) {
                    const __VLS_56 = GhostTableCell || GhostTableCell;
                    // @ts-ignore
                    const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
                        // @ts-ignore
                        key: (cell.columnId), ...(sizing.value?.cells.get(cell.columnId)),
                    }));
                    const __VLS_58 = __VLS_57({
                        key: (cell.columnId),
                        ...(sizing.value?.cells.get(cell.columnId)),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_57));
                    var __VLS_59;
                    const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
                    let __VLS_62;
                    /** @ts-ignore @type { | typeof CellContent} */
                    CellContent;
                    // @ts-ignore
                    const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
                        // @ts-ignore
                        render: (() => renderCell(cell)),
                    }));
                    const __VLS_64 = __VLS_63({
                        render: (() => renderCell(cell)),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_63));
                    // @ts-ignore
                    [sizing,];
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        if (rendered.value.foot) {
            let __VLS_67;
            /** @ts-ignore @type { | typeof TotalRow} */
            TotalRow;
            // @ts-ignore
            const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
                // @ts-ignore
                foot: (rendered.value.foot), sizing: (sizing.value),
            }));
            const __VLS_69 = __VLS_68({
                foot: (rendered.value.foot),
                sizing: (sizing.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_68));
        }
        // @ts-ignore
        [sizing, rendered, rendered,];
        if (table.value.enableMultiSort()) {
            const __VLS_72 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
                // @ts-ignore
                dataPart: "sort-descriptions",
            }));
            const __VLS_74 = __VLS_73({
                dataPart: "sort-descriptions",
            }, ...__VLS_functionalComponentArgsRest(__VLS_73));
            var __VLS_75;
            const { default: __VLS_77 } = __VLS_nonNull(__VLS_75.slots);
            const __VLS_78 = __VLS_tryAsConstant((__VLS_unwrap(sortDescriptions, {})));
            for (const [description] of __VLS_vFor(__VLS_nonNull(__VLS_78))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    id: (description.id),
                    key: (description.id),
                });
                (description.text);
                // @ts-ignore
                [table, sortDescriptions,];
            }
            // @ts-ignore
            [];
            const __VLS_79 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
                // @ts-ignore
                dataPart: "sort-status", 'aria-live': "polite", 'aria-atomic': "true",
            }));
            const __VLS_81 = __VLS_80({
                dataPart: "sort-status",
                'aria-live': "polite",
                'aria-atomic': "true",
            }, ...__VLS_functionalComponentArgsRest(__VLS_80));
            var __VLS_82;
            const { default: __VLS_84 } = __VLS_nonNull(__VLS_82.slots);
            (__VLS_unwrap(sortAnnouncement, {}));
            // @ts-ignore
            [sortAnnouncement,];
        }
        if (table.value.querySelectionEnabled()) {
            const __VLS_85 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
                // @ts-ignore
                dataPart: "selection-status", 'aria-live': "polite", 'aria-atomic': "true",
            }));
            const __VLS_87 = __VLS_86({
                dataPart: "selection-status",
                'aria-live': "polite",
                'aria-atomic': "true",
            }, ...__VLS_functionalComponentArgsRest(__VLS_86));
            var __VLS_88;
            const { default: __VLS_90 } = __VLS_nonNull(__VLS_88.slots);
            (__VLS_unwrap(selectionAnnouncement, {}));
            // @ts-ignore
            [table, selectionAnnouncement,];
        }
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
