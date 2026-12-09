<script setup lang="ts">
/*
 * The opt-in Gantt recipe themes the headless chart from its documented
 * hooks: grid, bars, milestones, connectors, the today line and every state.
 * It needs a palette and `base.css` (or `default.css`) and a theme scope
 * around the chart: `.ghost-theme` on the app, or `.ghost-themed-scope` here.
 * `@ghostvue/themes` never loads it for you.
 */
import '@ghostvue/themes/recipes/gantt.css'
import {
  CalendarDate,
  GhostGantt,
  type GanttDependency,
  type GanttTask,
} from '@ghostvue/vue'

// Dates are CalendarDate values: June 1–3 occupies three days in every time
// zone. The range and today are explicit so SSR and hydration agree.
const range = {
  start: new CalendarDate(2027, 6, 1),
  finish: new CalendarDate(2027, 6, 30),
}
const today = new CalendarDate(2027, 6, 4)
const day = (value: number) => new CalendarDate(2027, 6, value)

const tasks: GanttTask[] = [
  {
    id: 'release',
    title: 'Release',
    // A parent's span is app data; the chart never derives it.
    schedule: { kind: 'span', start: day(1), finish: day(10) },
  },
  {
    id: 'design',
    parentId: 'release',
    title: 'Design',
    schedule: { kind: 'span', start: day(1), finish: day(3) },
  },
  {
    id: 'build',
    parentId: 'release',
    title: 'Build',
    schedule: { kind: 'span', start: day(4), finish: day(6) },
  },
  {
    id: 'review',
    parentId: 'release',
    title: 'Review',
    schedule: { kind: 'span', start: day(7), finish: day(7) },
  },
  {
    id: 'launch',
    parentId: 'release',
    title: 'Launch',
    schedule: { kind: 'milestone', date: day(9) },
  },
  { id: 'docs', title: 'Docs', schedule: { kind: 'unscheduled' } },
]

const link = (id: string, from: string, to: string): GanttDependency => ({
  id,
  type: 'finish-to-start',
  predecessorId: from,
  successorId: to,
})

// `qa` is not in this schedule: Launch's row says so, and no connector is
// drawn for it.
const dependencies: GanttDependency[] = [
  link('design-build', 'design', 'build'),
  link('build-review', 'build', 'review'),
  link('review-launch', 'review', 'launch'),
  link('qa-launch', 'qa', 'launch'),
]
</script>

<template>
  <div class="ghost-themed-scope">
    <GhostGantt
      aria-label="Release plan"
      :tasks="tasks"
      :dependencies="dependencies"
      :range="range"
      :today="today"
    >
      <template #empty>No tasks are planned.</template>
    </GhostGantt>
  </div>
</template>
