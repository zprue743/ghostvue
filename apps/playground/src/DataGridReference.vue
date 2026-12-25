<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostDataGrid,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type GhostDataGridExposed,
} from '@ghostvue/vue'

/*
 * Browser fixture for GhostDataGrid (docs/components/data-grid-spec.md, "Test
 * plan"). The estimate walkthrough runs on examples/data-grid/estimate-editor;
 * this page adds the cases that need external updates, paging, clipping, and
 * an enclosing dialog. Updates are buttons for manual checks and also
 * `window.__ghostDataGrid` functions, so e2e can apply one while focus stays
 * inside the grid.
 */

interface Task {
  id: string
  name: string
  owner: string
  estimate: number
}

const initialTasks = (): Task[] => [
  { id: 'design', name: 'Design', owner: 'Ana', estimate: 2 },
  { id: 'build', name: 'Build', owner: 'Ben', estimate: 3 },
  { id: 'test', name: 'Test', owner: 'Cy', estimate: 5 },
]

const tasks = ref<Task[]>(initialTasks())
const requests = ref<DataGridEditRequest[]>([])
const draftReadsName = ref(false)
const grid = useTemplateRef<GhostDataGridExposed>('grid')

const baseColumns = (): DataGridColumnDef<Task>[] => [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  { id: 'owner', header: 'Owner', accessorKey: 'owner' },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: true,
    editorInputMode: 'numeric',
    // With the toggle on, the row's name is part of the draft baseline, so
    // renaming the task discards an open draft (spec: Draft invalidation).
    toDraftText: (value, task) =>
      draftReadsName.value && task.name.endsWith('*')
        ? `${String(value)}*`
        : String(value),
  },
]
const columns = ref<DataGridColumnDef<Task>[]>(baseColumns())

const updates = {
  insertAbove() {
    tasks.value = [
      { id: 'plan', name: 'Plan', owner: 'Di', estimate: 1 },
      ...tasks.value,
    ]
  },
  reverse() {
    tasks.value = [...tasks.value].reverse()
  },
  removeBuild() {
    tasks.value = tasks.value.filter((task) => task.id !== 'build')
  },
  removeOwnerColumn() {
    columns.value = columns.value.filter((column) => column.id !== 'owner')
  },
  removeEstimateColumn() {
    columns.value = columns.value.filter((column) => column.id !== 'estimate')
  },
  removeBuildAndOwner() {
    updates.removeBuild()
    updates.removeOwnerColumn()
  },
  replaceRows() {
    tasks.value = [
      { id: 'ship', name: 'Ship', owner: 'Ed', estimate: 1 },
      { id: 'review', name: 'Review', owner: 'Fay', estimate: 2 },
    ]
  },
  replaceColumns() {
    columns.value = [
      { id: 'title', header: 'Title', accessorKey: 'name', rowHeader: true },
      { id: 'days', header: 'Days', accessorKey: 'estimate' },
    ]
  },
  emptyRows() {
    tasks.value = []
  },
  restore() {
    tasks.value = initialTasks()
    columns.value = baseColumns()
  },
  changeBuildEstimate() {
    tasks.value = tasks.value.map((task) =>
      task.id === 'build' ? { ...task, estimate: task.estimate + 1 } : task,
    )
  },
  renameBuild() {
    tasks.value = tasks.value.map((task) =>
      task.id === 'build' ? { ...task, name: `${task.name}*` } : task,
    )
  },
  freshRows() {
    tasks.value = tasks.value.map((task) => ({ ...task }))
  },
  focusTestEstimate() {
    return grid.value?.focusCell({ rowId: 'test', columnId: 'estimate' })
  },
}

declare global {
  interface Window {
    __ghostDataGrid?: typeof updates & {
      setDraftReadsName: (value: boolean) => void
    }
  }
}

if (typeof window !== 'undefined') {
  window.__ghostDataGrid = {
    ...updates,
    setDraftReadsName: (value: boolean) => {
      draftReadsName.value = value
    },
  }
}

function onEditRequest(request: DataGridEditRequest) {
  requests.value = [...requests.value, request]
}

// Paging fixtures: 40 rows, in a scroll container and on the page. They make
// the playground much longer and slow every whole-page axe run, so they mount
// only on `?data-grid-paging`.
const showPaging =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('data-grid-paging')
interface Entry {
  id: number
  title: string
  points: number
}
const entries: Entry[] = Array.from({ length: 40 }, (_, index) => ({
  id: index + 1,
  title: `Entry ${String(index + 1)}`,
  points: (index * 7) % 13,
}))
const entryColumns: DataGridColumnDef<Entry>[] = [
  { id: 'title', header: 'Title', accessorKey: 'title', rowHeader: true },
  { id: 'points', header: 'Points', accessorKey: 'points' },
]

