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
  { id: 'design', name: 'تصميم', owner: 'آنا', estimate: 2 },
  { id: 'build', name: 'بناء', owner: 'بن', estimate: 3 },
  { id: 'test', name: 'اختبار', owner: 'سي', estimate: 5 },
])

const columns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'المهمة', accessorKey: 'name', rowHeader: true },
  { id: 'owner', header: 'المسؤول', accessorKey: 'owner' },
  {
    id: 'estimate',
    header: 'التقدير',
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
       neighbor, and Home and End follow reading order. -->
  <div dir="rtl" lang="ar">
    <GhostDataGrid
      aria-label="مهام السباق"
      :data="tasks"
      :columns="columns"
      :get-row-id="(task) => task.id"
      @edit-request="onEditRequest"
    >
      <template #empty>لا توجد مهام.</template>
    </GhostDataGrid>
  </div>
</template>
