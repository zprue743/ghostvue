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
 * plan"): hierarchy, RTL, and external updates while a row or the Edit dates
 * dialog has focus. Each update button waits three seconds, so there is time
 * to focus a row or open the editor first. Requests are listed, never applied,
 * so the authoritative dates stay visible.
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
      <button type="button" @click="dir = dir === 'ltr' ? 'rtl' : 'ltr'">
        Direction: {{ dir }}
      </button>
      <button
        type="button"
        @click="
          later(() =>
            updateTask('build', {
              schedule: { kind: 'span', start: day(5), finish: day(7) },
            }),
          )
        "
      >
        Move Build to June 5–7 in 3 s
      </button>
      <button
        type="button"
        @click="
          later(() =>
            updateTask('build', {
              schedule: { kind: 'milestone', date: day(8) },
            }),
          )
        "
      >
        Make Build a milestone in 3 s
      </button>
      <button
        type="button"
        @click="later(() => updateTask('build', { editable: false }))"
      >
        Make Build read-only in 3 s
      </button>
      <button type="button" @click="later(() => (expanded = []))">
        Collapse Release in 3 s
      </button>
      <button
        type="button"
        @click="
          later(() => (tasks = tasks.filter((task) => task.id !== 'design')))
        "
      >
        Remove Design in 3 s
      </button>
      <button
        type="button"
        @click="
          later(
            () =>
              (taskErrors = [
                {
                  taskId: 'build',
                  message: 'Build not moved: the release freeze starts June 7.',
                },
              ]),
          )
        "
      >
        Reject Build in 3 s
      </button>
      <button
        type="button"
        @click="
          tasks = initialTasks()
          expanded = ['release']
          taskErrors = []
          requests = []
        "
      >
        Reset
      </button>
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
}

.gantt-reference__chart [data-part='treegrid'] {
  border: 1px solid GrayText;
  max-block-size: 20rem;
  overflow: auto;
  position: relative;
}

.gantt-reference__chart [role='row'] {
  display: grid;
  grid-template-columns:
    8rem 11rem 14rem
    calc(var(--ghost-gantt-range-days) * var(--ghost-gantt-day-width));
  inline-size: max-content;
  min-block-size: 2.5rem;
}

.gantt-reference__chart [role='row'] > * {
  border-block-end: 1px solid GrayText;
  padding: 0.25rem;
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

.gantt-reference__chart [data-part='timeline'] {
  position: relative;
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

.gantt-reference__chart [data-gantt-day],
.gantt-reference__chart [data-gantt-month],
.gantt-reference__chart [data-gantt-layer] {
  display: none;
}
</style>
