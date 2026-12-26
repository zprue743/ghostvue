<script setup lang="ts">
import { nextTick, ref, useTemplateRef, watch } from 'vue'
import {
  GhostDataTable,
  GhostDataTablePreset,
  defineDataTableColumns,
  type DataTableColumnSort,
  type DataTableRowId,
  type GhostDataTablePresetExposed,
} from '@ghostvue/vue'

interface Invoice {
  id: string
  customer: string
  amount: number
}

const customers = [
  'Fieldwork Labs',
  'Northstar Studio',
  'Summit Supply',
  'Canopy Digital',
  'Lumen Works',
]

// 10,000 local invoices, generated deterministically so every load matches.
const invoices: Invoice[] = Array.from({ length: 10_000 }, (_, index) => ({
  id: `INV-${String(index + 1).padStart(5, '0')}`,
  customer: customers[index % customers.length] ?? 'Fieldwork Labs',
  amount: ((index * 7919) % 500_000) / 100,
}))

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('id', { header: 'Invoice', enableSorting: false }),
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('amount', { header: 'Amount' }),
]

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

/*
 * Two views stand in for two routes: the list unmounts while an invoice is
 * open, as it would on navigation. `savedOffset` stands in for router
 * history state: save the offset before leaving, restore it after the
 * preset mounts again. Fixed 40px rows make the offset exact.
 */
const openInvoice = ref<Invoice | undefined>()
// The query lives here, outside the list, so the remounted table shows the
// same rows and the saved offset and focus target still refer to them.
const search = ref('')
const sorting = ref<DataTableColumnSort[]>([])
let savedOffset: number | undefined
let returnTo: DataTableRowId | undefined

const preset = useTemplateRef<GhostDataTablePresetExposed>('preset')
const list = useTemplateRef<HTMLElement>('list')
const detailHeading = useTemplateRef<HTMLElement>('detailHeading')

function open(rowId: DataTableRowId): void {
  savedOffset = preset.value?.getScrollOffset()
  returnTo = rowId
  openInvoice.value = invoices.find((invoice) => invoice.id === rowId)
  void nextTick(() => {
    detailHeading.value?.focus()
  })
}

function back(): void {
  openInvoice.value = undefined
}

// The preset ref is set again when the list remounts.
watch(
  preset,
  async (current) => {
    if (!current || savedOffset === undefined) return
    current.scrollToOffset(savedOffset)
    savedOffset = undefined
    // Return focus to the invoice that was opened once its row renders, or
    // to the scroll region if it is gone, never to the page body.
    await nextTick()
    const target = returnTo
    returnTo = undefined
    const button = list.value?.querySelector<HTMLElement>(
      `[data-invoice="${String(target)}"]`,
    )
    const region = list.value?.querySelector<HTMLElement>(
      '[data-part="viewport"]',
    )
    const focusTarget = button ?? region
    focusTarget?.focus()
  },
  { flush: 'post' },
)
</script>

<template>
  <div class="invoices">
    <section v-if="openInvoice" aria-labelledby="invoice-heading">
      <h2 id="invoice-heading" ref="detailHeading" tabindex="-1">
        Invoice {{ openInvoice.id }}
      </h2>
      <p>
        Billed to {{ openInvoice.customer }} for
        {{ currency.format(openInvoice.amount) }}.
      </p>
      <button type="button" @click="back">Back to invoices</button>
    </section>
    <div v-else ref="list">
      <GhostDataTable
        v-model:global-filter="search"
        v-model:sorting="sorting"
        :data="invoices"
        :columns="columns"
        :get-row-id="(row) => row.id"
        :enable-pagination="false"
        aria-label="Invoices"
      >
        <GhostDataTablePreset
          ref="preset"
          :columns="columns"
          search-label="Search invoices"
          :virtualization="{
            rowHeight: 40,
            viewportAttrs: { class: 'viewport' },
          }"
        >
          <template #id="{ value, rowId }">
            <button type="button" :data-invoice="rowId" @click="open(rowId)">
              {{ value }}
            </button>
          </template>
          <template #amount="{ value }">{{ currency.format(value) }}</template>
        </GhostDataTablePreset>
      </GhostDataTable>
    </div>
  </div>
</template>

<style scoped>
.invoices,
.invoices > div {
  display: grid;
  gap: 0.75rem;
}

.invoices h2 {
  margin: 0;
}

/* The viewport needs a bounded block size; it is the scroll container. */
.invoices :deep(.viewport) {
  block-size: 20rem;
  /* Keeps a focused row from hiding under the sticky header. */
  scroll-padding-block-start: 40px;
}

/* Fixed row mode: every row is exactly 40px, with no spacing between rows. */
.invoices :deep(.viewport table) {
  inline-size: 100%;
  /* Below this width the region scrolls, so no column is cut. */
  min-inline-size: 32rem;
  table-layout: fixed;
  border-collapse: collapse;
}

.invoices :deep(.viewport tr) {
  block-size: 40px;
}

.invoices :deep(.viewport td),
.invoices :deep(.viewport th) {
  overflow: hidden;
  padding-block: 0;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.invoices :deep(.viewport th) {
  position: sticky;
  inset-block-start: 0;
  background: Canvas;
}
</style>
