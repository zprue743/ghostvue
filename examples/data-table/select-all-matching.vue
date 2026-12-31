<script setup lang="ts">
import { onMounted, ref, shallowRef, useTemplateRef } from 'vue'
import {
  GhostBadge,
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  GhostInlineAlert,
  GhostKbd,
  GhostPagination,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  defineDataTableColumns,
  useGhostDataTableServerRequest,
  type DataTableQueryState,
  type DataTableSelection,
  type DataTableSelectionCountKind,
  type DataTableStateChangePayload,
  type GhostDataTableThemedExposed,
} from '@ghostvue/themes'

const props = withDefaults(
  defineProps<{
    /** Demo server latency in milliseconds. Tests pass `0`. */
    latency?: number
  }>(),
  { latency: 300 },
)

type InvoiceStatus = 'unpaid' | 'disputed' | 'sent'

interface Invoice {
  id: string
  customer: string
  status: InvoiceStatus
  /** US dollars. */
  amount: number
}

const STATUS_LABELS: Record<InvoiceStatus, string> = {
  unpaid: 'Unpaid',
  disputed: 'Disputed',
  sent: 'Sent',
}

const helper = defineDataTableColumns<Invoice>()
// The server owns order and paging; this example focuses on selection.
const columns = [
  helper.accessorKey('id', { header: 'Invoice', enableSorting: false }),
  helper.accessorKey('customer', { header: 'Customer', enableSorting: false }),
  helper.accessorKey('status', { header: 'Status', enableSorting: false }),
  helper.accessorKey('amount', { header: 'Amount', enableSorting: false }),
]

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
]
const serverRows: Invoice[] = Array.from({ length: 2440 }, (_, index) => ({
  id: `INV-${String(index + 1).padStart(4, '0')}`,
  customer: customers[index % customers.length] ?? 'Northstar Studio',
  // 2,300 unpaid invoices, then 140 disputed ones.
  status: index < 2300 ? 'unpaid' : 'disputed',
  amount: 120 + ((index * 7919) % 4800),
}))

function statusFilter(
  columnFilters: readonly { id: string; value: unknown }[],
) {
  return columnFilters.find((filter) => filter.id === 'status')?.value
}

function matching(status: unknown): Invoice[] {
  return serverRows.filter((row) => row.status === status)
}

function wait<T>(value: () => T): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(value())
    }, props.latency)
  })
}

function fetchPage(query: DataTableQueryState) {
  return wait(() => {
    const rows = matching(statusFilter(query.columnFilters))
    const { pageIndex, pageSize } = query.pagination
    const start = (pageIndex - 1) * pageSize
    return { rows: rows.slice(start, start + pageSize), total: rows.length }
  })
}

type MarkSentBody =
  | { ids: readonly string[] }
  | {
      filter: { columnFilters: readonly { id: string; value: unknown }[] }
      excludeIds: readonly (string | number)[]
      expectedCount: number
      expectedCountExact: boolean
    }

type MarkSentResult =
  { ok: true; count: number } | { ok: false; reason: string }

/** Resolves the selection on the server, authorizes it, and runs it. */
function postMarkSent(json: string): Promise<MarkSentResult> {
  return wait((): MarkSentResult => {
    const body = JSON.parse(json) as MarkSentBody
    let targets: Invoice[]
    if ('ids' in body) {
      const ids = new Set(body.ids)
      targets = serverRows.filter((row) => ids.has(row.id))
    } else {
      const excluded = new Set(body.excludeIds)
      targets = matching(statusFilter(body.filter.columnFilters)).filter(
        (row) => !excluded.has(row.id),
      )
    }
    const disputed = targets.filter((row) => row.status === 'disputed').length
    if (disputed > 0) {
      return {
        ok: false,
        reason: `${count.format(disputed)} of the selected invoices are disputed. Resolve the disputes before marking them sent.`,
      }
    }
    for (const row of targets) row.status = 'sent'
    return { ok: true, count: targets.length }
  })
}

/* ---------------------------------------------------------------------------
 * Table state and the server loop.
 * ------------------------------------------------------------------------- */

const table =
  useTemplateRef<GhostDataTableThemedExposed<Invoice>>('invoiceTable')
