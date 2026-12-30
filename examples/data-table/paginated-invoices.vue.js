import { ref } from 'vue';
import { GhostDataTable, GhostEmptyState, GhostPagination, GhostTable, GhostTableBody, GhostTableCell, GhostTableHead, GhostTableHeaderCell, GhostTableRow, } from '@ghostvue/vue';
const columns = [
    { id: 'id', header: 'Invoice', accessorKey: 'id' },
    { id: 'customer', header: 'Customer', accessorKey: 'customer' },
    {
        id: 'amount',
        header: 'Amount',
        accessorKey: 'amount',
        cell: ({ row }) => `${row.amount.toFixed(2)} USD`,
    },
];
const customers = [
    'Fieldwork Labs',
    'Northstar Studio',
    'Summit Supply',
    'Canopy Digital',
];
// 23 rows at 5 per page: the last page is partial, so clamping is visible.
const data = ref(Array.from({ length: 23 }, (_, index) => ({
    id: `inv-${String(index + 1).padStart(2, '0')}`,
    customer: customers[index % customers.length] ?? 'Fieldwork Labs',
    amount: 100 + index * 37.5,
})));
const globalFilter = ref('');
const pagination = ref({ pageIndex: 1, pageSize: 5 });
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['paginated-invoices__pager']} */ ;
    /** @type {__VLS_StyleScopedClasses['paginated-invoices__pager']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "paginated-invoices" },
    });
    /** @type {__VLS_StyleScopedClasses['paginated-invoices']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "search",
    });
    (__VLS_unwrap(globalFilter, {}));
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        globalFilter: (__VLS_unwrap(globalFilter, {})), pagination: (__VLS_unwrap(pagination, {})), data: (__VLS_unwrap(data, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), 'aria-label': "Invoices",
    }));
    const __VLS_2 = __VLS_1({
        globalFilter: (__VLS_unwrap(globalFilter, {})),
        pagination: (__VLS_unwrap(pagination, {})),
        data: (__VLS_unwrap(data, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        'aria-label': "Invoices",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ tableRootProps, headers, getHeaderCellProps, rows, getBodyCellContext, pagination: page, rowCount, pageCount, setPageIndex, }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostTable | typeof GhostTable} */
        GhostTable;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...(tableRootProps),
        }));
        const __VLS_9 = __VLS_8({
            ...(tableRootProps),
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
        const __VLS_25 = __VLS_tryAsConstant((headers));
        for (const [header] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
            let __VLS_26;
            /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
            GhostTableHeaderCell;
            // @ts-ignore
            const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
                // @ts-ignore
                key: (header.id), ...(getHeaderCellProps(header.id)),
            }));
            const __VLS_28 = __VLS_27({
                key: (header.id),
                ...(getHeaderCellProps(header.id)),
            }, ...__VLS_functionalComponentArgsRest(__VLS_27));
            var __VLS_29;
            const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
            (header.column.header);
            // @ts-ignore
            [globalFilter, globalFilter, pagination, data, columns,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
        GhostTableBody;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
        // @ts-ignore
        }));
        const __VLS_34 = __VLS_33({}, ...__VLS_functionalComponentArgsRest(__VLS_33));
        var __VLS_35;
        const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
        if (rows.length === 0) {
            let __VLS_38;
            /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
            GhostTableRow;
            // @ts-ignore
            const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
            // @ts-ignore
            }));
            const __VLS_40 = __VLS_39({}, ...__VLS_functionalComponentArgsRest(__VLS_39));
            var __VLS_41;
            const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
            let __VLS_44;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
                // @ts-ignore
                colspan: (headers.length),
            }));
            const __VLS_46 = __VLS_45({
                colspan: (headers.length),
            }, ...__VLS_functionalComponentArgsRest(__VLS_45));
            var __VLS_47;
            const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
            let __VLS_50;
            /** @ts-ignore @type { | typeof GhostEmptyState | typeof GhostEmptyState} */
            GhostEmptyState;
            // @ts-ignore
            const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
                // @ts-ignore
                headingLevel: (2),
            }));
            const __VLS_52 = __VLS_51({
                headingLevel: (2),
            }, ...__VLS_functionalComponentArgsRest(__VLS_51));
            var __VLS_53;
            const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
            {
                const { title: __VLS_56 } = __VLS_nonNull(__VLS_53.slots);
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
        const __VLS_57 = __VLS_tryAsConstant((rows));
        for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_57))) {
            let __VLS_58;
            /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
            GhostTableRow;
            // @ts-ignore
            const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
                // @ts-ignore
                key: (row.rowId),
            }));
            const __VLS_60 = __VLS_59({
                key: (row.rowId),
            }, ...__VLS_functionalComponentArgsRest(__VLS_59));
            var __VLS_61;
            const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
            const __VLS_64 = __VLS_tryAsConstant((row.cells));
            for (const [cell] of __VLS_vFor(__VLS_nonNull(__VLS_64))) {
                let __VLS_65;
                /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
                GhostTableCell;
                // @ts-ignore
                const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
                    // @ts-ignore
                    key: (cell.column.id),
                }));
                const __VLS_67 = __VLS_66({
                    key: (cell.column.id),
                }, ...__VLS_functionalComponentArgsRest(__VLS_66));
                var __VLS_68;
                const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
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
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "paginated-invoices__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['paginated-invoices__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "paginated-invoices__status" },
        });
        /** @type {__VLS_StyleScopedClasses['paginated-invoices__status']} */ ;
        (rowCount);
        (page.pageIndex);
        (pageCount);
        let __VLS_71;
        /** @ts-ignore @type { | typeof GhostPagination} */
        GhostPagination;
        // @ts-ignore
        const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (page.pageIndex), pageCount: (pageCount), ...{ class: "paginated-invoices__pager" }, 'aria-label': "Invoice pages",
        }));
        const __VLS_73 = __VLS_72({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (page.pageIndex),
            pageCount: (pageCount),
            ...{ class: "paginated-invoices__pager" },
            'aria-label': "Invoice pages",
        }, ...__VLS_functionalComponentArgsRest(__VLS_72));
        let __VLS_76;
        const __VLS_77 = {
            /** @type {typeof __VLS_76.'update:modelValue'} */
            'onUpdate:modelValue': (setPageIndex),
        };
        void __VLS_77;
        /** @type {__VLS_StyleScopedClasses['paginated-invoices__pager']} */ ;
        var __VLS_74;
        var __VLS_75;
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
