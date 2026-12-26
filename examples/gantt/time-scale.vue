<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'
import {
  CalendarDate,
  GhostGantt,
  type GanttDependency,
  type GanttEditRequest,
  type GanttTask,
  type GanttTimeScale,
} from '@ghostvue/vue'

/*
 * The page owns the scale and renders the control for it. The chart keeps the
 * focused task, or the date in the middle, in place when the scale changes.
 */

const scales: readonly { value: GanttTimeScale; label: string }[] = [
  { value: 'day', label: 'Days' },
  { value: 'week', label: 'Weeks' },
  { value: 'month', label: 'Months' },
  { value: 'quarter', label: 'Quarters' },
]
const timeScale = shallowRef<GanttTimeScale>('month')

const date = (month: number, day: number) => new CalendarDate(2027, month, day)
const range = { start: date(1, 1), finish: date(12, 31) }
const today = date(3, 15)

const tasks = shallowRef<readonly GanttTask[]>([
  {
    id: 'research',
    title: 'Research',
    schedule: { kind: 'span', start: date(1, 11), finish: date(2, 19) },
    editable: true,
  },
  {
    id: 'prototype',
    title: 'Prototype',
    schedule: { kind: 'span', start: date(2, 22), finish: date(4, 30) },
    editable: true,
  },
  {
    id: 'beta',
    title: 'Beta',
    schedule: { kind: 'span', start: date(5, 3), finish: date(8, 27) },
    editable: true,
  },
  {
    id: 'freeze',
    title: 'Code freeze',
    schedule: { kind: 'span', start: date(8, 30), finish: date(8, 31) },
    editable: true,
  },
  {
    id: 'launch',
    title: 'Launch',
    schedule: { kind: 'milestone', date: date(9, 14) },
    editable: true,
  },
])

const link = (from: string, to: string): GanttDependency => ({
  id: `${from}-${to}`,
  type: 'finish-to-start',
  predecessorId: from,
  successorId: to,
})
const dependencies = [
  link('research', 'prototype'),
  link('prototype', 'beta'),
  link('beta', 'freeze'),
  link('freeze', 'launch'),
]

function onEditRequest(request: GanttEditRequest): void {
  tasks.value = tasks.value.map((task) =>
    task.id === request.taskId ? { ...task, schedule: request.proposed } : task,
  )
}

// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

const isTimeScale = (value: unknown): value is GanttTimeScale =>
  scales.some((scale) => scale.value === value)

function setTimeScale(value: unknown): void {
  if (isTimeScale(value)) timeScale.value = value
}
</script>

<template>
  <div class="ghost-themed-scope">
    <div class="roadmap">
      <GhostSegmentedControl
        :model-value="timeScale"
        aria-label="Time scale"
        @update:model-value="setTimeScale"
      >
        <GhostSegmentedControlItem
          v-for="scale in scales"
          :key="scale.value"
          class="roadmap__scale"
          :value="scale.value"
          >{{ scale.label }}</GhostSegmentedControlItem
        >
      </GhostSegmentedControl>
      <GhostGantt
        class="roadmap__chart"
        aria-label="Roadmap 2027"
        :tasks="tasks"
        :dependencies="dependencies"
        :range="range"
        :today="today"
        :time-scale="timeScale"
        :portal-to="portalHost ?? 'body'"
        @edit-request="onEditRequest"
      >
        <template #empty>No tasks are planned.</template>
      </GhostGantt>
    </div>
    <div ref="portalHost" />
  </div>
</template>

<style scoped>
.roadmap {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}

.roadmap__chart {
  inline-size: 100%;
}

/* Room for the longest label on a phone. */
@media (max-width: 30rem) {
  .roadmap__scale {
    padding-inline: 0;
  }
}
</style>
