<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { computed, onMounted, shallowRef } from 'vue'

import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'
import {
  CalendarDate,
  GhostGantt,
  type GanttColumn,
  type GanttDependency,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * `split` is the share of the table in percent. 0 is only the chart and 100 only the
 * table, so the same number drives the divider and the control above the chart.
 * Without a number the table is as wide as its columns.
 */
const storageKey = 'tideline-release-split'
const split = shallowRef<number>()

/* What the control goes back to after one of the ends. */
const bothSides = shallowRef<number>()

const views = [
  { value: 'table', label: 'Table' },
  { value: 'both', label: 'Both' },
  { value: 'chart', label: 'Chart' },
]
const view = computed(() => {
  if (split.value === 0) return 'chart'
  return split.value === 100 ? 'table' : 'both'
})

/* `split-end` comes once per change, and `update:split` at every step of a drag. */
function save(next: number | undefined): void {
  if (next !== 0 && next !== 100) bothSides.value = next
  try {
    localStorage.setItem(storageKey, String(next ?? ''))
  } catch {
    // Without storage the position lasts as long as the page.
  }
}

function setView(next: unknown): void {
  if (next === 'table') split.value = 100
  else split.value = next === 'chart' ? 0 : bothSides.value
  save(split.value)
}

/* After mounting, because a server does not know the reader's position. */
onMounted(() => {
  try {
    const saved = Number.parseFloat(localStorage.getItem(storageKey) ?? '')
    if (saved >= 0 && saved <= 100) split.value = saved
  } catch {
    // Storage is blocked. The plan starts with both sides.
  }
})

const date = (month: number, day: number) => new CalendarDate(2027, month, day)
const span = (
  from: readonly [number, number],
  to: readonly [number, number],
) => ({ kind: 'span' as const, start: date(...from), finish: date(...to) })
const range = { start: date(6, 1), finish: date(7, 16) }

const tasks: readonly GanttTask[] = [
  { id: 'api', title: 'Checkout API', schedule: span([6, 1], [6, 25]) },
  {
    id: 'schema',
    title: 'Schema change',
    parentId: 'api',
    schedule: span([6, 1], [6, 4]),
    progress: 100,
  },
  {
    id: 'endpoints',
    title: 'Refund endpoints',
    parentId: 'api',
    schedule: span([6, 7], [6, 17]),
    progress: 60,
  },
  {
    id: 'load',
    title: 'Load test',
    parentId: 'api',
    schedule: span([6, 18], [6, 25]),
  },
  { id: 'rollout', title: 'Rollout', schedule: span([6, 28], [7, 13]) },
  {
    id: 'staging',
    title: 'Staging',
    parentId: 'rollout',
    schedule: span([6, 28], [7, 1]),
  },
  {
    id: 'production',
    title: 'Production by region',
    parentId: 'rollout',
    schedule: span([7, 5], [7, 13]),
  },
  {
    id: 'launch',
    title: 'Launch',
    schedule: { kind: 'milestone', date: date(7, 14) },
  },
]

const link = (from: string, to: string): GanttDependency => ({
  id: `${from}-${to}`,
  type: 'finish-to-start',
  predecessorId: from,
  successorId: to,
})
const dependencies = [
  link('schema', 'endpoints'),
  link('endpoints', 'load'),
  link('load', 'staging'),
  link('staging', 'production'),
  link('production', 'launch'),
]

const owners: Readonly<Record<string, string>> = {
  schema: 'Ada',
  endpoints: 'Grace',
  load: 'Ada',
  staging: 'Linus',
  production: 'Linus',
}
const columns: readonly GanttColumn[] = [
  { id: 'owner', header: 'Owner', text: (task) => owners[task.id] ?? '' },
]
</script>

<template>
  <div class="ghost-themed-scope split-view">
    <GhostSegmentedControl
      :model-value="view"
      aria-label="View"
      @update:model-value="setView"
    >
      <GhostSegmentedControlItem
        v-for="{ value, label } in views"
        :key="value"
        :value="value"
        >{{ label }}</GhostSegmentedControlItem
      >
    </GhostSegmentedControl>
    <GhostGantt
      v-model:split="split"
      class="split-view__chart"
      aria-label="Refunds release"
      :tasks="tasks"
      :dependencies="dependencies"
      :columns="columns"
      :range="range"
      :today="date(6, 14)"
      time-scale="week"
      @split-end="save"
    />
  </div>
</template>

<style scoped>
.split-view {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}

.split-view__chart {
  --ghost-gantt-column-width: 5rem;

  inline-size: 100%;
}
</style>
