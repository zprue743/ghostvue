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
  owner: string
  estimate: number
}

const tasks = ref<Task[]>([
  { id: 'design', name: 'Design', owner: 'Ana', estimate: 2 },
  { id: 'build', name: 'Build', owner: 'Ben', estimate: 3 },
  { id: 'test', name: 'Test', owner: 'Cy', estimate: 5 },
])

const columns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  { id: 'owner', header: 'Owner', accessorKey: 'owner' },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: true,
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
  <!-- The grid inherits dir: ArrowLeft and ArrowRight follow the physical
       neighbor, and Home and End follow reading order. The copy is English
       so the mirrored layout is easy to follow; real RTL content behaves the
       same way. -->
  <div dir="rtl">
    <GhostDataGrid
      aria-label="Sprint tasks"
      :data="tasks"
      :columns="columns"
      :get-row-id="(task) => task.id"
      @edit-request="onEditRequest"
    >
      <template #empty>No tasks.</template>
    </GhostDataGrid>
  </div>
</template>
