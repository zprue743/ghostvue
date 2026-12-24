<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostDataGrid,
  type DataGridCellError,
  type DataGridColumnDef,
  type DataGridEditRequest,
} from '@ghostvue/vue'

interface Task {
  id: string
  name: string
  estimate: number
}

const tasks = ref<Task[]>([
  { id: 'design', name: 'Design', estimate: 2 },
  { id: 'build', name: 'Build', estimate: 3 },
])

const columns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: true,
    editorInputMode: 'numeric',
  },
]

// The application owns rejection: data stays unchanged, so the cell keeps its
// value, and a cellErrors entry shows and announces a complete sentence. The
// entry hands the rejected text back as draftText, so reopening the cell
// starts from what was typed. Entries are removed on the next accepted
// proposal for the same cell.
const cellErrors = ref<DataGridCellError[]>([])

// Shown only after the first proposal, so readers can see what each Enter or
// Tab sent.
const requestCount = ref(0)
const lastRequest = ref<DataGridEditRequest | null>(null)

function onEditRequest(request: DataGridEditRequest) {
  requestCount.value += 1
  lastRequest.value = request
  const others = cellErrors.value.filter(
    (error) =>
      error.rowId !== request.rowId || error.columnId !== request.columnId,
  )
  const task = tasks.value.find((candidate) => candidate.id === request.rowId)
  const estimate = Number(request.draftText)
  if (!task) return
  if (!Number.isInteger(estimate) || estimate < 1 || estimate > 10) {
    // draftText is set on purpose so the editor reopens from the typed text.
    // Leave it out to reopen from the current value instead.
    cellErrors.value = [
      ...others,
      {
        rowId: request.rowId,
        columnId: request.columnId,
        message: `${task.name} estimate not saved: enter 1 to 10 days.`,
        draftText: request.draftText,
      },
    ]
    return
  }
  cellErrors.value = others
  // Text that parses to the stored value means the user gave up on the
  // rejected text: removing the entry is enough, and the save is skipped.
  if (estimate === task.estimate) return
  tasks.value = tasks.value.map((candidate) =>
    candidate.id === task.id ? { ...candidate, estimate } : candidate,
  )
}
</script>

<template>
  <GhostDataGrid
    aria-label="Estimates with validation"
    :data="tasks"
    :columns="columns"
    :get-row-id="(task) => task.id"
    :cell-errors="cellErrors"
    @edit-request="onEditRequest"
  >
    <template #empty>No tasks.</template>
  </GhostDataGrid>
  <p v-if="lastRequest">
    Requests: {{ requestCount }}. Last: "{{ lastRequest.draftText }}", previous
    value {{ String(lastRequest.previousValue) }}.
  </p>
</template>
