<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useId,
  useTemplateRef,
  watch,
} from 'vue'
import {
  CalendarDate,
  GhostBadge,
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  GhostDatePicker,
  GhostDatePickerCalendar,
  GhostDatePickerContent,
  GhostDatePickerTrigger,
  GhostDialog,
  GhostDrawer,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostInput,
  GhostPagination,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostSwitch,
  GhostToolbar,
  defineDataTableColumns,
  useGhostToast,
  type DataTableRowId,
  type DataTableColumnSort,
  type GhostDataTableExposed,
  type GhostDatePickerValue,
  type GhostInputExposed,
} from '@ghostvue/vue'

import {
  invoiceActionIds,
  useInvoiceActions,
  type BillingRole,
  type InvoiceActionId,
} from '../billing-ops/invoice-actions'
import {
  formatAmount,
  formatIssued,
  formatIssuedRange,
  initialInvoices,
  invoiceCsv,
  invoiceStatuses,
  invoiceStatusTones,
  withPayment,
  withRefund,
  withReminder,
  type Invoice,
  type InvoiceStatus,
} from '../billing-ops/invoices'
import InvoiceCommands from './InvoiceCommands.vue'
import InvoiceInspector from './InvoiceInspector.vue'
import InvoiceRefundDialogContent from './InvoiceRefundDialogContent.vue'
import './billing-headless.css'

const { toast } = useGhostToast()
const invoices = shallowRef(initialInvoices)
const table = useTemplateRef<GhostDataTableExposed<Invoice>>('invoiceTable')
const searchField = useTemplateRef<GhostInputExposed>('searchField')
const workspace = useTemplateRef<HTMLElement>('workspace')
const statusSelect = useTemplateRef<HTMLElement>('statusSelect')
const statusSelectOpen = ref(false)
let statusSelectObserver: ResizeObserver | undefined
/*
 * S and M are single-character shortcuts, which speech input and screen
 * reader quick navigation can trigger by accident (WCAG 2.1.4). The switch in
 * the header turns them off. The choice is kept in this browser so a reader
 * who turned them off does not meet them again on the next visit. It starts
 * on to match the server render and is corrected after mount.
 */
const SHORTCUTS_STORAGE_KEY = 'ghostvue:billing-single-key-shortcuts'
const singleKeyShortcuts = ref(true)
const search = ref('')
const sorting = ref<DataTableColumnSort[]>([])
const status = ref<string | undefined>('All')
const dateRange = shallowRef<GhostDatePickerValue>(null)
const selectedRowIds = ref<DataTableRowId[]>([])
const pagination = ref({ pageIndex: 1, pageSize: 10 })
const inspectedId = ref<string>()
const inspectorOpen = ref(false)
let inspectorOpener: HTMLElement | null = null
const refundId = ref<string>()
const refundOpen = ref(false)
const refundReason = ref('')
let refundFromCommands = false
/** The View only switch stands in for a role the server would send. */
const viewOnly = ref(false)
const role = computed<BillingRole>(() =>
  viewOnly.value ? 'viewer' : 'manager',
)
const prefix = useId()
const calendarToday = new CalendarDate(2026, 11, 18)

const helper = defineDataTableColumns<Invoice>()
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
] as const

const sortDescription = computed(() => {
  const sort = sorting.value[0]
  if (!sort) return undefined
  const heading = columns.find((column) => column.id === sort.id)?.header
  return heading
    ? `Sorted by ${heading}, ${sort.desc ? 'descending' : 'ascending'}`
    : undefined
})

// The date button shows the committed range as its visible text, so the
// toolbar needs no From and To fields to say what is filtered.
const dateRangeText = computed(() => {
  const range = dateRange.value
  return range && 'start' in range
    ? formatIssuedRange(range.start.toString(), range.end.toString())
    : 'Any date'
})

/** Invoices inside the committed Issued range, before status and search. */
const invoicesInRange = computed(() => {
  const range = dateRange.value
  const start = range && 'start' in range ? range.start.toString() : undefined
  const end = range && 'end' in range ? range.end.toString() : undefined
  return invoices.value.filter(
    (invoice) =>
      (start === undefined || invoice.issued >= start) &&
      (end === undefined || invoice.issued <= end),
  )
})

