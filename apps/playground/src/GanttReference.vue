<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  CalendarDate,
  GhostGantt,
  type GanttDependency,
  type GanttEditRequest,
  type GanttTask,
  type GanttTaskError,
} from '@ghostvue/vue'

/*
 * Manual fixture for GhostGantt (docs/components/gantt-spec.md, "Documentation
 * plan"): hierarchy, gestures, RTL, and external updates while a row has
 * focus, the Edit dates dialog is open, or a bar is being dragged. Each update
 * button waits three seconds, so there is time to focus a row, open the
 * editor, or start a drag first. Requests are listed, never applied, so the
 * authoritative dates stay visible.
 */

const day = (value: number) => new CalendarDate(2027, 6, value)
const range = { start: day(1), finish: day(30) }

const initialTasks = (): GanttTask[] => [
  {
    id: 'release',
    title: 'Release',
    schedule: { kind: 'span', start: day(1), finish: day(10) },
  },
  {
    id: 'design',
    parentId: 'release',
    title: 'Design',
    schedule: { kind: 'span', start: day(1), finish: day(3) },
    editable: true,
  },
  {
    id: 'build',
    parentId: 'release',
    title: 'Build',
    schedule: { kind: 'span', start: day(4), finish: day(6) },
    editable: true,
  },
  {
    id: 'launch',
    parentId: 'release',
    title: 'Launch',
    schedule: { kind: 'milestone', date: day(9) },
    editable: true,
  },
  {
    id: 'docs',
    title: 'Docs',
    schedule: { kind: 'unscheduled' },
    editable: true,
  },
]

const dependencies: GanttDependency[] = [
  {
    id: 'design-build',
    type: 'finish-to-start',
    predecessorId: 'design',
    successorId: 'build',
  },
  {
    id: 'build-launch',
    type: 'finish-to-start',
    predecessorId: 'build',
    successorId: 'launch',
  },
  {
    id: 'qa-launch',
    type: 'finish-to-start',
    predecessorId: 'qa',
    successorId: 'launch',
  },
]

const tasks = shallowRef<readonly GanttTask[]>(initialTasks())
const expanded = shallowRef<readonly string[]>(['release'])
const selected = shallowRef<readonly string[]>([])
const taskErrors = shallowRef<readonly GanttTaskError[]>([])
const dir = shallowRef<'ltr' | 'rtl'>('ltr')
const requests = shallowRef<readonly string[]>([])

function later(update: () => void): void {
  window.setTimeout(update, 3000)
}

const updateTask = (id: string, change: Partial<GanttTask>) => {
  tasks.value = tasks.value.map((task) =>
    task.id === id ? { ...task, ...change } : task,
  )
}

const toggleDirection = () => {
  dir.value = dir.value === 'ltr' ? 'rtl' : 'ltr'
}
const moveBuild = () => {
  updateTask('build', {
    schedule: { kind: 'span', start: day(5), finish: day(7) },
  })
}
const makeBuildMilestone = () => {
  updateTask('build', { schedule: { kind: 'milestone', date: day(8) } })
}
const renameBuild = () => {
  updateTask('build', { title: 'Build and test' })
}
const moveBuildLast = () => {
  const build = tasks.value.find((task) => task.id === 'build')
  if (!build) return
  tasks.value = [...tasks.value.filter((task) => task.id !== 'build'), build]
}
const makeBuildReadOnly = () => {
  updateTask('build', { editable: false })
}
const collapseRelease = () => {
  expanded.value = []
}
const removeDesign = () => {
  tasks.value = tasks.value.filter((task) => task.id !== 'design')
}
const rejectBuild = () => {
  taskErrors.value = [
    {
      taskId: 'build',
      message: 'Build not moved: the release freeze starts June 7.',
    },
  ]
}
const reset = () => {
  tasks.value = initialTasks()
  expanded.value = ['release']
  taskErrors.value = []
  requests.value = []
}

function onEditRequest(request: GanttEditRequest): void {
  const proposed =
    request.proposed.kind === 'span'
      ? `${request.proposed.start.toString()} to ${request.proposed.finish.toString()}`
      : request.proposed.date.toString()
  requests.value = [
    ...requests.value,
    `${request.taskId}: ${request.intent}, ${proposed}`,
  ]
}
</script>

<template>
  <section
    aria-labelledby="gantt-reference-heading"
    data-testid="gantt-reference"
    class="gantt-reference"
  >
    <h2 id="gantt-reference-heading">GhostGantt</h2>
    <div class="gantt-reference__controls">
      <button type="button" @click="toggleDirection">
        Direction: {{ dir }}
      </button>
      <button type="button" @click="later(moveBuild)">
        Move Build to June 5–7 in 3 s
      </button>
      <button type="button" @click="later(makeBuildMilestone)">
        Make Build a June 8 marker in 3 s
      </button>
      <button type="button" @click="later(renameBuild)">
        Rename Build in 3 s
      </button>
      <button type="button" @click="later(moveBuildLast)">
        Move Build after Launch in 3 s
      </button>
      <button type="button" @click="later(makeBuildReadOnly)">
        Make Build read-only in 3 s
      </button>
      <button type="button" @click="later(collapseRelease)">
        Collapse Release in 3 s
      </button>
      <button type="button" @click="later(removeDesign)">
        Remove Design in 3 s
      </button>
      <button type="button" @click="later(rejectBuild)">
        Reject Build in 3 s
      </button>
      <button type="button" @click="reset">Reset</button>
    </div>
    <GhostGantt
      v-model:expanded="expanded"
      v-model:selected="selected"
      class="gantt-reference__chart"
      aria-labelledby="gantt-reference-heading"
      selection-mode="multiple"
      :dir="dir"
      :tasks="tasks"
      :dependencies="dependencies"
      :range="range"
      :today="day(4)"
      :task-errors="taskErrors"
      @edit-request="onEditRequest"
    >
      <template #empty>No tasks.</template>
    </GhostGantt>
    <h3>Requests</h3>
    <ol data-testid="gantt-reference-requests">
      <li v-for="(request, index) in requests" :key="index">{{ request }}</li>
    </ol>
  </section>
