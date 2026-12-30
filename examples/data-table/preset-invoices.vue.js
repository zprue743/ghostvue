import { ref } from 'vue';
import { GhostDataTable, GhostDataTablePreset, GhostPagination, defineDataTableColumns, } from '@ghostvue/vue';
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('customer', { header: 'Customer' }),
    helper.accessorKey('amount', { header: 'Amount' }),
];
const data = ref([
    { id: 'inv-1', customer: 'Fieldwork Labs', amount: 1200 },
    { id: 'inv-2', customer: 'Northstar Studio', amount: 980.5 },
    { id: 'inv-3', customer: 'Summit Supply', amount: 42 },
    { id: 'inv-4', customer: 'Canopy Digital', amount: 310 },
    { id: 'inv-5', customer: 'Harbor & Co.', amount: 75.25 },
    { id: 'inv-6', customer: 'Lumen Works', amount: 5400 },
]);
const globalFilter = ref('');
const selectedRowIds = ref(['inv-2']);
const expandedRowIds = ref(['inv-2']);
const pagination = ref({ pageIndex: 1, pageSize: 5 });
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['preset-invoices']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "preset-invoices" },
    });
    /** @type {__VLS_StyleScopedClasses['preset-invoices']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        globalFilter: (__VLS_unwrap(globalFilter, {})), selectedRowIds: (__VLS_unwrap(selectedRowIds, {})), expandedRowIds: (__VLS_unwrap(expandedRowIds, {})), pagination: (__VLS_unwrap(pagination, {})), data: (__VLS_unwrap(data, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), enableRowSelection: (true), enableRowExpansion: (true), 'aria-label': "Invoices",
    }));
    const __VLS_2 = __VLS_1({
        globalFilter: (__VLS_unwrap(globalFilter, {})),
        selectedRowIds: (__VLS_unwrap(selectedRowIds, {})),
        expandedRowIds: (__VLS_unwrap(expandedRowIds, {})),
        pagination: (__VLS_unwrap(pagination, {})),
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
        const [{ pagination: page, pageCount, setPageIndex }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
        GhostDataTablePreset;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            columns: (__VLS_unwrap(columns, {})), emptyTitle: "No invoices", emptyHeadingLevel: (2), searchLabel: "Search invoices",
        }));
        const __VLS_9 = __VLS_8({
            columns: (__VLS_unwrap(columns, {})),
            emptyTitle: "No invoices",
            emptyHeadingLevel: (2),
            searchLabel: "Search invoices",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        {
            const { amount: __VLS_13 } = __VLS_nonNull(__VLS_10.slots);
            const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_13));
            (value.toFixed(2));
            // @ts-ignore
            [globalFilter, selectedRowIds, expandedRowIds, pagination, data, columns, columns,];
        }
        {
            const { detail: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
            const [{ row }] = __VLS_vSlot(__VLS_nonNull(__VLS_14));
            (row.id);
            (row.customer);
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        let __VLS_15;
        /** @ts-ignore @type { | typeof GhostPagination} */
        GhostPagination;
        // @ts-ignore
        const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (page.pageIndex), pageCount: (pageCount), 'aria-label': "Invoice pages",
        }));
        const __VLS_17 = __VLS_16({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (page.pageIndex),
            pageCount: (pageCount),
            'aria-label': "Invoice pages",
        }, ...__VLS_functionalComponentArgsRest(__VLS_16));
        let __VLS_20;
        const __VLS_21 = {
            /** @type {typeof __VLS_20.'update:modelValue'} */
            'onUpdate:modelValue': (setPageIndex),
        };
        void __VLS_21;
        var __VLS_18;
        var __VLS_19;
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
