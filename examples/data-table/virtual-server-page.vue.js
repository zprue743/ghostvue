import { computed, ref } from 'vue';
import { GhostDataTable, GhostDataTableViewport, GhostPagination, GhostTable, GhostTableBody, GhostTableCell, GhostTableHead, GhostTableHeaderCell, GhostTableRow, defineDataTableColumns, } from '@ghostvue/vue';
const PAGE_SIZE = 1000;
const TOTAL = 3000;
const destinations = ['Lisbon', 'Osaka', 'Nairobi', 'Toronto', 'Tallinn'];
const remarks = [
    'Left the depot on time.',
    'Held at customs while the declared value is checked against the invoice.',
    'Split across two vehicles because the pallet count changed after loading.',
    'Delivered.',
];
/*
 * Stands in for a server: one page of 1,000 rows per request. Notes have
 * different lengths and wrap, so rows are measured instead of fixed.
 */
function fetchPage(pageIndex) {
    const first = (pageIndex - 1) * PAGE_SIZE;
    return Array.from({ length: PAGE_SIZE }, (_, offset) => {
        const index = first + offset;
        return {
            id: `shp-${String(index + 1)}`,
            destination: destinations[index % destinations.length] ?? 'Lisbon',
            notes: remarks[index % remarks.length] ?? '',
        };
    });
}
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Shipment', enableSorting: false }),
    helper.accessorKey('destination', {
        header: 'Destination',
        enableSorting: false,
    }),
    helper.accessorKey('notes', { header: 'Notes', enableSorting: false }),
];
const pagination = ref({
    pageIndex: 1,
    pageSize: PAGE_SIZE,
});
const rows = ref(fetchPage(1));
const expandedRowIds = ref([]);
const pageCount = computed(() => Math.ceil(TOTAL / PAGE_SIZE));
function changePage(pageIndex) {
    pagination.value = { ...pagination.value, pageIndex };
    rows.value = fetchPage(pageIndex);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(pagination, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['server-page']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "server-page" },
    });
    /** @type {__VLS_StyleScopedClasses['server-page']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        expandedRowIds: (__VLS_unwrap(expandedRowIds, {})), pagination: (pagination.value), data: (__VLS_unwrap(rows, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), manualPagination: (true), rowCount: (__VLS_unwrap(TOTAL, {})), enableRowExpansion: (true), 'aria-label': "Shipments",
    }));
    const __VLS_2 = __VLS_1({
        expandedRowIds: (__VLS_unwrap(expandedRowIds, {})),
        pagination: (pagination.value),
        data: (__VLS_unwrap(rows, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        manualPagination: (true),
        rowCount: (__VLS_unwrap(TOTAL, {})),
        enableRowExpansion: (true),
        'aria-label': "Shipments",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ headers, getBodyCellContext, getRowExpandButtonProps }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostDataTableViewport | typeof GhostDataTableViewport} */
        GhostDataTableViewport;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            rowHeight: (40), rowHeightMode: "measured", ...{ class: "viewport" },
        }));
        const __VLS_9 = __VLS_8({
            rowHeight: (40),
            rowHeightMode: "measured",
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
                scope: "col",
            }));
            const __VLS_33 = __VLS_32({
                scope: "col",
            }, ...__VLS_functionalComponentArgsRest(__VLS_32));
            var __VLS_34;
            const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
            // @ts-ignore
            [expandedRowIds, pagination, rows, columns, TOTAL,];
            const __VLS_37 = __VLS_tryAsConstant((headers));
            for (const [header] of __VLS_vFor(__VLS_nonNull(__VLS_37))) {
                let __VLS_38;
                /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
                GhostTableHeaderCell;
                // @ts-ignore
                const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
                    // @ts-ignore
                    key: (header.id), scope: "col",
                }));
                const __VLS_40 = __VLS_39({
                    key: (header.id),
                    scope: "col",
                }, ...__VLS_functionalComponentArgsRest(__VLS_39));
                var __VLS_41;
                const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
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
            let __VLS_44;
            /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
            GhostTableBody;
            // @ts-ignore
            const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
            // @ts-ignore
            }));
            const __VLS_46 = __VLS_45({}, ...__VLS_functionalComponentArgsRest(__VLS_45));
            var __VLS_47;
            const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
            const __VLS_50 = __VLS_tryAsConstant((virtualItems));
            for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_50))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                    key: (item.key),
                });
                if (item.type === 'spacer') {
                    let __VLS_51;
                    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
                    GhostTableRow;
                    // @ts-ignore
                    const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
                        // @ts-ignore
                        ...(item.spacerProps),
                    }));
                    const __VLS_53 = __VLS_52({
                        ...(item.spacerProps),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_52));
                    var __VLS_54;
                    const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
                    let __VLS_57;
                    /** @ts-ignore @type { | typeof GhostTableCell} */
                    GhostTableCell;
                    // @ts-ignore
                    const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
                        // @ts-ignore
                        colspan: (headers.length + 1),
                    }));
                    const __VLS_59 = __VLS_58({
                        colspan: (headers.length + 1),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_58));
                    // @ts-ignore
                    [];
                }
                else {
                    let __VLS_62;
                    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
                    GhostTableRow;
                    // @ts-ignore
                    const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
                        // @ts-ignore
                        ...(getRowProps(item.row.rowId)),
                    }));
                    const __VLS_64 = __VLS_63({
                        ...(getRowProps(item.row.rowId)),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_63));
                    var __VLS_65;
                    const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
                    let __VLS_68;
                    /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
                    GhostTableCell;
                    // @ts-ignore
                    const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
                    // @ts-ignore
                    }));
                    const __VLS_70 = __VLS_69({}, ...__VLS_functionalComponentArgsRest(__VLS_69));
                    var __VLS_71;
                    const { default: __VLS_73 } = __VLS_nonNull(__VLS_71.slots);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                        ...{ onClick: (item.row.toggleExpanded) },
                        ...(getRowExpandButtonProps(item.row.rowId, {
                            label: `Show details for ${item.row.rowId}`,
                        })),
                    });
                    // @ts-ignore
                    [];
                    const __VLS_74 = __VLS_tryAsConstant((headers));
                    for (const [header] of __VLS_vFor(__VLS_nonNull(__VLS_74))) {
                        let __VLS_75;
                        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
                        GhostTableCell;
                        // @ts-ignore
                        const __VLS_76 = __VLS_asFunctionalComponent1(__VLS_75, new __VLS_75({
                            // @ts-ignore
                            key: (header.id),
                        }));
                        const __VLS_77 = __VLS_76({
                            key: (header.id),
                        }, ...__VLS_functionalComponentArgsRest(__VLS_76));
                        var __VLS_78;
                        const { default: __VLS_80 } = __VLS_nonNull(__VLS_78.slots);
                        (getBodyCellContext(item.row.rowId, header.id).getValue());
                        // @ts-ignore
                        [];
                        // @ts-ignore
                        [];
                    }
                    // @ts-ignore
                    [];
                    if (item.row.isExpanded) {
                        let __VLS_81;
                        /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
                        GhostTableRow;
                        // @ts-ignore
                        const __VLS_82 = __VLS_asFunctionalComponent1(__VLS_81, new __VLS_81({
                            // @ts-ignore
                            ...(item.row.detailRowProps),
                        }));
                        const __VLS_83 = __VLS_82({
                            ...(item.row.detailRowProps),
                        }, ...__VLS_functionalComponentArgsRest(__VLS_82));
                        var __VLS_84;
                        const { default: __VLS_86 } = __VLS_nonNull(__VLS_84.slots);
                        let __VLS_87;
                        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
                        GhostTableCell;
                        // @ts-ignore
                        const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
                            // @ts-ignore
                            colspan: (headers.length + 1),
                        }));
                        const __VLS_89 = __VLS_88({
                            colspan: (headers.length + 1),
                        }, ...__VLS_functionalComponentArgsRest(__VLS_88));
                        var __VLS_90;
                        const { default: __VLS_92 } = __VLS_nonNull(__VLS_90.slots);
                        (item.row.rowId);
                        // @ts-ignore
                        [];
                        // @ts-ignore
                        [];
                    }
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
        let __VLS_93;
        /** @ts-ignore @type { | typeof GhostPagination} */
        GhostPagination;
        // @ts-ignore
        const __VLS_94 = __VLS_asFunctionalComponent1(__VLS_93, new __VLS_93({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (pagination.value.pageIndex), pageCount: (__VLS_unwrap(pageCount, {})),
        }));
        const __VLS_95 = __VLS_94({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (pagination.value.pageIndex),
            pageCount: (__VLS_unwrap(pageCount, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_94));
        let __VLS_98;
        const __VLS_99 = {
            /** @type {typeof __VLS_98.'update:modelValue'} */
            'onUpdate:modelValue': (changePage),
        };
        void __VLS_99;
        var __VLS_96;
        var __VLS_97;
        // @ts-ignore
        [pagination, pageCount,];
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
