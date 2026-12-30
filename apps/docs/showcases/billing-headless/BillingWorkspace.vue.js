import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, useTemplateRef, watch, } from 'vue';
import { CalendarDate, GhostBadge, GhostButton, GhostDataTable, GhostDataTablePreset, GhostDatePicker, GhostDatePickerCalendar, GhostDatePickerContent, GhostDatePickerTrigger, GhostDialog, GhostDrawer, GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuItem, GhostDropdownMenuTrigger, GhostInput, GhostPagination, GhostSegmentedControl, GhostSegmentedControlItem, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, GhostSwitch, GhostToolbar, defineDataTableColumns, useGhostToast, } from '@ghostvue/vue';
import { invoiceActionIds, useInvoiceActions, } from '../billing-ops/invoice-actions';
import { formatAmount, formatIssued, formatIssuedRange, initialInvoices, invoiceCsv, invoiceStatuses, invoiceStatusTones, withPayment, withRefund, withReminder, } from '../billing-ops/invoices';
import InvoiceCommands from './InvoiceCommands.vue';
import InvoiceInspector from './InvoiceInspector.vue';
import InvoiceRefundDialogContent from './InvoiceRefundDialogContent.vue';
import './billing-headless.css';
const { toast } = useGhostToast();
const invoices = shallowRef(initialInvoices);
const table = useTemplateRef('invoiceTable');
const searchField = useTemplateRef('searchField');
const workspace = useTemplateRef('workspace');
const statusSelect = useTemplateRef('statusSelect');
const statusSelectOpen = ref(false);
let statusSelectObserver;
/*
 * S and M are single-character shortcuts, which speech input and screen
 * reader quick navigation can trigger by accident (WCAG 2.1.4). The switch in
 * the header turns them off. The choice is kept in this browser so a reader
 * who turned them off does not meet them again on the next visit. It starts
 * on to match the server render and is corrected after mount.
 */
const SHORTCUTS_STORAGE_KEY = 'ghostvue:billing-single-key-shortcuts';
const singleKeyShortcuts = ref(true);
const search = ref('');
const sorting = ref([]);
const status = ref('All');
const dateRange = shallowRef(null);
const selectedRowIds = ref([]);
const pagination = ref({ pageIndex: 1, pageSize: 10 });
const inspectedId = ref();
const inspectorOpen = ref(false);
let inspectorOpener = null;
const refundId = ref();
const refundOpen = ref(false);
const refundReason = ref('');
let refundFromCommands = false;
/** The View only switch stands in for a role the server would send. */
const viewOnly = ref(false);
const role = computed(() => viewOnly.value ? 'viewer' : 'manager');
const prefix = useId();
const calendarToday = new CalendarDate(2026, 11, 18);
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Invoice' }),
    helper.accessorKey('customer', { header: 'Customer' }),
    helper.accessorKey('issued', { header: 'Issued' }),
    helper.accessorKey('status', { header: 'Status' }),
    helper.accessorKey('amountCents', { header: 'Amount' }),
    helper.accessorFn('actions', {
        accessorFn: () => '',
        header: 'Actions',
        enableSorting: false,
        enableColumnFilter: false,
    }),
];
const sortDescription = computed(() => {
    const sort = sorting.value[0];
    if (!sort)
        return undefined;
    const heading = columns.find((column) => column.id === sort.id)?.header;
    return heading
        ? `Sorted by ${heading}, ${sort.desc ? 'descending' : 'ascending'}`
        : undefined;
});
// The date button shows the committed range as its visible text, so the
// toolbar needs no From and To fields to say what is filtered.
const dateRangeText = computed(() => {
    const range = dateRange.value;
    return range && 'start' in range
        ? formatIssuedRange(range.start.toString(), range.end.toString())
        : 'Any date';
});
/** Invoices inside the committed Issued range, before status and search. */
const invoicesInRange = computed(() => {
    const range = dateRange.value;
    const start = range && 'start' in range ? range.start.toString() : undefined;
    const end = range && 'end' in range ? range.end.toString() : undefined;
    return invoices.value.filter((invoice) => (start === undefined || invoice.issued >= start) &&
        (end === undefined || invoice.issued <= end));
});
const visibleInvoices = computed(() => status.value === 'All'
    ? invoicesInRange.value
    : invoicesInRange.value.filter((invoice) => invoice.status === status.value));
/**
 * Empty-state title that names each active filter, so a zero-result table
 * says what to undo: "No Past due invoices match “zzz”".
 */
const emptyTitle = computed(() => {
    const statusPart = status.value === 'All' ? '' : `${String(status.value)} `;
    const range = dateRange.value;
    const issuedPart = range && 'start' in range ? ` issued ${dateRangeText.value}` : '';
    const query = search.value.trim();
    const searchPart = query ? ` match “${query}”` : '';
    return `No ${statusPart}invoices${issuedPart}${searchPart}`;
});
/**
 * Selected invoices that no filter currently shows. The selection is kept
 * while filters change (clearing it on every keystroke would lose work), so
 * the bulk bar says how much of it is out of view: Mark paid still acts on
 * those rows.
 */
const hiddenSelectedCount = computed(() => {
    const shown = new Set(table.value?.getPrePaginationRowModel().map((entry) => entry.rowId) ?? []);
    return selectedRowIds.value.filter((id) => !shown.has(id)).length;
});
function selectionSummary(selectedCount) {
    const hidden = hiddenSelectedCount.value;
    if (!hidden)
        return `${String(selectedCount)} selected`;
    return hidden === selectedCount
        ? `${String(selectedCount)} selected, hidden by filters`
        : `${String(selectedCount)} selected, ${String(hidden)} hidden by filters`;
}
const inspected = computed(() => invoices.value.find((invoice) => invoice.id === inspectedId.value));
const refunding = computed(() => invoices.value.find((invoice) => invoice.id === refundId.value));
/**
 * The period the metrics cover: the committed Issued range, or the span of
 * all invoices when no range is set. Stated on screen so a total never reads
 * as all-time when the table is narrowed to a few days.
 */
const metricsPeriod = computed(() => {
    const range = dateRange.value;
    if (range && 'start' in range)
        return formatIssuedRange(range.start.toString(), range.end.toString());
    const dates = invoices.value.map((invoice) => invoice.issued).sort();
    const first = dates[0];
    const last = dates.at(-1);
    return first && last ? formatIssuedRange(first, last) : 'No invoices';
});
function invoiceCount(count) {
    return `${String(count)} ${count === 1 ? 'invoice' : 'invoices'}`;
}
/**
 * Totals follow the Issued range but not the status filter or search, so
 * choosing one metric never zeroes the others. Each metric is a shortcut to
 * the status filter with the same value.
 */
