<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostDataGrid,
  type DataGridColumnDef,
  type DataGridEditRequest,
} from '@ghostvue/vue'

interface Task {
  id: string
  name: string
  estimate: number
  done: boolean
}

const tasks = ref<Task[]>([
  { id: 'design', name: 'Design', estimate: 2, done: true },
  { id: 'build', name: 'Build', estimate: 3, done: false },
  { id: 'test', name: 'Test', estimate: 5, done: false },
])

const columns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  {
    id: 'status',
    header: 'Status',
    accessorFn: (task) => (task.done ? 'Done' : 'Open'),
  },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    // Done tasks stay reachable but read-only: Enter, F2, a second press, and
    // typing do nothing on them.
    editable: (task) => !task.done,
    // Show "3 days" but edit the raw number.
    cell: ({ getValue }) => `${String(getValue())} days`,
    toDraftText: (value) => String(value),
    editorInputMode: 'numeric',
  },
]

function onEditRequest(request: DataGridEditRequest) {
  const estimate = Number(request.draftText)
  if (!Number.isInteger(estimate) || estimate < 1) return
  tasks.value = tasks.value.map((task) =>
    task.id === request.rowId ? { ...task, estimate } : task,
  )
}
</script>

<template>
  <GhostDataGrid
    aria-label="Sprint tasks"
    :data="tasks"
    :columns="columns"
    :get-row-id="(task) => task.id"
    edit-on-type
    @edit-request="onEditRequest"
  >
    <template #empty>No tasks in this sprint.</template>
  </GhostDataGrid>
  <p>
    Type on an estimate to replace it, or press Delete to start empty. Enter
    saves and Escape cancels.
  </p>
</template>