const visibleInvoices = computed(() =>
  status.value === 'All'
    ? invoicesInRange.value
    : invoicesInRange.value.filter(
        (invoice) => invoice.status === status.value,
      ),
)
/**
 * Empty-state title that names each active filter, so a zero-result table
 * says what to undo: "No Past due invoices match “zzz”".
 */
const emptyTitle = computed(() => {
  const statusPart = status.value === 'All' ? '' : `${String(status.value)} `
  const range = dateRange.value
  const issuedPart =
    range && 'start' in range ? ` issued ${dateRangeText.value}` : ''
  const query = search.value.trim()
  const searchPart = query ? ` match “${query}”` : ''
  return `No ${statusPart}invoices${issuedPart}${searchPart}`
})

/**
 * Selected invoices that no filter currently shows. The selection is kept
 * while filters change (clearing it on every keystroke would lose work), so
 * the bulk bar says how much of it is out of view: Mark paid still acts on
 * those rows.
 */
const hiddenSelectedCount = computed(() => {
  const shown = new Set(
    table.value?.getPrePaginationRowModel().map((entry) => entry.rowId) ?? [],
  )
  return selectedRowIds.value.filter((id) => !shown.has(id)).length
})

function selectionSummary(selectedCount: number): string {
  const hidden = hiddenSelectedCount.value
  if (!hidden) return `${String(selectedCount)} selected`
  return hidden === selectedCount
    ? `${String(selectedCount)} selected, hidden by filters`
    : `${String(selectedCount)} selected, ${String(hidden)} hidden by filters`
}

const inspected = computed(() =>
  invoices.value.find((invoice) => invoice.id === inspectedId.value),
)
const refunding = computed(() =>
  invoices.value.find((invoice) => invoice.id === refundId.value),
)

/**
 * The period the metrics cover: the committed Issued range, or the span of
 * all invoices when no range is set. Stated on screen so a total never reads
 * as all-time when the table is narrowed to a few days.
 */
const metricsPeriod = computed(() => {
  const range = dateRange.value
  if (range && 'start' in range)
    return formatIssuedRange(range.start.toString(), range.end.toString())
  const dates = invoices.value.map((invoice) => invoice.issued).sort()
  const first = dates[0]
  const last = dates.at(-1)
  return first && last ? formatIssuedRange(first, last) : 'No invoices'
})

function invoiceCount(count: number): string {
  return `${String(count)} ${count === 1 ? 'invoice' : 'invoices'}`
}

/**
 * Totals follow the Issued range but not the status filter or search, so
 * choosing one metric never zeroes the others. Each metric is a shortcut to
 * the status filter with the same value.
 */
const metrics = computed(() =>
  (
    [
      { label: 'Paid', status: 'Paid' },
      { label: 'Past due', status: 'Past due' },
      { label: 'Drafts', status: 'Draft' },
    ] as const
  ).map((metric) => {
    const matching = invoicesInRange.value.filter(
      (invoice) => invoice.status === metric.status,
    )
    const amount = formatAmount(
      matching.reduce((sum, invoice) => sum + invoice.amountCents, 0),
    )
    const count = invoiceCount(matching.length)
    return {
      ...metric,
      amount,
      count,
    }
  }),
)
const metricAnnouncement = ref('')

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
      if (invoice) void openRefund(invoice.id)
    },
  },
  onRefused: (reason) => {
    toast({
      title: 'Nothing changed',
      description:
        reason === 'permission'
          ? 'You have view-only access to invoices.'
          : 'The invoice’s status no longer allows this.',
    })
  },
})

function actionStates(invoiceIds: readonly string[]) {
  return invoiceActionIds.map((id) => actions.state(id, invoiceIds))
}

const selectedInvoiceIds = computed(() => selectedRowIds.value.map(String))
const selectionActions = computed(() => actionStates(selectedInvoiceIds.value))
const bulkMarkPaid = computed(() =>
  actions.state('markPaid', selectedInvoiceIds.value),
)
const selectionName = computed(() => {
  const ids = selectedInvoiceIds.value
  return ids.length > 1 ? `${String(ids.length)} selected invoices` : ids[0]
})

watch([search, status, dateRange], () => {
  if (pagination.value.pageIndex !== 1)
    pagination.value = { ...pagination.value, pageIndex: 1 }
})

