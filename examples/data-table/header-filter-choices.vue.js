import { computed, ref, useTemplateRef } from 'vue';
import { getDataTableFilterChoices, isActiveDataTableFilter, } from '@ghostvue/core/table';
import { GhostButton, GhostCheckbox, GhostCheckboxGroup, GhostDataTable, GhostDataTablePreset, GhostPopover, GhostPopoverContent, GhostPopoverTrigger, defineDataTableColumns, } from '@ghostvue/themes';
const invoices = [
    {
        id: 'INV-3012',
        customer: 'Juniper Health',
        region: 'West',
        status: 'Open',
    },
    {
        id: 'INV-3011',
        customer: 'Orbit Analytics',
        region: 'East',
        status: 'Paid',
    },
    { id: 'INV-3010', customer: 'Lumen Works', region: 'North', status: 'Paid' },
    { id: 'INV-3009', customer: 'Summit Supply', region: 'North', status: null },
    { id: 'INV-3008', customer: 'Harbor & Co.', region: 'East', status: 'Paid' },
    {
        id: 'INV-3007',
        customer: 'Canopy Digital',
        region: 'West',
        status: 'Overdue',
    },
    {
        id: 'INV-3006',
        customer: 'Fieldwork Labs',
        region: 'North',
        status: 'Paid',
    },
    {
        id: 'INV-3005',
        customer: 'Northstar Studio',
        region: 'East',
        status: 'Open',
    },
];
/** The checkbox value of the rows without a status. */
const none = 'none';
/** The picked values, or nothing while the filter is off. */
function pickedValues(value) {
    return Array.isArray(value) ? value.map(String) : [];
}
/*
 * Compares whole values. The table's own filter finds text inside a value, so
 * "Paid" would also match "Unpaid".
 */
