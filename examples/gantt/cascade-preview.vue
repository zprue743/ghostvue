<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { isWeekend } from '@internationalized/date'
import { computed, shallowRef, useTemplateRef } from 'vue'

import {
  pushGanttSuccessors,
  rollUpGanttParents,
  type GanttScheduleChange,
} from '@ghostvue/core/gantt'
import { GhostButton } from '@ghostvue/themes'
import {
  CalendarDate,
  GhostGantt,
  type GanttDependency,
  type GanttEditRequest,
  type GanttExposed,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * The chart asks to change one task. This page works out what else would move,
 * shows it over the accepted dates, and saves all of it or none of it.
 */

const june = (day: number) => new CalendarDate(2027, 6, day)
const span = (start: number, finish: number) => ({
  kind: 'span' as const,
  start: june(start),
  finish: june(finish),
})
const range = { start: june(1), finish: june(22) }
const isNonWorkingDay = (date: CalendarDate) => isWeekend(date, 'en-US')

const accepted = shallowRef<readonly GanttTask[]>([
  { id: 'release', title: 'Release', schedule: span(1, 11) },
  {
    id: 'design',
    parentId: 'release',
    title: 'Design',
    schedule: span(1, 3),
    editable: true,
  },
  {
    id: 'build',
    parentId: 'release',
    title: 'Build',
    schedule: span(4, 9),
    editable: true,
  },
  {
    id: 'docs',
    parentId: 'release',
    title: 'Docs',
    schedule: span(4, 7),
    editable: true,
  },
  {
    id: 'review',
    parentId: 'release',
    title: 'Review',
    schedule: span(10, 10),
    editable: true,
  },
  {
    id: 'launch',
    parentId: 'release',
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

/** The plan that waits for an answer, or none. */
const proposed = shallowRef<readonly GanttTask[]>()
const status = shallowRef('Give Design a later finish to see what else moves.')

const chart = useTemplateRef<GanttExposed>('chart')
// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

function withChanges(
  tasks: readonly GanttTask[],
  changes: readonly GanttScheduleChange[],
): readonly GanttTask[] {
  const byId = new Map(changes.map((change) => [change.taskId, change]))
  return tasks.map((task) => {
    const change = byId.get(task.id)
    return change ? { ...task, schedule: change.schedule } : task
  })
}

/* A task whose dates would change gets its accepted ones as the baseline. */
const shown = computed(() => {
  const before = new Map(accepted.value.map((task) => [task.id, task]))
  return (proposed.value ?? accepted.value).map((task) => {
    const { schedule } = before.get(task.id) ?? task
    return schedule === task.schedule || schedule.kind === 'unscheduled'
      ? task
      : { ...task, baseline: schedule }
  })
})

/** Shows a message and sends it through the chart's status element. */
function report(message: string): void {
  status.value = message
  chart.value?.announce(message)
}

/* A second edit before the answer adds to the same proposal. */
function onEditRequest({ taskId, proposed: schedule }: GanttEditRequest): void {
  const edited = withChanges(proposed.value ?? accepted.value, [
    { taskId, schedule },
  ])
  const { changes } = pushGanttSuccessors(edited, dependencies, {
    isNonWorkingDay,
    from: [taskId],
  })
  const pushed = withChanges(edited, changes)
  proposed.value = withChanges(pushed, rollUpGanttParents(pushed))
  const count = changes.length
  report(
    count === 0
      ? 'No other task moves. Accept or cancel the change.'
      : `${String(count)} more ${count === 1 ? 'task moves' : 'tasks move'} later. Accept or cancel the change.`,
  )
}

function accept(): void {
  if (!proposed.value) return
  // One save for the whole proposal, so that nobody sees half of it.
  accepted.value = proposed.value
  proposed.value = undefined
  report('The new plan is saved.')
}

function cancel(): void {
  if (!proposed.value) return
  proposed.value = undefined
  report('The plan is as it was.')
}
</script>

<template>
  <div class="ghost-themed-scope">
    <div class="cascade">
      <div class="cascade__toolbar">
        <!--
          aria-disabled, not disabled: a disabled button would lose keyboard
          focus when it is pressed. With no proposal, both do nothing.
        -->
        <GhostButton
          size="sm"
          :aria-disabled="proposed ? undefined : 'true'"
          @click="accept"
          >Accept</GhostButton
        >
        <GhostButton
          variant="outline"
          tone="neutral"
          size="sm"
          :aria-disabled="proposed ? undefined : 'true'"
          @click="cancel"
          >Cancel</GhostButton
        >
        <p class="cascade__status">{{ status }}</p>
      </div>
      <GhostGantt
        ref="chart"
        aria-label="Release plan with a preview"
        :tasks="shown"
        :dependencies="dependencies"
        :range="range"
        :is-non-working-day="isNonWorkingDay"
        :portal-to="portalHost ?? 'body'"
        @edit-request="onEditRequest"
      />
    </div>
    <div ref="portalHost" />
  </div>
</template>

<style scoped>
.cascade {
  display: grid;
  /* One shrinkable track, so the chart scrolls inside itself. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-md);
  min-inline-size: 0;
}

.cascade__toolbar {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.cascade__toolbar [aria-disabled='true'] {
  background-color: var(--ghost-action-disabled-bg);
  background-image: none;
  border-color: var(--ghost-action-disabled-border);
  color: var(--ghost-action-disabled-fg);
  cursor: not-allowed;
}

.cascade__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

@media (forced-colors: active) {
  .cascade__toolbar [aria-disabled='true'] {
    border-color: GrayText;
    color: GrayText;
  }
}
</style>
