import { onMounted, ref, shallowRef, useTemplateRef } from 'vue';
import { GhostBadge, GhostButton, GhostDataTable, GhostDataTablePreset, GhostInlineAlert, GhostKbd, GhostPagination, GhostSegmentedControl, GhostSegmentedControlItem, defineDataTableColumns, useGhostDataTableServerRequest, } from '@ghostvue/themes';
const { defineProps, withDefaults, } = {};
const props = withDefaults(defineProps(), { latency: 300 });
const STATUS_LABELS = {
    unpaid: 'Unpaid',
    disputed: 'Disputed',
    sent: 'Sent',
};
const helper = defineDataTableColumns();
// The server owns order and paging; this example focuses on selection.
const columns = [
    helper.accessorKey('id', { header: 'Invoice', enableSorting: false }),
    helper.accessorKey('customer', { header: 'Customer', enableSorting: false }),
    helper.accessorKey('status', { header: 'Status', enableSorting: false }),
    helper.accessorKey('amount', { header: 'Amount', enableSorting: false }),
];
/* ---------------------------------------------------------------------------
 * Demo server. A real app calls its API instead. The page never downloads
 * the matching ids: the bulk action sends the filter plus the exclusions,
 * and the server resolves them.
 * ------------------------------------------------------------------------- */
const customers = [
    'Northstar Studio',
    'Fieldwork Labs',
    'Canopy Digital',
    'Harbor & Co.',
    'Summit Supply',
    'Lumen Works',
];
const serverRows = Array.from({ length: 2440 }, (_, index) => ({
    id: `INV-${String(index + 1).padStart(4, '0')}`,
    customer: customers[index % customers.length] ?? 'Northstar Studio',
    // 2,300 unpaid invoices, then 140 disputed ones.
    status: index < 2300 ? 'unpaid' : 'disputed',
    amount: 120 + ((index * 7919) % 4800),
}));
function statusFilter(columnFilters) {
    return columnFilters.find((filter) => filter.id === 'status')?.value;
}
function matching(status) {
    return serverRows.filter((row) => row.status === status);
}
function wait(value) {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve(value());
        }, props.latency);
    });
}
function fetchPage(query) {
    return wait(() => {
        const rows = matching(statusFilter(query.columnFilters));
        const { pageIndex, pageSize } = query.pagination;
        const start = (pageIndex - 1) * pageSize;
        return { rows: rows.slice(start, start + pageSize), total: rows.length };
    });
}
/** Resolves the selection on the server, authorizes it, and runs it. */
function postMarkSent(json) {
    return wait(() => {
        const body = JSON.parse(json);
        let targets;
        if ('ids' in body) {
            const ids = new Set(body.ids);
            targets = serverRows.filter((row) => ids.has(row.id));
        }
        else {
            const excluded = new Set(body.excludeIds);
            targets = matching(statusFilter(body.filter.columnFilters)).filter((row) => !excluded.has(row.id));
        }
        const disputed = targets.filter((row) => row.status === 'disputed').length;
        if (disputed > 0) {
            return {
                ok: false,
                reason: `${count.format(disputed)} of the selected invoices are disputed. Resolve the disputes before marking them sent.`,
            };
        }
        for (const row of targets)
            row.status = 'sent';
        return { ok: true, count: targets.length };
    });
}
/* ---------------------------------------------------------------------------
 * Table state and the server loop.
 * ------------------------------------------------------------------------- */