const request = useGhostDataTableServerRequest()
const data = shallowRef<Invoice[]>([])
const rowCount = ref(0)
const loading = ref(true)
const status = ref<'unpaid' | 'disputed'>('unpaid')
/** The status that the rows and the total on screen were loaded for. */
const loadedStatus = ref<'unpaid' | 'disputed'>('unpaid')
const selection = ref<DataTableSelection>({ mode: 'ids', ids: [] })
const saving = ref(false)
const notice = ref('')
const actionError = ref('')
const lastRequest = ref('')

const count = new Intl.NumberFormat('en-US')
const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

async function onStateChange({
  requestId,
  query,
}: DataTableStateChangePayload): Promise<void> {
  request.begin(requestId)
  loading.value = true
  const page = await fetchPage(query)
  if (!request.isLatest(requestId)) return
  data.value = page.rows
  // Set with the rows: the table offers "select all matching" once both answer
  // the committed filter.
  rowCount.value = page.total
  loadedStatus.value =
    statusFilter(query.columnFilters) === 'disputed' ? 'disputed' : 'unpaid'
  loading.value = false
}

onMounted(() => {
  // The first page loads through the same stateChange path as every other.
  table.value?.retry()
})

function changeStatus(next: unknown): void {
  if (next !== 'unpaid' && next !== 'disputed') return
  status.value = next
  notice.value = ''
  actionError.value = ''
  // Committed through the table, so a query selection clears and announces.
  table.value?.setColumnFilter('status', next)
}

function countLabel(selected: number, kind: DataTableSelectionCountKind) {
  if (kind === 'atLeast') return `At least ${count.format(selected)} selected`
  if (kind === 'estimate') return `About ${count.format(selected)} selected`
  return `${count.format(selected)} selected`
}

/** Drops what was sent and keeps anything the operator selected since. */
function clearSent(sent: DataTableSelection): void {
  const now = selection.value
  if (sent.mode === 'ids' && now.mode === 'ids') {
    const done = new Set(sent.ids)
    const ids = now.ids.filter((id) => !done.has(id))
    if (ids.length > 0) {
      selection.value = { mode: 'ids', ids }
      return
    }
  } else if (JSON.stringify(now) !== JSON.stringify(sent)) {
    return
  }
  table.value?.resetRowSelection()
}

async function markSent(current: DataTableSelection): Promise<void> {
  // While a page loads, the rows and total on screen can be out of date.
  if (saving.value || loading.value) return
  saving.value = true
  notice.value = ''
  actionError.value = ''
  // Branch on the mode: a query selection is a description, never a list.
  const body: MarkSentBody =
    current.mode === 'ids'
      ? { ids: current.ids.map(String) }
      : {
          filter: current.query,
          excludeIds: current.excludedIds,
          expectedCount: current.matchCount,
          expectedCountExact: current.matchCountExact,
        }
  const json = JSON.stringify(body)
  lastRequest.value = json
  const result = await postMarkSent(json)
  saving.value = false
  if (!result.ok) {
    // Keep the selection so the operator can exclude rows or narrow the filter.
    actionError.value = result.reason
    return
  }
  notice.value = `${count.format(result.count)} ${result.count === 1 ? 'invoice' : 'invoices'} marked sent`
  clearSent(current)
  table.value?.retry()
}
</script>