const metrics = computed(() => [
    { label: 'Paid', status: 'Paid' },
    { label: 'Past due', status: 'Past due' },
    { label: 'Drafts', status: 'Draft' },
].map((metric) => {
    const matching = invoicesInRange.value.filter((invoice) => invoice.status === metric.status);
    const amount = formatAmount(matching.reduce((sum, invoice) => sum + invoice.amountCents, 0));
    const count = invoiceCount(matching.length);
    return {
        ...metric,
        amount,
        count,
    };
}));
const metricAnnouncement = ref('');
/*
 * Every surface that acts on an invoice goes through these. `state` says what
 * to show, and `run` checks the role and the records again before a handler is
 * called, so a menu that was opened before a change cannot act on it.
 */
const actions = useInvoiceActions({
    invoices,
    role,
    handlers: {
        remind: sendReminders,
        markPaid: recordPayments,
        download: downloadSamples,
        refund: ([invoice]) => {
            if (invoice)
                void openRefund(invoice.id);
        },
    },
    onRefused: (reason) => {
        toast({
            title: 'Nothing changed',
            description: reason === 'permission'
                ? 'You have view-only access to invoices.'
                : 'The invoice’s status no longer allows this.',
        });
    },
});
function actionStates(invoiceIds) {
    return invoiceActionIds.map((id) => actions.state(id, invoiceIds));
}
const selectedInvoiceIds = computed(() => selectedRowIds.value.map(String));
const selectionActions = computed(() => actionStates(selectedInvoiceIds.value));
const bulkMarkPaid = computed(() => actions.state('markPaid', selectedInvoiceIds.value));
const selectionName = computed(() => {
    const ids = selectedInvoiceIds.value;
    return ids.length > 1 ? `${String(ids.length)} selected invoices` : ids[0];
});
watch([search, status, dateRange], () => {
    if (pagination.value.pageIndex !== 1)
        pagination.value = { ...pagination.value, pageIndex: 1 };
});
/**
 * Applies a metric's status filter, or returns to All when that metric is
 * already active, and announces the result. Focus stays on the metric.
 */
async function toggleMetric(value) {
    status.value = status.value === value ? 'All' : value;
    // Clear first so a repeated message is announced again.
    metricAnnouncement.value = '';
    await nextTick();
    metricAnnouncement.value =
        status.value === 'All'
            ? 'Showing all invoices'
            : `Showing ${value} invoices`;
}
function tone(value) {
    return invoiceStatusTones[value];
}
async function clearFilters() {
    search.value = '';
    status.value = 'All';
    dateRange.value = null;
    await nextTick();
    searchField.value?.focus();
}
/** Removes the range and closes the calendar, which refocuses the date button. */
function clearDates(picker) {
    picker.clear();
    picker.close();
}
function inspect(invoice, trigger) {
    inspectorOpener = trigger instanceof HTMLElement ? trigger : null;
    inspectedId.value = invoice.id;
    inspectorOpen.value = true;
}
async function setInspectorOpen(open) {
    inspectorOpen.value = open;
    if (open)
        return;
    const opener = inspectorOpener;
    inspectorOpener = null;
    await nextTick();
    // A refund can remove the opener from the filtered table while the drawer
    // still owns focus. Wait for the drawer to release the workspace first.
    if (!inspectorOpen.value &&
        !opener?.isConnected &&
        document.activeElement === document.body) {
        searchField.value?.focus();
    }
}
/** Replaces the invoices whose ids are in `ids` with `change` applied. */
function updateInvoices(ids, change) {
    invoices.value = invoices.value.map((invoice) => ids.has(invoice.id) ? change(invoice) : invoice);
}
function idsOf(targets) {
    return new Set(targets.map((invoice) => invoice.id));
}
function recordPayments(targets) {
    updateInvoices(idsOf(targets), withPayment);
    const [first] = targets;
    toast(targets.length === 1 && first
        ? { title: 'Invoice marked paid', description: `Invoice ${first.id}` }
        : { title: `${String(targets.length)} invoices marked paid` });
}
function sendReminders(targets) {
    updateInvoices(idsOf(targets), withReminder);
    const [first] = targets;
    toast(targets.length === 1 && first
        ? { title: 'Reminder sent', description: `To ${first.email}` }
        : { title: `${String(targets.length)} reminders sent` });
}
/** The refund itself, after the dialog in the drawer or the workspace. */
function recordRefund(id, reason) {
    actions.perform('refund', [id], () => {
        updateInvoices(new Set([id]), (invoice) => withRefund(invoice, reason));
        toast({ title: 'Refund recorded', description: `Invoice ${id}` });
    });
}
function rowMenuTrigger(id) {
    const trigger = document.getElementById(`${prefix}-menu-${id}`);
    return trigger?.isConnected ? trigger : null;
}
/**
 * Runs a row menu action, then puts focus back on that row's menu button.
 * The menu restores focus itself, but an action that changes the status can
 * filter the row out of the table, taking the button with it. Search is the
 * nearest stable control, as when a refund empties the drawer's opener.
 */
async function runRowAction(action, id) {
    refundFromCommands = false;
    // A refused action changes nothing, and a refund opens a dialog that takes
    // focus itself.
    if (!actions.run(action, [id]) || action === 'refund')
        return;
    await nextTick();
    const trigger = rowMenuTrigger(id);
    if (trigger)
        trigger.focus({ preventScroll: true });
    else
        searchField.value?.focus();
}
/** Runs a palette command on the selection. The palette restores focus. */
function runCommand(action) {
    refundFromCommands = true;
    actions.run(action, selectedInvoiceIds.value);
}
/** Download PDF is a sample action: the demo has no documents to serve. */
function downloadSamples(targets) {
    const [first] = targets;
    toast({
        title: targets.length === 1 && first
            ? `${first.id}.pdf`
            : `${String(targets.length)} PDFs`,
        description: 'Sample only: this demo does not generate PDFs.',
    });
}
/**
 * Opens the refund confirmation. Waits for the menu or palette to finish
 * closing, so the dialog opens with focus on the control it came from.
 */
