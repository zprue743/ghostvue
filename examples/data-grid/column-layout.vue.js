import '@ghostvue/themes/recipes/data-grid.css';
import { ref } from 'vue';
import { GhostDataGrid, } from '@ghostvue/vue';
const LIMIT = 5000;
const usd = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
});
const expenses = ref([
    { id: 'venue', item: 'Venue deposit', vendor: 'Harbor Hall', amount: 4200 },
    { id: 'catering', item: 'Catering', vendor: 'Green Table', amount: 1850 },
    { id: 'badges', item: 'Name badges', vendor: 'Print House', amount: 96 },
]);
// `align` puts the header, the values and the editor on the same edge, and
// the column's width comes from the CSS below. Both follow the column ID, so
// neither depends on the column order.
const columns = [
    {
        id: 'item',
        header: 'Item',
        accessorKey: 'item',
        rowHeader: true,
        footerCell: () => 'Total',
    },
    { id: 'vendor', header: 'Vendor', accessorKey: 'vendor' },
    {
        id: 'amount',
        header: 'Amount',
        accessorKey: 'amount',
        align: 'end',
        editable: true,
        editorInputMode: 'numeric',
        cell: ({ row }) => usd.format(row.amount),
        // Runs again once an edit is accepted, because `data` is new then.
        footerCell: ({ rows }) => usd.format(rows.reduce((total, { row }) => total + row.amount, 0)),
    },
];
const cellErrors = ref([
    {
        rowId: 'venue',
        columnId: 'amount',
        message: `Venue deposit not saved: amounts over ${usd.format(LIMIT)} need approval from finance.`,
        draftText: '7500',
    },
]);
function onEditRequest(request) {
    const expense = expenses.value.find(({ id }) => id === request.rowId);
    if (!expense)
        return;
    const { rowId, columnId, draftText } = request;
    const amount = Number(draftText.trim());
    const problem = !Number.isInteger(amount) || amount < 1
        ? 'enter a whole number of dollars.'
        : amount > LIMIT
            ? `amounts over ${usd.format(LIMIT)} need approval from finance.`
            : null;
    cellErrors.value = cellErrors.value.filter((error) => error.rowId !== rowId || error.columnId !== columnId);
    if (problem) {
        const message = `${expense.item} not saved: ${problem}`;
        cellErrors.value = [
            ...cellErrors.value,
            { rowId, columnId, message, draftText },
        ];
        return;
    }
    expenses.value = expenses.value.map((candidate) => candidate.id === expense.id ? { ...candidate, amount } : candidate);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['budget']} */ ;
    /** @type {__VLS_StyleScopedClasses['budget']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "budget ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['budget']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataGrid | typeof GhostDataGrid} */
    GhostDataGrid;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, 'aria-label': "Event budget", data: (__VLS_unwrap(expenses, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((expense) => expense.id), cellErrors: (__VLS_unwrap(cellErrors, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onEditRequest': {} },
        'aria-label': "Event budget",
        data: (__VLS_unwrap(expenses, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((expense) => expense.id),
        cellErrors: (__VLS_unwrap(cellErrors, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { empty: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [expenses, columns, cellErrors,];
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