</template>

<style>
/* A minimal layout; the gantt examples carry the full copyable stylesheet. */
.gantt-reference__controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-end: 0.75rem;
}

.gantt-reference__chart {
  --ghost-gantt-day-width: 1.5rem;
  --ghost-gantt-row-height: 4rem;
}

.gantt-reference__chart [data-part='view'] {
  border: 1px solid GrayText;
  container-type: inline-size;
  isolation: isolate;
  max-block-size: 20rem;
  overflow: auto;
}

.gantt-reference__chart [data-part='body'] {
  display: flex;
  inline-size: max-content;
  min-inline-size: 100%;
}

.gantt-reference__chart [data-part='treegrid'] {
  background-color: Canvas;
  flex: none;
  inline-size: calc(var(--ghost-gantt-split) * 1cqi);
  inset-inline-start: 0;
  overflow: clip;
  position: sticky;
  z-index: 1;
}

.gantt-reference__chart [role='row'] {
  display: grid;
  grid-template-columns: 8rem 11rem 11rem;
  inline-size: max-content;
}

.gantt-reference__chart
  :is([data-part='header'], [data-part='row'], [data-part='lane']) {
  block-size: var(--ghost-gantt-row-height);
  border-block-end: 1px solid GrayText;
  box-sizing: border-box;
  position: relative;
}

.gantt-reference__chart [role='row'] > * {
  overflow: hidden;
  padding: 0.25rem;
  translate: var(--ghost-gantt-table-offset, 0);
}

.gantt-reference__chart [data-part='table-scrollbar'] {
  inset-block-end: 0;
  overflow: auto hidden;
  position: sticky;
}

.gantt-reference__chart [data-part='row']:focus-visible {
  outline: 2px solid Highlight;
  outline-offset: -2px;
}

.gantt-reference__chart [data-part='row'][data-selected] {
  background-color: Highlight;
  color: HighlightText;
}

.gantt-reference__chart [data-part='toggle']::before {
  content: '▸ ';
}

.gantt-reference__chart [data-part='toggle'][data-expanded]::before {
  content: '▾ ';
}

/* Over the edge of the table. */
.gantt-reference__chart [data-part='divider'] {
  background: linear-gradient(CanvasText, CanvasText) center / 2px 100%
    no-repeat;
  cursor: col-resize;
  flex: none;
  inline-size: 1.5rem;
  inset-inline-start: clamp(
    0px,
    var(--ghost-gantt-table-width, 0px) - 0.75rem,
    100cqi - 1.5rem
  );
  margin-inline: -0.75rem;
  position: sticky;
  z-index: 2;
}

.gantt-reference__chart[data-gantt-split='chart'] [data-part='divider'] {
  margin-inline: 0 -1.5rem;
}

.gantt-reference__chart[data-gantt-split='table'] [data-part='divider'] {
  margin-inline: -1.5rem 0;
}

/* The padding holds the handles of bars on the first and the last day. */
.gantt-reference__chart [data-part='timeline'] {
  flex: 1 0 auto;
  overflow: clip;
  padding-inline: 1.5rem;
}

.gantt-reference__chart [data-part='plot'] {
  inline-size: calc(
    var(--ghost-gantt-range-days) * var(--ghost-gantt-day-width)
  );
}

.gantt-reference__chart :is([data-part='bar'], [data-part='milestone']) {
  background-color: CanvasText;
  block-size: 0.75rem;
  inline-size: calc(var(--ghost-gantt-days, 1) * var(--ghost-gantt-day-width));
  inset-block-start: calc(50% - 0.375rem);
  inset-inline-start: calc(
    var(--ghost-gantt-offset) * var(--ghost-gantt-day-width)
  );
  position: absolute;
}

.gantt-reference__chart [data-part='milestone'] {
  inline-size: 0.75rem;
  rotate: 45deg;
}

/* 24 px resize targets straddling each end of an editable bar. */
.gantt-reference__chart
  :is([data-part='start-edge'], [data-part='finish-edge']) {
  block-size: 1.5rem;
  cursor: ew-resize;
  inline-size: 1.5rem;
  inset-block-start: calc(50% - 0.75rem);
  position: absolute;
}

.gantt-reference__chart [data-part='start-edge'] {
  inset-inline-start: -0.75rem;
}

.gantt-reference__chart [data-part='finish-edge'] {
  inset-inline-end: -0.75rem;
}

.gantt-reference__chart [data-state='previewing'] {
  outline: 2px dashed Highlight;
}

.gantt-reference__chart
  :is(
    [data-gantt-day],
    [data-gantt-month],
    [data-part='grid'],
    [data-part='links']
  ) {
  display: none;
}
</style>
