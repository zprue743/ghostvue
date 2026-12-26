<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { computed, shallowRef, useTemplateRef } from 'vue'

import { GhostButton } from '@ghostvue/themes'
import {
  CalendarDate,
  GhostGantt,
  type GanttEditRequest,
  type GanttExposed,
  type GanttSchedule,
  type GanttTask,
  type GanttTaskId,
} from '@ghostvue/vue'

/*
 * The chart asks for one change at a time and never keeps a history. This page
 * accepts each change, so it also knows what to undo. A step keeps the dates the
 * person changed; the parent's span is derived again and is never stored.
 */

const range = {
  start: new CalendarDate(2027, 6, 1),
  finish: new CalendarDate(2027, 6, 30),
}
const day = (value: number) => new CalendarDate(2027, 6, value)

const tasks = shallowRef<readonly GanttTask[]>([
  {
    id: 'release',
    title: 'Release',
    schedule: { kind: 'span', start: day(1), finish: day(9) },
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
    schedule: { kind: 'span', start: day(4), finish: day(8) },
    editable: true,
  },
  {
    id: 'launch',
    parentId: 'release',
    title: 'Launch',
    schedule: { kind: 'milestone', date: day(9) },
    editable: true,
  },
])

/** One accepted request. */
interface Step {
  readonly taskId: GanttTaskId
  readonly title: string
  readonly before: GanttSchedule
  readonly after: GanttSchedule
}

const undoable = shallowRef<readonly Step[]>([])
const redoable = shallowRef<readonly Step[]>([])
const status = shallowRef('')

const chart = useTemplateRef<GanttExposed>('chart')
// The editor teleports here: inside the theme scope, outside the key listener.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

const nextUndo = computed(() => undoable.value.at(-1))
const nextRedo = computed(() => redoable.value.at(-1))

/** The first and last day of a schedule, or none for an unscheduled task. */
function daysOf(schedule: GanttSchedule): readonly CalendarDate[] {
  if (schedule.kind === 'span') return [schedule.start, schedule.finish]
  return schedule.kind === 'milestone' ? [schedule.date] : []
}

function isSameSchedule(a: GanttSchedule, b: GanttSchedule): boolean {
  return a.kind === b.kind && daysOf(a).join() === daysOf(b).join()
}

/*
 * The list with one task's new dates, and this page's own rule applied: Release
 * spans its children. The chart never derives a parent.
 */
function withSchedule(
  taskId: GanttTaskId,
  schedule: GanttSchedule,
): readonly GanttTask[] {
  const next = tasks.value.map((task) =>
    task.id === taskId ? { ...task, schedule } : task,
  )
  const days = next
    .filter((task) => task.parentId === 'release')
    .flatMap((task) => daysOf(task.schedule))
    .sort((a, b) => a.compare(b))
  const start = days[0]
  const finish = days.at(-1)
  if (!start || !finish) return next
  return next.map((task) =>
    task.id === 'release'
      ? { ...task, schedule: { kind: 'span', start, finish } }
      : task,
  )
}

function onEditRequest(request: GanttEditRequest): void {
  const task = tasks.value.find((candidate) => candidate.id === request.taskId)
  if (!task) return
  const step: Step = {
    taskId: task.id,
    title: task.title,
    before: task.schedule,
    after: request.proposed,
  }
  undoable.value = [...undoable.value, step]
  // A new change starts a new future.
  redoable.value = []
  status.value = ''
  tasks.value = withSchedule(task.id, request.proposed)
}

/*
 * Puts one side of a step back, or refuses when the task no longer has the dates
 * the step left it with: someone else changed it, and undoing would silently
 * discard their work. A refused step is dropped, because it stays out of date.
 */
function restore(step: Step, side: 'before' | 'after'): boolean {
  const expected = side === 'before' ? step.after : step.before
  const task = tasks.value.find((candidate) => candidate.id === step.taskId)
  if (!task || !isSameSchedule(task.schedule, expected)) return false
  tasks.value = withSchedule(step.taskId, step[side])
  return true
}

/** Shows a result and sends it through the chart's status element. */
function report(message: string): void {
  status.value = message
  chart.value?.announce(message)
}

function undo(): void {
  const step = nextUndo.value
  if (!step) return
  undoable.value = undoable.value.slice(0, -1)
  if (restore(step, 'before')) {
    redoable.value = [...redoable.value, step]
    report(`Undid the change to ${step.title}.`)
  } else {
    report(`${step.title} has changed since, so it can't be undone.`)
  }
}

function redo(): void {
  const step = nextRedo.value
  if (!step) return
  redoable.value = redoable.value.slice(0, -1)
  if (restore(step, 'after')) {
    undoable.value = [...undoable.value, step]
    report(`Redid the change to ${step.title}.`)
  } else {
    report(`${step.title} has changed since, so it can't be redone.`)
  }
}

/* The Edit dates dialog is teleported to `portalHost`, so typing in it never reaches this listener. */
function onKeydown(event: KeyboardEvent): void {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return
  const key = event.key.toLowerCase()
  if (key === 'z') {
    if (event.shiftKey) redo()
    else undo()
  } else if (key === 'y' && !event.shiftKey) {
    redo()
  } else {
    return
  }
  event.preventDefault()
}

/* A change from someone else is not this person's to undo, so it adds no step. */
function teammateMovesBuild(): void {
  tasks.value = withSchedule('build', {
    kind: 'span',
    start: day(10),
    finish: day(14),
  })
  report('A teammate moved Build to June 10 to June 14.')
}
</script>

<template>
  <div class="ghost-themed-scope">
    <div class="undo" @keydown="onKeydown">
      <div class="undo__toolbar">
        <!--
          aria-disabled, not disabled: a disabled button would lose keyboard focus
          when the last step is undone. With nothing left, undo() does nothing.
        -->
        <GhostButton
          variant="outline"
          tone="neutral"
          size="sm"
          aria-keyshortcuts="Control+Z Meta+Z"
          :aria-disabled="nextUndo ? undefined : 'true'"
          @click="undo"
          >Undo{{ nextUndo ? ` ${nextUndo.title}` : '' }}</GhostButton
        >
        <GhostButton
          variant="outline"
          tone="neutral"
          size="sm"
          aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
          :aria-disabled="nextRedo ? undefined : 'true'"
          @click="redo"
          >Redo{{ nextRedo ? ` ${nextRedo.title}` : '' }}</GhostButton
        >
        <GhostButton
          class="undo__teammate"
          variant="ghost"
          tone="neutral"
          size="sm"
          @click="teammateMovesBuild"
          >Teammate moves Build</GhostButton
        >
      </div>
      <GhostGantt
        ref="chart"
        aria-label="Release plan with undo"
        :tasks="tasks"
        :range="range"
        :portal-to="portalHost ?? 'body'"
        @edit-request="onEditRequest"
      />
      <p class="undo__status">{{ status || 'Move a task, then undo it.' }}</p>
    </div>
    <div ref="portalHost" />
  </div>
</template>

<style scoped>
.undo {
  display: grid;
  /* One shrinkable track, so the chart scrolls inside itself. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-md);
  min-inline-size: 0;
}

.undo__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.undo__toolbar [aria-disabled='true'] {
  background-color: var(--ghost-action-disabled-bg);
  border-color: var(--ghost-action-disabled-border);
  color: var(--ghost-action-disabled-fg);
  cursor: not-allowed;
}

.undo__teammate {
  margin-inline-start: auto;
}

.undo__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

@media (forced-colors: active) {
  .undo__toolbar [aria-disabled='true'] {
    border-color: GrayText;
    color: GrayText;
  }
}
</style>
