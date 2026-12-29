<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import { GhostButton } from '@ghostvue/themes'
import {
  GhostDataGrid,
  useGhostDataGridRanges,
  type DataGridCellError,
  type DataGridCellKey,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type GhostDataGridExposed,
} from '@ghostvue/vue'

// The recipe loads after the themed components, which bring the table recipe.
import '@ghostvue/themes/recipes/data-grid.css'

interface Task {
  id: string
  name: string
  /** Planned hours by column ID. */
  hours: Record<string, number | null>
}

/** Everything that one edit, paste or cut changed, and where. */
interface Step {
  changes: (DataGridCellKey & {
    before: number | null
    after: number | null
  })[]
  anchor: DataGridCellKey
  active: DataGridCellKey
}

const weeks = [1, 2, 3, 4].map((week) => ({
  id: `week-${String(week)}`,
  header: `Week ${String(week)}`,
}))
const plan = (id: string, name: string, hours: (number | null)[]): Task => ({
  id,
  name,
  hours: Object.fromEntries(
    weeks.map((week, index) => [week.id, hours[index] ?? null]),
  ),
})
const tasks = ref<Task[]>([
  plan('research', 'Research', [24, 8]),
  plan('design', 'Design', [12, 32, 16]),
  plan('build', 'Build', [null, 20, 40, 40]),
  plan('test', 'Test', [null, null, 12, 30]),
])

const columns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  ...weeks.map(({ id, header }): DataGridColumnDef<Task> => ({
    id,
    header,
    accessorFn: (task) => task.hours[id],
    align: 'end',
    editable: true,
    editorInputMode: 'numeric',
  })),
  {
    id: 'total',
    header: 'Total',
    accessorFn: (task) =>
      Object.values(task.hours).reduce<number>(
        (sum, hours) => sum + (hours ?? 0),
        0,
      ),
    align: 'end',
  },
]

const grid = useTemplateRef<GhostDataGridExposed>('grid')
const cellErrors = ref<DataGridCellError[]>([])
/**
 * Why a paste or a cut changed nothing. Only shown, and not in a live region,
 * because the grid has already spoken it.
 */
const problem = ref('')
/** What a button or an undo did. Spoken from here. */
const status = ref('')

const ranges = useGhostDataGridRanges({
  onEditRequest: ({ edits }) => {
    save(edits)
  },
  onReject: (message) => {
    problem.value = message
  },
})

// One history for all kinds of edits. A paste is one step, whatever its size.
const undoSteps: Step[] = []
const redoSteps: Step[] = []

/** Saves all of these edits, or none when one of them is not possible. */
function save(edits: readonly DataGridEditRequest[]) {
  const errors: DataGridCellError[] = []
  const changes: Step['changes'] = []
  for (const { rowId, columnId, draftText } of edits) {
    const task = tasks.value.find(({ id }) => id === rowId)
    if (!task) continue
    const text = draftText.trim()
    const after = text === '' ? null : Number(text)
    if (after !== null && !(after >= 0 && after <= 40)) {
      const week = weeks.find(({ id }) => id === columnId)?.header ?? ''
      const message = `${task.name}, ${week}: enter 0 to 40 hours.`
      errors.push({ rowId, columnId, message })
    }
    const before = task.hours[columnId] ?? null
    changes.push({ rowId, columnId, before, after })
  }
  cellErrors.value = errors
  problem.value =
    errors.length > 0 && edits.length > 1 ? 'Nothing was pasted.' : ''
  status.value = ''
  const [cell] = edits
  if (errors.length > 0 || !cell) return

  const { anchor, active } = ranges.range.value ?? {
    anchor: cell,
    active: cell,
  }
  undoSteps.push({ changes, anchor, active })
  redoSteps.length = 0
  apply(changes, 'after')
}

function apply(changes: Step['changes'], side: 'before' | 'after') {
  tasks.value = tasks.value.map((task) => {
    const hours = { ...task.hours }
    for (const change of changes) {
      if (change.rowId === task.id) hours[change.columnId] = change[side]
    }
    return { ...task, hours }
  })
}