async function openRefund(id) {
    await nextTick();
    refundOpener(id)?.focus({ preventScroll: true });
    refundId.value = id;
    refundReason.value = '';
    refundOpen.value = true;
}
/** The Commands button, or the row's menu button while its row is shown. */
function refundOpener(id) {
    return refundFromCommands
        ? document.getElementById(`${prefix}-commands`)
        : rowMenuTrigger(id);
}
function setRefundOpen(open) {
    refundOpen.value = open;
}
/**
 * Focus goes back to the control that opened the dialog. A confirmed refund
 * under the Paid filter removes its row, so search takes focus instead.
 */
function refundReturnFocus() {
    const id = refundId.value;
    return (id ? refundOpener(id) : null) ?? searchField.value?.element ?? null;
}
function confirmRefund() {
    const id = refundId.value;
    const reason = refundReason.value.trim();
    if (!id || !reason)
        return;
    recordRefund(id, reason);
    refundOpen.value = false;
}
/**
 * Enter in search moves to the first result's invoice ID, so a match is one
 * key away instead of a dozen Tab stops past the filters and sort buttons.
 * A search field outside a form has no Enter default to replace; Enter that
 * confirms an IME composition is left to the IME.
 */
function focusFirstResult(event) {
    if (event.isComposing)
        return;
    const first = workspace.value?.querySelector('.ledger-invoice-id');
    if (!first)
        return;
    event.preventDefault();
    first.focus();
}
/** Inputs that take typed characters. Checkboxes and buttons do not. */
const nonTextInputTypes = new Set([
    'button',
    'checkbox',
    'color',
    'file',
    'image',
    'radio',
    'range',
    'reset',
    'submit',
]);
function takesTypedText(target) {
    if (target instanceof HTMLInputElement)
        return !nonTextInputTypes.has(target.type);
    return (target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable));
}
/**
 * App shortcuts: S focuses search and M marks the selected invoices paid.
 *
 * The listener is on the document so S also works before anything has focus,
 * as when a reader has just arrived. A press only counts when focus is inside
 * this app or on no element at all (the body), so the docs nav, docs search,
 * example toolbar and source panel keep their keys, and so do this app's
 * drawer, dialog and menus: they render outside the app root, and menus use
 * letters for typeahead. Letters typed into a text field stay text, and any
 * press with Ctrl, Command or Alt stays with the browser and the docs, which
 * own Ctrl/⌘+K and / for site search, so neither is bound here.
 */
function onShortcut(event) {
    if (!singleKeyShortcuts.value ||
        event.defaultPrevented ||
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey)
        return;
    const root = workspace.value;
    const target = event.target;
    if (!root || !(target instanceof Element))
        return;
    if (target !== document.body && !root.contains(target))
        return;
    if (takesTypedText(target))
        return;
    const key = event.key.toLowerCase();
    if (key === 's') {
        event.preventDefault();
        searchField.value?.focus();
    }
    else if (key === 'm' && bulkMarkPaid.value.visible) {
        event.preventDefault();
        void markPaidFrom(target);
    }
}
function markSelectedPaid() {
    actions.run('markPaid', selectedInvoiceIds.value);
}
/**
 * Under a status filter the paid rows leave the table, and the focused
 * checkbox can go with them; search is the nearest stable control.
 */
async function markPaidFrom(focused) {
    markSelectedPaid();
    await nextTick();
    if (!focused.isConnected)
        searchField.value?.focus();
}
/**
 * The phone status select is hidden by a container query once the workspace
 * widens, as on rotation. Its listbox is portaled outside the workspace, so
 * it would stay open with its trigger gone. Closing it and moving focus to
 * the checked segment keeps the open state and focus on a visible control.
 */
