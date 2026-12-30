import { computed, ref } from 'vue';
import { GhostButton, GhostDataTable, GhostDataTablePreset, defineDataTableColumns, useGhostDataTableSubRows, } from '@ghostvue/themes';
const customers = [
    {
        id: 'lumen',
        name: 'Lumen Works',
        invoices: [
            {
                id: 'INV-3010',
                name: 'Lumen INV-3010',
                issued: '2026-11-24',
                amount: 1260,
            },
            {
                id: 'INV-2981',
                name: 'Lumen INV-2981',
                issued: '2026-10-21',
                amount: 980.5,
            },
            {
                id: 'INV-2954',
                name: 'Lumen INV-2954',
                issued: '2026-09-22',
                amount: 2140,
            },
        ],
    },
    {
        id: 'orbit',
        name: 'Orbit Analytics',
        invoices: [
            {
                id: 'INV-3011',
                name: 'Orbit INV-3011',
                issued: '2026-12-01',
                amount: 4200,
            },
            {
                id: 'INV-2966',
                name: 'Orbit INV-2966',
                issued: '2026-10-02',
                amount: 645.75,
            },
        ],
    },
    {
        id: 'fieldwork',
        name: 'Fieldwork Labs',
        invoices: [
            {
                id: 'INV-3006',
                name: 'Fieldwork INV-3006',
                issued: '2026-11-09',
                amount: 3725,
            },
            {
                id: 'INV-2970',
                name: 'Fieldwork INV-2970',
                issued: '2026-10-09',
                amount: 1560,
            },
        ],
    },
];
const customerOf = new Map(customers.flatMap((customer) => (customer.invoices ?? []).map((invoice) => [invoice.id, customer.id])));
/*
 * Both sums add up the matching invoices, open or not. So they follow the
 * search, stay the same when a customer closes, and count nothing twice.
 */
