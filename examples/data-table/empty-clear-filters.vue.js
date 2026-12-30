import { computed, nextTick, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostCheckbox, GhostDataTable, GhostDataTablePreset, GhostInput, defineDataTableColumns, } from '@ghostvue/themes';
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Invoice' }),
    helper.accessorKey('customer', { header: 'Customer' }),
    helper.accessorKey('status', { header: 'Status' }),
    helper.accessorKey('amount', { header: 'Amount' }),
];
const invoices = [
    {
        id: 'INV-3106',
        customer: 'Lumen Works',
        status: 'Open',
        amount: 1260,
    },
    {
        id: 'INV-3105',
        customer: 'Fieldwork Labs',
        status: 'Past due',
        amount: 3725,
    },
    {
        id: 'INV-3104',
        customer: 'Lumen Works',
        status: 'Paid',
        amount: 840,
    },
    {
        id: 'INV-3103',
        customer: 'Harbor & Co.',
        status: 'Past due',
        amount: 980.5,
    },
    {
        id: 'INV-3102',
        customer: 'Orbit Analytics',
        status: 'Paid',
        amount: 4200,
    },
];
const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});
// The page opens on a search and a status filter that match nothing (Lumen
// Works has no past-due invoice), so the empty state and its action show.
const globalFilter = ref('Lumen');
const columnFilters = ref([
    { id: 'status', value: 'Past due' },
]);
const searchField = useTemplateRef('searchField');
const pastDueOnly = computed({
    get: () => columnFilters.value.some((filter) => filter.id === 'status'),
    set: (on) => {
        columnFilters.value = on ? [{ id: 'status', value: 'Past due' }] : [];
    },
});
const activeFilters = computed(() => {
    const parts = [];
    if (globalFilter.value)
        parts.push(`“${globalFilter.value}”`);
    if (pastDueOnly.value)
        parts.push('past due only');
    return parts.join(' and ');
});
async function clearFilters() {
    globalFilter.value = '';
    pastDueOnly.value = false;
    // The rows come back and the empty state, with this button, unmounts.
    // Move focus to the search field instead of losing it to the page.
    await nextTick();
    searchField.value?.focus();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(currency, {});
    __VLS_withDotValue(invoices, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        globalFilter: (__VLS_unwrap(globalFilter, {})), columnFilters: (__VLS_unwrap(columnFilters, {})), data: (invoices.value), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), size: "sm", variant: "card", 'aria-label': "Invoices",
    }));
    const __VLS_2 = __VLS_1({
        globalFilter: (__VLS_unwrap(globalFilter, {})),
        columnFilters: (__VLS_unwrap(columnFilters, {})),
        data: (invoices.value),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        size: "sm",
        variant: "card",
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
        columns: (__VLS_unwrap(columns, {})), layoutSlots: (['toolbarEnd', 'emptyDescription', 'emptyActions']), containHorizontal: true, scrollLabel: "Filtered invoices", emptyTitle: "No matching invoices", emptyHeadingLevel: (2), searchLabel: "Search invoices",
    }));
    const __VLS_8 = __VLS_7({
        columns: (__VLS_unwrap(columns, {})),
        layoutSlots: (['toolbarEnd', 'emptyDescription', 'emptyActions']),
        containHorizontal: true,
        scrollLabel: "Filtered invoices",
        emptyTitle: "No matching invoices",
        emptyHeadingLevel: (2),
        searchLabel: "Search invoices",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    {
        const { search: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value, setValue, label, disabled }] = __VLS_vSlot(__VLS_nonNull(__VLS_12));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (label);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ref: "searchField", type: "search", size: "sm", modelValue: (value), disabled: (disabled),
        }));
        const __VLS_15 = __VLS_14({
            ...{ 'onUpdate:modelValue': {} },
            ref: "searchField",
            type: "search",
            size: "sm",
            modelValue: (value),
            disabled: (disabled),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        let __VLS_18;
        const __VLS_19 = {
            /** @type {typeof __VLS_18.'update:modelValue'} */
            'onUpdate:modelValue': (setValue),
        };
        void __VLS_19;
        var __VLS_16;
        var __VLS_17;
        // @ts-ignore
        [globalFilter, columnFilters, invoices, columns, columns,];
    }
    {
        const { toolbarEnd: __VLS_20 } = __VLS_nonNull(__VLS_9.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "status-filter" },
        });
        /** @type {__VLS_StyleScopedClasses['status-filter']} */ ;
        let __VLS_21;
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
            // @ts-ignore
            modelValue: (__VLS_unwrap(pastDueOnly, {})),
        }));
        const __VLS_23 = __VLS_22({
            modelValue: (__VLS_unwrap(pastDueOnly, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_22));
        // @ts-ignore
        [pastDueOnly,];
    }
    {
        const { amount: __VLS_26 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_26));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "invoice-amount" },
        });
        /** @type {__VLS_StyleScopedClasses['invoice-amount']} */ ;
        (currency.value.format(value));
        // @ts-ignore
        [currency,];
    }
    {
        const { emptyDescription: __VLS_27 } = __VLS_nonNull(__VLS_9.slots);
        (__VLS_unwrap(activeFilters, {}));
        (invoices.value.length);
        // @ts-ignore
        [invoices, activeFilters,];
    }
    {
        const { emptyActions: __VLS_28 } = __VLS_nonNull(__VLS_9.slots);
        let __VLS_29;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline",
        }));
        const __VLS_31 = __VLS_30({
            ...{ 'onClick': {} },
            size: "sm",
            tone: "neutral",
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_30));
        let __VLS_34;
        const __VLS_35 = {
            /** @type {typeof __VLS_34.click} */
            onClick: (clearFilters),
        };
        void __VLS_35;
        var __VLS_32;
        var __VLS_33;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_32.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