function isPicked(value, filterValue) {
    return pickedValues(filterValue).includes(value ?? none);
}
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Invoice' }),
    helper.accessorKey('customer', { header: 'Customer' }),
    helper.accessorKey('region', {
        header: 'Region',
        filterFn: (row, _columnId, value) => isPicked(row.region, value),
    }),
    helper.accessorKey('status', {
        header: 'Status',
        filterFn: (row, _columnId, value) => isPicked(row.status, value),
    }),
];
const columnFilters = ref([]);
const table = useTemplateRef('invoiceTable');
function picked(columnId) {
    return pickedValues(columnFilters.value.find((filter) => filter.id === columnId)?.value);
}
function pick(columnId, values) {
    // `undefined` removes the filter, so every row comes back.
    table.value?.setColumnFilter(columnId, values.length > 0 ? values : undefined);
}
/** The choices of one column, counted over what the other filters leave. */
function countChoices(columnId) {
    const { values, missing } = getDataTableFilterChoices(invoices, columns, columnId, { columnFilters: columnFilters.value, globalFilter: null });
    const choices = values.map(({ value, count }) => ({
        value: String(value),
        label: String(value),
        count,
    }));
    if (missing > 0) {
        choices.push({ value: none, label: 'No status', count: missing });
    }
    // A picked value stays, also when the other filters leave no row with it.
    // Otherwise nobody could turn it off again.
    for (const value of picked(columnId)) {
        if (choices.some((choice) => choice.value === value))
            continue;
        const label = value === none ? 'No status' : value;
        choices.push({ value, label, count: 0 });
    }
    return choices;
}
// Each one runs only while its popover is open and reads it.
const choices = {
    region: computed(() => countChoices('region')),
    status: computed(() => countChoices('status')),
};
const rows = (count) => `${String(count)} ${count === 1 ? 'row' : 'rows'}`;
function filterName(columnId, label) {
    const values = picked(columnId).map((value) => value === none ? 'no status' : value);
    return [`Filter ${label}`, ...values].join(', ');
}
const hasFilters = computed(() => columnFilters.value.some((filter) => isActiveDataTableFilter(filter.value)));
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(choices, {});
    __VLS_withDotValue(hasFilters, {});
    __VLS_withDotValue(invoices, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "invoiceTable", columnFilters: (__VLS_unwrap(columnFilters, {})), data: (invoices.value), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), size: "sm", variant: "card", 'aria-label': "Invoices with counted filters",
    }));
    const __VLS_2 = __VLS_1({
        ref: "invoiceTable",
        columnFilters: (__VLS_unwrap(columnFilters, {})),
        data: (invoices.value),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        size: "sm",
        variant: "card",
        'aria-label': "Invoices with counted filters",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
    GhostDataTablePreset;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        columns: (__VLS_unwrap(columns, {})), headerControls: (['region', 'status']), layoutSlots: (['footer']), showGlobalFilter: (false), containHorizontal: true, scrollLabel: "Counted invoices", emptyTitle: "No invoices match both filters", emptyHeadingLevel: (2),
    }));
    const __VLS_8 = __VLS_7({
        columns: (__VLS_unwrap(columns, {})),
        headerControls: (['region', 'status']),
        layoutSlots: (['footer']),
        showGlobalFilter: (false),
        containHorizontal: true,
        scrollLabel: "Counted invoices",
        emptyTitle: "No invoices match both filters",
        emptyHeadingLevel: (2),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    {
        const { headerControl: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
        const [{ columnId, label, disabled }] = __VLS_vSlot(__VLS_nonNull(__VLS_12));
        if (columnId === 'region' || columnId === 'status') {
            let __VLS_13;
            /** @ts-ignore @type { | typeof GhostPopover | typeof GhostPopover} */
            GhostPopover;
            // @ts-ignore
            const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            }));
            const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
            var __VLS_16;
            const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
            let __VLS_19;
            /** @ts-ignore @type { | typeof GhostPopoverTrigger | typeof GhostPopoverTrigger} */
            GhostPopoverTrigger;
            // @ts-ignore
            const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
                // @ts-ignore
                as: (__VLS_unwrap(GhostButton, {})), 'aria-label': (filterName(columnId, label)), disabled: (disabled), tone: (picked(columnId).length > 0 ? 'accent' : 'neutral'), variant: (picked(columnId).length > 0 ? 'soft' : 'ghost'), iconOnly: true, size: "sm",
            }));
            const __VLS_21 = __VLS_20({
                as: (__VLS_unwrap(GhostButton, {})),
                'aria-label': (filterName(columnId, label)),
                disabled: (disabled),
                tone: (picked(columnId).length > 0 ? 'accent' : 'neutral'),
                variant: (picked(columnId).length > 0 ? 'soft' : 'ghost'),
                iconOnly: true,
                size: "sm",
            }, ...__VLS_functionalComponentArgsRest(__VLS_20));
            var __VLS_22;
            const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                'data-part': "icon",
                'aria-hidden': "true",
                viewBox: "0 0 16 16",
                width: "16",
                height: "16",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M2.5 4h11M4.5 8h7M6.5 12h3",
                fill: "none",
                stroke: "currentColor",
                'stroke-width': "1.5",
            });
            // @ts-ignore
            [columnFilters, invoices, columns, columns, GhostButton,];
            let __VLS_25;
            /** @ts-ignore @type { | typeof GhostPopoverContent | typeof GhostPopoverContent} */
            GhostPopoverContent;
            // @ts-ignore
            const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
                // @ts-ignore
                'aria-label': (`Filter ${label}`), offset: (8), placement: "bottom-end", portal: true,
            }));
            const __VLS_27 = __VLS_26({
                'aria-label': (`Filter ${label}`),
                offset: (8),
                placement: "bottom-end",
                portal: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_26));
            var __VLS_28;
            const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "choices" },
            });
            /** @type {__VLS_StyleScopedClasses['choices']} */ ;
            let __VLS_31;
            /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
            GhostCheckboxGroup;
            // @ts-ignore
            const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, modelValue: (picked(columnId)),
            }));
            const __VLS_33 = __VLS_32({
                ...{ 'onUpdate:modelValue': {} },
                modelValue: (picked(columnId)),
            }, ...__VLS_functionalComponentArgsRest(__VLS_32));
            let __VLS_36;
            const __VLS_37 = {
                /** @type {typeof __VLS_36.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    if (!(columnId === 'region' || columnId === 'status'))
                        throw 0;
                    return (pick(columnId, $event));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_37;
            var __VLS_34;
            var __VLS_35;
            const { default: __VLS_38 } = __VLS_nonNull(__VLS_34.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
            (label);
            const __VLS_39 = __VLS_tryAsConstant((choices.value[columnId].value));
            for (const [choice] of __VLS_vFor(__VLS_nonNull(__VLS_39))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                    key: (choice.value),
                    ...{ class: "choice" },
                });
                /** @type {__VLS_StyleScopedClasses['choice']} */ ;
                let __VLS_40;
                /** @ts-ignore @type { | typeof GhostCheckbox} */
                GhostCheckbox;
                // @ts-ignore
                const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
                    // @ts-ignore
                    value: (choice.value), 'aria-label': (`${choice.label}, ${__VLS_unwrap(rows, {})(choice.count)}`),
                }));
                const __VLS_42 = __VLS_41({
                    value: (choice.value),
                    'aria-label': (`${choice.label}, ${__VLS_unwrap(rows, {})(choice.count)}`),
                }, ...__VLS_functionalComponentArgsRest(__VLS_41));
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (choice.label);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "choice__count" },
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['choice__count']} */ ;
                (choice.count);
                // @ts-ignore
                [choices, rows,];
            }
            // @ts-ignore
            [];
            let __VLS_45;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
                // @ts-ignore
                ...{ 'onClick': {} }, ...{ class: "choices__clear" }, size: "sm", tone: "neutral", variant: "ghost", 'aria-disabled': (picked(columnId).length === 0 ? 'true' : undefined),
            }));
            const __VLS_47 = __VLS_46({
                ...{ 'onClick': {} },
                ...{ class: "choices__clear" },
                size: "sm",
                tone: "neutral",
                variant: "ghost",
                'aria-disabled': (picked(columnId).length === 0 ? 'true' : undefined),
            }, ...__VLS_functionalComponentArgsRest(__VLS_46));
            let __VLS_50;
            const __VLS_51 = {
                /** @type {typeof __VLS_50.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(columnId === 'region' || columnId === 'status'))
                        throw 0;
                    return (pick(columnId, []));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_51;
            /** @type {__VLS_StyleScopedClasses['choices__clear']} */ ;
            var __VLS_48;
            var __VLS_49;
            const { default: __VLS_52 } = __VLS_nonNull(__VLS_48.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    {
        const { status: __VLS_53 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_53));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: ({ 'no-status': value === null }) },
        });
        /** @type {__VLS_StyleScopedClasses['no-status']} */ ;
        (value ?? 'No status');
        // @ts-ignore
        [];
    }
    {
        const { footer: __VLS_54 } = __VLS_nonNull(__VLS_9.slots);
        const [{ rowCount }] = __VLS_vSlot(__VLS_nonNull(__VLS_54));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            role: "status",
        });
        (rowCount);
        (rowCount === 1 ? 'invoice' : 'invoices');
        (hasFilters.value ? ` of ${invoices.value.length}` : '');
        // @ts-ignore
        [invoices, hasFilters,];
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
