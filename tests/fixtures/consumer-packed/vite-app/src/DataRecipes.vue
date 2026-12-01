<script setup>
/*
 * 0.3.0 data additions, consumed from the packed tarballs through public
 * imports only. GhostDataGrid is headless, so it comes from `@ghostvue/vue`;
 * the multi-sort table is the themed DataTable from `@ghostvue/themes`.
 *
 * The grid mirrors the documented estimate editor: the app owns row order
 * (estimate, then name), accepts a proposal by replacing `data` with a
 * re-sorted array, and rejects one through `cellErrors`. Acceptance is
 * synchronous here so `mount.mjs` can observe focus right after the reorder.
 */
import { ref } from 'vue'

import { GhostDataGrid } from '@ghostvue/vue'
import { GhostDataTable, GhostDataTablePreset } from '@ghostvue/themes'

function byEstimate(rows) {
  return [...rows].sort(
    (a, b) => a.estimate - b.estimate || a.name.localeCompare(b.name),
  )
}

const tasks = ref(
  byEstimate([
    { id: 'design', name: 'Design', estimate: 2 },
    { id: 'build', name: 'Build', estimate: 3 },
    { id: 'test', name: 'Test', estimate: 5 },
  ]),
)
const cellErrors = ref([])
const gridColumns = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: true,
    editorInputMode: 'numeric',
  },
]

function onEditRequest(request) {
  cellErrors.value = cellErrors.value.filter(
    (error) =>
      error.rowId !== request.rowId || error.columnId !== request.columnId,
  )
  const task = tasks.value.find((candidate) => candidate.id === request.rowId)
  const estimate = Number(request.draftText.trim())
  if (!task || !Number.isInteger(estimate) || estimate < 1 || estimate > 20) {
    cellErrors.value = [
      ...cellErrors.value,
      {
        rowId: request.rowId,
        columnId: request.columnId,
        message: `${task?.name ?? 'Task'} estimate not saved: enter 1 to 20 days.`,
      },
    ]
    return
  }
  // A new array in a new order; the grid follows the edited cell by its IDs.
  tasks.value = byEstimate(
    tasks.value.map((candidate) =>
      candidate.id === task.id ? { ...candidate, estimate } : candidate,
    ),
  )
}

const invoices = [
  { id: 'INV-1', customer: 'Northstar', status: 'Open', amount: 2480 },
  { id: 'INV-2', customer: 'Fieldwork', status: 'Past due', amount: 3725 },
  { id: 'INV-3', customer: 'Canopy', status: 'Paid', amount: 1260 },
  { id: 'INV-4', customer: 'Harbor', status: 'Open', amount: 640 },
  { id: 'INV-5', customer: 'Lattice', status: 'Paid', amount: 3725 },
]
const tableColumns = [
  { id: 'id', header: 'Invoice', accessorKey: 'id' },
  { id: 'status', header: 'Status', accessorKey: 'status' },
  { id: 'amount', header: 'Amount', accessorKey: 'amount' },
]
// Uncontrolled: mount.mjs builds the sort with clicks and Shift+clicks.
const sorting = ref([])
</script>

<template>
  <section data-smoke="data-grid-host">
    <GhostDataGrid
      aria-label="Sprint tasks"
      :data="tasks"
      :columns="gridColumns"
      :get-row-id="(task) => task.id"
      :cell-errors="cellErrors"
      @edit-request="onEditRequest"
    >
      <template #empty>No tasks in this sprint.</template>
    </GhostDataGrid>
  </section>

  <section data-smoke="multi-sort-host">
    <GhostDataTable
      v-model:sorting="sorting"
      :data="invoices"
      :columns="tableColumns"
      :get-row-id="(row) => row.id"
      enable-multi-sort
      aria-label="Invoices by status"
    >
      <GhostDataTablePreset
        :columns="tableColumns"
        :show-global-filter="false"
      />
    </GhostDataTable>
  </section>
</template>
