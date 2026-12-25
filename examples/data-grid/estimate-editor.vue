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
// Estimates on their way to the server, as typed, by row ID.
const saving = ref(new Map<DataTableRowId, string>())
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
    // An accepted save changes the cell's value, and that discards a draft open
    // in the cell. Lock only this cell until its save settles, so nobody types
    // a newer estimate that the older save would throw away.
    editable: (_task, rowId) => !saving.value.has(rowId),
    editorInputMode: 'numeric',
    cell: ({ row, rowId }) => {
      const draft = saving.value.get(rowId)
      return draft === undefined
        ? String(row.estimate)
        : `${String(row.estimate)}, saving ${draft}`
    },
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

async function onEditRequest(request: DataGridEditRequest): Promise<void> {
  if (request.columnId !== 'estimate') return
  const { rowId } = request
  const task = tasks.value.find((candidate) => candidate.id === rowId)
  if (!task) return
  setError(request, null)
  const draft = request.draftText.trim()
  const estimate = Number(draft)
  if (!Number.isInteger(estimate) || estimate < 1) {
    setError(
      request,
      `${task.name} estimate not saved: enter a whole number of days.`,
    )
    return
  }
  // Set before the first await: the locked cell is what keeps one save per
  // cell in flight. Other cells stay editable and save on their own.
  saving.value.set(rowId, draft)
  let result: SaveResult
  try {
    result = await saveEstimate(estimate)
  } catch {
    result = { ok: false, reason: 'the server could not be reached.' }
  }
  saving.value.delete(rowId)
  if (!result.ok) {
    // Rejection: data is untouched, so the cell keeps its saved value.
    setError(request, `${task.name} estimate not saved: ${result.reason}`)
    return
  }
  // Acceptance: a new array in a new order, built from the rows as they are
  // now, because other saves may have finished first. Focus and an open draft
  // follow the row ID.
  tasks.value = byEstimate(
    tasks.value.map((candidate) =>
      candidate.id === rowId ? { ...candidate, estimate } : candidate,
    ),
  )
  lastSaved.value = `${task.name}: ${String(estimate)} days`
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
      <!-- Always mounted, so a finished save is announced. -->
      <p role="status">
        <template v-if="lastSaved">Last saved: {{ lastSaved }}</template>
      </p>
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
