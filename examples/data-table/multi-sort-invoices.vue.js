import { ref } from 'vue';
import { GhostButton, GhostDataTable, GhostDataTablePreset, defineDataTableColumns, } from '@ghostvue/themes';
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Invoice' }),
    helper.accessorKey('customer', { header: 'Customer' }),
    helper.accessorKey('status', { header: 'Status' }),
    helper.accessorKey('amount', { header: 'Amount' }),
];
const invoices = [
    {
        id: 'INV-1048',
        customer: 'Northstar Studio',
        status: 'Open',
        amount: 2480,
    },
    {
        id: 'INV-1047',
        customer: 'Fieldwork Labs',
        status: 'Past due',
        amount: 3725,
    },
    { id: 'INV-1046', customer: 'Canopy Digital', status: 'Paid', amount: 1260 },
    { id: 'INV-1045', customer: 'Harbor & Pine', status: 'Open', amount: 640 },
    { id: 'INV-1044', customer: 'Fieldwork Labs', status: 'Paid', amount: 3725 },
    {
        id: 'INV-1043',
        customer: 'Northstar Studio',
        status: 'Past due',
        amount: 910,
    },
];
// Status first, then the largest amount within each status.
const sorting = ref([
    { id: 'status', desc: false },
    { id: 'amount', desc: true },
]);
const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});
/*
 * Every activation adds or cycles a column, with no modifier key, so touch
 * and screen reader users can build the same sort as Shift+click. The
 * visible Clear sorting button is the way back to a single column.
 */
const addsColumn = () => true;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(currency, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        sorting: (__VLS_unwrap(sorting, {})), data: (__VLS_unwrap(invoices, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), enableMultiSort: true, isMultiSortEvent: (__VLS_unwrap(addsColumn, {})), variant: "card", size: "sm", 'aria-label': "Invoices by status",
    }));
    const __VLS_2 = __VLS_1({
        sorting: (__VLS_unwrap(sorting, {})),
        data: (__VLS_unwrap(invoices, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        enableMultiSort: true,
        isMultiSortEvent: (__VLS_unwrap(addsColumn, {})),
        variant: "card",
        size: "sm",
        'aria-label': "Invoices by status",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ clearSorting }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
        GhostDataTablePreset;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            columns: (__VLS_unwrap(columns, {})), layoutSlots: (['toolbarEnd']), showGlobalFilter: (false), containHorizontal: true, scrollLabel: "Invoices by status table",
        }));
        const __VLS_9 = __VLS_8({
            columns: (__VLS_unwrap(columns, {})),
            layoutSlots: (['toolbarEnd']),
            showGlobalFilter: (false),
            containHorizontal: true,
            scrollLabel: "Invoices by status table",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        {
            const { toolbarEnd: __VLS_13 } = __VLS_nonNull(__VLS_10.slots);
            let __VLS_14;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline",
            }));
            const __VLS_16 = __VLS_15({
                ...{ 'onClick': {} },
                size: "sm",
                tone: "neutral",
                variant: "outline",
            }, ...__VLS_functionalComponentArgsRest(__VLS_15));
            let __VLS_19;
            const __VLS_20 = {
                /** @type {typeof __VLS_19.click} */
                onClick: (clearSorting),
            };
            void __VLS_20;
            var __VLS_17;
            var __VLS_18;
            const { default: __VLS_21 } = __VLS_nonNull(__VLS_17.slots);
            // @ts-ignore
            [sorting, invoices, columns, columns, addsColumn,];
            // @ts-ignore
            [];
        }
        {
            const { amount: __VLS_22 } = __VLS_nonNull(__VLS_10.slots);
            const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_22));
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "invoice-amount" },
            });
            /** @type {__VLS_StyleScopedClasses['invoice-amount']} */ ;
            (currency.value.format(value));
            // @ts-ignore
            [currency,];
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
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
