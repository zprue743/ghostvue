<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { isWeekend } from '@internationalized/date'
import { computed, shallowRef, useTemplateRef } from 'vue'

import {
  findGanttSlack,
  pushGanttSuccessors,
  type GanttScheduleChange,
} from '@ghostvue/core/gantt'
import {
  CalendarDate,
  GhostGantt,
  type GanttDependency,
  type GanttEditRequest,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * The page works out how far each task can slip before the last date moves. The
 * chart calculates nothing: it gets a word in the row and an attribute for CSS.
 */

const june = (day: number) => new CalendarDate(2027, 6, day)
const span = (start: number, finish: number) => ({
  kind: 'span' as const,
  start: june(start),
  finish: june(finish),
})
const range = { start: june(1), finish: june(22) }
const isNonWorkingDay = (date: CalendarDate) => isWeekend(date, 'en-US')

const tasks = shallowRef<readonly GanttTask[]>([
  { id: 'design', title: 'Design', schedule: span(1, 3), editable: true },
  { id: 'build', title: 'Build', schedule: span(4, 9), editable: true },
  { id: 'docs', title: 'Docs', schedule: span(4, 7), editable: true },
  { id: 'review', title: 'Review', schedule: span(10, 10), editable: true },
  {
    id: 'launch',
    title: 'Launch',
    schedule: { kind: 'milestone', date: june(11) },
    editable: true,
  },
])

const link = (predecessorId: string, successorId: string): GanttDependency => ({
  id: `${predecessorId}-${successorId}`,
  type: 'finish-to-start',
  predecessorId,
  successorId,
})
const dependencies = [
  link('design', 'build'),
  link('design', 'docs'),
  link('build', 'review'),
  link('review', 'launch'),
  link('docs', 'launch'),
]

const plan = computed(() =>
  findGanttSlack(tasks.value, dependencies, { isNonWorkingDay }),
)
const isCritical = (id: string) => (plan.value.slack.get(id) ?? 1) <= 0

/* The text says it too, because an outline is not read aloud. */
function slackText(id: string): string {
  const days = plan.value.slack.get(id)
  if (days === undefined) return ''
  if (days <= 0) return 'Critical'
  return `${String(days)} ${days === 1 ? 'day' : 'days'} of slack`
}

// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

function save(changes: readonly GanttScheduleChange[]): void {
  const byId = new Map(changes.map((change) => [change.taskId, change]))
  tasks.value = tasks.value.map((task) => {
    const change = byId.get(task.id)
    return change ? { ...task, schedule: change.schedule } : task
  })
}

/* This page saves at once, and moves what follows out of the way. */
function onEditRequest({ taskId, proposed }: GanttEditRequest): void {
  save([{ taskId, schedule: proposed }])
  save(
    pushGanttSuccessors(tasks.value, dependencies, {
      isNonWorkingDay,
      from: [taskId],
    }).changes,
  )
}
</script>

<template>
  <div class="ghost-themed-scope">
    <GhostGantt
      class="critical-path"
      aria-label="Release plan with its critical path"
      :tasks="tasks"
      :dependencies="dependencies"
      :range="range"
      :is-non-working-day="isNonWorkingDay"
      :task-attrs="(task) => ({ 'data-critical': isCritical(task.id) })"
      :portal-to="portalHost ?? 'body'"
      @edit-request="onEditRequest"
    >
      <template #task="{ task }">
        <span class="critical-path__title">
          <span>{{ task.title }}</span>{{ ' ' }}
          <span class="critical-path__slack">{{ slackText(task.id) }}</span>
        </span>
      </template>
    </GhostGantt>
    <div ref="portalHost" />
  </div>
</template>

<style scoped>
.critical-path__title {
  display: grid;
}

.critical-path__slack {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-weight: var(--ghost-type-weight-regular);
}

.critical-path :deep([data-critical]) .critical-path__slack {
  color: var(--ghost-text-danger);
  font-weight: var(--ghost-type-weight-medium);
}

.critical-path :deep([data-critical] [data-part='bar']),
.critical-path :deep([data-critical] [data-part='milestone'])::before {
  background-color: var(--ghost-action-danger-bg);
}

.critical-path :deep([data-critical] [data-part='bar']) {
  color: var(--ghost-action-danger-fg);
}
</style>
