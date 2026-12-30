import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, } from 'vue';
import { GhostButton, GhostDataTable, GhostEmptyState, GhostInlineAlert, GhostPagination, GhostTable, GhostTableBody, GhostTableCell, GhostTableHead, GhostTableHeaderCell, GhostTableRow, useGhostDataTableServerRequest, } from '@ghostvue/vue';
const { defineProps, } = {};
const props = defineProps();
const PAGE_SIZE = 5;
const STATUSES = ['paid', 'open', 'past-due'];
// URL values stay lowercase and hyphenated; people read the shared status words.
const STATUS_LABELS = {
    paid: 'Paid',
    open: 'Open',
    'past-due': 'Past due',
};
const SORTABLE_COLUMNS = new Set(['id', 'customer', 'amount']);
// The only URL keys this table owns; any other parameter is left untouched.
const URL_KEYS = ['sort', 'status', 'page'];
const columns = [
    { id: 'id', header: 'Invoice', accessorKey: 'id', enableSorting: true },
    {
        id: 'customer',
        header: 'Customer',
        accessorKey: 'customer',
        enableSorting: true,
    },
    {
        id: 'status',
        header: 'Status',
        accessorKey: 'status',
        cell: ({ row }) => STATUS_LABELS[row.status],
    },
    {
        id: 'amount',
        header: 'Amount',
        accessorKey: 'amount',
        enableSorting: true,
        cell: ({ row }) => `${row.amount.toFixed(2)} USD`,
    },
];
function isInvoiceStatus(value) {
    return STATUSES.some((status) => status === value);
}
/* ---------------------------------------------------------------------------
 * Demo server. A real app replaces this with its API call. It answers after
 * SERVER_LATENCY_MS so Back can land while a request is still pending.
 * ------------------------------------------------------------------------- */
const SERVER_LATENCY_MS = 600;
const customers = [
    'Fieldwork Labs',
    'Northstar Studio',
    'Summit Supply',
    'Canopy Digital',
    'Harbor & Co.',
];
const invoices = Array.from({ length: 47 }, (_, index) => ({
    id: `INV-${String(1001 + index)}`,
    customer: customers[index % customers.length] ?? 'Fieldwork Labs',
    status: STATUSES[index % STATUSES.length] ?? 'open',
    amount: 120 + ((index * 7919) % 4800),
}));
function compareInvoices(left, right, id) {
    if (id === 'amount')
        return left.amount - right.amount;
    if (id === 'customer')
        return left.customer.localeCompare(right.customer);
    return left.id.localeCompare(right.id);
}
function answerQuery(query) {
    const status = query.columnFilters.find((filter) => filter.id === 'status');
    let rows = isInvoiceStatus(status?.value)
        ? invoices.filter((invoice) => invoice.status === status.value)
        : [...invoices];
    const sort = query.sorting[0];
    if (sort) {
        rows.sort((left, right) => {
            const order = compareInvoices(left, right, sort.id);
            // Ties fall back to the invoice number so pages never overlap.
            const stable = order === 0 ? left.id.localeCompare(right.id) : order;
            return sort.desc ? -stable : stable;
        });
    }
    const total = rows.length;
    const { pageIndex, pageSize } = query.pagination;
    rows = rows.slice((pageIndex - 1) * pageSize, pageIndex * pageSize);
    return { rows, total };
}
const failNextRequest = ref(false);
function demoFetchInvoices(query) {
    const fail = failNextRequest.value;
    failNextRequest.value = false;
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (fail)
                reject(new Error('The invoice service is unavailable (503).'));
            else
                resolve(answerQuery(query));
        }, SERVER_LATENCY_MS);
    });
}
/* ---------------------------------------------------------------------------
 * URL <-> table query.
 * ------------------------------------------------------------------------- */
