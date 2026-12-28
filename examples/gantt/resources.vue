<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { computed, shallowRef, useTemplateRef } from 'vue'

import { rollUpGanttParents } from '@ghostvue/core/gantt'
import {
  GhostButton,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'
import {
  CalendarDate,
  GhostGantt,
  type GanttEditRequest,
  type GanttExposed,
  type GanttSpan,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * One parent row for each person, with their tasks below it. The page adds up
 * how much of each day is planned, and adds a row for each period above 100%.
 * What counts as too much is this page's rule: the chart only draws the rows.
 */

interface Assignment {
  readonly id: string
  readonly title: string
  readonly person: string
  /** Percent of each day. */
  readonly share: number
  readonly schedule: GanttSpan
}

const june = (day: number) => new CalendarDate(2027, 6, day)
const span = (start: number, finish: number): GanttSpan => ({
  kind: 'span',
  start: june(start),
  finish: june(finish),
})
const range = { start: june(1), finish: june(18) }

const people = [
  { id: 'ana', name: 'Ana' },
  { id: 'sam', name: 'Sam' },
] as const
const nameOf = (id: string) =>
  people.find((person) => person.id === id)?.name ?? id

const assignments = shallowRef<readonly Assignment[]>([
  {
    id: 'layout',
    title: 'Layout',
    person: 'ana',
    share: 100,
    schedule: span(1, 7),
  },
  {
    id: 'icons',
    title: 'Icons',
    person: 'ana',
    share: 50,
    schedule: span(5, 10),
  },
  { id: 'copy', title: 'Copy', person: 'sam', share: 50, schedule: span(2, 8) },
])

interface Overload {
  readonly person: string
  readonly percent: number
  readonly schedule: GanttSpan
}

/** Periods in which a person has more than 100%, each with one percentage. */
function findOverloads(person: string): readonly Overload[] {
  const own = assignments.value.filter((entry) => entry.person === person)
  const periods: Overload[] = []
  for (
    let day = range.start;
    day.compare(range.finish) <= 0;
    day = day.add({ days: 1 })
  ) {
    const percent = own
      .filter(
        ({ schedule }) =>
          schedule.start.compare(day) <= 0 && schedule.finish.compare(day) >= 0,
      )
      .reduce((sum, entry) => sum + entry.share, 0)
    if (percent <= 100) continue
    const last = periods.at(-1)
    const continues =
      last?.percent === percent &&
      last.schedule.finish.add({ days: 1 }).compare(day) === 0
    if (continues) periods.pop()
    periods.push({
      person,
      percent,
      schedule: {
        kind: 'span',
        start: continues ? last.schedule.start : day,
        finish: day,
      },
    })
  }
  return periods
}

const overloads = computed(() =>
  people.flatMap((person) => findOverloads(person.id)),
)

const tasks = computed<readonly GanttTask[]>(() => {
  const rows = people.flatMap((person): GanttTask[] => [
    { id: person.id, title: person.name, schedule: { kind: 'unscheduled' } },
    ...assignments.value
      .filter((entry) => entry.person === person.id)
      .map(({ id, title, share, schedule }) => ({
        id,
        title: `${title}, ${String(share)}%`,
        schedule,
        parentId: person.id,
        editable: true,
      })),
    ...findOverloads(person.id).map(({ percent, schedule }) => ({
      // The start keeps the row's identity while its end moves.
      id: `${person.id}-overload-${schedule.start.toString()}`,
      title: `Overloaded, ${String(percent)}%`,
      schedule,
      parentId: person.id,
      meta: { overload: true },
    })),
  ])
  const spans = new Map(
    rollUpGanttParents(rows).map((change) => [change.taskId, change.schedule]),
  )
  return rows.map((task) => ({
    ...task,
    schedule: spans.get(task.id) ?? task.schedule,
  }))
})

const chart = useTemplateRef<GanttExposed>('chart')
// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

function update(id: string, change: Partial<Assignment>): void {
  assignments.value = assignments.value.map((entry) =>
    entry.id === id ? { ...entry, ...change } : entry,
  )
}

const summary = computed(() =>
  overloads.value.length === 0
    ? 'Nobody is overloaded.'
    : `Overloaded: ${overloads.value
        .map(
          ({ person, schedule }) =>
            `${nameOf(person)}, June ${String(schedule.start.day)} to ${String(schedule.finish.day)}`,
        )
        .join('; ')}.`,
)

function onEditRequest({ taskId, proposed }: GanttEditRequest): void {
  if (proposed.kind !== 'span') return
  update(taskId, { schedule: proposed })
  chart.value?.announce(summary.value)
}

const task = shallowRef('icons')
const person = shallowRef('sam')
const titleOf = (id: string) =>
  assignments.value.find((entry) => entry.id === id)?.title ?? id

function assign(): void {
  update(task.value, { person: person.value })
  chart.value?.announce(
    `${titleOf(task.value)} is now with ${nameOf(person.value)}. ${summary.value}`,
  )
}
</script>

<template>
  <div class="ghost-themed-scope">
    <div class="resources">
      <form class="resources__form" @submit.prevent="assign">
        <GhostSelect v-model="task">
          <GhostSelectTrigger aria-label="Task">
            <GhostSelectValue>{{ titleOf(task) }}</GhostSelectValue>
          </GhostSelectTrigger>
          <GhostSelectContent :portal-to="portalHost ?? 'body'">
            <GhostSelectOption
              v-for="entry in assignments"
              :key="entry.id"
              :value="entry.id"
              >{{ entry.title }}</GhostSelectOption
            >
          </GhostSelectContent>
        </GhostSelect>
        <GhostSelect v-model="person">
          <GhostSelectTrigger aria-label="Person">
            <GhostSelectValue>{{ nameOf(person) }}</GhostSelectValue>
          </GhostSelectTrigger>
          <GhostSelectContent :portal-to="portalHost ?? 'body'">
            <GhostSelectOption
              v-for="entry in people"
              :key="entry.id"
              :value="entry.id"
              >{{ entry.name }}</GhostSelectOption
            >
          </GhostSelectContent>
        </GhostSelect>
        <GhostButton type="submit">Assign</GhostButton>
      </form>
      <GhostGantt
        ref="chart"
        aria-label="Work by person"
        :tasks="tasks"
        :range="range"
        :task-attrs="
          (row) => ({ 'data-overload': row.meta?.['overload'] === true })
        "
        :portal-to="portalHost ?? 'body'"
        @edit-request="onEditRequest"
      />
      <p class="resources__status">{{ summary }}</p>
    </div>
    <div ref="portalHost" />
  </div>
</template>

<style scoped>
.resources {
  display: grid;
  /* One shrinkable track, so the chart scrolls inside itself. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-md);
  min-inline-size: 0;
}

.resources__form {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.resources__form > * {
  inline-size: auto;
}

.resources__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.resources :deep([data-overload] [data-part='title']) {
  color: var(--ghost-text-danger);
  font-weight: var(--ghost-type-weight-medium);
}

.resources :deep([data-overload] [data-part='bar']) {
  background-color: var(--ghost-action-danger-bg);
  color: var(--ghost-action-danger-fg);
}
</style>
