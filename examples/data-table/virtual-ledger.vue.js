import { ref } from 'vue';
import { GhostCheckbox, GhostDataTable, GhostDataTableViewport, GhostTable, GhostTableBody, GhostTableCell, GhostTableHead, GhostTableHeaderCell, GhostTableRow, defineDataTableColumns, } from '@ghostvue/vue';
const accounts = ['Operating', 'Payroll', 'Reserve', 'Travel', 'Vendors'];
// 10,000 local rows, generated deterministically so every load matches.
const ledger = Array.from({ length: 10_000 }, (_, index) => ({
    id: `entry-${String(index + 1)}`,
    account: accounts[index % accounts.length] ?? 'Operating',
    memo: `Entry ${String(index + 1)}`,
    amount: ((index * 7919) % 100_000) / 100,
}));
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('memo', { header: 'Memo', enableSorting: true }),
    helper.accessorKey('account', { header: 'Account', enableSorting: true }),
    helper.accessorKey('amount', { header: 'Amount', enableSorting: true }),
];
const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});
const count = new Intl.NumberFormat('en-US');
const search = ref('');
const selectedRowIds = ref([]);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(count, {});
    __VLS_withDotValue(currency, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['toolbar']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ledger" },
    });
    /** @type {__VLS_StyleScopedClasses['ledger']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        globalFilter: (__VLS_unwrap(search, {})), selectedRowIds: (__VLS_unwrap(selectedRowIds, {})), data: (__VLS_unwrap(ledger, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), enablePagination: (false), enableRowSelection: (true), 'aria-label': "Ledger entries",
    }));
    const __VLS_2 = __VLS_1({
        globalFilter: (__VLS_unwrap(search, {})),
        selectedRowIds: (__VLS_unwrap(selectedRowIds, {})),
        data: (__VLS_unwrap(ledger, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        enablePagination: (false),
        enableRowSelection: (true),
        'aria-label': "Ledger entries",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ headers, getHeaderCellProps, getSortButtonProps, getBodyCellContext, getRowSelectionCheckboxProps, getHeaderSelectionCheckboxProps, headerSelectionState, toggleAllRowsSelected, rowCount, virtualRange, selectedCount, resetRowSelection, }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "toolbar" },
        });
        /** @type {__VLS_StyleScopedClasses['toolbar']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            type: "search",
        });
        (__VLS_unwrap(search, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            'data-testid': "ledger-range",
        });
        (count.value.format(virtualRange.visibleStart + 1));
        (count.value.format(virtualRange.visibleEnd));
        (count.value.format(rowCount));
        (count.value.format(selectedCount));
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostDataTableViewport | typeof GhostDataTableViewport} */
        GhostDataTableViewport;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            rowHeight: (40), ...{ class: "viewport" },
        }));
        const __VLS_9 = __VLS_8({
            rowHeight: (40),
            ...{ class: "viewport" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
        var __VLS_10;
        {
            const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
            const [{ virtualItems, headerRowProps, tableRootProps, getRowProps }] = __VLS_vSlot(__VLS_nonNull(__VLS_12));
            let __VLS_13;
            /** @ts-ignore @type { | typeof GhostTable | typeof GhostTable} */
            GhostTable;
            // @ts-ignore
            const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
                // @ts-ignore
                ...(tableRootProps),
            }));
            const __VLS_15 = __VLS_14({
                ...(tableRootProps),
            }, ...__VLS_functionalComponentArgsRest(__VLS_14));
            var __VLS_16;
            const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
            let __VLS_19;
            /** @ts-ignore @type { | typeof GhostTableHead | typeof GhostTableHead} */
            GhostTableHead;
            // @ts-ignore
            const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            }));
            const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
            var __VLS_22;
            const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
            let __VLS_25;
            /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
            GhostTableRow;
            // @ts-ignore
            const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
                // @ts-ignore
                ...(headerRowProps),
            }));
            const __VLS_27 = __VLS_26({
                ...(headerRowProps),
            }, ...__VLS_functionalComponentArgsRest(__VLS_26));
            var __VLS_28;
            const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
            let __VLS_31;
            /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
            GhostTableHeaderCell;
            // @ts-ignore
            const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
                // @ts-ignore
                scope: "col", 'aria-label': "Selection",
            }));
            const __VLS_33 = __VLS_32({
                scope: "col",
                'aria-label': "Selection",
            }, ...__VLS_functionalComponentArgsRest(__VLS_32));
            var __VLS_34;
            const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
            let __VLS_37;
            /** @ts-ignore @type { | typeof GhostCheckbox} */
            GhostCheckbox;
            // @ts-ignore
            const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, ...(getHeaderSelectionCheckboxProps({ label: 'Select all matching entries', })), modelValue: (headerSelectionState.allSelected), indeterminate: (headerSelectionState.someSelected),
            }));
            const __VLS_39 = __VLS_38({
                ...{ 'onUpdate:modelValue': {} },
                ...(getHeaderSelectionCheckboxProps({
                    label: 'Select all matching entries',
                })),
                modelValue: (headerSelectionState.allSelected),
                indeterminate: (headerSelectionState.someSelected),
            }, ...__VLS_functionalComponentArgsRest(__VLS_38));
            let __VLS_42;
            const __VLS_43 = {
                /** @type {typeof __VLS_42.'update:modelValue'} */
                'onUpdate:modelValue': (toggleAllRowsSelected),
            };
            void __VLS_43;
            var __VLS_40;
            var __VLS_41;
            // @ts-ignore
            [search, search, selectedRowIds, ledger, columns, count, count, count, count,];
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
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (header.toggleSort) },
                    ...(getSortButtonProps(header.id)),
                });
                (header.column.header);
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
            const __VLS_57 = __VLS_tryAsConstant((virtualItems));
            for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_57))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                    key: (item.key),
                });
                if (item.type === 'spacer') {
                    let __VLS_58;
                    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
                    GhostTableRow;
                    // @ts-ignore
                    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
                        // @ts-ignore
                        ...(item.spacerProps),
                    }));
                    const __VLS_60 = __VLS_59({
                        ...(item.spacerProps),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_59));
                    var __VLS_61;
                    const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
                    let __VLS_64;
                    /** @ts-ignore @type { | typeof GhostTableCell} */
                    GhostTableCell;
                    // @ts-ignore
                    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
                        // @ts-ignore
                        colspan: (headers.length + 1),
                    }));
                    const __VLS_66 = __VLS_65({
                        colspan: (headers.length + 1),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_65));
                    // @ts-ignore
                    [];
                }
                else {
                    let __VLS_69;
                    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
                    GhostTableRow;
                    // @ts-ignore
                    const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
                        // @ts-ignore
                        ...(getRowProps(item.row.rowId)),
                    }));
                    const __VLS_71 = __VLS_70({
                        ...(getRowProps(item.row.rowId)),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_70));
                    var __VLS_72;
                    const { default: __VLS_74 } = __VLS_nonNull(__VLS_72.slots);
                    let __VLS_75;
                    /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
                    GhostTableCell;
                    // @ts-ignore
                    const __VLS_76 = __VLS_asFunctionalComponent1(__VLS_75, new __VLS_75({
                    // @ts-ignore
                    }));
                    const __VLS_77 = __VLS_76({}, ...__VLS_functionalComponentArgsRest(__VLS_76));
                    var __VLS_78;
                    const { default: __VLS_80 } = __VLS_nonNull(__VLS_78.slots);
                    let __VLS_81;
                    /** @ts-ignore @type { | typeof GhostCheckbox} */
                    GhostCheckbox;
                    // @ts-ignore
                    const __VLS_82 = __VLS_asFunctionalComponent1(__VLS_81, new __VLS_81({
                        // @ts-ignore
                        ...{ 'onUpdate:modelValue': {} }, ...(getRowSelectionCheckboxProps(item.row.rowId, { label: `Select ${item.row.rowId}`, })), modelValue: (item.row.isSelected),
                    }));
                    const __VLS_83 = __VLS_82({
                        ...{ 'onUpdate:modelValue': {} },
                        ...(getRowSelectionCheckboxProps(item.row.rowId, {
                            label: `Select ${item.row.rowId}`,
                        })),
                        modelValue: (item.row.isSelected),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_82));
                    let __VLS_86;
                    const __VLS_87 = {
                        /** @type {typeof __VLS_86.'update:modelValue'} */
                        'onUpdate:modelValue': (item.row.toggleSelected),
                    };
                    void __VLS_87;
                    var __VLS_84;
                    var __VLS_85;
                    // @ts-ignore
                    [];
                    let __VLS_88;
                    /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
                    GhostTableCell;
                    // @ts-ignore
                    const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
                    // @ts-ignore
                    }));
                    const __VLS_90 = __VLS_89({}, ...__VLS_functionalComponentArgsRest(__VLS_89));
                    var __VLS_91;
                    const { default: __VLS_93 } = __VLS_nonNull(__VLS_91.slots);
                    (getBodyCellContext(item.row.rowId, 'memo').getValue());
                    // @ts-ignore
                    [];
                    let __VLS_94;
                    /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
                    GhostTableCell;
                    // @ts-ignore
                    const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
                    // @ts-ignore
                    }));
                    const __VLS_96 = __VLS_95({}, ...__VLS_functionalComponentArgsRest(__VLS_95));
                    var __VLS_97;
                    const { default: __VLS_99 } = __VLS_nonNull(__VLS_97.slots);
                    (getBodyCellContext(item.row.rowId, 'account').getValue());
                    // @ts-ignore
                    [];
                    let __VLS_100;
                    /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
                    GhostTableCell;
                    // @ts-ignore
                    const __VLS_101 = __VLS_asFunctionalComponent1(__VLS_100, new __VLS_100({
                    // @ts-ignore
                    }));
                    const __VLS_102 = __VLS_101({}, ...__VLS_functionalComponentArgsRest(__VLS_101));
                    var __VLS_103;
                    const { default: __VLS_105 } = __VLS_nonNull(__VLS_103.slots);
                    (currency.value.format(Number(getBodyCellContext(item.row.rowId, 'amount').getValue())));
                    // @ts-ignore
                    [currency,];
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
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (resetRowSelection) },
            type: "button",
        });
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
