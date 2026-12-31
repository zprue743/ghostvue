<script setup lang="ts">
import { ref } from 'vue'
import {
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  defineDataTableColumns,
  type DataTableColumnSort,
} from '@ghostvue/themes'

interface Invoice {
  id: string
  customer: string
  status: 'Open' | 'Paid' | 'Past due'
  /** US dollars. Format for display; sort on the number. */
  amount: number
}

const helper = defineDataTableColumns<Invoice>()
const columns = [
  helper.accessorKey('id', { header: 'Invoice' }),
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('status', { header: 'Status' }),
  helper.accessorKey('amount', { header: 'Amount' }),
]

const invoices: readonly Invoice[] = [
  {
    id: 'INV-1048',
    customer: 'Northstar Studio',
    status: 'Open',
    amount: 2480,
  },
  {
    id: 'INV-1047',
    customer: 'Fieldwork Labs',
    status: 'Past due',
    amount: 3725,
  },
  { id: 'INV-1046', customer: 'Canopy Digital', status: 'Paid', amount: 1260 },
  { id: 'INV-1045', customer: 'Harbor & Pine', status: 'Open', amount: 640 },
  { id: 'INV-1044', customer: 'Fieldwork Labs', status: 'Paid', amount: 3725 },
  {
    id: 'INV-1043',
    customer: 'Northstar Studio',
    status: 'Past due',
    amount: 910,
  },
]

// Status first, then the largest amount within each status.
const sorting = ref<DataTableColumnSort[]>([
  { id: 'status', desc: false },
  { id: 'amount', desc: true },
])

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

/*
 * Every activation adds or cycles a column, with no modifier key, so touch
 * and screen reader users can build the same sort as Shift+click. The
 * visible Clear sorting button is the way back to a single column.
 */
const addsColumn = (): boolean => true
</script>

<template>
  <GhostDataTable
    v-model:sorting="sorting"
    class="invoices"
    :data="invoices"
    :columns="columns"
    :get-row-id="(row) => row.id"
    enable-multi-sort
    :is-multi-sort-event="addsColumn"
    variant="card"
    size="sm"
    aria-label="Invoices by status"
  >
    <template #default="{ clearSorting }">
      <GhostDataTablePreset
        :columns="columns"
        :layout-slots="['toolbarEnd']"
        :show-global-filter="false"
        contain-horizontal
        scroll-label="Invoices by status table"
      >
        <template #toolbarEnd>
          <GhostButton
            size="sm"
            tone="neutral"
            variant="outline"
            @click="clearSorting"
          >
            Clear sorting
          </GhostButton>
        </template>
        <template #id="{ value }">
          <span class="invoice-id">{{ value }}</span>
        </template>
        <template #amount="{ value }">
          <span class="invoice-amount">{{ currency.format(value) }}</span>
        </template>
      </GhostDataTablePreset>
    </template>
  </GhostDataTable>
</template>

<style scoped>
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

/* An invoice number never breaks at its hyphen. */
.invoice-id {
  white-space: nowrap;
}
</style>
