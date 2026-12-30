import { computed, onMounted, reactive, ref, shallowRef, useId, useTemplateRef, } from 'vue';
import { GhostBadge, GhostButton, GhostDataTable, GhostDataTablePreset, GhostDialog, GhostInlineAlert, GhostPagination, GhostSegmentedControl, GhostSegmentedControlItem, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, GhostSwitch, defineDataTableColumns, useGhostDataTableServerRequest, useGhostToast, } from '@ghostvue/themes';
import { createBillingServer, } from './billing-server';
import { problemFor } from './change-problem';
import InvoiceEmailDialogContent from './InvoiceEmailDialogContent.vue';
const nextChangeLabels = {
    succeeds: 'Succeeds',
    fails: 'Fails once',
    conflicts: 'A colleague gets there first',
    refused: 'My permission is taken away',
};
const server = createBillingServer();
const { conditions, log } = server;
const { toast, toasts, update, dismiss } = useGhostToast();
const prefix = useId();
const number = new Intl.NumberFormat('en-US');
function invoiceCount(count) {
    return `${number.format(count)} ${count === 1 ? 'invoice' : 'invoices'}`;
}
/* ------------------------------------------------------------------ Table */
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Invoice', enableSorting: false }),
    helper.accessorKey('customer', { header: 'Customer', enableSorting: false }),
    helper.accessorKey('email', {
        header: 'Billing email',
        enableSorting: false,
    }),
    helper.accessorKey('remindersPaused', {
        header: 'Reminders',
        enableSorting: false,
    }),
];
const table = useTemplateRef('invoiceTable');
const section = useTemplateRef('section');
const request = useGhostDataTableServerRequest();
const rows = shallowRef([]);
const total = ref(0);
const loading = ref(true);
/** The last page did not arrive. The rows on screen are from before it. */
const loadFailed = ref(false);
const status = ref('Unpaid');
/** The status that the rows and the total on screen were loaded for. */
const loadedStatus = ref('Unpaid');
const selection = ref({ mode: 'ids', ids: [] });
function statusOf(filters) {
    const value = filters.find((filter) => filter.id === 'status')?.value;
    return value === 'Disputed' ? 'Disputed' : 'Unpaid';
}
async function loadPage({ requestId, query, }) {
    request.begin(requestId);
    loading.value = true;
    const requested = statusOf(query.columnFilters);
    const page = await server
        .list({ status: requested, ...query.pagination })
        .catch(() => undefined);
    // An answer to an older question must not replace a newer one.
    if (!request.isLatest(requestId))
        return;
    loading.value = false;
    loadFailed.value = !page;
    if (!page)
        return;
    // "Try again" goes away now. Its focus moves to the filter of these rows.
    if (document.activeElement?.matches('[data-load-again]'))
        section.value
            ?.querySelector('[aria-pressed="true"]')
            ?.focus({ preventScroll: true });
    rows.value = page.rows;
    total.value = page.total;
    loadedStatus.value = requested;
}
/** What the rows on screen are, for the line under the table. */
const listStatus = computed(() => {
    if (loading.value)
        return `Loading ${status.value.toLowerCase()} invoices…`;
    const loaded = loadedStatus.value.toLowerCase();
    if (!loadFailed.value)
        return `${number.format(total.value)} ${loaded} ${total.value === 1 ? 'invoice' : 'invoices'}`;
    return rows.value.length > 0
        ? `The server did not respond. Still showing ${loaded} invoices from before.`
        : 'The server did not respond.';
});
onMounted(() => {
    table.value?.retry();
});
function changeStatus(next) {
    if (next !== 'Unpaid' && next !== 'Disputed')
        return;
    status.value = next;
    pauseProblem.value = undefined;
    table.value?.setColumnFilter('status', next);
}
/* ------------------------------------------------------------ Bulk action */
const pausing = ref(false);
const pauseProblem = ref();
function deselect(ids) {
    const now = selection.value;
    if (now.mode !== 'ids')
        return;
    const gone = new Set(ids);
    selection.value = {
        mode: 'ids',
        ids: now.ids.filter((id) => !gone.has(id)),
    };
}
/** Drops what was sent and keeps anything selected since. */
function clearSent(sent) {
    if (sent.mode === 'ids')
        deselect(sent.ids.map(String));
    else if (JSON.stringify(selection.value) === JSON.stringify(sent))
        table.value?.resetRowSelection();
}
async function pauseReminders(sent, expectedCount) {
    // While a page loads, the total on screen answers the previous filter.
    if (pausing.value || loading.value)
        return;
    pausing.value = true;
    pauseProblem.value = undefined;
    const result = await server.pauseReminders(sent.mode === 'ids'
        ? { ids: sent.ids.map(String) }
        : {
            status: statusOf(sent.query.columnFilters),
            excludedIds: sent.excludedIds.map(String),
            expectedCount,
        });
    pausing.value = false;
    if (result.ok) {
        clearSent(sent);
        offerUndo(`Reminders paused for ${invoiceCount(result.value)}`, result.undoToken);
    }
    else {
        // The selection stays, so the same button tries again. Invoices that are
        // gone have no checkbox left to clear, so they leave it here.
        const missing = result.reason === 'conflict' ? result.missingIds : undefined;
        if (missing)
            deselect(missing);
        pauseProblem.value = problemFor(result, missing
            ? `Nothing was changed. ${invoiceCount(missing.length)} you selected ${missing.length === 1 ? 'was settled and is' : 'were settled and are'} no longer selected. Check the rest, then try again.`
            : 'Nothing was changed, because the list no longer matches what you selected. Check the new total, then try again.');
        if (result.reason !== 'conflict')
            return;
    }
    table.value?.retry();
}
/* ------------------------------------------------------------ Email dialog */
const editing = shallowRef();
const dialogOpen = ref(false);
const saving = ref(false);
const saveProblem = ref();
/** Unsaved emails by invoice, so closing the dialog does not lose one. */
const drafts = reactive(new Map());
const draft = computed({
    get: () => drafts.get(editing.value?.id ?? '') ?? editing.value?.email ?? '',
    set: (email) => {
        if (editing.value)
            drafts.set(editing.value.id, email);
    },
});
function editEmail(invoice) {
    editing.value = invoice;
    saveProblem.value = undefined;
    dialogOpen.value = true;
}
function setDialogOpen(open) {
    // The answer is shown in the dialog, so it stays until the answer is here.
    if (!saving.value)
        dialogOpen.value = open;
}
function editButton() {
    return (section.value?.querySelector(`[data-edit-email="${editing.value?.id ?? ''}"]`) ?? null);
}
async function saveEmail() {
    const invoice = editing.value;
    if (!invoice || saving.value)
        return;
    saving.value = true;
    const result = await server.saveEmail(invoice.id, draft.value.trim(), invoice.version);
    saving.value = false;
    if (result.ok) {
        editing.value = result.value;
        drafts.delete(invoice.id);
        showInvoice(result.value);
        dialogOpen.value = false;
        offerUndo(`Billing email changed for ${invoice.id}`, result.undoToken);
        return;
    }
    const current = result.reason === 'conflict' ? result.current : undefined;
    if (current) {
        // Keep what was typed. The next try replaces the version named here.
        drafts.set(invoice.id, draft.value);
        showInvoice(current);
        editing.value = current;
    }
    saveProblem.value = problemFor(result, `The billing email is now ${current?.email ?? 'different'}. Try again to replace it with yours.`);
}
/** Updates one row in place, so the page and its focus stay as they are. */
function showInvoice(invoice) {
    rows.value = rows.value.map((row) => (row.id === invoice.id ? invoice : row));
}
/* -------------------------------------------------------------------- Undo */
let undoToast;
let undoing = false;
/** Offers Undo for the last change only, in place of the offer before it. */
function offerUndo(title, token) {
    if (undoToast)
        dismiss(undoToast);
    undoToast = `undo-${token}`;
    toast({
        id: undoToast,
        title,
        action: {
            label: 'Undo',
            onClick: () => {
                void undo(token);
            },
        },
    });
}
async function undo(token) {
    if (undoing)
        return;
    undoing = true;
    const id = `undo-${token}`;
    const result = await server.undo(token);
    undoing = false;
    if (!result.ok && result.reason !== 'conflict') {
        const { title, message } = problemFor(result, '');
        const failure = {
            id,
            title: 'Not undone',
            description: `${title}. ${message}`,
            type: 'error',
            action: {
                label: 'Try undo again',
                onClick: () => {
                    void undo(token);
                },
            },
        };
        // Updated in place, the toast keeps focus on its button for the next try.
        // It is gone if it was closed, or a newer change replaced it, meanwhile.
        if (toasts.value.some((entry) => entry.id === id))
            update(id, { ...failure, announceUpdate: true });
        else
            toast(failure);
        return;
    }
    dismiss(id);
    toast(result.ok
        ? { title: `Undone for ${invoiceCount(result.value)}`, type: 'success' }
        : {
            title: 'Not undone',
            description: 'Someone changed it since. Their change was kept, and the table shows it.',
            type: 'warning',
        });
    table.value?.retry();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(conditions, {});
    __VLS_withDotValue(pauseProblem, {});
    __VLS_withDotValue(loadFailed, {});
    __VLS_withDotValue(number, {});
    __VLS_withDotValue(pausing, {});
    __VLS_withDotValue(loadedStatus, {});
    __VLS_withDotValue(table, {});
    __VLS_withDotValue(log, {});
    __VLS_withDotValue(editing, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['billing-recovery']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing-recovery']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing-recovery']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing-recovery']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing-recovery']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing-recovery']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing-recovery__conditions']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing-recovery__log']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing-recovery__log']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing-recovery__log']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing-recovery__log']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ref: "section",
        ...{ class: "billing-recovery" },
        'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-title`),
    });
    /** @type {__VLS_StyleScopedClasses['billing-recovery']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: (`${__VLS_unwrap(prefix, {})}-title`),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing-recovery__conditions" },
        role: "group",
        'aria-label': "What goes wrong",
    });
    /** @type {__VLS_StyleScopedClasses['billing-recovery__conditions']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing-recovery__select" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-recovery__select']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: (`${__VLS_unwrap(prefix, {})}-next`),
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (conditions.value.nextChange),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (conditions.value.nextChange),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-next`),
    }));
    const __VLS_8 = __VLS_7({
        'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-next`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostSelectValue} */
    GhostSelectValue;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    // @ts-ignore
    [prefix, prefix, prefix, prefix, conditions,];
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        placement: "bottom-start", offset: (6),
    }));
    const __VLS_19 = __VLS_18({
        placement: "bottom-start",
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    const __VLS_23 = __VLS_tryAsConstant((__VLS_unwrap(nextChangeLabels, {})));
    for (const [label, value] of __VLS_vFor(__VLS_nonNull(__VLS_23))) {
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            key: (value), value: (value),
        }));
        const __VLS_26 = __VLS_25({
            key: (value),
            value: (value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        (label);
        // @ts-ignore
        [nextChangeLabels,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing-recovery__switch" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-recovery__switch']} */ ;
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        id: (`${__VLS_unwrap(prefix, {})}-hold`), modelValue: (conditions.value.hold),
    }));
    const __VLS_32 = __VLS_31({
        id: (`${__VLS_unwrap(prefix, {})}-hold`),
        modelValue: (conditions.value.hold),
    }, ...__VLS_functionalComponentArgsRest(__VLS_31));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: (`${__VLS_unwrap(prefix, {})}-hold`),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing-recovery__switch" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-recovery__switch']} */ ;
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, id: (`${__VLS_unwrap(prefix, {})}-permission`), modelValue: (!conditions.value.viewOnly),
    }));
    const __VLS_37 = __VLS_36({
        ...{ 'onUpdate:modelValue': {} },
        id: (`${__VLS_unwrap(prefix, {})}-permission`),
        modelValue: (!conditions.value.viewOnly),
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    let __VLS_40;
    const __VLS_41 = {
        /** @type {typeof __VLS_40.'update:modelValue'} */
        'onUpdate:modelValue': (...[$event]) => {
            void $event;
            return (conditions.value.viewOnly = !$event);
            // @ts-ignore
            [prefix, prefix, prefix, conditions, conditions, conditions,];
        },
    };
    void __VLS_41;
    var __VLS_38;
    var __VLS_39;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: (`${__VLS_unwrap(prefix, {})}-permission`),
    });
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(status, {})), size: "sm", 'aria-label': "Invoices from the server",
    }));
    const __VLS_44 = __VLS_43({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(status, {})),
        size: "sm",
        'aria-label': "Invoices from the server",
    }, ...__VLS_functionalComponentArgsRest(__VLS_43));
    let __VLS_47;
    const __VLS_48 = {
        /** @type {typeof __VLS_47.'update:modelValue'} */
        'onUpdate:modelValue': (changeStatus),
    };
    void __VLS_48;
    var __VLS_45;
    var __VLS_46;
    const { default: __VLS_49 } = __VLS_nonNull(__VLS_45.slots);
    let __VLS_50;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
        // @ts-ignore
        value: "Unpaid",
    }));
    const __VLS_52 = __VLS_51({
        value: "Unpaid",
    }, ...__VLS_functionalComponentArgsRest(__VLS_51));
    var __VLS_53;
    const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
    // @ts-ignore
    [prefix, status,];
    let __VLS_56;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
        // @ts-ignore
        value: "Disputed",
    }));
    const __VLS_58 = __VLS_57({
        value: "Disputed",
    }, ...__VLS_functionalComponentArgsRest(__VLS_57));
    var __VLS_59;
    const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    if (pauseProblem.value) {
        let __VLS_62;
        /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
        GhostInlineAlert;
        // @ts-ignore
        const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
            // @ts-ignore
            tone: "danger", variant: "outline", announce: "alert",
        }));
        const __VLS_64 = __VLS_63({
            tone: "danger",
            variant: "outline",
            announce: "alert",
        }, ...__VLS_functionalComponentArgsRest(__VLS_63));
        var __VLS_65;
        const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
        {
            const { title: __VLS_68 } = __VLS_nonNull(__VLS_65.slots);
            (pauseProblem.value.title);
            // @ts-ignore
            [pauseProblem, pauseProblem,];
        }
        {
            const { message: __VLS_69 } = __VLS_nonNull(__VLS_65.slots);
            (pauseProblem.value.message);
            // @ts-ignore
            [pauseProblem,];
        }
        // @ts-ignore
        [];
    }
    let __VLS_70;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
        // @ts-ignore
        ...{ 'onStateChange': {} }, ref: "invoiceTable", selection: (__VLS_unwrap(selection, {})), data: (__VLS_unwrap(rows, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), rowCount: (__VLS_unwrap(total, {})), defaultPagination: ({ pageIndex: 1, pageSize: 5 }), defaultColumnFilters: ([{ id: 'status', value: 'Unpaid' }]), loading: (__VLS_unwrap(loading, {})), manualPagination: true, manualFiltering: true, manualSorting: true, enableRowSelection: true, enableQuerySelection: true, size: "sm", variant: "card", 'aria-label': "Invoice reminders",
    }));
    const __VLS_72 = __VLS_71({
        ...{ 'onStateChange': {} },
        ref: "invoiceTable",
        selection: (__VLS_unwrap(selection, {})),
        data: (__VLS_unwrap(rows, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        rowCount: (__VLS_unwrap(total, {})),
        defaultPagination: ({ pageIndex: 1, pageSize: 5 }),
        defaultColumnFilters: ([{ id: 'status', value: 'Unpaid' }]),
        loading: (__VLS_unwrap(loading, {})),
        manualPagination: true,
        manualFiltering: true,
        manualSorting: true,
        enableRowSelection: true,
        enableQuerySelection: true,
        size: "sm",
        variant: "card",
        'aria-label': "Invoice reminders",
    }, ...__VLS_functionalComponentArgsRest(__VLS_71));
    let __VLS_75;
    const __VLS_76 = {
        /** @type {typeof __VLS_75.stateChange} */
        onStateChange: (loadPage),
    };
    void __VLS_76;
    var __VLS_73;
    var __VLS_74;
    const { default: __VLS_77 } = __VLS_nonNull(__VLS_73.slots);
    let __VLS_78;
    /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
    GhostDataTablePreset;
    // @ts-ignore
    const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
        // @ts-ignore
        columns: (__VLS_unwrap(columns, {})), layoutSlots: (['bulkActions', 'footer']), showGlobalFilter: (false), containHorizontal: true, scrollLabel: "Invoice reminders table", emptyTitle: (loadFailed.value ? 'Invoices did not load' : 'No invoices'), emptyHeadingLevel: (3), selectAllLabel: "Select all invoices on this page", rowSelectionLabel: ((rowId) => `Select invoice ${String(rowId)}`),
    }));
    const __VLS_80 = __VLS_79({
        columns: (__VLS_unwrap(columns, {})),
        layoutSlots: (['bulkActions', 'footer']),
        showGlobalFilter: (false),
        containHorizontal: true,
        scrollLabel: "Invoice reminders table",
        emptyTitle: (loadFailed.value ? 'Invoices did not load' : 'No invoices'),
        emptyHeadingLevel: (3),
        selectAllLabel: "Select all invoices on this page",
        rowSelectionLabel: ((rowId) => `Select invoice ${String(rowId)}`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_79));
    var __VLS_81;
    const { default: __VLS_83 } = __VLS_nonNull(__VLS_81.slots);
    {
        const { bulkActions: __VLS_84 } = __VLS_nonNull(__VLS_81.slots);
        const [{ selection: current, selectedCount, canSelectAllMatching, selectAllMatching, clearSelection, }] = __VLS_vSlot(__VLS_nonNull(__VLS_84));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (number.value.format(selectedCount));
        let __VLS_85;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", loading: (pausing.value || __VLS_unwrap(loading, {})),
        }));
        const __VLS_87 = __VLS_86({
            ...{ 'onClick': {} },
            size: "sm",
            loading: (pausing.value || __VLS_unwrap(loading, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_86));
        let __VLS_90;
        const __VLS_91 = {
            /** @type {typeof __VLS_90.click} */
            onClick: (...[$event]) => {
                void $event;
                return (pauseReminders(current, selectedCount));
                // @ts-ignore
                [selection, rows, columns, columns, total, loading, loading, loadFailed, number, pausing,];
            },
        };
        void __VLS_91;
        var __VLS_88;
        var __VLS_89;
        const { default: __VLS_92 } = __VLS_nonNull(__VLS_88.slots);
        // @ts-ignore
        [];
        let __VLS_93;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_94 = __VLS_asFunctionalComponent1(__VLS_93, new __VLS_93({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline", loading: (__VLS_unwrap(loading, {})),
        }));
        const __VLS_95 = __VLS_94({
            ...{ 'onClick': {} },
            size: "sm",
            tone: "neutral",
            variant: "outline",
            loading: (__VLS_unwrap(loading, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_94));
        let __VLS_98;
        const __VLS_99 = {
            /** @type {typeof __VLS_98.click} */
            onClick: (...[$event]) => {
                void $event;
                return (current.mode === 'ids' && canSelectAllMatching
                    ? selectAllMatching()
                    : clearSelection());
                // @ts-ignore
                [loading,];
            },
        };
        void __VLS_99;
        var __VLS_96;
        var __VLS_97;
        const { default: __VLS_100 } = __VLS_nonNull(__VLS_96.slots);
        (current.mode === 'ids' && canSelectAllMatching
            ? `Select all ${number.value.format(__VLS_unwrap(total, {}))} ${loadedStatus.value.toLowerCase()} invoices`
            : 'Clear selection');
        // @ts-ignore
        [total, number, loadedStatus,];
        // @ts-ignore
        [];
    }
    {
        const { email: __VLS_101 } = __VLS_nonNull(__VLS_81.slots);
        const [{ row }] = __VLS_vSlot(__VLS_nonNull(__VLS_101));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "billing-recovery__email" },
        });
        /** @type {__VLS_StyleScopedClasses['billing-recovery__email']} */ ;
        (row.email);
        let __VLS_102;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_103 = __VLS_asFunctionalComponent1(__VLS_102, new __VLS_102({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "ghost", dataEditEmail: (row.id), 'aria-label': (`Edit the billing email of ${row.id}`),
        }));
        const __VLS_104 = __VLS_103({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "ghost",
            dataEditEmail: (row.id),
            'aria-label': (`Edit the billing email of ${row.id}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_103));
        let __VLS_107;
        const __VLS_108 = {
            /** @type {typeof __VLS_107.click} */
            onClick: (...[$event]) => {
                void $event;
                return (editEmail(row));
                // @ts-ignore
                [];
            },
        };
        void __VLS_108;
        var __VLS_105;
        var __VLS_106;
        const { default: __VLS_109 } = __VLS_nonNull(__VLS_105.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { remindersPaused: __VLS_110 } = __VLS_nonNull(__VLS_81.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_110));
        let __VLS_111;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_112 = __VLS_asFunctionalComponent1(__VLS_111, new __VLS_111({
            // @ts-ignore
            tone: (value ? 'warning' : 'neutral'), variant: "soft", size: "sm",
        }));
        const __VLS_113 = __VLS_112({
            tone: (value ? 'warning' : 'neutral'),
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_112));
        var __VLS_114;
        const { default: __VLS_116 } = __VLS_nonNull(__VLS_114.slots);
        (value ? 'Paused' : 'On');
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { footer: __VLS_117 } = __VLS_nonNull(__VLS_81.slots);
        const [{ pagination: page, pageCount, setPageIndex }] = __VLS_vSlot(__VLS_nonNull(__VLS_117));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            role: "status",
        });
        (__VLS_unwrap(listStatus, {}));
        if (loadFailed.value) {
            let __VLS_118;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_119 = __VLS_asFunctionalComponent1(__VLS_118, new __VLS_118({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline", dataLoadAgain: true, loading: (__VLS_unwrap(loading, {})),
            }));
            const __VLS_120 = __VLS_119({
                ...{ 'onClick': {} },
                size: "sm",
                tone: "neutral",
                variant: "outline",
                dataLoadAgain: true,
                loading: (__VLS_unwrap(loading, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_119));
            let __VLS_123;
            const __VLS_124 = {
                /** @type {typeof __VLS_123.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(loadFailed.value))
                        throw 0;
                    return (table.value?.retry());
                    // @ts-ignore
                    [loading, loadFailed, listStatus, table,];
                },
            };
            void __VLS_124;
            var __VLS_121;
            var __VLS_122;
            const { default: __VLS_125 } = __VLS_nonNull(__VLS_121.slots);
            // @ts-ignore
            [];
        }
        let __VLS_126;
        /** @ts-ignore @type { | typeof GhostPagination} */
        GhostPagination;
        // @ts-ignore
        const __VLS_127 = __VLS_asFunctionalComponent1(__VLS_126, new __VLS_126({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, size: "sm", modelValue: (page.pageIndex), pageCount: (pageCount), 'aria-label': "Invoice reminders pages",
        }));
        const __VLS_128 = __VLS_127({
            ...{ 'onUpdate:modelValue': {} },
            size: "sm",
            modelValue: (page.pageIndex),
            pageCount: (pageCount),
            'aria-label': "Invoice reminders pages",
        }, ...__VLS_functionalComponentArgsRest(__VLS_127));
        let __VLS_131;
        const __VLS_132 = {
            /** @type {typeof __VLS_131.'update:modelValue'} */
            'onUpdate:modelValue': (setPageIndex),
        };
        void __VLS_132;
        var __VLS_129;
        var __VLS_130;
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing-recovery__log" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-recovery__log']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
        id: (`${__VLS_unwrap(prefix, {})}-log`),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-log`),
    });
    const __VLS_133 = __VLS_tryAsConstant((log.value.slice(0, 5)));
    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_133))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (entry.id),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (entry.request);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (entry.outcome);
        // @ts-ignore
        [prefix, prefix, log,];
    }
    let __VLS_134;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_135 = __VLS_asFunctionalComponent1(__VLS_134, new __VLS_134({
        // @ts-ignore
        ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(dialogOpen, {})),
    }));
    const __VLS_136 = __VLS_135({
        ...{ 'onUpdate:open': {} },
        open: (__VLS_unwrap(dialogOpen, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_135));
    let __VLS_139;
    const __VLS_140 = {
        /** @type {typeof __VLS_139.'update:open'} */
        'onUpdate:open': (setDialogOpen),
    };
    void __VLS_140;
    var __VLS_137;
    var __VLS_138;
    const { default: __VLS_141 } = __VLS_nonNull(__VLS_137.slots);
    if (editing.value) {
        const __VLS_142 = InvoiceEmailDialogContent;
        // @ts-ignore
        const __VLS_143 = __VLS_asFunctionalComponent1(__VLS_142, new __VLS_142({
            // @ts-ignore
            ...{ 'onSave': {} }, email: (__VLS_unwrap(draft, {})), invoice: (editing.value), problem: (__VLS_unwrap(saveProblem, {})), saving: (__VLS_unwrap(saving, {})), returnFocus: (editButton),
        }));
        const __VLS_144 = __VLS_143({
            ...{ 'onSave': {} },
            email: (__VLS_unwrap(draft, {})),
            invoice: (editing.value),
            problem: (__VLS_unwrap(saveProblem, {})),
            saving: (__VLS_unwrap(saving, {})),
            returnFocus: (editButton),
        }, ...__VLS_functionalComponentArgsRest(__VLS_143));
        let __VLS_147;
        const __VLS_148 = {
            /** @type {typeof __VLS_147.save} */
            onSave: (saveEmail),
        };
        void __VLS_148;
        var __VLS_145;
        var __VLS_146;
    }
    // @ts-ignore
    [dialogOpen, editing, editing, draft, saveProblem, saving,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
