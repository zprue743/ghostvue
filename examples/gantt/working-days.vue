<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { isWeekend } from '@internationalized/date'
import { shallowRef, useTemplateRef } from 'vue'

import {
  CalendarDate,
  GhostGantt,
  type GanttEditRequest,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * The page knows which days are worked, how far each task is and what the
 * approved plan was. The chart shows all three and changes none of them.
 */

const june = (day: number) => new CalendarDate(2027, 6, day)
const span = (start: number, finish: number) => ({
  kind: 'span' as const,
  start: june(start),
  finish: june(finish),
})
const range = { start: june(1), finish: june(18) }
const today = june(9)

/* Defined once: a new function on each render would be asked again each time. */
const holidays = new Set(['2027-06-07'])
const workedSaturdays = new Set(['2027-06-12'])
function isNonWorkingDay(date: CalendarDate): boolean {
  const key = date.toString()
  if (workedSaturdays.has(key)) return false
  return holidays.has(key) || isWeekend(date, 'en-US')
}

const tasks = shallowRef<readonly GanttTask[]>([
  {
    id: 'design',
    title: 'Design',
    schedule: span(1, 4),
    progress: 100,
    baseline: span(1, 3),
    editable: true,
  },
  {
    id: 'build',
    title: 'Build',
    schedule: span(4, 11),
    progress: 40,
    baseline: span(4, 9),
    editable: true,
  },
  {
    id: 'review',
    title: 'Review',
    schedule: span(12, 15),
    progress: 0,
    baseline: span(10, 11),
    editable: true,
  },
  {
    id: 'launch',
    title: 'Launch',
    schedule: { kind: 'milestone', date: june(17) },
    baseline: { kind: 'milestone', date: june(14) },
    editable: true,
  },
])

// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

function onEditRequest(request: GanttEditRequest): void {
  tasks.value = tasks.value.map((task) =>
    task.id === request.taskId ? { ...task, schedule: request.proposed } : task,
  )
}
</script>

<template>
  <div class="ghost-themed-scope">
    <GhostGantt
      aria-label="Release plan against the approved dates"
      :tasks="tasks"
      :range="range"
      :today="today"
      :is-non-working-day="isNonWorkingDay"
      :portal-to="portalHost ?? 'body'"
      @edit-request="onEditRequest"
    >
      <template #bar="{ task }">
        <template v-if="task.progress">{{ task.progress }}%</template>
      </template>
      <template #empty>No tasks are planned.</template>
    </GhostGantt>
    <div ref="portalHost" />
  </div>
</template>
