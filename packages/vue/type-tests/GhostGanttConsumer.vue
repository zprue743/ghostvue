<script setup lang="ts">
import { ref, shallowRef } from 'vue'

import {
  CalendarDate,
  GhostGantt,
  type GanttDependency,
  type GanttDependencyType,
  type GanttEditRequest,
  type GanttExposed,
  type GanttSchedule,
  type GanttScheduledDates,
  type GanttTask,
  type GanttTaskSlotProps,
} from '../src'

import { markUsed } from './mark-used'

const day = (value: number) => new CalendarDate(2027, 6, value)
const range = { start: day(1), finish: day(30) }
const tasks = shallowRef<GanttTask[]>([
  {
    id: 'build',
    title: 'Build',
    schedule: { kind: 'span', start: day(4), finish: day(6) },
    editable: true,
  },
])
const selected = ref<readonly string[]>([])
const chart = ref<GanttExposed | null>(null)

const link: GanttDependency = {
  id: 'design-build',
  type: 'finish-to-start',
  predecessorId: 'design',
  successorId: 'build',
}
const badLink: GanttDependency = {
  id: 'x',
  // @ts-expect-error Not one of the four dependency types.
  type: 'blocks',
  predecessorId: 'a',
  successorId: 'b',
}

/* A record over the type must name all four. */
const linkLabels: Record<GanttDependencyType, string> = {
  'finish-to-start': 'FS',
  'start-to-start': 'SS',
  'finish-to-finish': 'FF',
  'start-to-finish': 'SF',
}
const laggedLink: GanttDependency = { ...link, lagDays: -2 }

/* GanttSchedule narrows by kind. */
function describe(schedule: GanttSchedule): string {
  switch (schedule.kind) {
    case 'span':
      return schedule.finish.toString()
    case 'milestone':
      return schedule.date.toString()
    case 'unscheduled':
      return ''
  }
}

// @ts-expect-error A proposal is never unscheduled.
const notProposed: GanttScheduledDates = { kind: 'unscheduled' }

function onEditRequest(request: GanttEditRequest): void {
  const proposed: GanttScheduledDates = request.proposed
  markUsed(proposed, request.intent, request.taskId)
}

function onTask(props: GanttTaskSlotProps): string {
  return props.task.title
}

markUsed(
  link,
  badLink,
  laggedLink,
  linkLabels,
  describe,
  notProposed,
  onTask,
  () => chart.value?.focusTask('build'),
)
</script>

<template>
  <GhostGantt
    ref="chart"
    v-model:selected="selected"
    aria-label="Release plan"
    :tasks="tasks"
    :range="range"
    :dependencies="[link]"
    @edit-request="onEditRequest"
  >
    <template #task="{ task, level }">{{ task.title }} {{ level }}</template>
    <template #empty>No tasks.</template>
  </GhostGantt>

  <!-- @vue-expect-error range is required: the chart never derives it. -->
  <GhostGantt aria-label="Release plan" :tasks="tasks" />

  <!-- @vue-expect-error tasks is required. -->
  <GhostGantt aria-label="Release plan" :range="range" />
</template>
