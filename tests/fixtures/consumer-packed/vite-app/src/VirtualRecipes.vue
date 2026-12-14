<script setup>
/*
 * 0.6.0 DataTable virtualization, consumed from the packed tarballs through
 * public imports only.
 *
 * - A themed GhostDataTable with 10,000 local invoices in a themed
 *   GhostDataTablePreset with `virtualization`. Each row's Invoice cell is a
 *   button, so a row can hold focus. `mount.mjs` scrolls the viewport the way
 *   a user does (by its scroll offset) against a small scroll model, because
 *   jsdom has no layout.
 * - A headless GhostDataTablePreset windowing one 5,000-row server page of a
 *   100,000-row result (`manual-pagination`). Its template ref's
 *   `scrollToRow` jumps to the last loaded row, and loading the next page
 *   starts at the first row again.
 */
import { ref, shallowRef } from 'vue'

import {
  GhostDataTable as HeadlessDataTable,
  GhostDataTablePreset as HeadlessDataTablePreset,
} from '@ghostvue/vue'
import { GhostDataTable, GhostDataTablePreset } from '@ghostvue/themes'

const customers = ['Fieldwork Labs', 'Northstar Studio', 'Summit Supply']
const invoices = Array.from({ length: 10_000 }, (_, index) => ({
  id: `INV-${String(index + 1).padStart(5, '0')}`,
  customer: customers[index % customers.length],
  amount: ((index * 7919) % 500_000) / 100,
}))
const invoiceColumns = [
  { id: 'id', header: 'Invoice', accessorKey: 'id', enableSorting: false },
  { id: 'customer', header: 'Customer', accessorKey: 'customer' },
  { id: 'amount', header: 'Amount', accessorKey: 'amount' },
]
// Fixed 40px rows; the class lets mount.mjs find the scroll element.
const invoiceVirtualization = {
  rowHeight: 40,
  viewportAttrs: { class: 'smoke-invoice-viewport' },
}

const PAGE_SIZE = 5000
const TOTAL = 100_000
const destinations = ['Lisbon', 'Osaka', 'Nairobi', 'Toronto']

/* Stands in for a server: one page of 5,000 shipments per request. */
function fetchPage(pageIndex) {
  const first = (pageIndex - 1) * PAGE_SIZE
  return Array.from({ length: PAGE_SIZE }, (_, offset) => ({
    id: `shp-${String(first + offset + 1)}`,
    destination: destinations[(first + offset) % destinations.length],
  }))
}

const shipmentColumns = [
  { id: 'id', header: 'Shipment', accessorKey: 'id', enableSorting: false },
  {
    id: 'destination',
    header: 'Destination',
    accessorKey: 'destination',
    enableSorting: false,
  },
]
const pagination = ref({ pageIndex: 1, pageSize: PAGE_SIZE })
const shipments = shallowRef(fetchPage(1))
const serverPreset = ref(null)
const jumped = ref(null)

function jumpToLastLoaded() {
  const last = shipments.value.at(-1)
  jumped.value =
    serverPreset.value?.scrollToRow(last.id, { align: 'end' }) ?? null
}

// A new page is a new row set: the viewport starts it at the first row.
function loadNextPage() {
  const pageIndex = pagination.value.pageIndex + 1
  pagination.value = { ...pagination.value, pageIndex }
  shipments.value = fetchPage(pageIndex)
}
</script>

<template>
  <section data-smoke="virtual-local">
    <GhostDataTable
      :data="invoices"
      :columns="invoiceColumns"
      :get-row-id="(row) => row.id"
      :enable-pagination="false"
      aria-label="Invoice ledger"
    >
      <GhostDataTablePreset
        :columns="invoiceColumns"
        :show-global-filter="false"
        :virtualization="invoiceVirtualization"
      >
        <template #id="{ value, rowId }">
          <button type="button" :data-invoice="rowId">{{ value }}</button>
        </template>
      </GhostDataTablePreset>
    </GhostDataTable>
  </section>

  <section data-smoke="virtual-server">
    <button
      type="button"
      data-smoke="virtual-server-jump"
      @click="jumpToLastLoaded"
    >
      Jump to the last loaded shipment
    </button>
    <button
      type="button"
      data-smoke="virtual-server-next"
      @click="loadNextPage"
    >
      Load the next page
    </button>
    <output data-smoke="virtual-server-jumped">{{ jumped }}</output>
    <HeadlessDataTable
      :pagination="pagination"
      :data="shipments"
      :columns="shipmentColumns"
      :get-row-id="(row) => row.id"
      :manual-pagination="true"
      :row-count="TOTAL"
      aria-label="Shipments"
    >
      <HeadlessDataTablePreset
        ref="serverPreset"
        :columns="shipmentColumns"
        :show-global-filter="false"
        :virtualization="{ rowHeight: 40 }"
      />
    </HeadlessDataTable>
  </section>
</template>
