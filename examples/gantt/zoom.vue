<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { shallowRef, useTemplateRef } from 'vue'

import { GhostButton } from '@ghostvue/themes'
import {
  CalendarDate,
  GhostGantt,
  type GanttDependency,
  type GanttExposed,
  type GanttSchedule,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * Two years in one chart. The chart zooms with the wheel, two fingers and keys by
 * itself. The buttons are for everyone else, and call the same functions.
 */

const date = (year: number, month: number, day: number) =>
  new CalendarDate(year, month, day)
const range = { start: date(2027, 1, 1), finish: date(2028, 12, 31) }
const today = date(2027, 9, 15)

/* Width of a day in pixels. It starts with an overview. */
const MIN_ZOOM = 0.2
const MAX_ZOOM = 120
const zoom = shallowRef(0.7)

/* The chart writes dates without a year, which two years in one table need. */
const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC',
})
const format = (value: CalendarDate) => dateFormat.format(value.toDate('UTC'))
const messages = {
  dates(schedule: GanttSchedule) {
    if (schedule.kind === 'unscheduled') return 'No dates'
    if (schedule.kind === 'milestone') return format(schedule.date)
    const { start, finish } = schedule
    return start.compare(finish) === 0
      ? format(start)
      : `${format(start)} to ${format(finish)}`
  },
}

const chart = useTemplateRef<GanttExposed>('chart')

const span = (
  id: string,
  parentId: string,
  title: string,
  start: CalendarDate,
  finish: CalendarDate,
): GanttTask => ({
  id,
  parentId,
  title,
  schedule: { kind: 'span', start, finish },
})

const tasks: readonly GanttTask[] = [
  {
    id: 'building',
    title: 'Building',
    schedule: {
      kind: 'span',
      start: date(2027, 1, 11),
      finish: date(2027, 12, 17),
    },
  },
  span('permit', 'building', 'Permit', date(2027, 1, 11), date(2027, 3, 26)),
  span(
    'foundation',
    'building',
    'Foundation',
    date(2027, 4, 5),
    date(2027, 6, 18),
  ),
  span('walls', 'building', 'Walls', date(2027, 6, 21), date(2027, 10, 15)),
  span('roof', 'building', 'Roof', date(2027, 10, 18), date(2027, 12, 17)),
  {
    id: 'interior',
    title: 'Interior',
    schedule: {
      kind: 'span',
      start: date(2028, 1, 10),
      finish: date(2028, 6, 14),
    },
  },
  span('wiring', 'interior', 'Wiring', date(2028, 1, 10), date(2028, 3, 31)),
  span('painting', 'interior', 'Painting', date(2028, 4, 3), date(2028, 5, 12)),
  span(
    'furniture',
    'interior',
    'Furniture',
    date(2028, 5, 15),
    date(2028, 6, 9),
  ),
  span(
    'inspection',
    'interior',
    'Inspection',
    date(2028, 6, 14),
    date(2028, 6, 14),
  ),
  {
    id: 'opening',
    title: 'Opening',
    schedule: { kind: 'milestone', date: date(2028, 6, 30) },
  },
]

const link = (from: string, to: string): GanttDependency => ({
  id: `${from}-${to}`,
  type: 'finish-to-start',
  predecessorId: from,
  successorId: to,
})
const dependencies = [
  link('permit', 'foundation'),
  link('foundation', 'walls'),
  link('walls', 'roof'),
  link('roof', 'wiring'),
  link('wiring', 'painting'),
  link('painting', 'furniture'),
  link('furniture', 'inspection'),
  link('inspection', 'opening'),
]
</script>

<template>
  <div class="ghost-themed-scope">
    <div class="zoom">
      <div class="zoom__toolbar">
        <!-- aria-disabled, because a disabled button would lose the focus. -->
        <GhostButton
          variant="outline"
          tone="neutral"
          size="sm"
          aria-keyshortcuts="Alt+-"
          :aria-disabled="zoom <= MIN_ZOOM ? 'true' : undefined"
          @click="chart?.zoomOut()"
          >Zoom out</GhostButton
        >
        <GhostButton
          variant="outline"
          tone="neutral"
          size="sm"
          aria-keyshortcuts="Alt++"
          :aria-disabled="zoom >= MAX_ZOOM ? 'true' : undefined"
          @click="chart?.zoomIn()"
          >Zoom in</GhostButton
        >
        <GhostButton
          variant="outline"
          tone="neutral"
          size="sm"
          aria-keyshortcuts="Alt+0"
          @click="chart?.zoomToFit()"
          >All tasks</GhostButton
        >
        <GhostButton
          variant="outline"
          tone="neutral"
          size="sm"
          @click="chart?.scrollToDate(today)"
          >Today</GhostButton
        >
      </div>
      <GhostGantt
        ref="chart"
        v-model:zoom="zoom"
        aria-label="New office, 2027 to 2028"
        :tasks="tasks"
        :dependencies="dependencies"
        :range="range"
        :today="today"
        :messages="messages"
        :default-split="42"
        :min-zoom="MIN_ZOOM"
        :max-zoom="MAX_ZOOM"
      />
    </div>
  </div>
</template>

<style scoped>
.zoom {
  display: grid;
  /* One shrinkable track, so the chart scrolls inside itself. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-md);
}

.zoom__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}
</style>