// Rows taller than the viewport: each Page key still moves one row.
const tallEntries = entries.slice(0, 4)

const dialogOpen = ref(false)
const dialogTasks = ref<Task[]>(initialTasks())
</script>

<template>
  <section
    aria-labelledby="data-grid-reference-heading"
    data-testid="data-grid-reference"
    class="data-grid-reference"
  >
    <h2 id="data-grid-reference-heading">GhostDataGrid</h2>
    <button type="button" data-testid="data-grid-before">Before grid</button>
    <GhostDataGrid
      ref="grid"
      aria-label="Reference tasks"
      :data="tasks"
      :columns="columns"
      :get-row-id="(task) => task.id"
      @edit-request="onEditRequest"
    >
      <template #empty>No tasks.</template>
    </GhostDataGrid>
    <div class="data-grid-reference-actions">
      <button type="button" @click="updates.insertAbove()">Insert above</button>
      <button type="button" @click="updates.reverse()">Reverse rows</button>
      <button type="button" @click="updates.removeBuild()">Remove Build</button>
      <button type="button" @click="updates.changeBuildEstimate()">
        Change Build estimate
      </button>
      <button type="button" @click="updates.emptyRows()">
        Remove all rows
      </button>
      <button type="button" @click="updates.restore()">Restore</button>
      <button type="button" @click="updates.focusTestEstimate()">
        Go to Test estimate
      </button>
    </div>
    <output data-testid="data-grid-requests">{{
      JSON.stringify(requests)
    }}</output>

    <template v-if="showPaging">
      <h3 id="data-grid-scroller-heading">Backlog in a scroll container</h3>
      <div
        role="region"
        aria-labelledby="data-grid-scroller-heading"
        tabindex="0"
        class="data-grid-reference-scroller"
        data-testid="data-grid-scroller"
      >
        <GhostDataGrid
          aria-label="Backlog"
          :data="entries"
          :columns="entryColumns"
          :get-row-id="(entry) => entry.id"
        >
          <template #empty>No entries.</template>
        </GhostDataGrid>
      </div>

      <h3>Changelog on the page</h3>
      <GhostDataGrid
        aria-label="Changelog"
        data-testid="data-grid-page"
        :data="entries"
        :columns="entryColumns"
        :get-row-id="(entry) => entry.id"
      >
        <template #empty>No entries.</template>
      </GhostDataGrid>

      <h3>Tall rows</h3>
      <GhostDataGrid
        aria-label="Tall notes"
        class="data-grid-reference-tall"
        :data="tallEntries"
        :columns="entryColumns"
        :get-row-id="(entry) => entry.id"
      >
        <template #empty>No entries.</template>
      </GhostDataGrid>
    </template>

    <h3>In a dialog</h3>
    <GhostDialog v-model:open="dialogOpen">
      <GhostDialogTrigger data-testid="data-grid-dialog-trigger">
        Open estimates dialog
      </GhostDialogTrigger>
      <GhostDialogOverlay class="data-grid-reference-overlay" />
      <GhostDialogContent class="data-grid-reference-dialog">
        <GhostDialogTitle>Dialog estimates</GhostDialogTitle>
        <GhostDataGrid
          aria-label="Dialog estimates"
          :data="dialogTasks"
          :columns="baseColumns()"
          :get-row-id="(task) => task.id"
          @edit-request="onEditRequest"
        >
          <template #empty>No tasks.</template>
        </GhostDataGrid>
        <GhostDialogClose>Close</GhostDialogClose>
      </GhostDialogContent>
    </GhostDialog>
  </section>
</template>

<style scoped>
.data-grid-reference :deep([data-part='cell']) {
  padding: 4px 12px;
}

.data-grid-reference :deep([data-part='cell']:focus-visible) {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}

.data-grid-reference-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-block: 8px;
}

.data-grid-reference-scroller {
  block-size: 220px;
  overflow: auto;
  border: 1px solid #888;
}

/* GhostDataGrid renders two root nodes, so its own class needs :deep(). */
.data-grid-reference :deep(.data-grid-reference-tall [data-part='cell']) {
  block-size: 140vh;
}

.data-grid-reference-overlay {
  position: fixed;
  inset: 0;
  background: rgb(0 0 0 / 40%);
}

.data-grid-reference-dialog {
  position: fixed;
  inset-block-start: 10%;
  inset-inline-start: 50%;
  transform: translateX(-50%);
  background: white;
  color: black;
  padding: 16px;
}
</style>
