import { nextTick, ref, useTemplateRef, watch } from 'vue';
import { GhostDataTable, GhostDataTablePreset, defineDataTableColumns, } from '@ghostvue/vue';
const customers = [
    'Fieldwork Labs',
    'Northstar Studio',
    'Summit Supply',
    'Canopy Digital',
    'Lumen Works',
];
// 10,000 local invoices, generated deterministically so every load matches.
const invoices = Array.from({ length: 10_000 }, (_, index) => ({
    id: `INV-${String(index + 1).padStart(5, '0')}`,
    customer: customers[index % customers.length] ?? 'Fieldwork Labs',
    amount: ((index * 7919) % 500_000) / 100,
}));
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Invoice', enableSorting: false }),
    helper.accessorKey('customer', { header: 'Customer' }),
    helper.accessorKey('amount', { header: 'Amount' }),
];
const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});
/*
 * Two views stand in for two routes: the list unmounts while an invoice is
 * open, as it would on navigation. `savedOffset` stands in for router
 * history state: save the offset before leaving, restore it after the
 * preset mounts again. Fixed 40px rows make the offset exact.
 */
const openInvoice = ref();
// The query lives here, outside the list, so the remounted table shows the
// same rows and the saved offset and focus target still refer to them.
const search = ref('');
const sorting = ref([]);
let savedOffset;
let returnTo;
const preset = useTemplateRef('preset');
const list = useTemplateRef('list');
const detailHeading = useTemplateRef('detailHeading');
function open(rowId) {
    savedOffset = preset.value?.getScrollOffset();
    returnTo = rowId;
    openInvoice.value = invoices.find((invoice) => invoice.id === rowId);
    void nextTick(() => {
        detailHeading.value?.focus();
    });
}
function back() {
    openInvoice.value = undefined;
}
// The preset ref is set again when the list remounts.
watch(preset, async (current) => {
    if (!current || savedOffset === undefined)
        return;
    current.scrollToOffset(savedOffset);
    savedOffset = undefined;
    // Return focus to the invoice that was opened once its row renders, or
    // to the scroll region if it is gone, never to the page body.
    await nextTick();
    const target = returnTo;
    returnTo = undefined;
    const button = list.value?.querySelector(`[data-invoice="${String(target)}"]`);
    const region = list.value?.querySelector('[data-part="viewport"]');
    const focusTarget = button ?? region;
    focusTarget?.focus();
}, { flush: 'post' });
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(openInvoice, {});
    __VLS_withDotValue(currency, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['viewport']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "invoices" },
    });
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    if (openInvoice.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            'aria-labelledby': "invoice-heading",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "invoice-heading",
            ref: "detailHeading",
            tabindex: "-1",
        });
        (openInvoice.value.id);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (openInvoice.value.customer);
        (currency.value.format(openInvoice.value.amount));
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (back) },
            type: "button",
        });
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "list",
        });
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
        GhostDataTable;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            globalFilter: (__VLS_unwrap(search, {})), sorting: (__VLS_unwrap(sorting, {})), data: (__VLS_unwrap(invoices, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), enablePagination: (false), 'aria-label': "Invoices",
        }));
        const __VLS_2 = __VLS_1({
            globalFilter: (__VLS_unwrap(search, {})),
            sorting: (__VLS_unwrap(sorting, {})),
            data: (__VLS_unwrap(invoices, {})),
            columns: (__VLS_unwrap(columns, {})),
            getRowId: ((row) => row.id),
            enablePagination: (false),
            'aria-label': "Invoices",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
        GhostDataTablePreset;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ref: "preset", columns: (__VLS_unwrap(columns, {})), searchLabel: "Search invoices", virtualization: ({ rowHeight: 40, viewportAttrs: { class: 'viewport' }, }),
        }));
        const __VLS_8 = __VLS_7({
            ref: "preset",
            columns: (__VLS_unwrap(columns, {})),
            searchLabel: "Search invoices",
            virtualization: ({
                rowHeight: 40,
                viewportAttrs: { class: 'viewport' },
            }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        {
            const { id: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
            const [{ value, rowId }] = __VLS_vSlot(__VLS_nonNull(__VLS_12));
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!!(openInvoice.value))
                            throw 0;
                        return (open(rowId));
                        // @ts-ignore
                        [openInvoice, openInvoice, openInvoice, openInvoice, currency, search, sorting, invoices, columns, columns,];
                    } },
                type: "button",
                'data-invoice': (rowId),
            });
            (value);
            // @ts-ignore
            [];
        }
        {
            const { amount: __VLS_13 } = __VLS_nonNull(__VLS_9.slots);
            const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_13));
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
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
