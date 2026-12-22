<script setup lang="ts">
/*
 * The opt-in data grid recipe styles the focused cell, the editor, invalid
 * cells and the empty state from the grid's documented hooks. It needs a
 * palette and `base.css` (or `default.css`), loaded after the table recipe,
 * and a theme scope around the grid: `.ghost-theme` on the app, or
 * `.ghost-themed-scope` here. `@ghostvue/themes` never loads it for you.
 */
import '@ghostvue/themes/recipes/data-grid.css'
import { computed, ref } from 'vue'

import {
  GhostDataGrid,
  type DataGridCellError,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type DataTableRowId,
} from '@ghostvue/vue'

interface Task {
  id: string
  name: string
  owner: string
  estimate: number
}

type SaveResult = { ok: true } | { ok: false; reason: string }

// The app owns ordering: rows are kept sorted by estimate, then name.
function byEstimate(rows: readonly Task[]): Task[] {
  return [...rows].sort(
    (a, b) => a.estimate - b.estimate || a.name.localeCompare(b.name),
  )
}

const tasks = ref<Task[]>(
  byEstimate([
    { id: 'design', name: 'Design', owner: 'Ana', estimate: 2 },
    { id: 'build', name: 'Build', owner: 'Ben', estimate: 3 },
    { id: 'test', name: 'Test', owner: 'Cy', estimate: 5 },
  ]),
)
const cellErrors = ref<DataGridCellError[]>([])
const lastSaved = ref('')

// Application state outside the grid: the grid never reads or changes it.
const selectedId = ref('design')
const selected = computed(() =>
  tasks.value.find((task) => task.id === selectedId.value),
)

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

// Stands in for a server: a sprint holds at most 20 days per task.
async function saveEstimate(estimate: number): Promise<SaveResult> {
  await new Promise((resolve) => setTimeout(resolve, 50))
  return estimate > 20
    ? { ok: false, reason: 'a task can take at most 20 days.' }
    : { ok: true }
}

function setError(request: DataGridEditRequest, message: string | null) {
  cellErrors.value = cellErrors.value.filter(
    (error) =>
      error.rowId !== request.rowId || error.columnId !== request.columnId,
  )
  if (message) {
    cellErrors.value = [
      ...cellErrors.value,
      { rowId: request.rowId, columnId: request.columnId, message },
    ]
  }
}

// Saves for one cell run one at a time, in proposal order, so the rows always
// match what the server last accepted. Validation joins the same queue, so a
// newer proposal's error is never overwritten by an older save.
const queues = new Map<DataTableRowId, Map<string, Promise<void>>>()

function enqueue(
  rowId: DataTableRowId,
  columnId: string,
  run: () => Promise<void>,
): Promise<void> {
  let byColumn = queues.get(rowId)
  if (!byColumn) {
    byColumn = new Map()
    queues.set(rowId, byColumn)
  }
  // A failed save must not stall the saves queued behind it.
  const previous = byColumn.get(columnId) ?? Promise.resolve()
  const next = previous.catch(() => undefined).then(run)
  byColumn.set(columnId, next)
  const forget = () => {
    const columnQueues = queues.get(rowId)
    if (columnQueues?.get(columnId) !== next) return
    columnQueues.delete(columnId)
    if (columnQueues.size === 0) queues.delete(rowId)
  }
  next.then(forget, forget)
  return next
}

function onEditRequest(request: DataGridEditRequest) {
  if (request.columnId !== 'estimate') return
  void enqueue(request.rowId, request.columnId, async () => {
    const task = tasks.value.find((candidate) => candidate.id === request.rowId)
    if (!task) return
    setError(request, null)
    const estimate = Number(request.draftText.trim())
    if (!Number.isInteger(estimate) || estimate < 1) {
      setError(
        request,
        `${task.name} estimate not saved: enter a whole number of days.`,
      )
      return
    }
    const result = await saveEstimate(estimate)
    if (!result.ok) {
      // Rejection: data is untouched, so the cell keeps its saved value.
      setError(request, `${task.name} estimate not saved: ${result.reason}`)
      return
    }
    // Acceptance: a new array in a new order; focus follows the row ID.
    tasks.value = byEstimate(
      tasks.value.map((candidate) =>
        candidate.id === task.id ? { ...candidate, estimate } : candidate,
      ),
    )
    lastSaved.value = `${task.name}: ${String(estimate)} days`
  })
}
</script>

<template>
  <div class="estimate-editor ghost-themed-scope">
    <label>
      Details for
      <select v-model="selectedId">
        <option v-for="task in tasks" :key="task.id" :value="task.id">
          {{ task.name }}
        </option>
      </select>
    </label>

    <GhostDataGrid
      aria-label="Sprint tasks"
      :data="tasks"
      :columns="columns"
      :get-row-id="(task) => task.id"
      :cell-errors="cellErrors"
      @edit-request="onEditRequest"
    >
      <template #empty>No tasks in this sprint.</template>
    </GhostDataGrid>

    <section aria-label="Task details" class="estimate-editor-details">
      <p>
        {{ selected?.name }}, owned by {{ selected?.owner }}:
        {{ selected?.estimate }} days.
      </p>
      <p v-if="lastSaved">Last saved: {{ lastSaved }}</p>
      <button type="button">Share sprint</button>
    </section>
  </div>
</template>

<style scoped>
.estimate-editor {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}

.estimate-editor-details p {
  margin: 0;
}
</style>
