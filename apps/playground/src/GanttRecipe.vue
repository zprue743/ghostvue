<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import { applyGanttChanges } from '@ghostvue/core/gantt'
import {
  CalendarDate,
  GhostGantt,
  type GanttChangeRequest,
  type GanttColumn,
  type GanttDependency,
  type GanttDependencyDraft,
  type GanttEditRequest,
  type GanttOutcome,
  type GanttTask,
  type GanttTaskError,
  type GanttTimeScale,
} from '@ghostvue/vue'

/*
 * Browser fixture for the opt-in Gantt recipe (tests/e2e/gantt-recipe.spec.ts):
 * the release plan of docs/components/gantt-spec.md#gantt-fixture with every
 * state the recipe must make visible in view at once. Build is selected,
 * Review carries a rejection, Launch is a milestone with a dangling `qa`
 * dependency, and Discovery starts before the range, so its bar is clipped.
 * The test drags Design to show a previewing bar.
 *
 * No consumer CSS styles the chart: every visual comes from the recipe. The
 * `release-plan-chart` class only gives the cascade test a single-class
 * consumer selector to aim at.
 *
 * `?columns=none`, `one` or `three` changes the columns after Dates: no column,
 * one of the application's, or two of them around Dependencies.
 *
 * `?links` turns on link handles, and `?scale=` sets the time scale. Requests
 * and drawn links are listed below the chart and never applied, and
 * `window.ganttFixture` changes the tasks in the middle of a gesture.
 *
 * `?request` sends every change to `requestChange` and lists it as JSON. The chart
 * waits until `window.ganttFixture.answer()` is called, which also applies it.
 *
 * `?split=` sets where the divider is at first, and nothing (`?split`) leaves it to
 * the recipe. The list then also has each new position and the end of each change.
 *
 * `?nested` puts the page in a theme scope of its own, dark calm inside the
 * light body, and opens the editor in that scope through `portalTo`.
 */

const query = new URLSearchParams(window.location.search)
const nested = query.has('nested')
const nestedHost = nested
  ? ({
      class: 'ghost-theme',
      'data-ghost-theme': 'calm',
      'data-ghost-mode': 'dark',
    } as const)
  : {}
const portalHost = useTemplateRef<HTMLElement>('portalHost')

const day = (value: number) => new CalendarDate(2027, 6, value)
const range = shallowRef({ start: day(1), finish: day(30) })
const today = day(4)

const tasks = shallowRef<readonly GanttTask[]>([
  {
    id: 'discovery',
    title: 'Discovery',
    schedule: {
      kind: 'span',
      start: new CalendarDate(2027, 5, 27),
      finish: day(2),
    },
    editable: true,
  },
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
    id: 'review',
    parentId: 'release',
    title: 'Review',
    schedule: { kind: 'span', start: day(7), finish: day(7) },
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
])

const link = (id: string, from: string, to: string): GanttDependency => ({
  id,
  type: 'finish-to-start',
  predecessorId: from,
  successorId: to,
})

const dependencies = shallowRef<readonly GanttDependency[]>([
  link('design-build', 'design', 'build'),
  link('build-review', 'build', 'review'),
  link('review-launch', 'review', 'launch'),
  link('qa-launch', 'qa', 'launch'),
])

const taskErrors: readonly GanttTaskError[] = [
  { taskId: 'review', message: 'Overlaps the launch freeze.' },
]

const owner: GanttColumn = {
  id: 'owner',
  header: 'Owner',
  // Longer than the cell, to show that it is cut off.
  text: (task) =>
    task.editable ? 'The design systems team' : 'Release managers',
}
const kind: GanttColumn = {
  id: 'kind',
  header: 'Kind',
  text: (task) => (task.schedule.kind === 'span' ? 'Work' : ''),
}
const columnSets = {
  default: ['dependencies'],
  none: [],
  one: [owner],
  three: [owner, 'dependencies', kind],
} as const satisfies Record<string, readonly ('dependencies' | GanttColumn)[]>
const isColumnSet = (name: string): name is keyof typeof columnSets =>
  Object.hasOwn(columnSets, name)
const columnSet = query.get('columns') ?? 'default'
const columns = columnSets[isColumnSet(columnSet) ? columnSet : 'default']

const scales = ['day', 'week', 'month', 'quarter'] as const
const timeScale = shallowRef<GanttTimeScale>(
  scales.find((scale) => scale === query.get('scale')) ?? 'day',
)