function createBrowserUrl() {
    return {
        read: () => new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search),
        push: (params) => {
            const search = params.toString();
            const { pathname, hash } = window.location;
            // Keep the host router's entry state (VitePress, an app router) so it
            // treats the new entry like the page it came from.
            window.history.pushState(window.history.state, '', `${pathname}${search ? `?${search}` : ''}${hash}`);
        },
        listen: (onChange) => {
            window.addEventListener('popstate', onChange);
            return () => {
                window.removeEventListener('popstate', onChange);
            };
        },
    };
}
/** Unknown or malformed values fall back to the defaults, never throw. */
function parseUrl(params) {
    const sort = params.get('sort') ?? '';
    const desc = sort.startsWith('-');
    const sortId = desc ? sort.slice(1) : sort;
    const status = params.get('status');
    const page = Number(params.get('page') ?? '1');
    return {
        sorting: SORTABLE_COLUMNS.has(sortId) ? [{ id: sortId, desc }] : [],
        columnFilters: isInvoiceStatus(status)
            ? [{ id: 'status', value: status }]
            : [],
        pageIndex: Number.isSafeInteger(page) && page > 1 ? page : 1,
    };
}
function serializeQuery(current, query) {
    const params = new URLSearchParams(current);
    for (const key of URL_KEYS)
        params.delete(key);
    const sort = query.sorting[0];
    if (sort)
        params.set('sort', `${sort.desc ? '-' : ''}${sort.id}`);
    const status = query.columnFilters.find((filter) => filter.id === 'status');
    if (isInvoiceStatus(status?.value))
        params.set('status', status.value);
    if (query.pagination.pageIndex > 1) {
        params.set('page', String(query.pagination.pageIndex));
    }
    return params;
}
/* ---------------------------------------------------------------------------
 * Table state and the server loop.
 * ------------------------------------------------------------------------- */
// Adapters are setup-time dependencies, like a router instance.
const url = props.url ?? createBrowserUrl();
const fetchInvoices = props.fetchInvoices ?? demoFetchInvoices;
const table = useTemplateRef('table');
const request = useGhostDataTableServerRequest();
const initial = parseUrl(url.read());
const sorting = ref(initial.sorting);
const columnFilters = ref(initial.columnFilters);
const pagination = ref({
    pageIndex: initial.pageIndex,
    pageSize: PAGE_SIZE,
});
const data = shallowRef([]);
const rowCount = ref(0);
const loading = ref(false);
const error = ref();
/*
 * Until the server reports a total, the table would clamp a restored page to
 * the page count it knows (page 1 of 1 before the first response). Assume
 * the restored page exists; the clamp corrects it once the response arrives.
 */
function keepPageInRange(pageIndex) {
    rowCount.value = Math.max(rowCount.value, pageIndex * PAGE_SIZE);
}
keepPageInRange(initial.pageIndex);
// True while the table re-emits a query that came from the URL, so the
// handler fetches it without pushing a duplicate history entry.
let followingUrl = false;
/** Spec "Async behavior": only the latest requestId may write. */
async function onStateChange({ requestId, query, }) {
    request.begin(requestId); // synchronously, before any await
    if (!followingUrl) {
        const current = url.read();
        const next = serializeQuery(current, query);
        // One history entry per committed query; a retry is not a new entry.
        if (next.toString() !== current.toString())
            url.push(next);
    }
    loading.value = true;
    try {
        const page = await fetchInvoices(query);
        if (!request.isLatest(requestId))
            return;
        data.value = page.rows;
        rowCount.value = page.total;
        error.value = undefined;
    }
    catch (cause) {
        if (!request.isLatest(requestId))
            return;
        // Failed state stays visible (with the last good rows) until a success.
        error.value =
            cause instanceof Error ? cause.message : 'Invoices failed to load.';
    }
    finally {
        if (request.isLatest(requestId))
            loading.value = false;
    }
}
/*
 * Applying URL state to the v-models is silent: controlled props never emit
 * stateChange. The consumer then asks for the restored query once, through
 * retry(), so the table mints a newer requestId and any pending response
 * (for example the sort that Back just undid) can no longer apply.
 */
