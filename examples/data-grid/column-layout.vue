<script setup lang="ts">
/*
 * The opt-in data grid recipe turns a column's `align` into `text-align` and
 * wraps a long cell error inside its column. It loads after the table recipe
 * and needs a theme scope around the grid (`.ghost-themed-scope` here).
 */
import '@ghostvue/themes/recipes/data-grid.css'
import { ref } from 'vue'

import {
  GhostDataGrid,
  type DataGridCellError,
  type DataGridColumnDef,
  type DataGridEditRequest,
} from '@ghostvue/vue'

interface Expense {
  id: string
  item: string
  vendor: string
  amount: number
}

const LIMIT = 5000

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const expenses = ref<Expense[]>([
  { id: 'venue', item: 'Venue deposit', vendor: 'Harbor Hall', amount: 4200 },
  { id: 'catering', item: 'Catering', vendor: 'Green Table', amount: 1850 },
  { id: 'badges', item: 'Name badges', vendor: 'Print House', amount: 96 },
])

// `align` puts the header, the values and the editor on the same edge, and
// the column's width comes from the CSS below. Both follow the column ID, so
// neither depends on the column order.
const columns: DataGridColumnDef<Expense>[] = [
  {
    id: 'item',
    header: 'Item',
    accessorKey: 'item',
    rowHeader: true,
    footerCell: () => 'Total',
  },
  { id: 'vendor', header: 'Vendor', accessorKey: 'vendor' },
  {
    id: 'amount',
    header: 'Amount',
    accessorKey: 'amount',
    align: 'end',
    editable: true,
    editorInputMode: 'numeric',
    cell: ({ row }) => usd.format(row.amount),
    // Runs again once an edit is accepted, because `data` is new then.
    footerCell: ({ rows }) =>
      usd.format(rows.reduce((total, { row }) => total + row.amount, 0)),
  },
]

const cellErrors = ref<DataGridCellError[]>([
  {
    rowId: 'venue',
    columnId: 'amount',
    message: `Venue deposit not saved: amounts over ${usd.format(LIMIT)} need approval from finance.`,
    draftText: '7500',
  },
])

function onEditRequest(request: DataGridEditRequest) {
  const expense = expenses.value.find(({ id }) => id === request.rowId)
  if (!expense) return
  const { rowId, columnId, draftText } = request
  const amount = Number(draftText.trim())
  const problem =
    !Number.isInteger(amount) || amount < 1
      ? 'enter a whole number of dollars.'
      : amount > LIMIT
        ? `amounts over ${usd.format(LIMIT)} need approval from finance.`
        : null
  cellErrors.value = cellErrors.value.filter(
    (error) => error.rowId !== rowId || error.columnId !== columnId,
  )
  if (problem) {
    const message = `${expense.item} not saved: ${problem}`
    cellErrors.value = [
      ...cellErrors.value,
      { rowId, columnId, message, draftText },
    ]
    return
  }
  expenses.value = expenses.value.map((candidate) =>
    candidate.id === expense.id ? { ...candidate, amount } : candidate,
  )
}
</script>

<template>
  <div class="budget ghost-themed-scope">
    <GhostDataGrid
      aria-label="Event budget"
      :data="expenses"
      :columns="columns"
      :get-row-id="(expense) => expense.id"
      :cell-errors="cellErrors"
      @edit-request="onEditRequest"
    >
      <template #empty>No expenses yet.</template>
    </GhostDataGrid>
  </div>
</template>

<style scoped>
/* Item has no width, so it takes the spare space. */
.budget :deep([data-part='columnheader'][data-column-id='vendor']) {
  inline-size: 7rem;
}

.budget :deep([data-part='columnheader'][data-column-id='amount']) {
  inline-size: 9rem;
}

.budget :deep([data-column-id='amount']) {
  font-variant-numeric: tabular-nums;
}
</style>
