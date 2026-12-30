import { computed, ref } from 'vue';
import { GhostDataTable, GhostDataTableTable, GhostPagination, defineDataTableColumns, } from '@ghostvue/vue';
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('customer', { header: 'Customer', enableSorting: true }),
    helper.accessorKey('amount', { header: 'Amount', enableSorting: true }),
];
const data = ref([
    { id: 'inv-1', customer: 'Fieldwork Labs', amount: 1200 },
    { id: 'inv-2', customer: 'Northstar Studio', amount: 980.5 },
]);
const pagination = ref({ pageIndex: 1, pageSize: 25 });
const sorting = ref([]);
const pageCount = computed(() => Math.max(1, Math.ceil(data.value.length / pagination.value.pageSize)));
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(pagination, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        pagination: (pagination.value), sorting: (__VLS_unwrap(sorting, {})), data: (__VLS_unwrap(data, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), 'aria-label': "Invoices",
    }));
    const __VLS_2 = __VLS_1({
        pagination: (pagination.value),
        sorting: (__VLS_unwrap(sorting, {})),
        data: (__VLS_unwrap(data, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        'aria-label': "Invoices",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDataTableTable | typeof GhostDataTableTable} */
    GhostDataTableTable;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        columns: (__VLS_unwrap(columns, {})),
    }));
    const __VLS_8 = __VLS_7({
        columns: (__VLS_unwrap(columns, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    {
        const { amount: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_12));
        (value.toFixed(2));
        // @ts-ignore
        [pagination, sorting, data, columns, columns,];
    }
    // @ts-ignore
    [];
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostPagination} */
    GhostPagination;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        modelValue: (pagination.value.pageIndex), pageCount: (__VLS_unwrap(pageCount, {})),
    }));
    const __VLS_15 = __VLS_14({
        modelValue: (pagination.value.pageIndex),
        pageCount: (__VLS_unwrap(pageCount, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    // @ts-ignore
    [pagination, pageCount,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
