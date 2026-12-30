import { ref } from 'vue';
import { GhostCheckbox, GhostDataTable, GhostEmptyState, GhostTable, GhostTableBody, GhostTableCell, GhostTableHead, GhostTableHeaderCell, GhostTableRow, } from '@ghostvue/vue';
const columns = [
    {
        id: 'customer',
        header: 'Customer',
        accessorKey: 'customer',
        enableSorting: true,
    },
    {
        id: 'amount',
        header: 'Amount',
        accessorKey: 'amount',
        enableSorting: true,
        cell: ({ row }) => `${row.amount.toFixed(2)} USD (${row.customer})`,
    },
];
const data = ref([
    { id: 'inv-1', customer: 'Fieldwork Labs', amount: 1200 },
    { id: 'inv-2', customer: 'Northstar Studio', amount: 980.5 },
    { id: 'inv-3', customer: 'Summit Supply', amount: 42 },
]);
const globalFilter = ref('');
const selectedRowIds = ref(['inv-2']);
const expandedRowIds = ref(['inv-2']);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "invoices" },
    });
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        globalFilter: (__VLS_unwrap(globalFilter, {})), selectedRowIds: (__VLS_unwrap(selectedRowIds, {})), expandedRowIds: (__VLS_unwrap(expandedRowIds, {})), data: (__VLS_unwrap(data, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), enableRowSelection: (true), enableRowExpansion: (true), 'aria-label': "Invoices",
    }));
    const __VLS_2 = __VLS_1({
        globalFilter: (__VLS_unwrap(globalFilter, {})),
        selectedRowIds: (__VLS_unwrap(selectedRowIds, {})),
        expandedRowIds: (__VLS_unwrap(expandedRowIds, {})),
        data: (__VLS_unwrap(data, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        enableRowSelection: (true),
        enableRowExpansion: (true),
        'aria-label': "Invoices",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ tableRootProps, headers, getHeaderCellProps, getRowProps, rows, getBodyCellContext, getSortButtonProps, getRowSelectionCheckboxProps, getHeaderSelectionCheckboxProps, getRowExpandButtonProps, headerSelectionState, toggleAllRowsSelected, }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            type: "search",
        });
        (__VLS_unwrap(globalFilter, {}));
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostTable | typeof GhostTable} */
        GhostTable;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...(tableRootProps), containHorizontal: true, scrollLabel: "All invoices",
        }));
        const __VLS_9 = __VLS_8({
            ...(tableRootProps),
            containHorizontal: true,
            scrollLabel: "All invoices",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostTableHead | typeof GhostTableHead} */
        GhostTableHead;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        }));
        const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
        GhostTableRow;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        }));
        const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
        GhostTableHeaderCell;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            scope: "col", 'aria-label': "Selection",
        }));
        const __VLS_27 = __VLS_26({
            scope: "col",
            'aria-label': "Selection",
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...(getHeaderSelectionCheckboxProps({ label: 'Select all invoices matching filters', })), modelValue: (headerSelectionState.allSelected), indeterminate: (headerSelectionState.someSelected),
        }));
        const __VLS_33 = __VLS_32({
            ...{ 'onUpdate:modelValue': {} },
            ...(getHeaderSelectionCheckboxProps({
                label: 'Select all invoices matching filters',
            })),
            modelValue: (headerSelectionState.allSelected),
            indeterminate: (headerSelectionState.someSelected),
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        let __VLS_36;
        const __VLS_37 = {
            /** @type {typeof __VLS_36.'update:modelValue'} */
            'onUpdate:modelValue': (toggleAllRowsSelected),
        };
        void __VLS_37;
        var __VLS_34;
        var __VLS_35;
        // @ts-ignore
        [globalFilter, globalFilter, selectedRowIds, expandedRowIds, data, columns,];
        let __VLS_38;
        /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
        GhostTableHeaderCell;
        // @ts-ignore
        const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
            // @ts-ignore
            scope: "col",
        }));
        const __VLS_40 = __VLS_39({
            scope: "col",
        }, ...__VLS_functionalComponentArgsRest(__VLS_39));
        var __VLS_41;
        const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
        // @ts-ignore
        [];
        const __VLS_44 = __VLS_tryAsConstant((headers));
        for (const [header] of __VLS_vFor(__VLS_nonNull(__VLS_44))) {
            let __VLS_45;
            /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
            GhostTableHeaderCell;
            // @ts-ignore
            const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
                // @ts-ignore
                key: (header.id), ...(getHeaderCellProps(header.id)),
            }));
            const __VLS_47 = __VLS_46({
                key: (header.id),
                ...(getHeaderCellProps(header.id)),
            }, ...__VLS_functionalComponentArgsRest(__VLS_46));
            var __VLS_48;
            const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
            if (header.canSort) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (header.toggleSort) },
                    ...(getSortButtonProps(header.id, {
                        label: `${header.column.header} sort`,
                    })),
                });
                (header.column.header);
            }
            else {
                (header.column.header);
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_51;
        /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
        GhostTableBody;
        // @ts-ignore
        const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
        // @ts-ignore
        }));
        const __VLS_53 = __VLS_52({}, ...__VLS_functionalComponentArgsRest(__VLS_52));
        var __VLS_54;
        const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
        if (rows.length === 0) {
            let __VLS_57;
            /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
            GhostTableRow;
            // @ts-ignore
            const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
            // @ts-ignore
            }));
            const __VLS_59 = __VLS_58({}, ...__VLS_functionalComponentArgsRest(__VLS_58));
            var __VLS_60;
            const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
            let __VLS_63;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
                // @ts-ignore
                colspan: (headers.length + 2),
            }));
            const __VLS_65 = __VLS_64({
                colspan: (headers.length + 2),
            }, ...__VLS_functionalComponentArgsRest(__VLS_64));
            var __VLS_66;
            const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
            let __VLS_69;
            /** @ts-ignore @type { | typeof GhostEmptyState | typeof GhostEmptyState} */
            GhostEmptyState;
            // @ts-ignore
            const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
                // @ts-ignore
                headingLevel: (2),
            }));
            const __VLS_71 = __VLS_70({
                headingLevel: (2),
            }, ...__VLS_functionalComponentArgsRest(__VLS_70));
            var __VLS_72;
            const { default: __VLS_74 } = __VLS_nonNull(__VLS_72.slots);
            {
                const { title: __VLS_75 } = __VLS_nonNull(__VLS_72.slots);
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        const __VLS_76 = __VLS_tryAsConstant((rows));
        for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_76))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (row.rowId),
            });
            let __VLS_77;
            /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
            GhostTableRow;
            // @ts-ignore
            const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
                // @ts-ignore
                ...(getRowProps(row.rowId)),
            }));
            const __VLS_79 = __VLS_78({
                ...(getRowProps(row.rowId)),
            }, ...__VLS_functionalComponentArgsRest(__VLS_78));
            var __VLS_80;
            const { default: __VLS_82 } = __VLS_nonNull(__VLS_80.slots);
            let __VLS_83;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
            // @ts-ignore
            }));
            const __VLS_85 = __VLS_84({}, ...__VLS_functionalComponentArgsRest(__VLS_84));
            var __VLS_86;
            const { default: __VLS_88 } = __VLS_nonNull(__VLS_86.slots);
            let __VLS_89;
            /** @ts-ignore @type { | typeof GhostCheckbox} */
            GhostCheckbox;
            // @ts-ignore
            const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, ...(getRowSelectionCheckboxProps(row.rowId, { label: `Select invoice ${row.rowId}`, })), modelValue: (row.isSelected),
            }));
            const __VLS_91 = __VLS_90({
                ...{ 'onUpdate:modelValue': {} },
                ...(getRowSelectionCheckboxProps(row.rowId, {
                    label: `Select invoice ${row.rowId}`,
                })),
                modelValue: (row.isSelected),
            }, ...__VLS_functionalComponentArgsRest(__VLS_90));
            let __VLS_94;
            const __VLS_95 = {
                /** @type {typeof __VLS_94.'update:modelValue'} */
                'onUpdate:modelValue': (row.toggleSelected),
            };
            void __VLS_95;
            var __VLS_92;
            var __VLS_93;
            // @ts-ignore
            [];
            let __VLS_96;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_97 = __VLS_asFunctionalComponent1(__VLS_96, new __VLS_96({
            // @ts-ignore
            }));
            const __VLS_98 = __VLS_97({}, ...__VLS_functionalComponentArgsRest(__VLS_97));
            var __VLS_99;
            const { default: __VLS_101 } = __VLS_nonNull(__VLS_99.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (row.toggleExpanded) },
                ...(getRowExpandButtonProps(row.rowId, {
                    label: `Show details for ${row.rowId}`,
                })),
            });
            // @ts-ignore
            [];
            const __VLS_102 = __VLS_tryAsConstant((row.cells));
            for (const [cell] of __VLS_vFor(__VLS_nonNull(__VLS_102))) {
                let __VLS_103;
                /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
                GhostTableCell;
                // @ts-ignore
                const __VLS_104 = __VLS_asFunctionalComponent1(__VLS_103, new __VLS_103({
                    // @ts-ignore
                    key: (cell.column.id),
                }));
                const __VLS_105 = __VLS_104({
                    key: (cell.column.id),
                }, ...__VLS_functionalComponentArgsRest(__VLS_104));
                var __VLS_106;
                const { default: __VLS_108 } = __VLS_nonNull(__VLS_106.slots);
                if (cell.column.cell) {
                    (cell.column.cell(getBodyCellContext(row.rowId, cell.column.id)));
                }
                else {
                    (getBodyCellContext(row.rowId, cell.column.id).getValue());
                }
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            if (row.isExpanded) {
                let __VLS_109;
                /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
                GhostTableRow;
                // @ts-ignore
                const __VLS_110 = __VLS_asFunctionalComponent1(__VLS_109, new __VLS_109({
                    // @ts-ignore
                    ...(row.detailRowProps),
                }));
                const __VLS_111 = __VLS_110({
                    ...(row.detailRowProps),
                }, ...__VLS_functionalComponentArgsRest(__VLS_110));
                var __VLS_112;
                const { default: __VLS_114 } = __VLS_nonNull(__VLS_112.slots);
                let __VLS_115;
                /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
                GhostTableCell;
                // @ts-ignore
                const __VLS_116 = __VLS_asFunctionalComponent1(__VLS_115, new __VLS_115({
                    // @ts-ignore
                    colspan: (headers.length + 2),
                }));
                const __VLS_117 = __VLS_116({
                    colspan: (headers.length + 2),
                }, ...__VLS_functionalComponentArgsRest(__VLS_116));
                var __VLS_118;
                const { default: __VLS_120 } = __VLS_nonNull(__VLS_118.slots);
                (row.rowId);
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