function fetchFromUrl() {
    followingUrl = true;
    try {
        table.value?.retry();
    }
    finally {
        followingUrl = false;
    }
}
async function restoreFromUrl() {
    const state = parseUrl(url.read());
    sorting.value = state.sorting;
    columnFilters.value = state.columnFilters;
    pagination.value = { pageIndex: state.pageIndex, pageSize: PAGE_SIZE };
    keepPageInRange(state.pageIndex);
    // The table reads the restored props on the next render.
    await nextTick();
    fetchFromUrl();
}
function retry() {
    table.value?.retry();
}
let stopListening;
onMounted(() => {
    stopListening = url.listen(() => {
        void restoreFromUrl();
    });
    // First entry into the route: hydration emitted nothing, so fetch once.
    fetchFromUrl();
});
onBeforeUnmount(() => {
    stopListening?.();
});
function statusFilterValue(filters) {
    const status = filters.find((filter) => filter.id === 'status')?.value;
    return isInvoiceStatus(status) ? status : '';
}
function onStatusChange(event) {
    if (!(event.target instanceof HTMLSelectElement))
        return;
    // Server filtering: the table resets to page 1 and emits one stateChange.
    table.value?.setColumnFilter('status', event.target.value);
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
    __VLS_withDotValue(STATUS_LABELS, {});
    __VLS_withDotValue(error, {});
    __VLS_withDotValue(loading, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['server-invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['server-invoices']} */ ;
    /** @type {__VLS_StyleScopedClasses['server-invoices__footer']} */ ;
    /** @type {__VLS_StyleScopedClasses['server-invoices__pager']} */ ;
    /** @type {__VLS_StyleScopedClasses['server-invoices__pager']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "server-invoices" },
    });
    /** @type {__VLS_StyleScopedClasses['server-invoices']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "server-invoices__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['server-invoices__toolbar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.select, __VLS_intrinsics.select)({
        ...{ onChange: (onStatusChange) },
        value: (statusFilterValue(__VLS_unwrap(columnFilters, {}))),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "",
    });
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(STATUSES, {})));
    for (const [status] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
            key: (status),
            value: (status),
        });
        (STATUS_LABELS.value[status]);
        // @ts-ignore
        [columnFilters, STATUSES, STATUS_LABELS,];
    }
    if (!props.fetchInvoices) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            type: "checkbox",
        });
        (__VLS_unwrap(failNextRequest, {}));
    }
    if (error.value) {
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
        GhostInlineAlert;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            headingLevel: (2), announce: "alert",
        }));
        const __VLS_3 = __VLS_2({
            headingLevel: (2),
            announce: "alert",
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        {
            const { title: __VLS_7 } = __VLS_nonNull(__VLS_4.slots);
            // @ts-ignore
            [failNextRequest, error,];
        }
        {
            const { message: __VLS_8 } = __VLS_nonNull(__VLS_4.slots);
            (error.value);
            // @ts-ignore
            [error,];
        }
        {
            const { actions: __VLS_9 } = __VLS_nonNull(__VLS_4.slots);
            let __VLS_10;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
                // @ts-ignore
                ...{ 'onClick': {} }, type: "button",
            }));
            const __VLS_12 = __VLS_11({
                ...{ 'onClick': {} },
                type: "button",
            }, ...__VLS_functionalComponentArgsRest(__VLS_11));
            let __VLS_15;
            const __VLS_16 = {
                /** @type {typeof __VLS_15.click} */
                onClick: (retry),
            };
            void __VLS_16;
            var __VLS_13;
            var __VLS_14;
            const { default: __VLS_17 } = __VLS_nonNull(__VLS_13.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        ...{ 'onStateChange': {} }, ref: "table", sorting: (__VLS_unwrap(sorting, {})), columnFilters: (__VLS_unwrap(columnFilters, {})), pagination: (__VLS_unwrap(pagination, {})), data: (__VLS_unwrap(data, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), manualSorting: (true), manualFiltering: (true), manualPagination: (true), rowCount: (__VLS_unwrap(rowCount, {})), loading: (loading.value), 'aria-label': "Invoices",
    }));
    const __VLS_20 = __VLS_19({
        ...{ 'onStateChange': {} },
        ref: "table",
        sorting: (__VLS_unwrap(sorting, {})),
        columnFilters: (__VLS_unwrap(columnFilters, {})),
        pagination: (__VLS_unwrap(pagination, {})),
        data: (__VLS_unwrap(data, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        manualSorting: (true),
        manualFiltering: (true),
        manualPagination: (true),
        rowCount: (__VLS_unwrap(rowCount, {})),
        loading: (loading.value),
        'aria-label': "Invoices",
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    let __VLS_23;
    const __VLS_24 = {
        /** @type {typeof __VLS_23.stateChange} */
        onStateChange: (onStateChange),
    };
    void __VLS_24;
    var __VLS_21;
    var __VLS_22;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_21.slots);
    {
        const { default: __VLS_26 } = __VLS_nonNull(__VLS_21.slots);
        const [{ tableRootProps, headers, getHeaderCellProps, getSortButtonProps, rows, getBodyCellContext, pagination: page, pageCount, setPageIndex, }] = __VLS_vSlot(__VLS_nonNull(__VLS_26));
        let __VLS_27;
        /** @ts-ignore @type { | typeof GhostTable | typeof GhostTable} */
        GhostTable;
        // @ts-ignore
        const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
            // @ts-ignore
            ...(tableRootProps), containHorizontal: true, scrollLabel: "Invoices",
        }));
        const __VLS_29 = __VLS_28({
            ...(tableRootProps),
            containHorizontal: true,
            scrollLabel: "Invoices",
        }, ...__VLS_functionalComponentArgsRest(__VLS_28));
        var __VLS_30;
        const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
        let __VLS_33;
        /** @ts-ignore @type { | typeof GhostTableHead | typeof GhostTableHead} */
        GhostTableHead;
        // @ts-ignore
        const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        // @ts-ignore
        }));
        const __VLS_35 = __VLS_34({}, ...__VLS_functionalComponentArgsRest(__VLS_34));
        var __VLS_36;
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
        let __VLS_39;
        /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
        GhostTableRow;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
        // @ts-ignore
        }));
        const __VLS_41 = __VLS_40({}, ...__VLS_functionalComponentArgsRest(__VLS_40));
        var __VLS_42;
        const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
        const __VLS_45 = __VLS_tryAsConstant((headers));
        for (const [header] of __VLS_vFor(__VLS_nonNull(__VLS_45))) {
            let __VLS_46;
            /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
            GhostTableHeaderCell;
            // @ts-ignore
            const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
                // @ts-ignore
                key: (header.id), ...(getHeaderCellProps(header.id)),
            }));
            const __VLS_48 = __VLS_47({
                key: (header.id),
                ...(getHeaderCellProps(header.id)),
            }, ...__VLS_functionalComponentArgsRest(__VLS_47));
            var __VLS_49;
            const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
            if (header.column.enableSorting) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (header.toggleSort) },
                    ...(getSortButtonProps(header.id, {
                        label: `Sort by ${header.column.header}`,
                    })),
                });
                (header.column.header);
            }
            else {
                (header.column.header);
            }
            // @ts-ignore
            [columnFilters, sorting, pagination, data, columns, rowCount, loading,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_52;
        /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
        GhostTableBody;
        // @ts-ignore
        const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        // @ts-ignore
        }));
        const __VLS_54 = __VLS_53({}, ...__VLS_functionalComponentArgsRest(__VLS_53));
        var __VLS_55;
        const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
        if (rows.length === 0 && !loading.value && !error.value) {
            let __VLS_58;
            /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
            GhostTableRow;
            // @ts-ignore
            const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
            // @ts-ignore
            }));
            const __VLS_60 = __VLS_59({}, ...__VLS_functionalComponentArgsRest(__VLS_59));
            var __VLS_61;
            const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
            let __VLS_64;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
                // @ts-ignore
                colspan: (headers.length),
            }));
            const __VLS_66 = __VLS_65({
                colspan: (headers.length),
            }, ...__VLS_functionalComponentArgsRest(__VLS_65));
            var __VLS_67;
            const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
            let __VLS_70;
            /** @ts-ignore @type { | typeof GhostEmptyState | typeof GhostEmptyState} */
            GhostEmptyState;
            // @ts-ignore
            const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
                // @ts-ignore
                headingLevel: (2),
            }));
            const __VLS_72 = __VLS_71({
                headingLevel: (2),
            }, ...__VLS_functionalComponentArgsRest(__VLS_71));
            var __VLS_73;
            const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
            {
                const { title: __VLS_76 } = __VLS_nonNull(__VLS_73.slots);
                // @ts-ignore
                [error, loading,];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        const __VLS_77 = __VLS_tryAsConstant((rows));
        for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_77))) {
            let __VLS_78;
            /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
            GhostTableRow;
            // @ts-ignore
            const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
                // @ts-ignore
                key: (row.rowId),
            }));
            const __VLS_80 = __VLS_79({
                key: (row.rowId),
            }, ...__VLS_functionalComponentArgsRest(__VLS_79));
            var __VLS_81;
            const { default: __VLS_83 } = __VLS_nonNull(__VLS_81.slots);
            const __VLS_84 = __VLS_tryAsConstant((row.cells));
            for (const [cell] of __VLS_vFor(__VLS_nonNull(__VLS_84))) {
                let __VLS_85;
                /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
                GhostTableCell;
                // @ts-ignore
                const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
                    // @ts-ignore
                    key: (cell.column.id),
                }));
                const __VLS_87 = __VLS_86({
                    key: (cell.column.id),
                }, ...__VLS_functionalComponentArgsRest(__VLS_86));
                var __VLS_88;
                const { default: __VLS_90 } = __VLS_nonNull(__VLS_88.slots);
                if (cell.column.cell) {
                    (cell.column.cell(getBodyCellContext(row.rowId, cell.column.id)));
                }
                else {
                    (getBodyCellContext(row.rowId, cell.column.id).getValue());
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
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "server-invoices__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['server-invoices__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "server-invoices__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['server-invoices__status']} */ ;
        if (loading.value) {
        }
        else if (error.value) {
            (rows.length > 0
                ? 'Showing the last invoices that loaded'
                : 'No invoices loaded');
        }
        else {
            (__VLS_unwrap(rowCount, {}));
            (page.pageIndex);
            (pageCount);
        }
        let __VLS_91;
        /** @ts-ignore @type { | typeof GhostPagination} */
        GhostPagination;
        // @ts-ignore
        const __VLS_92 = __VLS_asFunctionalComponent1(__VLS_91, new __VLS_91({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (page.pageIndex), pageCount: (pageCount), ...{ class: "server-invoices__pager" }, 'aria-label': "Invoice pages",
        }));
        const __VLS_93 = __VLS_92({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (page.pageIndex),
            pageCount: (pageCount),
            ...{ class: "server-invoices__pager" },
            'aria-label': "Invoice pages",
        }, ...__VLS_functionalComponentArgsRest(__VLS_92));
        let __VLS_96;
        const __VLS_97 = {
            /** @type {typeof __VLS_96.'update:modelValue'} */
            'onUpdate:modelValue': (setPageIndex),
        };
        void __VLS_97;
        /** @type {__VLS_StyleScopedClasses['server-invoices__pager']} */ ;
        var __VLS_94;
        var __VLS_95;
        // @ts-ignore
        [error, rowCount, loading,];
    }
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