async function closeHiddenStatusSelect(entries) {
    if (!statusSelectOpen.value)
        return;
    if (!entries.some((entry) => entry.contentRect.width === 0))
        return;
    statusSelectOpen.value = false;
    await nextTick();
    const focused = document.activeElement;
    if (focused === document.body || statusSelect.value?.contains(focused)) {
        workspace.value
            ?.querySelector('.ledger-status-filter [aria-pressed="true"]')
            ?.focus();
    }
}
onMounted(() => {
    if (statusSelect.value && typeof ResizeObserver !== 'undefined') {
        statusSelectObserver = new ResizeObserver((entries) => {
            void closeHiddenStatusSelect(entries);
        });
        statusSelectObserver.observe(statusSelect.value);
    }
    // Storage can throw (blocked site data); the shortcuts then stay on.
    try {
        if (localStorage.getItem(SHORTCUTS_STORAGE_KEY) === 'off')
            singleKeyShortcuts.value = false;
    }
    catch {
        // Keep the default.
    }
    document.addEventListener('keydown', onShortcut);
});
watch(singleKeyShortcuts, (on) => {
    try {
        if (on)
            localStorage.removeItem(SHORTCUTS_STORAGE_KEY);
        else
            localStorage.setItem(SHORTCUTS_STORAGE_KEY, 'off');
    }
    catch {
        // The setting still applies for this visit.
    }
});
onBeforeUnmount(() => {
    statusSelectObserver?.disconnect();
    document.removeEventListener('keydown', onShortcut);
});
function exportInvoices() {
    const rows = table.value?.getPrePaginationRowModel().map((entry) => entry.row) ?? [];
    const url = URL.createObjectURL(new Blob([invoiceCsv(rows)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'invoices.csv';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 0);
    toast({
        title: 'Invoices exported',
        description: `${String(rows.length)} ${rows.length === 1 ? 'invoice' : 'invoices'} in the CSV`,
    });
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(status, {});
    __VLS_withDotValue(singleKeyShortcuts, {});
    __VLS_withDotValue(bulkMarkPaid, {});
    __VLS_withDotValue(sortDescription, {});
    __VLS_withDotValue(inspected, {});
    __VLS_withDotValue(actions, {});
    __VLS_withDotValue(refunding, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ref: "workspace",
        ...{ class: "ledger ledger-workspace" },
        'aria-labelledby': "ledger-workspace-title",
    });
    /** @type {__VLS_StyleScopedClasses['ledger']} */ ;
    /** @type {__VLS_StyleScopedClasses['ledger-workspace']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "ledger-workspace__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['ledger-workspace__heading']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "ledger-workspace-title",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostToolbar | typeof GhostToolbar} */
    GhostToolbar;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "ledger-workspace__actions" }, label: "Invoice tools",
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "ledger-workspace__actions" },
        label: "Invoice tools",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['ledger-workspace__actions']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ledger-preferences" },
        role: "group",
        'aria-label': "Preferences",
    });
    /** @type {__VLS_StyleScopedClasses['ledger-preferences']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: (`${__VLS_unwrap(prefix, {})}-shortcuts`),
    });
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        id: (`${__VLS_unwrap(prefix, {})}-shortcuts`), modelValue: (singleKeyShortcuts.value),
    }));
    const __VLS_8 = __VLS_7({
        id: (`${__VLS_unwrap(prefix, {})}-shortcuts`),
        modelValue: (singleKeyShortcuts.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: (`${__VLS_unwrap(prefix, {})}-view-only`),
    });
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        id: (`${__VLS_unwrap(prefix, {})}-view-only`), modelValue: (__VLS_unwrap(viewOnly, {})),
    }));
    const __VLS_13 = __VLS_12({
        id: (`${__VLS_unwrap(prefix, {})}-view-only`),
        modelValue: (__VLS_unwrap(viewOnly, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    const __VLS_16 = InvoiceCommands;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ 'onRun': {} }, ...{ 'onExportCsv': {} }, actions: (__VLS_unwrap(selectionActions, {})), selection: (__VLS_unwrap(selectionName, {})), triggerId: (`${__VLS_unwrap(prefix, {})}-commands`),
    }));
    const __VLS_18 = __VLS_17({
        ...{ 'onRun': {} },
        ...{ 'onExportCsv': {} },
        actions: (__VLS_unwrap(selectionActions, {})),
        selection: (__VLS_unwrap(selectionName, {})),
        triggerId: (`${__VLS_unwrap(prefix, {})}-commands`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    let __VLS_21;
    const __VLS_22 = {
        /** @type {typeof __VLS_21.run} */
        onRun: (runCommand),
    };
    void __VLS_22;
    const __VLS_23 = {
        /** @type {typeof __VLS_21.exportCsv} */
        onExportCsv: (exportInvoices),
    };
    void __VLS_23;
    var __VLS_19;
    var __VLS_20;
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        ...{ 'onClick': {} }, dataVariant: "outline",
    }));
    const __VLS_26 = __VLS_25({
        ...{ 'onClick': {} },
        dataVariant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    let __VLS_29;
    const __VLS_30 = {
        /** @type {typeof __VLS_29.click} */
        onClick: (exportInvoices),
    };
    void __VLS_30;
    var __VLS_27;
    var __VLS_28;
    const { default: __VLS_31 } = __VLS_nonNull(__VLS_27.slots);
    // @ts-ignore
    [prefix, prefix, prefix, prefix, prefix, singleKeyShortcuts, viewOnly, selectionActions, selectionName,];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ledger-metrics" },
        role: "group",
        'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-metrics-period`),
    });
    /** @type {__VLS_StyleScopedClasses['ledger-metrics']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: (`${__VLS_unwrap(prefix, {})}-metrics-period`),
        ...{ class: "ledger-metrics__period" },
    });
    /** @type {__VLS_StyleScopedClasses['ledger-metrics__period']} */ ;
    (__VLS_unwrap(metricsPeriod, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ledger-metrics__list" },
    });
    /** @type {__VLS_StyleScopedClasses['ledger-metrics__list']} */ ;
    const __VLS_32 = __VLS_tryAsConstant((__VLS_unwrap(metrics, {})));
    for (const [metric] of __VLS_vFor(__VLS_nonNull(__VLS_32))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (toggleMetric(metric.status));
                    // @ts-ignore
                    [prefix, prefix, metricsPeriod, metrics,];
                } },
            key: (metric.status),
            type: "button",
            ...{ class: "ledger-metrics__item" },
            'aria-pressed': (status.value === metric.status),
        });
        /** @type {__VLS_StyleScopedClasses['ledger-metrics__item']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "ledger-metrics__label" },
        });
        /** @type {__VLS_StyleScopedClasses['ledger-metrics__label']} */ ;
        (metric.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "ledger-amount ledger-metrics__amount" },
        });
        /** @type {__VLS_StyleScopedClasses['ledger-amount']} */ ;
        /** @type {__VLS_StyleScopedClasses['ledger-metrics__amount']} */ ;
        (metric.amount);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "ledger-metrics__count" },
        });
        /** @type {__VLS_StyleScopedClasses['ledger-metrics__count']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "ledger-visually-hidden" },
        });
        /** @type {__VLS_StyleScopedClasses['ledger-visually-hidden']} */ ;
        (metric.count);
        // @ts-ignore
        [status,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "ledger-visually-hidden" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['ledger-visually-hidden']} */ ;
    (__VLS_unwrap(metricAnnouncement, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        'data-part': "root",
        ...{ class: "ledger-table" },
    });
    /** @type {__VLS_StyleScopedClasses['ledger-table']} */ ;
    let __VLS_33;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        // @ts-ignore
        ref: "invoiceTable", globalFilter: (__VLS_unwrap(search, {})), sorting: (__VLS_unwrap(sorting, {})), pagination: (__VLS_unwrap(pagination, {})), selectedRowIds: (__VLS_unwrap(selectedRowIds, {})), data: (__VLS_unwrap(visibleInvoices, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), enableRowSelection: true, 'aria-label': "Invoices",
    }));
    const __VLS_35 = __VLS_34({
        ref: "invoiceTable",
        globalFilter: (__VLS_unwrap(search, {})),
        sorting: (__VLS_unwrap(sorting, {})),
        pagination: (__VLS_unwrap(pagination, {})),
        selectedRowIds: (__VLS_unwrap(selectedRowIds, {})),
        data: (__VLS_unwrap(visibleInvoices, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        enableRowSelection: true,
        'aria-label': "Invoices",
    }, ...__VLS_functionalComponentArgsRest(__VLS_34));
    var __VLS_36;
    const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
    let __VLS_39;
    /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
    GhostDataTablePreset;
    // @ts-ignore
    const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
        // @ts-ignore
        columns: (__VLS_unwrap(columns, {})), layoutSlots: (['toolbarStart', 'toolbarEnd', 'bulkActions', 'emptyActions', 'footer',]), containHorizontal: true, scrollLabel: "Invoices table scroll region", emptyTitle: (__VLS_unwrap(emptyTitle, {})),
    }));
    const __VLS_41 = __VLS_40({
        columns: (__VLS_unwrap(columns, {})),
        layoutSlots: ([
            'toolbarStart',
            'toolbarEnd',
            'bulkActions',
            'emptyActions',
            'footer',
        ]),
        containHorizontal: true,
        scrollLabel: "Invoices table scroll region",
        emptyTitle: (__VLS_unwrap(emptyTitle, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_40));
    var __VLS_42;
    const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
    {
        const { toolbarStart: __VLS_45 } = __VLS_nonNull(__VLS_42.slots);
        let __VLS_46;
        /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
        GhostSegmentedControl;
        // @ts-ignore
        const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
            // @ts-ignore
            modelValue: (status.value), ...{ class: "ledger-status-filter" }, deselectable: (false), 'aria-label': "Invoice status",
        }));
        const __VLS_48 = __VLS_47({
            modelValue: (status.value),
            ...{ class: "ledger-status-filter" },
            deselectable: (false),
            'aria-label': "Invoice status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_47));
        /** @type {__VLS_StyleScopedClasses['ledger-status-filter']} */ ;
        var __VLS_49;
        const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
        const __VLS_52 = __VLS_tryAsConstant((__VLS_unwrap(invoiceStatuses, {})));
        for (const [value] of __VLS_vFor(__VLS_nonNull(__VLS_52))) {
            let __VLS_53;
            /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
            GhostSegmentedControlItem;
            // @ts-ignore
            const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
                // @ts-ignore
                key: (value), value: (value),
            }));
            const __VLS_55 = __VLS_54({
                key: (value),
                value: (value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_54));
            var __VLS_56;
            const { default: __VLS_58 } = __VLS_nonNull(__VLS_56.slots);
            (value);
            // @ts-ignore
            [status, metricAnnouncement, search, sorting, pagination, selectedRowIds, visibleInvoices, columns, columns, emptyTitle, invoiceStatuses,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "statusSelect",
            ...{ class: "ledger-status-select" },
        });
        /** @type {__VLS_StyleScopedClasses['ledger-status-select']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (`${__VLS_unwrap(prefix, {})}-status-label`),
        });
        let __VLS_59;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
            // @ts-ignore
            modelValue: (status.value), open: (__VLS_unwrap(statusSelectOpen, {})),
        }));
        const __VLS_61 = __VLS_60({
            modelValue: (status.value),
            open: (__VLS_unwrap(statusSelectOpen, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_60));
        var __VLS_62;
        const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
        let __VLS_65;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
            // @ts-ignore
            'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-status-label`),
        }));
        const __VLS_67 = __VLS_66({
            'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-status-label`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_66));
        var __VLS_68;
        const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
        let __VLS_71;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
        // @ts-ignore
        }));
        const __VLS_73 = __VLS_72({}, ...__VLS_functionalComponentArgsRest(__VLS_72));
        // @ts-ignore
        [prefix, prefix, status, statusSelectOpen,];
        let __VLS_76;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
            // @ts-ignore
            ...{ class: "ledger ledger-popover" }, placement: "bottom-start", offset: (6),
        }));
        const __VLS_78 = __VLS_77({
            ...{ class: "ledger ledger-popover" },
            placement: "bottom-start",
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_77));
        /** @type {__VLS_StyleScopedClasses['ledger']} */ ;
        /** @type {__VLS_StyleScopedClasses['ledger-popover']} */ ;
        var __VLS_79;
        const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
        const __VLS_82 = __VLS_tryAsConstant((__VLS_unwrap(invoiceStatuses, {})));
        for (const [value] of __VLS_vFor(__VLS_nonNull(__VLS_82))) {
            let __VLS_83;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
                // @ts-ignore
                key: (value), value: (value),
            }));
            const __VLS_85 = __VLS_84({
                key: (value),
                value: (value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_84));
            var __VLS_86;
            const { default: __VLS_88 } = __VLS_nonNull(__VLS_86.slots);
            (value);
            // @ts-ignore
            [invoiceStatuses,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { search: __VLS_89 } = __VLS_nonNull(__VLS_42.slots);
        const [{ value, setValue, disabled }] = __VLS_vSlot(__VLS_nonNull(__VLS_89));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "ledger-search" },
        });
        /** @type {__VLS_StyleScopedClasses['ledger-search']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        let __VLS_90;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_91 = __VLS_asFunctionalComponent1(__VLS_90, new __VLS_90({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...{ 'onKeydown': {} }, ref: "searchField", type: "search", modelValue: (value), disabled: (disabled), placeholder: "Invoice or customer", 'aria-keyshortcuts': (singleKeyShortcuts.value ? 'S' : undefined),
        }));
        const __VLS_92 = __VLS_91({
            ...{ 'onUpdate:modelValue': {} },
            ...{ 'onKeydown': {} },
            ref: "searchField",
            type: "search",
            modelValue: (value),
            disabled: (disabled),
            placeholder: "Invoice or customer",
            'aria-keyshortcuts': (singleKeyShortcuts.value ? 'S' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_91));
        let __VLS_95;
        const __VLS_96 = {
            /** @type {typeof __VLS_95.'update:modelValue'} */
            'onUpdate:modelValue': (setValue),
        };
        void __VLS_96;
        const __VLS_97 = {
            /** @type {typeof __VLS_95.keydown} */
            onKeydown: (focusFirstResult),
        };
        void __VLS_97;
        var __VLS_93;
        var __VLS_94;
        // @ts-ignore
        [singleKeyShortcuts,];
    }
    {
        const { toolbarEnd: __VLS_98 } = __VLS_nonNull(__VLS_42.slots);
        let __VLS_99;
        /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
        GhostDatePicker;
        // @ts-ignore
        const __VLS_100 = __VLS_asFunctionalComponent1(__VLS_99, new __VLS_99({
            // @ts-ignore
            modelValue: (__VLS_unwrap(dateRange, {})), selectionMode: "range", today: (__VLS_unwrap(calendarToday, {})),
        }));
        const __VLS_101 = __VLS_100({
            modelValue: (__VLS_unwrap(dateRange, {})),
            selectionMode: "range",
            today: (__VLS_unwrap(calendarToday, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_100));
        var __VLS_102;
        {
            const { default: __VLS_104 } = __VLS_nonNull(__VLS_102.slots);
            const [picker] = __VLS_vSlot(__VLS_nonNull(__VLS_104));
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "ledger-date-filter" },
            });
            /** @type {__VLS_StyleScopedClasses['ledger-date-filter']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                id: (`${__VLS_unwrap(prefix, {})}-issued-label`),
            });
            let __VLS_105;
            /** @ts-ignore @type { | typeof GhostDatePickerTrigger | typeof GhostDatePickerTrigger} */
            GhostDatePickerTrigger;
            // @ts-ignore
            const __VLS_106 = __VLS_asFunctionalComponent1(__VLS_105, new __VLS_105({
                // @ts-ignore
                ...{ class: "ledger-date-button" }, 'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-issued-label ${__VLS_unwrap(prefix, {})}-issued-value`),
            }));
            const __VLS_107 = __VLS_106({
                ...{ class: "ledger-date-button" },
                'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-issued-label ${__VLS_unwrap(prefix, {})}-issued-value`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_106));
            /** @type {__VLS_StyleScopedClasses['ledger-date-button']} */ ;
            var __VLS_108;
            const { default: __VLS_110 } = __VLS_nonNull(__VLS_108.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                'aria-hidden': "true",
                focusable: "false",
                width: "16",
                height: "16",
                viewBox: "0 0 16 16",
                fill: "none",
                stroke: "currentColor",
                'stroke-width': "1.5",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
                x: "2",
                y: "3",
                width: "12",
                height: "11",
                rx: "1.5",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M2 6.5h12M5.5 1.5v3M10.5 1.5v3",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                id: (`${__VLS_unwrap(prefix, {})}-issued-value`),
            });
            (__VLS_unwrap(dateRangeText, {}));
            // @ts-ignore
            [prefix, prefix, prefix, prefix, dateRange, calendarToday, dateRangeText,];
            let __VLS_111;
            /** @ts-ignore @type { | typeof GhostDatePickerContent | typeof GhostDatePickerContent} */
            GhostDatePickerContent;
            // @ts-ignore
            const __VLS_112 = __VLS_asFunctionalComponent1(__VLS_111, new __VLS_111({
                // @ts-ignore
                ...{ class: "ledger ledger-popover" },
            }));
            const __VLS_113 = __VLS_112({
                ...{ class: "ledger ledger-popover" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_112));
            /** @type {__VLS_StyleScopedClasses['ledger']} */ ;
            /** @type {__VLS_StyleScopedClasses['ledger-popover']} */ ;
            var __VLS_114;
            const { default: __VLS_116 } = __VLS_nonNull(__VLS_114.slots);
            let __VLS_117;
            /** @ts-ignore @type { | typeof GhostDatePickerCalendar} */
            GhostDatePickerCalendar;
            // @ts-ignore
            const __VLS_118 = __VLS_asFunctionalComponent1(__VLS_117, new __VLS_117({
            // @ts-ignore
            }));
            const __VLS_119 = __VLS_118({}, ...__VLS_functionalComponentArgsRest(__VLS_118));
            if (picker.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "ledger-date-actions" },
                });
                /** @type {__VLS_StyleScopedClasses['ledger-date-actions']} */ ;
                let __VLS_122;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_123 = __VLS_asFunctionalComponent1(__VLS_122, new __VLS_122({
                    // @ts-ignore
                    ...{ 'onClick': {} }, dataVariant: "ghost",
                }));
                const __VLS_124 = __VLS_123({
                    ...{ 'onClick': {} },
                    dataVariant: "ghost",
                }, ...__VLS_functionalComponentArgsRest(__VLS_123));
                let __VLS_127;
                const __VLS_128 = {
                    /** @type {typeof __VLS_127.click} */
                    onClick: (...[$event]) => {
                        void $event;
                        if (!(picker.value))
                            throw 0;
                        return (clearDates(picker));
                        // @ts-ignore
                        [];
                    },
                };
                void __VLS_128;
                var __VLS_125;
                var __VLS_126;
                const { default: __VLS_129 } = __VLS_nonNull(__VLS_125.slots);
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
    }
    {
        const { emptyActions: __VLS_130 } = __VLS_nonNull(__VLS_42.slots);
        let __VLS_131;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_132 = __VLS_asFunctionalComponent1(__VLS_131, new __VLS_131({
            // @ts-ignore
            ...{ 'onClick': {} }, dataVariant: "outline",
        }));
        const __VLS_133 = __VLS_132({
            ...{ 'onClick': {} },
            dataVariant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_132));
        let __VLS_136;
        const __VLS_137 = {
            /** @type {typeof __VLS_136.click} */
            onClick: (clearFilters),
        };
        void __VLS_137;
        var __VLS_134;
        var __VLS_135;
        const { default: __VLS_138 } = __VLS_nonNull(__VLS_134.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { bulkActions: __VLS_139 } = __VLS_nonNull(__VLS_42.slots);
        const [{ selectedCount, clearSelection }] = __VLS_vSlot(__VLS_nonNull(__VLS_139));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (selectionSummary(selectedCount));
        let __VLS_140;
        /** @ts-ignore @type { | typeof GhostToolbar | typeof GhostToolbar} */
        GhostToolbar;
        // @ts-ignore
        const __VLS_141 = __VLS_asFunctionalComponent1(__VLS_140, new __VLS_140({
            // @ts-ignore
            ...{ class: "ledger-bulk-actions" }, label: "Selected invoice actions",
        }));
        const __VLS_142 = __VLS_141({
            ...{ class: "ledger-bulk-actions" },
            label: "Selected invoice actions",
        }, ...__VLS_functionalComponentArgsRest(__VLS_141));
        /** @type {__VLS_StyleScopedClasses['ledger-bulk-actions']} */ ;
        var __VLS_143;
        const { default: __VLS_145 } = __VLS_nonNull(__VLS_143.slots);
        let __VLS_146;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_147 = __VLS_asFunctionalComponent1(__VLS_146, new __VLS_146({
            // @ts-ignore
            ...{ 'onClick': {} }, dataVariant: "outline", 'aria-disabled': (!bulkMarkPaid.value.enabled), 'aria-keyshortcuts': (singleKeyShortcuts.value ? 'M' : undefined),
        }));
        const __VLS_148 = __VLS_147({
            ...{ 'onClick': {} },
            dataVariant: "outline",
            'aria-disabled': (!bulkMarkPaid.value.enabled),
            'aria-keyshortcuts': (singleKeyShortcuts.value ? 'M' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_147));
        let __VLS_151;
        const __VLS_152 = {
            /** @type {typeof __VLS_151.click} */
            onClick: (markSelectedPaid),
        };
        void __VLS_152;
        var __VLS_149;
        var __VLS_150;
        const { default: __VLS_153 } = __VLS_nonNull(__VLS_149.slots);
        (bulkMarkPaid.value.label);
        // @ts-ignore
        [singleKeyShortcuts, bulkMarkPaid, bulkMarkPaid,];
        let __VLS_154;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_155 = __VLS_asFunctionalComponent1(__VLS_154, new __VLS_154({
            // @ts-ignore
            ...{ 'onClick': {} }, dataVariant: "ghost",
        }));
        const __VLS_156 = __VLS_155({
            ...{ 'onClick': {} },
            dataVariant: "ghost",
        }, ...__VLS_functionalComponentArgsRest(__VLS_155));
        let __VLS_159;
        const __VLS_160 = {
            /** @type {typeof __VLS_159.click} */
            onClick: (clearSelection),
        };
        void __VLS_160;
        var __VLS_157;
        var __VLS_158;
        const { default: __VLS_161 } = __VLS_nonNull(__VLS_157.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { id: __VLS_162 } = __VLS_nonNull(__VLS_42.slots);
        const [{ row, value }] = __VLS_vSlot(__VLS_nonNull(__VLS_162));
        let __VLS_163;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_164 = __VLS_asFunctionalComponent1(__VLS_163, new __VLS_163({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ class: "ledger-invoice-id" }, dataVariant: "ghost", 'aria-haspopup': "dialog",
        }));
        const __VLS_165 = __VLS_164({
            ...{ 'onClick': {} },
            ...{ class: "ledger-invoice-id" },
            dataVariant: "ghost",
            'aria-haspopup': "dialog",
        }, ...__VLS_functionalComponentArgsRest(__VLS_164));
        let __VLS_168;
        const __VLS_169 = {
            /** @type {typeof __VLS_168.click} */
            onClick: (...[$event]) => {
                void $event;
                return (inspect(row, $event.currentTarget));
                // @ts-ignore
                [];
            },
        };
        void __VLS_169;
        /** @type {__VLS_StyleScopedClasses['ledger-invoice-id']} */ ;
        var __VLS_166;
        var __VLS_167;
        const { default: __VLS_170 } = __VLS_nonNull(__VLS_166.slots);
        (value);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { issued: __VLS_171 } = __VLS_nonNull(__VLS_42.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_171));
        __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
            datetime: (value),
            ...{ class: "ledger-issued" },
        });
        /** @type {__VLS_StyleScopedClasses['ledger-issued']} */ ;
        (__VLS_unwrap(formatIssued, {})(value));
        // @ts-ignore
        [formatIssued,];
    }
    {
        const { status: __VLS_172 } = __VLS_nonNull(__VLS_42.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_172));
        let __VLS_173;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_174 = __VLS_asFunctionalComponent1(__VLS_173, new __VLS_173({
            // @ts-ignore
            dataTone: (tone(value)), ...{ class: "ledger-status" },
        }));
        const __VLS_175 = __VLS_174({
            dataTone: (tone(value)),
            ...{ class: "ledger-status" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_174));
        /** @type {__VLS_StyleScopedClasses['ledger-status']} */ ;
        var __VLS_176;
        const { default: __VLS_178 } = __VLS_nonNull(__VLS_176.slots);
        (value);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { amountCents: __VLS_179 } = __VLS_nonNull(__VLS_42.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_179));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "ledger-amount ledger-cell-amount" },
        });
        /** @type {__VLS_StyleScopedClasses['ledger-amount']} */ ;
        /** @type {__VLS_StyleScopedClasses['ledger-cell-amount']} */ ;
        (__VLS_unwrap(formatAmount, {})(value));
        // @ts-ignore
        [formatAmount,];
    }
    {
        const { actions: __VLS_180 } = __VLS_nonNull(__VLS_42.slots);
        const [{ row }] = __VLS_vSlot(__VLS_nonNull(__VLS_180));
        let __VLS_181;
        /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
        GhostDropdownMenu;
        // @ts-ignore
        const __VLS_182 = __VLS_asFunctionalComponent1(__VLS_181, new __VLS_181({
        // @ts-ignore
        }));
        const __VLS_183 = __VLS_182({}, ...__VLS_functionalComponentArgsRest(__VLS_182));
        var __VLS_184;
        const { default: __VLS_186 } = __VLS_nonNull(__VLS_184.slots);
        let __VLS_187;
        /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
        GhostDropdownMenuTrigger;
        // @ts-ignore
        const __VLS_188 = __VLS_asFunctionalComponent1(__VLS_187, new __VLS_187({
            // @ts-ignore
            id: (`${__VLS_unwrap(prefix, {})}-menu-${row.id}`), as: (__VLS_unwrap(GhostButton, {})), dataVariant: "ghost", 'aria-label': (`Actions for ${row.id}`),
        }));
        const __VLS_189 = __VLS_188({
            id: (`${__VLS_unwrap(prefix, {})}-menu-${row.id}`),
            as: (__VLS_unwrap(GhostButton, {})),
            dataVariant: "ghost",
            'aria-label': (`Actions for ${row.id}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_188));
        var __VLS_190;
        const { default: __VLS_192 } = __VLS_nonNull(__VLS_190.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            'data-part': "icon",
            'aria-hidden': "true",
            focusable: "false",
            width: "16",
            height: "16",
            viewBox: "0 0 16 16",
            fill: "currentColor",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            cx: "3",
            cy: "8",
            r: "1.5",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            cx: "8",
            cy: "8",
            r: "1.5",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            cx: "13",
            cy: "8",
            r: "1.5",
        });
        // @ts-ignore
        [prefix, GhostButton,];
        let __VLS_193;
        /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
        GhostDropdownMenuContent;
        // @ts-ignore
        const __VLS_194 = __VLS_asFunctionalComponent1(__VLS_193, new __VLS_193({
            // @ts-ignore
            ...{ class: "ledger ledger-popover" }, placement: "bottom-end",
        }));
        const __VLS_195 = __VLS_194({
            ...{ class: "ledger ledger-popover" },
            placement: "bottom-end",
        }, ...__VLS_functionalComponentArgsRest(__VLS_194));
        /** @type {__VLS_StyleScopedClasses['ledger']} */ ;
        /** @type {__VLS_StyleScopedClasses['ledger-popover']} */ ;
        var __VLS_196;
        const { default: __VLS_198 } = __VLS_nonNull(__VLS_196.slots);
        const __VLS_199 = __VLS_tryAsConstant((actionStates([row.id])));
        for (const [action] of __VLS_vFor(__VLS_nonNull(__VLS_199))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (action.id),
            });
            if (action.visible) {
                let __VLS_200;
                /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
                GhostDropdownMenuItem;
                // @ts-ignore
                const __VLS_201 = __VLS_asFunctionalComponent1(__VLS_200, new __VLS_200({
                    // @ts-ignore
                    ...{ 'onSelect': {} }, disabled: (!action.enabled), 'aria-haspopup': (action.id === 'refund' ? 'dialog' : undefined),
                }));
                const __VLS_202 = __VLS_201({
                    ...{ 'onSelect': {} },
                    disabled: (!action.enabled),
                    'aria-haspopup': (action.id === 'refund' ? 'dialog' : undefined),
                }, ...__VLS_functionalComponentArgsRest(__VLS_201));
                let __VLS_205;
                const __VLS_206 = {
                    /** @type {typeof __VLS_205.select} */
                    onSelect: (...[$event]) => {
                        void $event;
                        if (!(action.visible))
                            throw 0;
                        return (runRowAction(action.id, row.id));
                        // @ts-ignore
                        [];
                    },
                };
                void __VLS_206;
                var __VLS_203;
                var __VLS_204;
                const { default: __VLS_207 } = __VLS_nonNull(__VLS_203.slots);
                (action.label);
                // @ts-ignore
                [];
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
    }
    {
        const { footer: __VLS_208 } = __VLS_nonNull(__VLS_42.slots);
        const [{ pagination: page, pageCount, rowCount, setPageIndex }] = __VLS_vSlot(__VLS_nonNull(__VLS_208));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "ledger-footer-count" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['ledger-footer-count']} */ ;
        (rowCount);
        (rowCount === 1 ? 'invoice' : 'invoices');
        if (sortDescription.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (sortDescription.value);
        }
        if (rowCount > 0) {
            let __VLS_209;
            /** @ts-ignore @type { | typeof GhostPagination} */
            GhostPagination;
            // @ts-ignore
            const __VLS_210 = __VLS_asFunctionalComponent1(__VLS_209, new __VLS_209({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, modelValue: (page.pageIndex), pageCount: (pageCount), 'aria-label': "Invoice pages",
            }));
            const __VLS_211 = __VLS_210({
                ...{ 'onUpdate:modelValue': {} },
                modelValue: (page.pageIndex),
                pageCount: (pageCount),
                'aria-label': "Invoice pages",
            }, ...__VLS_functionalComponentArgsRest(__VLS_210));
            let __VLS_214;
            const __VLS_215 = {
                /** @type {typeof __VLS_214.'update:modelValue'} */
                'onUpdate:modelValue': (setPageIndex),
            };
            void __VLS_215;
            var __VLS_212;
            var __VLS_213;
        }
        // @ts-ignore
        [sortDescription, sortDescription,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_216;
    /** @ts-ignore @type { | typeof GhostDrawer | typeof GhostDrawer} */
    GhostDrawer;
    // @ts-ignore
    const __VLS_217 = __VLS_asFunctionalComponent1(__VLS_216, new __VLS_216({
        // @ts-ignore
        ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(inspectorOpen, {})),
    }));
    const __VLS_218 = __VLS_217({
        ...{ 'onUpdate:open': {} },
        open: (__VLS_unwrap(inspectorOpen, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_217));
    let __VLS_221;
    const __VLS_222 = {
        /** @type {typeof __VLS_221.'update:open'} */
        'onUpdate:open': (setInspectorOpen),
    };
    void __VLS_222;
    var __VLS_219;
    var __VLS_220;
    const { default: __VLS_223 } = __VLS_nonNull(__VLS_219.slots);
    if (inspected.value) {
        const __VLS_224 = InvoiceInspector;
        // @ts-ignore
        const __VLS_225 = __VLS_asFunctionalComponent1(__VLS_224, new __VLS_224({
            // @ts-ignore
            ...{ 'onRefund': {} }, ...{ 'onMarkPaid': {} }, ...{ 'onRemind': {} }, invoice: (inspected.value), viewOnly: (__VLS_unwrap(viewOnly, {})),
        }));
        const __VLS_226 = __VLS_225({
            ...{ 'onRefund': {} },
            ...{ 'onMarkPaid': {} },
            ...{ 'onRemind': {} },
            invoice: (inspected.value),
            viewOnly: (__VLS_unwrap(viewOnly, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_225));
        let __VLS_229;
        const __VLS_230 = {
            /** @type {typeof __VLS_229.refund} */
            onRefund: (recordRefund),
        };
        void __VLS_230;
        const __VLS_231 = {
            /** @type {typeof __VLS_229.markPaid} */
            onMarkPaid: ((id) => actions.value.run('markPaid', [id])),
        };
        void __VLS_231;
        const __VLS_232 = {
            /** @type {typeof __VLS_229.remind} */
            onRemind: ((id) => actions.value.run('remind', [id])),
        };
        void __VLS_232;
        var __VLS_227;
        var __VLS_228;
    }
    // @ts-ignore
    [viewOnly, inspectorOpen, inspected, inspected, actions, actions,];
    let __VLS_233;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_234 = __VLS_asFunctionalComponent1(__VLS_233, new __VLS_233({
        // @ts-ignore
        ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(refundOpen, {})),
    }));
    const __VLS_235 = __VLS_234({
        ...{ 'onUpdate:open': {} },
        open: (__VLS_unwrap(refundOpen, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_234));
    let __VLS_238;
    const __VLS_239 = {
        /** @type {typeof __VLS_238.'update:open'} */
        'onUpdate:open': (setRefundOpen),
    };
    void __VLS_239;
    var __VLS_236;
    var __VLS_237;
    const { default: __VLS_240 } = __VLS_nonNull(__VLS_236.slots);
    if (refunding.value) {
        const __VLS_241 = InvoiceRefundDialogContent;
        // @ts-ignore
        const __VLS_242 = __VLS_asFunctionalComponent1(__VLS_241, new __VLS_241({
            // @ts-ignore
            ...{ 'onConfirm': {} }, reason: (__VLS_unwrap(refundReason, {})), invoice: (refunding.value), returnFocus: (refundReturnFocus),
        }));
        const __VLS_243 = __VLS_242({
            ...{ 'onConfirm': {} },
            reason: (__VLS_unwrap(refundReason, {})),
            invoice: (refunding.value),
            returnFocus: (refundReturnFocus),
        }, ...__VLS_functionalComponentArgsRest(__VLS_242));
        let __VLS_246;
        const __VLS_247 = {
            /** @type {typeof __VLS_246.confirm} */
            onConfirm: (confirmRefund),
        };
        void __VLS_247;
        var __VLS_244;
        var __VLS_245;
    }
    // @ts-ignore
    [refundOpen, refunding, refunding, refundReason,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
