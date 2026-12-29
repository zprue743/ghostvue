<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostDataGrid,
  useGhostDataGridRanges,
  useGhostDataGridRowWindow,
  type DataGridCellError,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type DataTableRowId,
  type GhostDataGridExposed,
} from '../src'

import { markUsed } from './mark-used'

interface Task {
  id: string
  name: string
  estimate: number
}

const tasks = ref<Task[]>([{ id: 'build', name: 'Build', estimate: 3 }])
const columns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: true,
  },
]
const cellErrors = ref<DataGridCellError[]>([])
const grid = ref<GhostDataGridExposed | null>(null)
const ranges = useGhostDataGridRanges()
const rowWindow = useGhostDataGridRowWindow({ rowHeight: 40 })

function onEditRequest(request: DataGridEditRequest): void {
  const rowId: DataTableRowId = request.rowId
  const text: string = request.draftText
  markUsed(rowId, text)
}

function jump(): boolean {
  return (
    grid.value?.focusCell({ rowId: 'build', columnId: 'estimate' }) ?? false
  )
}
markUsed(jump)
</script>

<template>
  <!-- TData is inferred from `data`, so getRowId receives the row type. -->
  <GhostDataGrid
    ref="grid"
    aria-label="Sprint tasks"
    :data="tasks"
    :columns="columns"
    :get-row-id="(task) => task.id"
    :cell-errors="cellErrors"
    @edit-request="onEditRequest"
  >
    <template #empty>No tasks.</template>
  </GhostDataGrid>

  <GhostDataGrid
    aria-label="Sprint tasks"
    :data="tasks"
    :columns="columns"
    :get-row-id="
      (task) =>
        // @ts-expect-error `estimate` is a number, not a string.
        task.estimate.toUpperCase()
    "
  />

  <!-- @vue-expect-error getRowId is required: there is no index fallback. -->
  <GhostDataGrid aria-label="Sprint tasks" :data="tasks" :columns="columns" />

  <GhostDataGrid
    aria-label="Sprint tasks"
    :data="tasks"
    :columns="columns"
    :get-row-id="(task) => task.id"
    :column-widths="{ task: 200 }"
    :pinned-columns="{ task: 'start', estimate: 'end' }"
  />

  <GhostDataGrid
    aria-label="Sprint tasks"
    :data="tasks"
    :columns="columns"
    :get-row-id="(task) => task.id"
    :column-widths="undefined"
    :pinned-columns="{
      // @ts-expect-error pins are logical: start or end, not left.
      task: 'left',
    }"
  />

  <GhostDataGrid
    aria-label="Sprint tasks"
    :data="tasks"
    :columns="columns"
    :get-row-id="(task) => task.id"
    :ranges="ranges"
    :row-window="rowWindow"
    :viewport-attrs="{ class: 'tasks', style: { blockSize: '20rem' } }"
  />

  <!-- @vue-expect-error pass the whole result of useGhostDataGridRanges. -->
  <GhostDataGrid
    aria-label="Sprint tasks"
    :data="tasks"
    :columns="columns"
    :get-row-id="(task) => task.id"
    :ranges="ranges.range"
  />

  <!-- @vue-expect-error pass the result of useGhostDataGridRowWindow. -->
  <GhostDataGrid
    aria-label="Sprint tasks"
    :data="tasks"
    :columns="columns"
    :get-row-id="(task) => task.id"
    :row-window="{ rowHeight: 40 }"
  />
</template>