/** Takes the last step back, or repeats it, and selects its cells. */
function move(direction: 'undo' | 'redo') {
  const [from, to] =
    direction === 'undo' ? [undoSteps, redoSteps] : [redoSteps, undoSteps]
  const step = from.pop()
  problem.value = ''
  if (!step) {
    status.value = `Nothing to ${direction}.`
    return
  }
  to.push(step)
  cellErrors.value = []
  apply(step.changes, direction === 'undo' ? 'before' : 'after')
  ranges.selectRange(step.anchor, step.active)
  const count = step.changes.length
  status.value = `${direction === 'undo' ? 'Undid' : 'Repeated'} ${String(count)} ${count === 1 ? 'change' : 'changes'}.`
}

function onKeydown(event: KeyboardEvent) {
  if (!event.ctrlKey && !event.metaKey) return
  // The editor keeps its own undo.
  if (event.target instanceof HTMLInputElement) return
  const key = event.key.toLowerCase()
  if (key !== 'z' && key !== 'y') return
  event.preventDefault()
  move(key === 'y' || event.shiftKey ? 'redo' : 'undo')
  // Focus goes where the change was. That clears the range, so select it again.
  const range = ranges.range.value
  if (range && grid.value?.focusCell(range.active)) {
    ranges.selectRange(range.anchor, range.active)
  }
}

// ---- Buttons, for touch and for people who can't drag or press Shift --------

function selectAllHours() {
  const [first, last] = [tasks.value.at(0), tasks.value.at(-1)]
  if (!first || !last) return
  ranges.selectRange(
    { rowId: last.id, columnId: 'week-4' },
    { rowId: first.id, columnId: 'week-1' },
  )
}

async function copy() {
  try {
    await navigator.clipboard.writeText(ranges.getText())
    status.value = 'Copied.'
  } catch {
    status.value = 'Your browser did not allow this. Use the keys in the grid.'
  }
}

async function paste() {
  let text: string
  try {
    text = await navigator.clipboard.readText()
  } catch {
    status.value = 'Your browser did not allow this. Use the keys in the grid.'
    return
  }
  ranges.pasteText(text)
}
</script>

<template>
  <div class="plan ghost-themed-scope">
    <p id="plan-keys">
      Drag over cells, or hold Shift with a click or an arrow key. Copy, cut,
      paste and undo work as in a spreadsheet.
    </p>
    <div class="plan-actions" role="group" aria-label="Planned hours">
      <GhostButton size="sm" variant="outline" @click="selectAllHours">
        Select all hours
      </GhostButton>
      <GhostButton size="sm" variant="outline" @click="copy">Copy</GhostButton>
      <GhostButton size="sm" variant="outline" @click="paste"
        >Paste</GhostButton
      >
      <GhostButton size="sm" variant="outline" @click="move('undo')">
        Undo
      </GhostButton>
      <GhostButton size="sm" variant="outline" @click="move('redo')">
        Redo
      </GhostButton>
    </div>
    <div
      class="ghost-table-scroll-container"
      role="region"
      aria-label="Planned hours, scrollable"
      tabindex="0"
    >
      <GhostDataGrid
        ref="grid"
        aria-label="Planned hours"
        aria-describedby="plan-keys"
        :data="tasks"
        :columns="columns"
        :get-row-id="(task) => task.id"
        :cell-errors="cellErrors"
        :ranges="ranges"
        @edit-request="save([$event])"
        @keydown="onKeydown"
      />
    </div>
    <p class="plan-note">{{ problem }}</p>
    <p class="plan-note" role="status">{{ status }}</p>
  </div>
</template>

<style scoped>
.plan-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-end: 1rem;
}

.plan-note {
  margin-block: 0.5rem 0;
}

.plan-note:empty {
  margin: 0;
}

.plan :deep([data-align='end']) {
  font-variant-numeric: tabular-nums;
}
</style>
