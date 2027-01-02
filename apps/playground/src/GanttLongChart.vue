<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'

import {
  CalendarDate,
  GhostGantt,
  useGhostGanttRowWindow,
  type GanttDependency,
  type GanttDependencyDraft,
  type GanttEditRequest,
  type GanttExposed,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * Browser fixture for a chart with thousands of tasks
 * (tests/e2e/gantt-long-chart.spec.ts). The query picks the variant:
 *
 * - `count`: number of tasks without children, 10,000 when absent.
 * - `groups`: that many parents, each with 20 tasks, and 200 tasks after them.
 * - `whole`: every row is mounted, for comparison.
 * - `flat`: nothing limits the height of the chart.
 *
 * `window.longList` changes the data without a click, which would move focus.
 * tests/support/long-list-cases.ts describes it. `window.longChart` does the
 * same for what only a chart has.
 */
const query = new URLSearchParams(location.search)
const day = (value: number) => new CalendarDate(2027, 6, 1).add({ days: value })
const range = { start: day(0), finish: day(59) }

/** Every task follows from its ID. */
function createTask(id: string, parentId?: string): GanttTask {
  const number = Number(id.split('-').at(-1))
  const start = number % 50
  return {
    id,
    ...(parentId !== undefined && { parentId }),
    title: `Task ${id}`,
    schedule:
      number % 10 === 0
        ? { kind: 'unscheduled' }
        : { kind: 'span', start: day(start), finish: day(start + 3) },
    editable: true,
  }
}
function createTasks(prefix: string, count: number, parentId?: string) {
  return Array.from({ length: count }, (_, at) =>
    createTask(`${prefix}-${String(at + 1)}`, parentId),
  )
}

const groups = Number(query.get('groups') ?? 0)
const tasks = shallowRef<readonly GanttTask[]>(
  groups > 0
    ? [
        ...Array.from({ length: groups }, (_, at) => {
          const id = `group-${String(at + 1)}`
          return [createTask(id), ...createTasks(`${id}-task`, 20, id)]
        }).flat(),
        ...createTasks('item', 200),
      ]
    : createTasks('item', Number(query.get('count') ?? 10_000)),
)
const expanded = shallowRef<readonly string[]>(
  tasks.value.flatMap(({ id }) =>
    id.startsWith('group-') && !id.includes('task') ? [id] : [],
  ),
)

const link = (from: number, to: number): GanttDependency => ({
  id: `${String(from)}-${String(to)}`,
  type: 'finish-to-start',
  predecessorId: `item-${String(from)}`,
  successorId: `item-${String(to)}`,
})
const dependencies = shallowRef<readonly GanttDependency[]>([
  link(1, 2),
  link(3, 99),
  link(1, 9999),
  link(4001, 4002),
])

const log = shallowRef<readonly string[]>([])
const addToLog = (entry: string) => {
  log.value = [...log.value, entry]
}
function onEditRequest({ taskId, intent, proposed }: GanttEditRequest): void {
  addToLog(`edit ${taskId} ${intent}`)
  tasks.value = tasks.value.map((task) =>
    task.id === taskId ? { ...task, schedule: proposed } : task,
  )
}
/* Deprecated, and it works through all of 1.x, so the tests still draw links with it.
   `v-bind` keeps the lint rule for deprecated props from reporting it. */
function startDependency(draft: GanttDependencyDraft): void {
  addToLog(`link ${draft.predecessorId} ${draft.type} ${draft.successorId}`)
}

const rowWindow = query.has('whole') ? undefined : useGhostGanttRowWindow()
const chart = useTemplateRef<GanttExposed>('chart')
const keys = computed(() => tasks.value.map(({ id }) => id))

declare global {
  interface Window {
    longChart: {
      setExpanded: (ids: readonly string[]) => void
      expanded: () => readonly string[]
      focusTask: (id: string) => boolean | undefined
    }
  }
}
// ComboboxLongList.vue declares `longList`.
window.longList = {
  keys: () => keys.value,
  setKeys(next) {
    tasks.value = next.map((id) => createTask(id))
  },
  count: () => tasks.value.length,
}
window.longChart = {
  setExpanded(ids) {
    expanded.value = ids
  },
  expanded: () => expanded.value,
  focusTask: (id) => chart.value?.focusTask(id),
}
</script>

<template>
  <div class="page">
    <button type="button" data-testid="long-before">Before</button>
    <GhostGantt
      ref="chart"
      v-model:expanded="expanded"
      aria-label="Long plan"
      :class="{ 'long-chart': !query.has('flat') }"
      :tasks="tasks"
      :dependencies="dependencies"
      :range="range"
      :row-window="rowWindow"
      v-bind="{ startDependency }"
      :task-attrs="(task) => ({ 'data-key': task.id })"
      @edit-request="onEditRequest"
    />
    <button type="button" data-testid="long-outside">Outside</button>
    <ol data-testid="long-log">
      <li v-for="(entry, index) in log" :key="index">{{ entry }}</li>
    </ol>
  </div>
</template>

<style>
body {
  margin: 0;
}

.page {
  padding: 20px;
}

/* Leaves room for the tests to resize the chart on both axes. */
.long-chart {
  max-block-size: 60dvh;
}
</style>