const customerSums = computed(() => {
    const sums = new Map();
    for (const { id, amount = 0 } of rows.leafRows.value) {
        const customer = customerOf.get(id) ?? id;
        sums.set(customer, (sums.get(customer) ?? 0) + amount);
    }
    return sums;
});
const total = computed(() => rows.leafRows.value.reduce((sum, { amount = 0 }) => sum + amount, 0));
const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});
// Issue dates are calendar days, so format them in UTC to avoid a shift.
const day = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
});
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('name', {
        header: 'Customer and invoice',
        footerCell: () => 'Total',
    }),
    helper.accessorKey('issued', { header: 'Issued' }),
    helper.accessorFn('amount', {
        header: 'Amount',
        accessorFn: (row) => row.amount ?? customerSums.value.get(row.id) ?? 0,
        // The sums depend on the search, so the search must not read them.
        enableColumnFilter: false,
        footerCell: () => currency.format(total.value),
    }),
];
const sorting = ref([]);
const columnFilters = ref([]);
const search = ref('');
// Sorts invoices within their customer and keeps the customer of a match.
const rows = useGhostDataTableSubRows({
    data: customers,
    columns,
    getRowId: (row) => row.id,
    getSubRows: (row) => row.invoices,
    sorting,
    columnFilters,
    globalFilter: search,
    defaultOpenRowIds: ['lumen'],
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(rows, {});
    __VLS_withDotValue(day, {});
    __VLS_withDotValue(currency, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['entry']} */ ;
    /** @type {__VLS_StyleScopedClasses['entry']} */ ;
    /** @type {__VLS_StyleScopedClasses['entry__toggle']} */ ;
    /** @type {__VLS_StyleScopedClasses['entry__toggle']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        sorting: (__VLS_unwrap(sorting, {})), columnFilters: (__VLS_unwrap(columnFilters, {})), globalFilter: (__VLS_unwrap(search, {})), data: (rows.value.data.value), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), enablePagination: (false), manualSorting: true, manualFiltering: true, size: "sm", variant: "card", 'aria-label': "Invoices by customer",
    }));
    const __VLS_2 = __VLS_1({
        sorting: (__VLS_unwrap(sorting, {})),
        columnFilters: (__VLS_unwrap(columnFilters, {})),
        globalFilter: (__VLS_unwrap(search, {})),
        data: (rows.value.data.value),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        enablePagination: (false),
        manualSorting: true,
        manualFiltering: true,
        size: "sm",
        variant: "card",
        'aria-label': "Invoices by customer",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
    GhostDataTablePreset;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ class: "customers" }, columns: (__VLS_unwrap(columns, {})), layoutSlots: (['toolbarEnd']), searchLabel: "Search customers and invoices", containHorizontal: true, scrollLabel: "Invoices by customer table", emptyTitle: "No customer or invoice matches", emptyHeadingLevel: (2),
    }));
    const __VLS_8 = __VLS_7({
        ...{ class: "customers" },
        columns: (__VLS_unwrap(columns, {})),
        layoutSlots: (['toolbarEnd']),
        searchLabel: "Search customers and invoices",
        containHorizontal: true,
        scrollLabel: "Invoices by customer table",
        emptyTitle: "No customer or invoice matches",
        emptyHeadingLevel: (2),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['customers']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    {
        const { toolbarEnd: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "actions" },
        });
        /** @type {__VLS_StyleScopedClasses['actions']} */ ;
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline",
        }));
        const __VLS_15 = __VLS_14({
            ...{ 'onClick': {} },
            size: "sm",
            tone: "neutral",
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        let __VLS_18;
        const __VLS_19 = {
            /** @type {typeof __VLS_18.click} */
            onClick: (rows.value.openAll),
        };
        void __VLS_19;
        var __VLS_16;
        var __VLS_17;
        const { default: __VLS_20 } = __VLS_nonNull(__VLS_16.slots);
        // @ts-ignore
        [sorting, columnFilters, search, rows, rows, columns, columns,];
        let __VLS_21;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline",
        }));
        const __VLS_23 = __VLS_22({
            ...{ 'onClick': {} },
            size: "sm",
            tone: "neutral",
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_22));
        let __VLS_26;
        const __VLS_27 = {
            /** @type {typeof __VLS_26.click} */
            onClick: (rows.value.closeAll),
        };
        void __VLS_27;
        var __VLS_24;
        var __VLS_25;
        const { default: __VLS_28 } = __VLS_nonNull(__VLS_24.slots);
        // @ts-ignore
        [rows,];
        // @ts-ignore
        [];
    }
    {
        const { name: __VLS_29 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value, row, rowId }] = __VLS_vSlot(__VLS_nonNull(__VLS_29));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "entry" },
            'data-depth': (rows.value.getRowInfo(rowId).depth),
        });
        /** @type {__VLS_StyleScopedClasses['entry']} */ ;
        if (rows.value.getRowInfo(rowId).hasSubRows) {
            let __VLS_30;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
                // @ts-ignore
                ...(rows.value.getToggleProps(rowId)), 'aria-label': (`Invoices of ${row.name}`), ...{ class: "entry__toggle" }, iconOnly: true, size: "sm", tone: "neutral", variant: "ghost",
            }));
            const __VLS_32 = __VLS_31({
                ...(rows.value.getToggleProps(rowId)),
                'aria-label': (`Invoices of ${row.name}`),
                ...{ class: "entry__toggle" },
                iconOnly: true,
                size: "sm",
                tone: "neutral",
                variant: "ghost",
            }, ...__VLS_functionalComponentArgsRest(__VLS_31));
            /** @type {__VLS_StyleScopedClasses['entry__toggle']} */ ;
            var __VLS_33;
            const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                'data-part': "icon",
                'aria-hidden': "true",
                viewBox: "0 0 16 16",
                width: "16",
                height: "16",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M6 3.5 10.5 8 6 12.5",
                fill: "none",
                stroke: "currentColor",
                'stroke-width': "1.5",
            });
            // @ts-ignore
            [rows, rows, rows,];
        }
        (value);
        // @ts-ignore
        [];
    }
    {
        const { issued: __VLS_36 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_36));
        if (value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
                datetime: (value),
            });
            (day.value.format(new Date(value)));
        }
        // @ts-ignore
        [day,];
    }
    {
        const { amount: __VLS_37 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value, row }] = __VLS_vSlot(__VLS_nonNull(__VLS_37));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: ({ sum: row.invoices }) },
        });
        /** @type {__VLS_StyleScopedClasses['sum']} */ ;
        (currency.value.format(value));
        // @ts-ignore
        [currency,];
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