/**
 * Applies a metric's status filter, or returns to All when that metric is
 * already active, and announces the result. Focus stays on the metric.
 */
async function toggleMetric(value: InvoiceStatus): Promise<void> {
  status.value = status.value === value ? 'All' : value
  // Clear first so a repeated message is announced again.
  metricAnnouncement.value = ''
  await nextTick()
  metricAnnouncement.value =
    status.value === 'All'
      ? 'Showing all invoices'
      : `Showing ${value} invoices`
}

function tone(value: InvoiceStatus) {
  return invoiceStatusTones[value]
}

async function clearFilters(): Promise<void> {
  search.value = ''
  status.value = 'All'
  dateRange.value = null
  await nextTick()
  searchField.value?.focus()
}

/** Removes the range and closes the calendar, which refocuses the date button. */
function clearDates(picker: { clear: () => void; close: () => void }): void {
  picker.clear()
  picker.close()
}

function inspect(invoice: Invoice, trigger: EventTarget | null): void {
  inspectorOpener = trigger instanceof HTMLElement ? trigger : null
  inspectedId.value = invoice.id
  inspectorOpen.value = true
}

async function setInspectorOpen(open: boolean): Promise<void> {
  inspectorOpen.value = open
  if (open) return
  const opener = inspectorOpener
  inspectorOpener = null
  await nextTick()
  // A refund can remove the opener from the filtered table while the drawer
  // still owns focus. Wait for the drawer to release the workspace first.
  if (
    !inspectorOpen.value &&
    !opener?.isConnected &&
    document.activeElement === document.body
  ) {
    searchField.value?.focus()
  }
}

/** Replaces the invoices whose ids are in `ids` with `change` applied. */
function updateInvoices(
  ids: ReadonlySet<string>,
  change: (invoice: Invoice) => Invoice,
): void {
  invoices.value = invoices.value.map((invoice) =>
    ids.has(invoice.id) ? change(invoice) : invoice,
  )
}

function idsOf(targets: readonly Invoice[]): Set<string> {
  return new Set(targets.map((invoice) => invoice.id))
}

function recordPayments(targets: readonly Invoice[]): void {
  updateInvoices(idsOf(targets), withPayment)
  const [first] = targets
  toast(
    targets.length === 1 && first
      ? { title: 'Invoice marked paid', description: `Invoice ${first.id}` }
      : { title: `${String(targets.length)} invoices marked paid` },
  )
}

function sendReminders(targets: readonly Invoice[]): void {
  updateInvoices(idsOf(targets), withReminder)
  const [first] = targets
  toast(
    targets.length === 1 && first
      ? { title: 'Reminder sent', description: `To ${first.email}` }
      : { title: `${String(targets.length)} reminders sent` },
  )
}

/** The refund itself, after the dialog in the drawer or the workspace. */
function recordRefund(id: string, reason: string): void {
  actions.perform('refund', [id], () => {
    updateInvoices(new Set([id]), (invoice) => withRefund(invoice, reason))
    toast({ title: 'Refund recorded', description: `Invoice ${id}` })
  })
}

function rowMenuTrigger(id: string): HTMLElement | null {
  const trigger = document.getElementById(`${prefix}-menu-${id}`)
  return trigger?.isConnected ? trigger : null
}

/**
 * Runs a row menu action, then puts focus back on that row's menu button.
 * The menu restores focus itself, but an action that changes the status can
 * filter the row out of the table, taking the button with it. Search is the
 * nearest stable control, as when a refund empties the drawer's opener.
 */
async function runRowAction(
  action: InvoiceActionId,
  id: string,
): Promise<void> {
  refundFromCommands = false
  // A refused action changes nothing, and a refund opens a dialog that takes
  // focus itself.
  if (!actions.run(action, [id]) || action === 'refund') return
  await nextTick()
  const trigger = rowMenuTrigger(id)
  if (trigger) trigger.focus({ preventScroll: true })
  else searchField.value?.focus()
}

/** Runs a palette command on the selection. The palette restores focus. */
function runCommand(action: InvoiceActionId): void {
  refundFromCommands = true
  actions.run(action, selectedInvoiceIds.value)
}