const table = useTemplateRef('invoiceTable');
const request = useGhostDataTableServerRequest();
const data = shallowRef([]);
const rowCount = ref(0);
const loading = ref(true);
const status = ref('unpaid');
/** The status that the rows and the total on screen were loaded for. */
const loadedStatus = ref('unpaid');
const selection = ref({ mode: 'ids', ids: [] });
const saving = ref(false);
const notice = ref('');
const actionError = ref('');
const lastRequest = ref('');
const count = new Intl.NumberFormat('en-US');
const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});
async function onStateChange({ requestId, query, }) {
    request.begin(requestId);
    loading.value = true;
    const page = await fetchPage(query);
    if (!request.isLatest(requestId))
        return;
    data.value = page.rows;
    // Set with the rows: the table offers "select all matching" once both answer
    // the committed filter.
    rowCount.value = page.total;
    loadedStatus.value =
        statusFilter(query.columnFilters) === 'disputed' ? 'disputed' : 'unpaid';
    loading.value = false;
}
onMounted(() => {
    // The first page loads through the same stateChange path as every other.
    table.value?.retry();
});
function changeStatus(next) {
    if (next !== 'unpaid' && next !== 'disputed')
        return;
    status.value = next;
    notice.value = '';
    actionError.value = '';
    // Committed through the table, so a query selection clears and announces.
    table.value?.setColumnFilter('status', next);
}
function countLabel(selected, kind) {
    if (kind === 'atLeast')
        return `At least ${count.format(selected)} selected`;
    if (kind === 'estimate')
        return `About ${count.format(selected)} selected`;
    return `${count.format(selected)} selected`;
}
/** Drops what was sent and keeps anything the operator selected since. */
function clearSent(sent) {
    const now = selection.value;
    if (sent.mode === 'ids' && now.mode === 'ids') {
        const done = new Set(sent.ids);
        const ids = now.ids.filter((id) => !done.has(id));
        if (ids.length > 0) {
            selection.value = { mode: 'ids', ids };
            return;
        }
    }
    else if (JSON.stringify(now) !== JSON.stringify(sent)) {
        return;
    }
    table.value?.resetRowSelection();
}
async function markSent(current) {
    // While a page loads, the rows and total on screen can be out of date.
    if (saving.value || loading.value)
        return;
    saving.value = true;
    notice.value = '';
    actionError.value = '';
    // Branch on the mode: a query selection is a description, never a list.
    const body = current.mode === 'ids'
        ? { ids: current.ids.map(String) }
        : {
            filter: current.query,
            excludeIds: current.excludedIds,
            expectedCount: current.matchCount,
            expectedCountExact: current.matchCountExact,
        };
    const json = JSON.stringify(body);
    lastRequest.value = json;
    const result = await postMarkSent(json);
    saving.value = false;
    if (!result.ok) {
        // Keep the selection so the operator can exclude rows or narrow the filter.
        actionError.value = result.reason;
        return;
    }
    notice.value = `${count.format(result.count)} ${result.count === 1 ? 'invoice' : 'invoices'} marked sent`;
    clearSent(current);
    table.value?.retry();
}
const __VLS_defaults = { latency: 300 };
void __VLS_defaults;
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
    __VLS_withDotValue(actionError, {});
    __VLS_withDotValue(loading, {});
    __VLS_withDotValue(saving, {});
    __VLS_withDotValue(count, {});
    __VLS_withDotValue(STATUS_LABELS, {});
    __VLS_withDotValue(currency, {});
    __VLS_withDotValue(notice, {});
    __VLS_withDotValue(lastRequest, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['bulk-invoices']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "bulk-invoices" },
    });
    /** @type {__VLS_StyleScopedClasses['bulk-invoices']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(status, {})), size: "sm", 'aria-label': "Invoice status",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(status, {})),
        size: "sm",
        'aria-label': "Invoice status",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (changeStatus),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        value: "unpaid",
    }));
    const __VLS_10 = __VLS_9({
        value: "unpaid",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [status,];
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        value: "disputed",
    }));
    const __VLS_16 = __VLS_15({
        value: "disputed",
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "bulk-invoices__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['bulk-invoices__hint']} */ ;
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        keys: "shift",
    }));
    const __VLS_22 = __VLS_21({
        keys: "shift",
    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
    if (actionError.value) {
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
        GhostInlineAlert;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            tone: "danger", variant: "outline", dataTestid: "bulk-action-error",
        }));
        const __VLS_27 = __VLS_26({
            tone: "danger",
            variant: "outline",
            dataTestid: "bulk-action-error",
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        {
            const { title: __VLS_31 } = __VLS_nonNull(__VLS_28.slots);
            // @ts-ignore
            [actionError,];
        }
        {
            const { message: __VLS_32 } = __VLS_nonNull(__VLS_28.slots);
            (actionError.value);
            // @ts-ignore
            [actionError,];
        }
        // @ts-ignore
        [];
    }
    let __VLS_33;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        // @ts-ignore
        ...{ 'onStateChange': {} }, ref: "invoiceTable", selection: (__VLS_unwrap(selection, {})), data: (__VLS_unwrap(data, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), rowCount: (__VLS_unwrap(rowCount, {})), defaultPagination: ({ pageIndex: 1, pageSize: 10 }), defaultColumnFilters: ([{ id: 'status', value: 'unpaid' }]), loading: (loading.value || saving.value), manualPagination: true, manualFiltering: true, manualSorting: true, enableRowSelection: true, enableQuerySelection: true, size: "sm", variant: "card", 'aria-label': "Invoices to send",
    }));
    const __VLS_35 = __VLS_34({
        ...{ 'onStateChange': {} },
        ref: "invoiceTable",
        selection: (__VLS_unwrap(selection, {})),
        data: (__VLS_unwrap(data, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        rowCount: (__VLS_unwrap(rowCount, {})),
        defaultPagination: ({ pageIndex: 1, pageSize: 10 }),
        defaultColumnFilters: ([{ id: 'status', value: 'unpaid' }]),
        loading: (loading.value || saving.value),
        manualPagination: true,
        manualFiltering: true,
        manualSorting: true,
        enableRowSelection: true,
        enableQuerySelection: true,
        size: "sm",
        variant: "card",
        'aria-label': "Invoices to send",
    }, ...__VLS_functionalComponentArgsRest(__VLS_34));
    let __VLS_38;
    const __VLS_39 = {
        /** @type {typeof __VLS_38.stateChange} */
        onStateChange: (onStateChange),
    };
    void __VLS_39;
    var __VLS_36;
    var __VLS_37;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_36.slots);
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
    GhostDataTablePreset;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        columns: (__VLS_unwrap(columns, {})), layoutSlots: (['bulkActions', 'footer']), showGlobalFilter: (false), enableRangeSelection: true, containHorizontal: true, scrollLabel: "Invoices to send table", emptyTitle: "No invoices", emptyHeadingLevel: (2), selectAllLabel: "Select all invoices on this page", rowSelectionLabel: ((rowId) => `Select invoice ${String(rowId)}`),
    }));
    const __VLS_43 = __VLS_42({
        columns: (__VLS_unwrap(columns, {})),
        layoutSlots: (['bulkActions', 'footer']),
        showGlobalFilter: (false),
        enableRangeSelection: true,
        containHorizontal: true,
        scrollLabel: "Invoices to send table",
        emptyTitle: "No invoices",
        emptyHeadingLevel: (2),
        selectAllLabel: "Select all invoices on this page",
        rowSelectionLabel: ((rowId) => `Select invoice ${String(rowId)}`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_42));
    var __VLS_44;
    const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
    {
        const { bulkActions: __VLS_47 } = __VLS_nonNull(__VLS_44.slots);
        const [{ selection: current, selectedCount, selectedCountKind, canSelectAllMatching, selectAllMatching, clearSelection, }] = __VLS_vSlot(__VLS_nonNull(__VLS_47));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-testid': "selected-count",
        });
        (countLabel(selectedCount, selectedCountKind));
        let __VLS_48;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", loading: (saving.value || loading.value),
        }));
        const __VLS_50 = __VLS_49({
            ...{ 'onClick': {} },
            size: "sm",
            loading: (saving.value || loading.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_49));
        let __VLS_53;
        const __VLS_54 = {
            /** @type {typeof __VLS_53.click} */
            onClick: (...[$event]) => {
                void $event;
                return (markSent(current));
                // @ts-ignore
                [selection, data, columns, columns, rowCount, loading, loading, saving, saving,];
            },
        };
        void __VLS_54;
        var __VLS_51;
        var __VLS_52;
        const { default: __VLS_55 } = __VLS_nonNull(__VLS_51.slots);
        // @ts-ignore
        [];
        let __VLS_56;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline", loading: (loading.value), dataTestid: "selection-scope",
        }));
        const __VLS_58 = __VLS_57({
            ...{ 'onClick': {} },
            size: "sm",
            tone: "neutral",
            variant: "outline",
            loading: (loading.value),
            dataTestid: "selection-scope",
        }, ...__VLS_functionalComponentArgsRest(__VLS_57));
        let __VLS_61;
        const __VLS_62 = {
            /** @type {typeof __VLS_61.click} */
            onClick: (...[$event]) => {
                void $event;
                return (current.mode === 'ids' && canSelectAllMatching
                    ? selectAllMatching()
                    : clearSelection());
                // @ts-ignore
                [loading,];
            },
        };
        void __VLS_62;
        var __VLS_59;
        var __VLS_60;
        const { default: __VLS_63 } = __VLS_nonNull(__VLS_59.slots);
        (current.mode === 'ids' && canSelectAllMatching
            ? `Select all ${count.value.format(__VLS_unwrap(rowCount, {}))} ${__VLS_unwrap(loadedStatus, {})} invoices`
            : 'Clear selection');
        // @ts-ignore
        [rowCount, count, loadedStatus,];
        // @ts-ignore
        [];
    }
    {
        const { status: __VLS_64 } = __VLS_nonNull(__VLS_44.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_64));
        let __VLS_65;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
            // @ts-ignore
            tone: (value === 'disputed' ? 'danger' : 'neutral'), variant: "soft", size: "sm",
        }));
        const __VLS_67 = __VLS_66({
            tone: (value === 'disputed' ? 'danger' : 'neutral'),
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_66));
        var __VLS_68;
        const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
        (STATUS_LABELS.value[value]);
        // @ts-ignore
        [STATUS_LABELS,];
        // @ts-ignore
        [];
    }
    {
        const { amount: __VLS_71 } = __VLS_nonNull(__VLS_44.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_71));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "invoice-amount" },
        });
        /** @type {__VLS_StyleScopedClasses['invoice-amount']} */ ;
        (currency.value.format(value));
        // @ts-ignore
        [currency,];
    }
    {
        const { footer: __VLS_72 } = __VLS_nonNull(__VLS_44.slots);
        const [{ pagination: page, pageCount, rowCount: total, setPageIndex, }] = __VLS_vSlot(__VLS_nonNull(__VLS_72));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            role: "status",
            'data-testid': "bulk-status",
        });
        (count.value.format(total));
        (__VLS_unwrap(loadedStatus, {}));
        (total === 1 ? 'invoice' : 'invoices');
        if (notice.value) {
            (notice.value);
        }
        let __VLS_73;
        /** @ts-ignore @type { | typeof GhostPagination} */
        GhostPagination;
        // @ts-ignore
        const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, size: "sm", modelValue: (page.pageIndex), pageCount: (pageCount), 'aria-label': "Invoices to send pages",
        }));
        const __VLS_75 = __VLS_74({
            ...{ 'onUpdate:modelValue': {} },
            size: "sm",
            modelValue: (page.pageIndex),
            pageCount: (pageCount),
            'aria-label': "Invoices to send pages",
        }, ...__VLS_functionalComponentArgsRest(__VLS_74));
        let __VLS_78;
        const __VLS_79 = {
            /** @type {typeof __VLS_78.'update:modelValue'} */
            'onUpdate:modelValue': (setPageIndex),
        };
        void __VLS_79;
        var __VLS_76;
        var __VLS_77;
        // @ts-ignore
        [count, loadedStatus, notice, notice,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    if (lastRequest.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.details, __VLS_intrinsics.details)({
            ...{ class: "bulk-invoices__request" },
        });
        /** @type {__VLS_StyleScopedClasses['bulk-invoices__request']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.summary, __VLS_intrinsics.summary)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.pre, __VLS_intrinsics.pre)({
            'data-testid': "last-request",
        });
        (lastRequest.value);
    }
    // @ts-ignore
    [lastRequest, lastRequest,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
export default {};