const log = shallowRef<readonly string[]>([])
/* Deprecated, and it works through all of 1.x, so the tests still draw links with it.
   `v-bind` keeps the lint rule for deprecated props from reporting it. */
const startDependency = query.has('links')
  ? (link: GanttDependencyDraft) => {
      log.value = [
        ...log.value,
        `link ${link.predecessorId} ${link.type} ${link.successorId}`,
      ]
    }
  : undefined
function onEditRequest({ taskId, intent }: GanttEditRequest): void {
  log.value = [...log.value, `edit ${taskId} ${intent}`]
}

let answerLast: ((outcome: GanttOutcome) => void) | undefined
const requestChange = query.has('request')
  ? (request: GanttChangeRequest) => {
      const text = JSON.stringify(request, (_key, value: unknown) =>
        value instanceof CalendarDate ? value.toString() : value,
      )
      log.value = [...log.value, text]
      return new Promise<GanttOutcome>((resolve) => {
        answerLast = (outcome) => {
          if (outcome.status === 'accepted') {
            const next = applyGanttChanges(
              { tasks: tasks.value, dependencies: dependencies.value },
              request.changes,
            )
            tasks.value = next.tasks
            dependencies.value = next.dependencies ?? []
          }
          resolve(outcome)
        }
      })
    }
  : undefined

const splitQuery = query.get('split')
const split = shallowRef(splitQuery ? Number(splitQuery) : undefined)
function onSplit(name: string, value: number): void {
  if (splitQuery !== null)
    log.value = [...log.value, `${name} ${String(value)}`]
}
const fixture = {
  answer: (outcome: GanttOutcome) => {
    answerLast?.(outcome)
  },
  setSplit: (next?: number) => {
    split.value = next
  },
  remove: (id: string) => {
    tasks.value = tasks.value.filter((task) => task.id !== id)
  },
  rename: (id: string, title: string) => {
    tasks.value = tasks.value.map((task) =>
      task.id === id ? { ...task, title } : task,
    )
  },
  unschedule: (id: string) => {
    tasks.value = tasks.value.map((task) =>
      task.id === id ? { ...task, schedule: { kind: 'unscheduled' } } : task,
    )
  },
  /** A one-day bar at the end of the range. */
  moveToLastDay: (id: string) => {
    const schedule = { kind: 'span', start: day(30), finish: day(30) } as const
    tasks.value = tasks.value.map((task) =>
      task.id === id ? { ...task, schedule } : task,
    )
  },
  /** The same tasks and range again, as an application's own update would. */
  refresh: () => {
    tasks.value = tasks.value.map((task) => ({ ...task }))
    range.value = { ...range.value }
  },
  extendRange: () => {
    range.value = { start: day(1), finish: new CalendarDate(2027, 7, 15) }
  },
  setScale: (scale: GanttTimeScale) => {
    timeScale.value = scale
  },
}

Object.assign(window, { ganttFixture: fixture })

const selected = shallowRef<readonly string[]>(['build'])
</script>

<template>
  <div class="gantt-recipe-page" v-bind="nestedHost">
    <h1 id="gantt-heading">Release plan</h1>
    <GhostGantt
      v-model:selected="selected"
      v-model:split="split"
      class="release-plan-chart"
      aria-labelledby="gantt-heading"
      locale="en-US"
      :tasks="tasks"
      :dependencies="dependencies"
      :columns="columns"
      :time-scale="timeScale"
      v-bind="{ startDependency }"
      :request-change="requestChange"
      :link-handles="startDependency && requestChange ? true : undefined"
      :range="range"
      :today="today"
      :task-errors="taskErrors"
      :portal-to="portalHost ?? 'body'"
      @edit-request="onEditRequest"
      @update:split="onSplit('move', $event)"
      @split-end="onSplit('end', $event)"
    >
      <template #bar="{ task, level }">
        <template v-if="level > 1">{{ task.title }}</template>
      </template>
    </GhostGantt>
    <ol
      v-if="startDependency || requestChange || splitQuery !== null"
      data-testid="gantt-log"
    >
      <li v-for="(entry, index) in log" :key="index">{{ entry }}</li>
    </ol>
    <div v-if="nested" ref="portalHost" />
  </div>
</template>

<style scoped>
/* Page chrome only; nothing here reaches the chart. */
.gantt-recipe-page {
  padding: 1rem;
}

h1 {
  font-size: 1.25rem;
  margin: 0 0 0.75rem;
}
</style>