/** Download PDF is a sample action: the demo has no documents to serve. */
function downloadSamples(targets: readonly Invoice[]): void {
  const [first] = targets
  toast({
    title:
      targets.length === 1 && first
        ? `${first.id}.pdf`
        : `${String(targets.length)} PDFs`,
    description: 'Sample only: this demo does not generate PDFs.',
  })
}

/**
 * Opens the refund confirmation. Waits for the menu or palette to finish
 * closing, so the dialog opens with focus on the control it came from.
 */
async function openRefund(id: string): Promise<void> {
  await nextTick()
  refundOpener(id)?.focus({ preventScroll: true })
  refundId.value = id
  refundReason.value = ''
  refundOpen.value = true
}

/** The Commands button, or the row's menu button while its row is shown. */
function refundOpener(id: string): HTMLElement | null {
  return refundFromCommands
    ? document.getElementById(`${prefix}-commands`)
    : rowMenuTrigger(id)
}

function setRefundOpen(open: boolean): void {
  refundOpen.value = open
}

/**
 * Focus goes back to the control that opened the dialog. A confirmed refund
 * under the Paid filter removes its row, so search takes focus instead.
 */
function refundReturnFocus(): HTMLElement | null {
  const id = refundId.value
  return (id ? refundOpener(id) : null) ?? searchField.value?.element ?? null
}

function confirmRefund(): void {
  const id = refundId.value
  const reason = refundReason.value.trim()
  if (!id || !reason) return
  recordRefund(id, reason)
  refundOpen.value = false
}

/**
 * Enter in search moves to the first result's invoice ID, so a match is one
 * key away instead of a dozen Tab stops past the filters and sort buttons.
 * A search field outside a form has no Enter default to replace; Enter that
 * confirms an IME composition is left to the IME.
 */
function focusFirstResult(event: KeyboardEvent): void {
  if (event.isComposing) return
  const first =
    workspace.value?.querySelector<HTMLElement>('.ledger-invoice-id')
  if (!first) return
  event.preventDefault()
  first.focus()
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
])

