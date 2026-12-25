<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostDataGrid,
  type DataGridCellError,
  type DataGridColumnDef,
} from '@ghostvue/vue'

/*
 * Column width fixture: a grid whose `cellErrors` the test sets on any cell
 * through `window.__dataGridColumns`, which the `data-grid/column-layout`
 * example (one editable column, its own messages) does not allow. The
 * columns have no width, the case where a wide error would move them most;
 * `?layout=fixed` gives the grid fixed layout and one sized column.
 */

interface Expense {
  id: string
  item: string
  vendor: string
  amount: number
}

const expenses: Expense[] = [
  { id: 'venue', item: 'Venue deposit', vendor: 'Harbor Hall', amount: 4200 },
  { id: 'catering', item: 'Catering', vendor: 'Green Table', amount: 1850 },
]

const columns: DataGridColumnDef<Expense>[] = [
  { id: 'item', header: 'Item', accessorKey: 'item', rowHeader: true },
  { id: 'vendor', header: 'Vendor', accessorKey: 'vendor' },
  { id: 'amount', header: 'Amount', accessorKey: 'amount', align: 'end' },
]

const cellErrors = shallowRef<DataGridCellError[]>([])
const fixed =
  new URLSearchParams(window.location.search).get('layout') === 'fixed'

declare global {
  interface Window {
    __dataGridColumns?: {
      setErrors: (errors: DataGridCellError[]) => void
    }
  }
}

window.__dataGridColumns = {
  setErrors: (errors) => {
    cellErrors.value = errors
  },
}
</script>

<template>
  <GhostDataGrid
    aria-label="Event budget"
    :class="{ 'fixed-columns': fixed }"
    :data="expenses"
    :columns="columns"
    :get-row-id="(expense) => expense.id"
    :cell-errors="cellErrors"
  >
    <template #empty>No expenses yet.</template>
  </GhostDataGrid>
</template>

<style>
.fixed-columns {
  table-layout: fixed;
}

.fixed-columns [data-part='columnheader'][data-column-id='amount'] {
  inline-size: 8rem;
}
</style>
