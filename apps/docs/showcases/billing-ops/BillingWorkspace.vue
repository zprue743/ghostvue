<script setup lang="ts">
import {
  computed,
  nextTick,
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
  GhostDrawer,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostInput,
  GhostPagination,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  defineDataTableColumns,
  useGhostToast,
  type DataTableRowId,
  type DataTableColumnSort,
  type GhostDataTableThemedExposed,
  type GhostDatePickerValue,
  type GhostInputExposed,
} from '@ghostvue/themes'

import InvoiceInspector from './InvoiceInspector.vue'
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
} from './invoices'
import './billing-ops.css'

const { toast } = useGhostToast()
const invoices = shallowRef(initialInvoices)
const table =
  useTemplateRef<GhostDataTableThemedExposed<Invoice>>('invoiceTable')
const searchField = useTemplateRef<GhostInputExposed>('searchField')
const search = ref('')
const sorting = ref<DataTableColumnSort[]>([])
const status = ref<string | undefined>('All')
const dateRange = shallowRef<GhostDatePickerValue>(null)
const selectedRowIds = ref<DataTableRowId[]>([])
const pagination = ref({ pageIndex: 1, pageSize: 10 })
const inspectedId = ref<string>()
const inspectorOpen = ref(false)
let inspectorOpener: HTMLElement | null = null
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
const inspected = computed(() =>
  invoices.value.find((invoice) => invoice.id === inspectedId.value),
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

const payableIds = computed(() => {
  const selected = new Set(selectedRowIds.value)
  return invoices.value
    .filter(
      (invoice) =>
        selected.has(invoice.id) &&
        (invoice.status === 'Draft' || invoice.status === 'Past due'),
    )
    .map((invoice) => invoice.id)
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

async function inspect(
  invoice: Invoice,
  trigger: EventTarget | null,
): Promise<void> {
  // Wait for a row menu to finish closing so the drawer records its trigger.
  await nextTick()
  inspectorOpener = trigger instanceof HTMLElement ? trigger : null
  inspectorOpener?.focus({ preventScroll: true })
  inspectedId.value = invoice.id
  inspectorOpen.value = true
}

function inspectFromMenu(invoice: Invoice): void {
  void inspect(invoice, document.getElementById(`${prefix}-menu-${invoice.id}`))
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

function markPaid(): void {
  const ids = new Set(payableIds.value)
  if (!ids.size) return
  updateInvoices(ids, withPayment)
  toast({
    title:
      ids.size === 1
        ? 'Invoice marked paid'
        : `${String(ids.size)} invoices marked paid`,
  })
}

function statusOf(id: string): InvoiceStatus | undefined {
  return invoices.value.find((invoice) => invoice.id === id)?.status
}

function markInvoicePaid(id: string): void {
  if (statusOf(id) !== 'Draft') return
  updateInvoices(new Set([id]), withPayment)
  toast({ title: 'Invoice marked paid', description: `Invoice ${id}` })
}

function remindInvoice(id: string): void {
  const invoice = invoices.value.find((entry) => entry.id === id)
  if (invoice?.status !== 'Past due') return
  updateInvoices(new Set([id]), withReminder)
  toast({ title: 'Reminder sent', description: `To ${invoice.email}` })
}

function refundInvoice(id: string, reason: string): void {
  if (statusOf(id) !== 'Paid') return
  updateInvoices(new Set([id]), (invoice) => withRefund(invoice, reason))
  toast({ title: 'Refund recorded', description: `Invoice ${id}` })
}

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
  <section class="billing-workspace" aria-labelledby="billing-workspace-title">
    <header class="billing-workspace__heading">
      <div>
        <h2 id="billing-workspace-title">Invoices</h2>
        <p>Review balances, collect payments, and manage refunds.</p>
      </div>
      <GhostButton variant="outline" size="sm" @click="exportInvoices"
        >Export CSV</GhostButton
      >
    </header>

    <div
      class="billing-metrics"
      role="group"
      :aria-labelledby="`${prefix}-metrics-period`"
    >
      <p :id="`${prefix}-metrics-period`" class="billing-metrics__period">
        Invoices issued {{ metricsPeriod }}
      </p>
      <!--
        Toggle buttons rather than a radio group: the status filter above is
        already the single-choice control, and each metric is a shortcut into
        it that can also be switched off again.
      -->
      <div class="billing-metrics__list">
        <button
          v-for="metric in metrics"
          :key="metric.status"
          type="button"
          class="billing-metrics__item"
          :aria-pressed="status === metric.status"
          @click="toggleMetric(metric.status)"
        >
          <!--
            The name comes from the visible text, so speech input can say what
            is on screen. Each line is a block, which browsers separate with a
            space; the hidden word joins the count: "Past due $6,600.00 across
            2 invoices".
          -->
          <span class="billing-metrics__label">{{ metric.label }}</span>
          <span class="billing-amount billing-metrics__amount">{{
            metric.amount
          }}</span>
          <span class="billing-metrics__count"
            ><span class="billing-visually-hidden">across </span
            >{{ metric.count }}</span
          >
        </button>
      </div>
      <p class="billing-visually-hidden" role="status">
        {{ metricAnnouncement }}
      </p>
    </div>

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
      size="sm"
      variant="card"
      aria-label="Invoices"
    >
      <GhostDataTablePreset
        :columns="columns"
        :layout-slots="['toolbarStart', 'toolbarEnd', 'bulkActions', 'footer']"
        contain-horizontal
        scroll-label="Invoices table scroll region"
        empty-title="No matching invoices"
      >
        <template #toolbarStart>
          <GhostSegmentedControl
            v-model="status"
            class="billing-status-filter"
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
        </template>
        <template #search="{ value, setValue, disabled }">
          <label class="billing-search">
            <span>Search invoices</span>
            <GhostInput
              ref="searchField"
              type="search"
              :model-value="value"
              :disabled="disabled"
              placeholder="Invoice or customer"
              @update:model-value="setValue"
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
            <div class="billing-date-filter">
              <span :id="`${prefix}-issued-label`">Issued</span>
              <!--
                The name comes from the visible label and range text, so speech
                input can say what is on screen. The trigger still reports
                aria-haspopup="dialog" and its expanded state, and the calendar
                anchors to it because the picker has no text inputs.
              -->
              <GhostDatePickerTrigger
                class="billing-date-button"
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
                <span :id="`${prefix}-issued-value`">{{ dateRangeText }}</span>
              </GhostDatePickerTrigger>
            </div>
            <GhostDatePickerContent>
              <GhostDatePickerCalendar />
              <!--
                Without text fields, the calendar is the only place to remove
                the range. Closing returns focus to the date button.
              -->
              <div v-if="picker.value" class="billing-date-actions">
                <GhostButton
                  variant="ghost"
                  tone="neutral"
                  size="sm"
                  @click="clearDates(picker)"
                  >Clear dates</GhostButton
                >
              </div>
            </GhostDatePickerContent>
          </GhostDatePicker>
        </template>
        <template #bulkActions="{ selectedCount, clearSelection }">
          <span>{{ selectedCount }} selected</span>
          <GhostButton
            variant="outline"
            size="sm"
            :aria-disabled="!payableIds.length"
            @click="markPaid"
            >Mark paid</GhostButton
          >
          <GhostButton variant="ghost" size="sm" @click="clearSelection"
            >Clear selection</GhostButton
          >
        </template>
        <template #id="{ row, value }">
          <GhostButton
            class="billing-invoice-id"
            variant="ghost"
            size="sm"
            aria-haspopup="dialog"
            @click="inspect(row, $event.currentTarget)"
          >
            {{ value }}
          </GhostButton>
        </template>
        <template #issued="{ value }">
          <time :datetime="value" class="billing-issued">{{
            formatIssued(value)
          }}</time>
        </template>
        <template #status="{ value }">
          <GhostBadge
            :tone="tone(value)"
            variant="soft"
            size="sm"
            class="billing-status"
            >{{ value }}</GhostBadge
          >
        </template>
        <template #amountCents="{ value }">
          <span class="billing-amount billing-cell-amount">{{
            formatAmount(value)
          }}</span>
        </template>
        <template #actions="{ row }">
          <GhostDropdownMenu>
            <GhostDropdownMenuTrigger
              :id="`${prefix}-menu-${row.id}`"
              :as="GhostButton"
              variant="ghost"
              size="sm"
              :aria-label="`Actions for ${row.id}`"
              >Actions</GhostDropdownMenuTrigger
            >
            <GhostDropdownMenuContent placement="bottom-end">
              <GhostDropdownMenuItem @select="inspectFromMenu(row)"
                >Inspect invoice</GhostDropdownMenuItem
              >
            </GhostDropdownMenuContent>
          </GhostDropdownMenu>
        </template>
        <template
          #footer="{ pagination: page, pageCount, rowCount, setPageIndex }"
        >
          <span class="billing-footer-count" role="status"
            >{{ rowCount }} {{ rowCount === 1 ? 'invoice' : 'invoices' }}
            <span v-if="sortDescription"> · {{ sortDescription }}</span></span
          >
          <GhostButton
            v-if="rowCount === 0"
            variant="outline"
            size="sm"
            @click="clearFilters"
            >Clear filters</GhostButton
          >
          <GhostPagination
            v-else
            :model-value="page.pageIndex"
            :page-count="pageCount"
            size="sm"
            aria-label="Invoice pages"
            @update:model-value="setPageIndex"
          />
        </template>
      </GhostDataTablePreset>
    </GhostDataTable>

    <GhostDrawer :open="inspectorOpen" @update:open="setInspectorOpen">
      <InvoiceInspector
        v-if="inspected"
        :invoice="inspected"
        @refund="refundInvoice"
        @mark-paid="markInvoicePaid"
        @remind="remindInvoice"
      />
    </GhostDrawer>
  </section>
</template>