function takesTypedText(target: Element): boolean {
  if (target instanceof HTMLInputElement)
    return !nonTextInputTypes.has(target.type)
  return (
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  )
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
function onShortcut(event: KeyboardEvent): void {
  if (
    !singleKeyShortcuts.value ||
    event.defaultPrevented ||
    event.isComposing ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey
  )
    return
  const root = workspace.value
  const target = event.target
  if (!root || !(target instanceof Element)) return
  if (target !== document.body && !root.contains(target)) return
  if (takesTypedText(target)) return

  const key = event.key.toLowerCase()
  if (key === 's') {
    event.preventDefault()
    searchField.value?.focus()
  } else if (key === 'm' && bulkMarkPaid.value.visible) {
    event.preventDefault()
    void markPaidFrom(target)
  }
}

function markSelectedPaid(): void {
  actions.run('markPaid', selectedInvoiceIds.value)
}

/**
 * Under a status filter the paid rows leave the table, and the focused
 * checkbox can go with them; search is the nearest stable control.
 */
async function markPaidFrom(focused: Element): Promise<void> {
  markSelectedPaid()
  await nextTick()
  if (!focused.isConnected) searchField.value?.focus()
}

/**
 * The phone status select is hidden by a container query once the workspace
 * widens, as on rotation. Its listbox is portaled outside the workspace, so
 * it would stay open with its trigger gone. Closing it and moving focus to
 * the checked segment keeps the open state and focus on a visible control.
 */
async function closeHiddenStatusSelect(
  entries: ResizeObserverEntry[],
): Promise<void> {
  if (!statusSelectOpen.value) return
  if (!entries.some((entry) => entry.contentRect.width === 0)) return
  statusSelectOpen.value = false
  await nextTick()
  const focused = document.activeElement
  if (focused === document.body || statusSelect.value?.contains(focused)) {
    workspace.value
      ?.querySelector<HTMLElement>(
        '.ledger-status-filter [aria-pressed="true"]',
      )
      ?.focus()
  }
}

onMounted(() => {
  if (statusSelect.value && typeof ResizeObserver !== 'undefined') {
    statusSelectObserver = new ResizeObserver((entries) => {
      void closeHiddenStatusSelect(entries)
    })
    statusSelectObserver.observe(statusSelect.value)
  }
  // Storage can throw (blocked site data); the shortcuts then stay on.
  try {
    if (localStorage.getItem(SHORTCUTS_STORAGE_KEY) === 'off')
      singleKeyShortcuts.value = false
  } catch {
    // Keep the default.
  }
  document.addEventListener('keydown', onShortcut)
})

watch(singleKeyShortcuts, (on) => {
  try {
    if (on) localStorage.removeItem(SHORTCUTS_STORAGE_KEY)
    else localStorage.setItem(SHORTCUTS_STORAGE_KEY, 'off')
  } catch {
    // The setting still applies for this visit.
  }
})

onBeforeUnmount(() => {
  statusSelectObserver?.disconnect()
  document.removeEventListener('keydown', onShortcut)
})

function exportInvoices(): void {
  const rows =
    table.value?.getPrePaginationRowModel().map((entry) => entry.row) ?? []
  const url = URL.createObjectURL(
    new Blob([invoiceCsv(rows)], { type: 'text/csv;charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'invoices.csv'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 0)
  toast({
    title: 'Invoices exported',
    description: `${String(rows.length)} ${rows.length === 1 ? 'invoice' : 'invoices'} in the CSV`,
  })
}
</script>

<template>
  <section
    ref="workspace"
    class="ledger ledger-workspace"
    aria-labelledby="ledger-workspace-title"
  >
    <header class="ledger-workspace__heading">
      <div>
        <h2 id="ledger-workspace-title">Invoices</h2>
        <p>Review balances, collect payments, and manage refunds.</p>
      </div>
      <GhostToolbar class="ledger-workspace__actions" label="Invoice tools">
        <div class="ledger-preferences" role="group" aria-label="Preferences">
          <div>
            <label :for="`${prefix}-shortcuts`">Single-key shortcuts</label>
            <GhostSwitch
              :id="`${prefix}-shortcuts`"
              v-model="singleKeyShortcuts"
            />
          </div>
          <!-- Try the screen as someone who may read invoices, not change them. -->
          <div>
            <label :for="`${prefix}-view-only`">View only</label>
            <GhostSwitch :id="`${prefix}-view-only`" v-model="viewOnly" />
          </div>
        </div>
        <InvoiceCommands
          :actions="selectionActions"
          :selection="selectionName"
          :trigger-id="`${prefix}-commands`"
          @run="runCommand"
          @export-csv="exportInvoices"
        />
        <GhostButton data-variant="outline" @click="exportInvoices"
          >Export CSV</GhostButton
        >
      </GhostToolbar>
    </header>

    <div
      class="ledger-metrics"
      role="group"
      :aria-labelledby="`${prefix}-metrics-period`"
    >
      <p :id="`${prefix}-metrics-period`" class="ledger-metrics__period">
        Invoices issued {{ metricsPeriod }}
      </p>
      <!--
        Toggle buttons rather than a radio group: the status filter above is
        already the single-choice control, and each metric is a shortcut into
        it that can also be switched off again.
      -->
      <div class="ledger-metrics__list">
        <button
          v-for="metric in metrics"
          :key="metric.status"
          type="button"
          class="ledger-metrics__item"
          :aria-pressed="status === metric.status"
          @click="toggleMetric(metric.status)"
        >
          <!--
            The name comes from the visible text, so speech input can say what
            is on screen. Each line is a block, which browsers separate with a
            space; the hidden word joins the count: "Past due $6,600.00 across
            2 invoices".
          -->
          <span class="ledger-metrics__label">{{ metric.label }}</span>
          <span class="ledger-amount ledger-metrics__amount">{{
            metric.amount
          }}</span>
          <span class="ledger-metrics__count"
            ><span class="ledger-visually-hidden">across </span
            >{{ metric.count }}</span
          >
        </button>
      </div>
      <p class="ledger-visually-hidden" role="status">
        {{ metricAnnouncement }}
      </p>
    </div>

    <!--
      Headless GhostDataTable renders no element of its own. This wrapper
      gives the table the same root part the themed table renders, so the
      stylesheet can make it the flexible middle of the app frame.
    -->
    <div data-part="root" class="ledger-table">
      <GhostDataTable
        ref="invoiceTable"
        v-model:global-filter="search"
        v-model:sorting="sorting"
        v-model:pagination="pagination"
        v-model:selected-row-ids="selectedRowIds"
        :data="visibleInvoices"
        :columns="columns"
        :get-row-id="(row) => row.id"
        enable-row-selection
        aria-label="Invoices"
      >
        <GhostDataTablePreset
          :columns="columns"
          :layout-slots="[
            'toolbarStart',
            'toolbarEnd',
            'bulkActions',
            'emptyActions',
            'footer',
          ]"
          contain-horizontal
          scroll-label="Invoices table scroll region"
          :empty-title="emptyTitle"
        >
          <template #toolbarStart>
            <GhostSegmentedControl
              v-model="status"
              class="ledger-status-filter"
              :deselectable="false"
              aria-label="Invoice status"
            >
              <GhostSegmentedControlItem
                v-for="value in invoiceStatuses"
                :key="value"
                :value="value"
              >
                {{ value }}
              </GhostSegmentedControlItem>
            </GhostSegmentedControl>
            <!--
            On a phone four equal segments are too narrow for "Past due", so
            the stylesheet swaps the segmented control for this select. Only
            one of the two is displayed at a time, and both write the same
            status, so the hidden one is out of the tab order and the
            accessibility tree.
          -->
            <div ref="statusSelect" class="ledger-status-select">
              <span :id="`${prefix}-status-label`">Status</span>
              <GhostSelect v-model="status" v-model:open="statusSelectOpen">
                <GhostSelectTrigger :aria-labelledby="`${prefix}-status-label`">
                  <GhostSelectValue />
                </GhostSelectTrigger>
                <GhostSelectContent
                  class="ledger ledger-popover"
                  placement="bottom-start"
                  :offset="6"
                >
                  <GhostSelectOption
                    v-for="value in invoiceStatuses"
                    :key="value"
                    :value="value"
                    >{{ value }}</GhostSelectOption
                  >
                </GhostSelectContent>
              </GhostSelect>
            </div>
          </template>
          <template #search="{ value, setValue, disabled }">
            <label class="ledger-search">
              <span>Search invoices</span>
              <GhostInput
                ref="searchField"
                type="search"
                :model-value="value"
                :disabled="disabled"
                placeholder="Invoice or customer"
                :aria-keyshortcuts="singleKeyShortcuts ? 'S' : undefined"
                @update:model-value="setValue"
                @keydown.enter="focusFirstResult"
              />
            </label>
          </template>
          <template #toolbarEnd>
            <GhostDatePicker
              v-slot="picker"
              v-model="dateRange"
              selection-mode="range"
              :today="calendarToday"
            >
              <div class="ledger-date-filter">
                <span :id="`${prefix}-issued-label`">Issued</span>
                <!--
                The name comes from the visible label and range text, so speech
                input can say what is on screen. The trigger still reports
                aria-haspopup="dialog" and its expanded state, and the calendar
                anchors to it because the picker has no text inputs.
              -->
                <GhostDatePickerTrigger
                  class="ledger-date-button"
                  :aria-labelledby="`${prefix}-issued-label ${prefix}-issued-value`"
                >
                  <svg
                    aria-hidden="true"
                    focusable="false"
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                  >
                    <rect x="2" y="3" width="12" height="11" rx="1.5" />
                    <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
                  </svg>
                  <span :id="`${prefix}-issued-value`">{{
                    dateRangeText
                  }}</span>
                </GhostDatePickerTrigger>
              </div>
              <GhostDatePickerContent class="ledger ledger-popover">
                <GhostDatePickerCalendar />
                <!--
                Without text fields, the calendar is the only place to remove
                the range. Closing returns focus to the date button.
              -->
                <div v-if="picker.value" class="ledger-date-actions">
                  <GhostButton data-variant="ghost" @click="clearDates(picker)"
                    >Clear dates</GhostButton
                  >
                </div>
              </GhostDatePickerContent>
            </GhostDatePicker>
          </template>
          <!--
          The recovery action sits under the title that names what to undo,
          so the empty row is one place to read and act. It is the only Clear
          filters control: a second copy in the footer would put two
          identically named buttons in the reading order.
        -->
          <template #emptyActions>
            <GhostButton data-variant="outline" @click="clearFilters"
              >Clear filters</GhostButton
            >
          </template>
          <template #bulkActions="{ selectedCount, clearSelection }">
            <span>{{ selectionSummary(selectedCount) }}</span>
            <GhostToolbar
              class="ledger-bulk-actions"
              label="Selected invoice actions"
            >
              <GhostButton
                data-variant="outline"
                :aria-disabled="!bulkMarkPaid.enabled"
                :aria-keyshortcuts="singleKeyShortcuts ? 'M' : undefined"
                @click="markSelectedPaid"
                >{{ bulkMarkPaid.label }}</GhostButton
              >
              <GhostButton data-variant="ghost" @click="clearSelection"
                >Clear selection</GhostButton
              >
            </GhostToolbar>
          </template>
          <template #id="{ row, value }">
            <GhostButton
              class="ledger-invoice-id"
              data-variant="ghost"
              aria-haspopup="dialog"
              @click="inspect(row, $event.currentTarget)"
            >
              {{ value }}
            </GhostButton>
          </template>
          <template #issued="{ value }">
            <time :datetime="value" class="ledger-issued">{{
              formatIssued(value)
            }}</time>
          </template>
          <template #status="{ value }">
            <GhostBadge :data-tone="tone(value)" class="ledger-status">{{
              value
            }}</GhostBadge>
          </template>
          <template #amountCents="{ value }">
            <span class="ledger-amount ledger-cell-amount">{{
              formatAmount(value)
            }}</span>
          </template>
          <template #actions="{ row }">
            <!--
            Each item fits the row's status. Inspect stays on the invoice ID,
            so the menu holds only actions. The trigger is an icon button; its
            name carries the invoice ID so each row's button is distinct.
          -->
            <GhostDropdownMenu>
              <GhostDropdownMenuTrigger
                :id="`${prefix}-menu-${row.id}`"
                :as="GhostButton"
                data-variant="ghost"
                :aria-label="`Actions for ${row.id}`"
              >
                <svg
                  data-part="icon"
                  aria-hidden="true"
                  focusable="false"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="currentColor"
                >
                  <circle cx="3" cy="8" r="1.5" />
                  <circle cx="8" cy="8" r="1.5" />
                  <circle cx="13" cy="8" r="1.5" />
                </svg>
              </GhostDropdownMenuTrigger>
              <GhostDropdownMenuContent
                class="ledger ledger-popover"
                placement="bottom-end"
              >
                <!-- Refund confirms in a dialog before anything changes. -->
                <template
                  v-for="action in actionStates([row.id])"
                  :key="action.id"
                >
                  <GhostDropdownMenuItem
                    v-if="action.visible"
                    :disabled="!action.enabled"
                    :aria-haspopup="
                      action.id === 'refund' ? 'dialog' : undefined
                    "
                    @select="runRowAction(action.id, row.id)"
                    >{{ action.label }}</GhostDropdownMenuItem
                  >
                </template>
              </GhostDropdownMenuContent>
            </GhostDropdownMenu>
          </template>
          <template
            #footer="{ pagination: page, pageCount, rowCount, setPageIndex }"
          >
            <span class="ledger-footer-count" role="status"
              >{{ rowCount }} {{ rowCount === 1 ? 'invoice' : 'invoices' }}
              <span v-if="sortDescription"> · {{ sortDescription }}</span></span
            >
            <!-- No rows means no pages; Clear filters is in the empty row. -->
            <GhostPagination
              v-if="rowCount > 0"
              :model-value="page.pageIndex"
              :page-count="pageCount"
              aria-label="Invoice pages"
              @update:model-value="setPageIndex"
            />
          </template>
        </GhostDataTablePreset>
      </GhostDataTable>
    </div>

    <GhostDrawer :open="inspectorOpen" @update:open="setInspectorOpen">
      <InvoiceInspector
        v-if="inspected"
        :invoice="inspected"
        :view-only="viewOnly"
        @refund="recordRefund"
        @mark-paid="(id) => actions.run('markPaid', [id])"
        @remind="(id) => actions.run('remind', [id])"
      />
    </GhostDrawer>

    <!-- The row menu's refund, the same confirmation the drawer uses. -->
    <GhostDialog :open="refundOpen" @update:open="setRefundOpen">
      <InvoiceRefundDialogContent
        v-if="refunding"
        v-model:reason="refundReason"
        :invoice="refunding"
        :return-focus="refundReturnFocus"
        @confirm="confirmRefund"
      />
    </GhostDialog>
  </section>
</template>
