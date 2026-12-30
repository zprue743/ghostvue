import { nextTick, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostDataTable, GhostDataTablePreset, defineDataTableColumns, } from '@ghostvue/themes';
const customers = [
    'Fieldwork Labs',
    'Northstar Studio',
    'Summit Supply',
    'Canopy Digital',
    'Lumen Works',
];
const statuses = ['Paid', 'Open', 'Paid', 'Past due'];
// 5,000 local invoices, generated deterministically so every load matches.
const invoices = Array.from({ length: 5000 }, (_, index) => ({
    id: `INV-${String(index + 1).padStart(4, '0')}`,
    customer: customers[index % customers.length] ?? 'Fieldwork Labs',
    status: statuses[index % statuses.length] ?? 'Paid',
    amount: ((index * 7919) % 500_000) / 100,
}));
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Invoice' }),
    helper.accessorKey('customer', { header: 'Customer' }),
    helper.accessorKey('status', { header: 'Status' }),
    helper.accessorKey('amount', { header: 'Amount' }),
];
const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});
// Kept outside the list, so it comes back with the same rows and selection.
const search = ref('');
const sorting = ref([]);
const selectedRowIds = ref([]);
/*
 * Two views stand in for two routes: the list unmounts while an invoice is
 * open, as it would on navigation. Save the offset before leaving, for example
 * in the router's history state.
 */
const openInvoice = ref();
let savedOffset = 0;
const preset = useTemplateRef('preset');
const list = useTemplateRef('list');
const heading = useTemplateRef('heading');
async function open(rowId) {
    savedOffset = preset.value?.getScrollOffset() ?? 0;
    openInvoice.value = invoices.find((invoice) => invoice.id === rowId);
    await nextTick();
    heading.value?.focus();
}
async function back() {
    const rowId = openInvoice.value?.id;
    openInvoice.value = undefined;
    await nextTick();
    if (rowId === undefined)
        return;
    preset.value?.scrollToOffset(savedOffset);
    // `false` when the row is gone: focus the scroll region, never the page body.
    const found = preset.value?.scrollToRow(rowId, { align: 'nearest' });
    await nextTick();
    const target = found
        ? `[data-invoice="${CSS.escape(rowId)}"]`
        : '[data-part="viewport"]';
    list.value?.querySelector(target)?.focus();
}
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
    /** @type {__VLS_StyleScopedClasses['invoice-viewport']} */ ;
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['invoice']} */ ;
    if (openInvoice.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "invoice" },
            'aria-labelledby': "invoice-heading",
        });
        /** @type {__VLS_StyleScopedClasses['invoice']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "invoice-heading",
            ref: "heading",
            tabindex: "-1",
        });
        (openInvoice.value.id);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (openInvoice.value.customer);
        (currency.value.format(openInvoice.value.amount));
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "outline", tone: "neutral",
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            variant: "outline",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (back),
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [openInvoice, openInvoice, openInvoice, openInvoice, currency,];
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "list",
            ...{ class: "invoices" },
        });
        /** @type {__VLS_StyleScopedClasses['invoices']} */ ;
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
        GhostDataTable;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            globalFilter: (__VLS_unwrap(search, {})), sorting: (__VLS_unwrap(sorting, {})), selectedRowIds: (__VLS_unwrap(selectedRowIds, {})), data: (__VLS_unwrap(invoices, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), enablePagination: (false), enableRowSelection: true, stickyHeader: true, variant: "card", 'aria-label': "All invoices",
        }));
        const __VLS_10 = __VLS_9({
            globalFilter: (__VLS_unwrap(search, {})),
            sorting: (__VLS_unwrap(sorting, {})),
            selectedRowIds: (__VLS_unwrap(selectedRowIds, {})),
            data: (__VLS_unwrap(invoices, {})),
            columns: (__VLS_unwrap(columns, {})),
            getRowId: ((row) => row.id),
            enablePagination: (false),
            enableRowSelection: true,
            stickyHeader: true,
            variant: "card",
            'aria-label': "All invoices",
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        var __VLS_11;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
        GhostDataTablePreset;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            ref: "preset", columns: (__VLS_unwrap(columns, {})), searchLabel: "Search invoices", virtualization: ({ rowHeight: 48, viewportAttrs: { class: 'invoice-viewport' }, }),
        }));
        const __VLS_16 = __VLS_15({
            ref: "preset",
            columns: (__VLS_unwrap(columns, {})),
            searchLabel: "Search invoices",
            virtualization: ({
                rowHeight: 48,
                viewportAttrs: { class: 'invoice-viewport' },
            }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        var __VLS_17;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
        {
            const { id: __VLS_20 } = __VLS_nonNull(__VLS_17.slots);
            const [{ value, rowId }] = __VLS_vSlot(__VLS_nonNull(__VLS_20));
            let __VLS_21;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", variant: "ghost", ...{ class: "invoice-open" }, dataInvoice: (rowId),
            }));
            const __VLS_23 = __VLS_22({
                ...{ 'onClick': {} },
                size: "sm",
                variant: "ghost",
                ...{ class: "invoice-open" },
                dataInvoice: (rowId),
            }, ...__VLS_functionalComponentArgsRest(__VLS_22));
            let __VLS_26;
            const __VLS_27 = {
                /** @type {typeof __VLS_26.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!!(openInvoice.value))
                        throw 0;
                    return (open(rowId));
                    // @ts-ignore
                    [search, sorting, selectedRowIds, invoices, columns, columns,];
                },
            };
            void __VLS_27;
            /** @type {__VLS_StyleScopedClasses['invoice-open']} */ ;
            var __VLS_24;
            var __VLS_25;
            const { default: __VLS_28 } = __VLS_nonNull(__VLS_24.slots);
            (value);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        {
            const { amount: __VLS_29 } = __VLS_nonNull(__VLS_17.slots);
            const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_29));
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
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