<template>
  <div class="bulk-invoices">
    <GhostSegmentedControl
      :model-value="status"
      size="sm"
      aria-label="Invoice status"
      @update:model-value="changeStatus"
    >
      <GhostSegmentedControlItem value="unpaid"
        >Unpaid</GhostSegmentedControlItem
      >
      <GhostSegmentedControlItem value="disputed">
        Disputed
      </GhostSegmentedControlItem>
    </GhostSegmentedControl>

    <!-- Nothing in the table shows that Shift works, so say it. -->
    <p class="bulk-invoices__hint">
      Hold <GhostKbd keys="shift" /> to select or clear a range of invoices.
    </p>

    <GhostInlineAlert
      v-if="actionError"
      tone="danger"
      variant="outline"
      data-testid="bulk-action-error"
    >
      <template #title>Invoices not marked sent</template>
      <template #message>{{ actionError }}</template>
    </GhostInlineAlert>

    <GhostDataTable
      ref="invoiceTable"
      v-model:selection="selection"
      :data="data"
      :columns="columns"
      :get-row-id="(row) => row.id"
      :row-count="rowCount"
      :default-pagination="{ pageIndex: 1, pageSize: 10 }"
      :default-column-filters="[{ id: 'status', value: 'unpaid' }]"
      :loading="loading || saving"
      manual-pagination
      manual-filtering
      manual-sorting
      enable-row-selection
      enable-query-selection
      size="sm"
      variant="card"
      aria-label="Invoices to send"
      @state-change="onStateChange"
    >
      <GhostDataTablePreset
        :columns="columns"
        :layout-slots="['bulkActions', 'footer']"
        :show-global-filter="false"
        enable-range-selection
        contain-horizontal
        scroll-label="Invoices to send table"
        empty-title="No invoices"
        :empty-heading-level="2"
        select-all-label="Select all invoices on this page"
        :row-selection-label="(rowId) => `Select invoice ${String(rowId)}`"
      >
        <template #id="{ value }">
          <span class="invoice-id">{{ value }}</span>
        </template>
        <template
          #bulkActions="{
            selection: current,
            selectedCount,
            selectedCountKind,
            canSelectAllMatching,
            selectAllMatching,
            clearSelection,
          }"
        >
          <span data-testid="selected-count">{{
            countLabel(selectedCount, selectedCountKind)
          }}</span>
          <GhostButton
            size="sm"
            :loading="saving || loading"
            @click="markSent(current)"
          >
            Mark sent
          </GhostButton>
          <!--
            One button that stays mounted and switches between the opt-in
            and Clear selection, so focus never moves. It is the last control
            in the bar, so Shift+Tab from the select-all checkbox reaches it
            right after the table's scroll region.
          -->
          <GhostButton
            size="sm"
            tone="neutral"
            variant="outline"
            :loading="loading"
            data-testid="selection-scope"
            @click="
              current.mode === 'ids' && canSelectAllMatching
                ? selectAllMatching()
                : clearSelection()
            "
          >
            {{
              current.mode === 'ids' && canSelectAllMatching
                ? `Select all ${count.format(rowCount)} ${loadedStatus} invoices`
                : 'Clear selection'
            }}
          </GhostButton>
        </template>
        <template #status="{ value }">
          <GhostBadge
            :tone="value === 'disputed' ? 'danger' : 'neutral'"
            variant="soft"
            size="sm"
          >
            {{ STATUS_LABELS[value] }}
          </GhostBadge>
        </template>
        <template #amount="{ value }">
          <span class="invoice-amount">{{ currency.format(value) }}</span>
        </template>
        <template
          #footer="{
            pagination: page,
            pageCount,
            rowCount: total,
            setPageIndex,
          }"
        >
          <span role="status" data-testid="bulk-status">
            {{ count.format(total) }} {{ loadedStatus }}
            {{ total === 1 ? 'invoice' : 'invoices' }}
            <template v-if="notice">· {{ notice }}</template>
          </span>
          <GhostPagination
            size="sm"
            :model-value="page.pageIndex"
            :page-count="pageCount"
            aria-label="Invoices to send pages"
            @update:model-value="setPageIndex"
          />
        </template>
      </GhostDataTablePreset>
    </GhostDataTable>

    <details v-if="lastRequest" class="bulk-invoices__request">
      <summary>Last request body</summary>
      <pre data-testid="last-request">{{ lastRequest }}</pre>
    </details>
  </div>
</template>

<style scoped>
.bulk-invoices {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  justify-items: start;
}

.bulk-invoices__hint {
  margin: 0;
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}

.bulk-invoices > .ghost-data-table {
  justify-self: stretch;
}

/* Amounts end on one line, under their heading, so sizes compare at a glance. */
.invoice-amount {
  display: block;
  text-align: end;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.bulk-invoices :deep(th[data-column-id='amount']) {
  text-align: end;
}

.bulk-invoices__request pre {
  max-inline-size: 100%;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-all;
}

/* An invoice number never breaks at its hyphen. */
.invoice-id {
  white-space: nowrap;
}
</style>
