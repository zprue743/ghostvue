import { computed, nextTick, ref, shallowRef, useTemplateRef } from 'vue';
import { GhostBadge, GhostButton, GhostDataTable, GhostDataTablePreset, GhostInput, GhostPagination, defineDataTableColumns, } from '@ghostvue/themes';
const { defineProps, } = {};
const __VLS_props = defineProps();
const { size = 'sm', variant = 'card' } = __VLS_props;
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Invoice' }),
    helper.accessorKey('customer', { header: 'Customer' }),
    helper.accessorKey('due', { header: 'Due' }),
    helper.accessorKey('status', { header: 'Status' }),
    helper.accessorKey('amount', { header: 'Amount' }),
];
// Rows are replaced, never mutated, so the table sees each update.
const invoices = shallowRef([
    {
        id: 'INV-1048',
        customer: 'Northstar Studio',
        email: 'billing@northstar.example',
        due: '2026-12-18',
        status: 'Open',
        amount: 2480,
    },
    {
        id: 'INV-1047',
        customer: 'Fieldwork Labs',
        email: 'billing@fieldwork.example',
        due: '2026-11-15',
        status: 'Past due',
        amount: 3725,
    },
    {
        id: 'INV-1046',
        customer: 'Canopy Digital',
        email: 'accounts@canopy.example',
        due: '2026-12-14',
        status: 'Paid',
        amount: 1560,
    },
    {
        id: 'INV-1045',
        customer: 'Harbor & Co.',
        email: 'billing@harbor.example',
        due: '2026-11-12',
        status: 'Past due',
        amount: 980.5,
    },
    {
        id: 'INV-1044',
        customer: 'Summit Supply',
        email: 'accounts@summit.example',
        due: '2026-12-10',
        status: 'Paid',
        amount: 2140,
    },
    {
        id: 'INV-1043',
        customer: 'Lumen Works',
        email: 'accounts@lumen.example',
        due: '2026-12-08',
        status: 'Open',
        amount: 1260,
    },
    {
        id: 'INV-1042',
        customer: 'Orbit Analytics',
        email: 'finance@orbit.example',
        due: '2026-12-05',
        status: 'Paid',
        amount: 4200,
    },
    {
        id: 'INV-1041',
        customer: 'Juniper Health',
        email: 'billing@juniper.example',
        due: '2026-12-02',
        status: 'Open',
        amount: 645.75,
    },
]);
const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});
// The due dates are calendar days, so format them in UTC to avoid a shift.
const dueDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
});
const globalFilter = ref('');
// Start with the two past-due invoices on page 1 selected, ready to collect.
const selectedRowIds = ref(['INV-1047', 'INV-1045']);
const expandedRowIds = ref(['INV-1047']);
const pagination = ref({ pageIndex: 1, pageSize: 4 });
const saving = ref(false);
const notice = ref('');
const searchField = useTemplateRef('searchField');
const payableIds = computed(() => {
    const selected = new Set(selectedRowIds.value);
    return invoices.value
        .filter((invoice) => selected.has(invoice.id) && invoice.status !== 'Paid')
        .map((invoice) => invoice.id);
});
function tone(status) {
    if (status === 'Paid')
        return 'success';
    return status === 'Past due' ? 'danger' : 'neutral';
}
async function markPaid() {
    const ids = new Set(payableIds.value);
    if (!ids.size || saving.value)
        return;
    saving.value = true;
    // Stands in for a request to your billing API; `loading` marks the table busy.
    await new Promise((resolve) => setTimeout(resolve, 600));
    invoices.value = invoices.value.map((invoice) => ids.has(invoice.id) ? { ...invoice, status: 'Paid' } : invoice);
    // Rows stay selectable while the save runs, so drop only the ids this save
    // captured and keep anything picked meanwhile. When nothing remains, the
    // preset returns focus to "Select all rows" as the bar closes.
    selectedRowIds.value = selectedRowIds.value.filter((id) => !ids.has(id));
    saving.value = false;
    notice.value =
        ids.size === 1
            ? '1 invoice marked paid'
            : `${String(ids.size)} invoices marked paid`;
}
async function clearSearch() {
    globalFilter.value = '';
    // The button that ran this unmounts with the empty result; keep focus.
    await nextTick();
    searchField.value?.focus();
}
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(saving, {});
    __VLS_withDotValue(payableIds, {});
    __VLS_withDotValue(dueDate, {});
    __VLS_withDotValue(currency, {});
    __VLS_withDotValue(expandedRowIds, {});
    __VLS_withDotValue(notice, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        globalFilter: (__VLS_unwrap(globalFilter, {})), selectedRowIds: (__VLS_unwrap(selectedRowIds, {})), expandedRowIds: (expandedRowIds.value), pagination: (__VLS_unwrap(pagination, {})), data: (__VLS_unwrap(invoices, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), loading: (saving.value), enableRowSelection: true, enableRowExpansion: true, stickyHeader: true, size: size, variant: variant, 'aria-label': "Invoices",
    }));
    const __VLS_2 = __VLS_1({
        globalFilter: (__VLS_unwrap(globalFilter, {})),
        selectedRowIds: (__VLS_unwrap(selectedRowIds, {})),
        expandedRowIds: (expandedRowIds.value),
        pagination: (__VLS_unwrap(pagination, {})),
        data: (__VLS_unwrap(invoices, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        loading: (saving.value),
        enableRowSelection: true,
        enableRowExpansion: true,
        stickyHeader: true,
        size: size,
        variant: variant,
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
        columns: (__VLS_unwrap(columns, {})), layoutSlots: (['bulkActions', 'footer']), containHorizontal: true, scrollLabel: "Invoice table", emptyTitle: "No matching invoices", emptyHeadingLevel: (2), searchLabel: "Search invoices",
    }));
    const __VLS_8 = __VLS_7({
        columns: (__VLS_unwrap(columns, {})),
        layoutSlots: (['bulkActions', 'footer']),
        containHorizontal: true,
        scrollLabel: "Invoice table",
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
            ...{ 'onUpdate:modelValue': {} }, ref: "searchField", type: "search", size: "sm", placeholder: "Customer or invoice", modelValue: (value), disabled: (disabled),
        }));
        const __VLS_15 = __VLS_14({
            ...{ 'onUpdate:modelValue': {} },
            ref: "searchField",
            type: "search",
            size: "sm",
            placeholder: "Customer or invoice",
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
        [globalFilter, selectedRowIds, expandedRowIds, pagination, invoices, columns, columns, saving,];
    }
    {
        const { bulkActions: __VLS_20 } = __VLS_nonNull(__VLS_9.slots);
        const [{ selectedCount, clearSelection }] = __VLS_vSlot(__VLS_nonNull(__VLS_20));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (selectedCount);
        let __VLS_21;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", loading: (saving.value), ...(saving.value || payableIds.value.length ? {} : { 'aria-disabled': 'true' }),
        }));
        const __VLS_23 = __VLS_22({
            ...{ 'onClick': {} },
            size: "sm",
            loading: (saving.value),
            ...(saving.value || payableIds.value.length ? {} : { 'aria-disabled': 'true' }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_22));
        let __VLS_26;
        const __VLS_27 = {
            /** @type {typeof __VLS_26.click} */
            onClick: (markPaid),
        };
        void __VLS_27;
        var __VLS_24;
        var __VLS_25;
        const { default: __VLS_28 } = __VLS_nonNull(__VLS_24.slots);
        // @ts-ignore
        [saving, saving, payableIds,];
        let __VLS_29;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "ghost",
        }));
        const __VLS_31 = __VLS_30({
            ...{ 'onClick': {} },
            size: "sm",
            tone: "neutral",
            variant: "ghost",
        }, ...__VLS_functionalComponentArgsRest(__VLS_30));
        let __VLS_34;
        const __VLS_35 = {
            /** @type {typeof __VLS_34.click} */
            onClick: (clearSelection),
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
    {
        const { due: __VLS_37 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_37));
        __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
            datetime: (value),
        });
        (dueDate.value.format(new Date(value)));
        // @ts-ignore
        [dueDate,];
    }
    {
        const { status: __VLS_38 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_38));
        let __VLS_39;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
            // @ts-ignore
            tone: (tone(value)), variant: "soft", size: "sm",
        }));
        const __VLS_41 = __VLS_40({
            tone: (tone(value)),
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_40));
        var __VLS_42;
        const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
        (value);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { amount: __VLS_45 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_45));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "invoice-amount" },
        });
        /** @type {__VLS_StyleScopedClasses['invoice-amount']} */ ;
        (currency.value.format(value));
        // @ts-ignore
        [currency,];
    }
    {
        const { detail: __VLS_46 } = __VLS_nonNull(__VLS_9.slots);
        const [{ row, rowId }] = __VLS_vSlot(__VLS_nonNull(__VLS_46));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "invoice-detail" },
        });
        /** @type {__VLS_StyleScopedClasses['invoice-detail']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (row.id);
        (row.customer);
        (dueDate.value.format(new Date(row.due)));
        (row.email);
        let __VLS_47;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
        }));
        const __VLS_49 = __VLS_48({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_48));
        let __VLS_52;
        const __VLS_53 = {
            /** @type {typeof __VLS_52.click} */
            onClick: (...[$event]) => {
                void $event;
                return (expandedRowIds.value = expandedRowIds.value.filter((id) => id !== rowId));
                // @ts-ignore
                [expandedRowIds, expandedRowIds, dueDate,];
            },
        };
        void __VLS_53;
        var __VLS_50;
        var __VLS_51;
        const { default: __VLS_54 } = __VLS_nonNull(__VLS_50.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { footer: __VLS_55 } = __VLS_nonNull(__VLS_9.slots);
        const [{ pagination: page, pageCount, rowCount, setPageIndex }] = __VLS_vSlot(__VLS_nonNull(__VLS_55));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            role: "status",
        });
        (rowCount);
        (rowCount === 1 ? 'invoice' : 'invoices');
        if (notice.value) {
            (notice.value);
        }
        if (rowCount === 0) {
            let __VLS_56;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline",
            }));
            const __VLS_58 = __VLS_57({
                ...{ 'onClick': {} },
                size: "sm",
                tone: "neutral",
                variant: "outline",
            }, ...__VLS_functionalComponentArgsRest(__VLS_57));
            let __VLS_61;
            const __VLS_62 = {
                /** @type {typeof __VLS_61.click} */
                onClick: (clearSearch),
            };
            void __VLS_62;
            var __VLS_59;
            var __VLS_60;
            const { default: __VLS_63 } = __VLS_nonNull(__VLS_59.slots);
            // @ts-ignore
            [notice, notice,];
        }
        else {
            let __VLS_64;
            /** @ts-ignore @type { | typeof GhostPagination} */
            GhostPagination;
            // @ts-ignore
            const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, size: "sm", modelValue: (page.pageIndex), pageCount: (pageCount), 'aria-label': "Invoice pages",
            }));
            const __VLS_66 = __VLS_65({
                ...{ 'onUpdate:modelValue': {} },
                size: "sm",
                modelValue: (page.pageIndex),
                pageCount: (pageCount),
                'aria-label': "Invoice pages",
            }, ...__VLS_functionalComponentArgsRest(__VLS_65));
            let __VLS_69;
            const __VLS_70 = {
                /** @type {typeof __VLS_69.'update:modelValue'} */
                'onUpdate:modelValue': (setPageIndex),
            };
            void __VLS_70;
            var __VLS_67;
            var __VLS_68;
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
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
