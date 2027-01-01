<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  CalendarDate,
  GhostGantt,
  useGhostGanttRowWindow,
  type GanttDependency,
  type GanttExposed,
  type GanttTask,
  type GanttTimeScale,
} from '@ghostvue/vue'

/*
 * Test-only page for the zoom of GhostGantt (tests/e2e/gantt-zoom.spec.ts): ten
 * years with weekends, baselines, links and today. The query picks the variant:
 *
 * - `dir=rtl`, `scale=`, and `zoom=` for `defaultZoom`.
 * - `model=` keeps the zoom outside, from that number on. Without a number the
 *   chart starts at the width from CSS.
 * - `off` turns `zoomable` off.
 * - `width=` sets `--ghost-gantt-day-width`.
 * - `count`: number of tasks, 24 when absent. `whole` mounts every row.
 */
const query = new URLSearchParams(window.location.search)
const number = (name: string) =>
  query.get(name) ? Number(query.get(name)) : undefined

const first = new CalendarDate(2025, 1, 1)
const range = shallowRef({
  start: first,
  finish: new CalendarDate(2034, 12, 31),
})
const today = new CalendarDate(2029, 12, 20)

/** Spread over the years, each with days it was planned on before. */
const count = number('count') ?? 24
const tasks = shallowRef<readonly GanttTask[]>(
  Array.from({ length: count }, (_, at) => {
    const start = first.add({ days: Math.round((at * 3560) / count) + 20 })
    const baseline = {
      start: start.subtract({ days: 9 }),
      finish: start.add({ days: 12 }),
    }
    return {
      id: `task-${String(at)}`,
      title: `Task ${String(at)}`,
      schedule:
        at % 8 === 7
          ? { kind: 'milestone', date: start }
          : { kind: 'span', start, finish: start.add({ days: (at % 5) * 9 }) },
      baseline:
        at % 8 === 7
          ? { kind: 'milestone', date: baseline.start }
          : { kind: 'span', ...baseline },
      editable: true,
    }
  }),
)
const dependencies: readonly GanttDependency[] = tasks.value
  .slice(1)
  .map(({ id }, at) => ({
    id: `link-${String(at)}`,
    type: 'finish-to-start',
    predecessorId: `task-${String(at)}`,
    successorId: id,
  }))

const scale = shallowRef((query.get('scale') ?? 'day') as GanttTimeScale)
const model = shallowRef(number('model'))
/** Every `update:zoom`, and the frame it came in. */
const changes: { zoom: number; frame: number }[] = []
let frame = 0
const countFrames = () => {
  frame += 1
  requestAnimationFrame(countFrames)
}
requestAnimationFrame(countFrames)
function onZoom(zoom: number): void {
  changes.push({ zoom, frame })
  if (query.has('model')) model.value = zoom
}

const rowWindow = query.has('whole') ? undefined : useGhostGanttRowWindow()
const chart = useTemplateRef<GanttExposed>('chart')
const isShown = shallowRef(true)

window.ganttZoom = { chart, scale, model, range, tasks, changes, isShown }
</script>

<script lang="ts">
export interface GanttZoomPage {
  chart: Readonly<{ value: GanttExposed | null }>
  scale: { value: GanttTimeScale }
  model: { value: number | undefined }
  range: { value: { start: CalendarDate; finish: CalendarDate } }
  tasks: { value: readonly GanttTask[] }
  changes: { zoom: number; frame: number }[]
  isShown: { value: boolean }
}
declare global {
  interface Window {
    ganttZoom: GanttZoomPage
  }
}
</script>

<template>
  <div>
    <GhostGantt
      v-if="isShown"
      ref="chart"
      aria-label="Ten years"
      class="zoom-chart"
      :dir="query.get('dir') === 'rtl' ? 'rtl' : undefined"
      :style="{
        '--ghost-gantt-day-width': query.get('width') ?? undefined,
      }"
      :tasks="tasks"
      :dependencies="dependencies"
      :range="range"
      :today="today"
      :columns="[]"
      :is-non-working-day="(date) => date.toDate('UTC').getUTCDay() % 6 === 0"
      :time-scale="scale"
      :zoom="model"
      :default-zoom="number('zoom')"
      :zoomable="!query.has('off')"
      :row-window="rowWindow"
      :default-split="35"
      @update:zoom="onZoom"
    />
  </div>
</template>

<style>
body {
  margin: 0;
}

.zoom-chart {
  inline-size: 1000px;
  margin: 20px;
  max-block-size: 500px;
}
</style>
