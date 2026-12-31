<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'

import {
  CalendarDate,
  GhostGantt,
  type GanttDependency,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * One link of each type. The chart shows a link and its lag as you supply
 * them. It never moves a date to satisfy one.
 */

const june = (day: number) => new CalendarDate(2027, 6, day)
const span = (start: number, finish: number) => ({
  kind: 'span' as const,
  start: june(start),
  finish: june(finish),
})
const range = { start: june(1), finish: june(15) }

const tasks: readonly GanttTask[] = [
  { id: 'write', title: 'Write', schedule: span(1, 4) },
  { id: 'edit', title: 'Edit', schedule: span(3, 7) },
  { id: 'layout', title: 'Layout', schedule: span(5, 9) },
  { id: 'print', title: 'Print', schedule: span(12, 14) },
  { id: 'support', title: 'Old edition on sale', schedule: span(2, 13) },
]

const dependencies: readonly GanttDependency[] = [
  {
    id: 'write-edit',
    type: 'start-to-start',
    lagDays: 2,
    predecessorId: 'write',
    successorId: 'edit',
  },
  {
    id: 'edit-layout',
    type: 'finish-to-finish',
    lagDays: 2,
    predecessorId: 'edit',
    successorId: 'layout',
  },
  {
    id: 'layout-print',
    type: 'finish-to-start',
    lagDays: 2,
    predecessorId: 'layout',
    successorId: 'print',
  },
  {
    id: 'print-support',
    type: 'start-to-finish',
    lagDays: 1,
    predecessorId: 'print',
    successorId: 'support',
  },
]
</script>

<template>
  <div class="ghost-themed-scope">
    <GhostGantt
      class="magazine-plan"
      aria-label="Magazine plan"
      :tasks="tasks"
      :dependencies="dependencies"
      :range="range"
    >
      <template #empty>No tasks are planned.</template>
    </GhostGantt>
  </div>
</template>

<style scoped>
/* Rows with room for two links, and days narrow enough to see every task. */
.magazine-plan {
  --ghost-gantt-day-width: 1.5rem;
  --ghost-gantt-row-height: 7.25rem;
}
</style>
