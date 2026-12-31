<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  defineDataTableColumns,
  type DataTableColumnSort,
  type DataTableRowId,
  type GhostDataTablePresetExposed,
} from '@ghostvue/themes'

interface Invoice {
  id: string
  customer: string
  status: string
  amount: number
}

const customers = [
  'Fieldwork Labs',
  'Northstar Studio',
  'Summit Supply',
  'Canopy Digital',
  'Lumen Works',
]
const statuses = ['Paid', 'Open', 'Paid', 'Past due']

// 5,000 local invoices, generated deterministically so every load matches.
const invoices: Invoice[] = Array.from({ length: 5000 }, (_, index) => ({
  id: `INV-${String(index + 1).padStart(4, '0')}`,
  customer: customers[index % customers.length] ?? 'Fieldwork Labs',
  status: statuses[index % statuses.length] ?? 'Paid',
  amount: ((index * 7919) % 500_000) / 100,
}))

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('id', { header: 'Invoice' }),
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('status', { header: 'Status' }),
  helper.accessorKey('amount', { header: 'Amount' }),
]

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

// Kept outside the list, so it comes back with the same rows and selection.
const search = ref('')
const sorting = ref<DataTableColumnSort[]>([])
const selectedRowIds = ref<DataTableRowId[]>([])

/*
 * Two views stand in for two routes: the list unmounts while an invoice is
 * open, as it would on navigation. Save the offset before leaving, for example
 * in the router's history state.
 */
const openInvoice = ref<Invoice | undefined>()
let savedOffset = 0

const preset = useTemplateRef<GhostDataTablePresetExposed>('preset')
const list = useTemplateRef<HTMLElement>('list')
const heading = useTemplateRef<HTMLElement>('heading')

async function open(rowId: DataTableRowId): Promise<void> {
  savedOffset = preset.value?.getScrollOffset() ?? 0
  openInvoice.value = invoices.find((invoice) => invoice.id === rowId)
  await nextTick()
  heading.value?.focus()
}

async function back(): Promise<void> {
  const rowId = openInvoice.value?.id
  openInvoice.value = undefined
  await nextTick()
  if (rowId === undefined) return
  preset.value?.scrollToOffset(savedOffset)
  // `false` when the row is gone: focus the scroll region, never the page body.
  const found = preset.value?.scrollToRow(rowId, { align: 'nearest' })
  await nextTick()
  const target = found
    ? `[data-invoice="${CSS.escape(rowId)}"]`
    : '[data-part="viewport"]'
  list.value?.querySelector<HTMLElement>(target)?.focus()
}
</script>

<template>
  <section v-if="openInvoice" class="invoice" aria-labelledby="invoice-heading">
    <h2 id="invoice-heading" ref="heading" tabindex="-1">
      Invoice {{ openInvoice.id }}
    </h2>
    <p>
      Billed to {{ openInvoice.customer }} for
      {{ currency.format(openInvoice.amount) }}.
    </p>
    <GhostButton variant="outline" tone="neutral" @click="back">
      Back to invoices
    </GhostButton>
  </section>
  <div v-else ref="list" class="invoices">
    <GhostDataTable
      v-model:global-filter="search"
      v-model:sorting="sorting"
      v-model:selected-row-ids="selectedRowIds"
      :data="invoices"
      :columns="columns"
      :get-row-id="(row) => row.id"
      :enable-pagination="false"
      enable-row-selection
      sticky-header
      variant="card"
      aria-label="All invoices"
    >
      <GhostDataTablePreset
        ref="preset"
        :columns="columns"
        search-label="Search invoices"
        :virtualization="{
          rowHeight: 48,
          viewportAttrs: { class: 'invoice-viewport' },
        }"
      >
        <template #id="{ value, rowId }">
          <GhostButton
            size="sm"
            variant="ghost"
            class="invoice-open"
            :data-invoice="rowId"
            @click="open(rowId)"
          >
            {{ value }}
          </GhostButton>
        </template>
        <template #amount="{ value }">
          <span class="invoice-amount">{{ currency.format(value) }}</span>
        </template>
      </GhostDataTablePreset>
    </GhostDataTable>
  </div>
</template>

<style scoped>
/* The viewport is the scroll container, so it needs a bounded height. */
.invoices :deep(.invoice-viewport) {
  block-size: 24rem;
}

/* On a phone the table keeps its width and the viewport scrolls sideways. */
.invoices :deep(.invoice-viewport table) {
  min-inline-size: 40rem;
}

/* A header cell sets the width of its whole column. */
.invoices :deep(th[data-column-id='id']) {
  inline-size: 7rem;
}

.invoices :deep(th[data-column-id='status']) {
  inline-size: 6rem;
}

.invoices :deep(th[data-column-id='amount']) {
  inline-size: 7rem;
}

/* Starts the button's text on the same edge as its column heading. */
.invoice-open {
  margin-inline-start: calc(-1 * var(--ghost-control-size-sm-padding-inline));
}

.invoice {
  display: grid;
  justify-items: start;
  gap: var(--ghost-space-gap-md);
}

.invoice :is(h2, p) {
  margin: 0;
}

/* Amounts end on one line, under their heading, so sizes compare at a glance. */
.invoice-amount {
  display: block;
  text-align: end;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.invoices :deep(th[data-column-id='amount']) {
  text-align: end;
}

.invoices :deep(th[data-column-id='amount'] > button) {
  justify-content: flex-end;
}
</style>
