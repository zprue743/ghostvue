<script setup lang="ts">
import { isWeekend } from '@internationalized/date'
import { shallowRef, useTemplateRef } from 'vue'

import { applyGanttChanges, planGantt } from '@ghostvue/core/gantt'
import {
  CalendarDate,
  GhostGantt,
  useGhostGanttPlanning,
  useGhostGanttRowWindow,
  type GanttChangeRequest,
  type GanttDependency,
  type GanttExposed,
  type GanttOutcome,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * Test-only page for `useGhostGanttPlanning` (tests/e2e/gantt-live-planning.spec.ts).
 * The query picks the variant:
 *
 * - `chain`: that many tasks, each linked to the one before.
 * - `count`: that many tasks in groups of ten, with three links for every two tasks
 *   and a row window. A drag of Task 1 moves all of them.
 * - Neither: a small plan with a deadline that is missed, limits, a task set by hand
 *   and a conflict.
 * - `off` leaves planning out, and `plain` only the marks.
 * - `gaps=close` pulls later tasks back.
 * - `dir=rtl` and `mode=dark`.
 */
const query = new URLSearchParams(window.location.search)
const count = Number(query.get('count') ?? 0)
const chain = Number(query.get('chain') ?? 0)

const june = (day: number) =>
  new CalendarDate(2027, 6, 1).add({ days: day - 1 })
const span = (start: number, finish = start) => ({
  kind: 'span' as const,
  start: june(start),
  finish: june(finish),
})
const link = (
  predecessorId: string,
  successorId: string,
  type: GanttDependency['type'] = 'finish-to-start',
): GanttDependency => ({
  id: `${predecessorId}-${successorId}`,
  type,
  predecessorId,
  successorId,
})

const isNonWorkingDay =
  chain > 0 ? undefined : (date: CalendarDate) => isWeekend(date, 'en-US')

/** Design to Launch are the plan of the trace in the specification. */
function smallPlan() {
  const tasks: GanttTask[] = [
    { id: 'design', title: 'Design', schedule: span(1, 3) },
    { id: 'build', title: 'Build', schedule: span(4, 9) },
    { id: 'docs', title: 'Docs', schedule: span(4, 7), deadline: june(9) },
    { id: 'review', title: 'Review', schedule: span(10) },
    {
      id: 'launch',
      title: 'Launch',
      schedule: { kind: 'milestone', date: june(11) },
    },
    { id: 'campaign', title: 'Campaign', schedule: span(2, 10) },
    {
      id: 'copy',
      title: 'Copy',
      parentId: 'campaign',
      schedule: span(2, 8),
      deadline: june(4),
    },
    {
      id: 'photos',
      title: 'Photos',
      parentId: 'campaign',
      schedule: span(8, 9),
      constraints: { startNoEarlierThan: june(7), finishNoLaterThan: june(10) },
    },
    {
      id: 'print',
      title: 'Print',
      parentId: 'campaign',
      schedule: { kind: 'milestone', date: june(3) },
    },
    {
      id: 'mailing',
      title: 'Mailing',
      parentId: 'campaign',
      schedule: span(7, 10),
      manual: true,
    },
  ]
  return {
    tasks: tasks.map((task) => ({ ...task, editable: true })),
    dependencies: [
      link('design', 'build'),
      link('design', 'docs'),
      link('build', 'review'),
      link('review', 'launch'),
      link('docs', 'launch'),
      link('copy', 'mailing'),
    ],
  }
}

function chainPlan() {
  return {
    tasks: Array.from({ length: chain }, (_, at): GanttTask => {
      const title = `Task ${String(at + 1)}`
      return {
        id: `t${String(at)}`,
        title,
        schedule: span(at + 1),
        editable: true,
      }
    }),
    dependencies: Array.from({ length: chain - 1 }, (_, at) =>
      link(`t${String(at)}`, `t${String(at + 1)}`),
    ),
  }
}

/**
 * Every task waits for an earlier one, and all of them for Task 1 in the end. They start
 * as early as the links allow, so one drag of that task moves the whole plan.
 */
function largePlan() {
  const isParent = (at: number) => at % 10 === 0
  const toTask = (at: number) => String(isParent(at) ? at + 1 : at)
  const plan = {
    tasks: Array.from({ length: count }, (_, at): GanttTask => ({
      id: String(at),
      title: `Task ${String(at)}`,
      schedule: span(1, 1 + (at % 4)),
      ...(!isParent(at) && { parentId: String(at - (at % 10)) }),
      ...(at % 50 === 3 && { deadline: june(at / 3) }),
      editable: true,
    })),
    dependencies: Array.from({ length: count * 1.5 }, (_, at) => {
      const to = (at % (count - 2)) + 2
      const from = Math.max(1, to - 2 - ((at * 13) % 30))
      return { ...link(toTask(from), toTask(to)), id: `l${String(at)}` }
    }).filter(
      ({ predecessorId, successorId }) => predecessorId !== successorId,
    ),
  }
  const { changes } = planGantt(
    { ...plan, ...(isNonWorkingDay && { isNonWorkingDay }) },
    { gaps: 'close' },
  )
  return {
    ...applyGanttChanges(plan, changes),
    dependencies: plan.dependencies,
  }
}

const initial = count > 0 ? largePlan() : chain > 0 ? chainPlan() : smallPlan()
const tasks = shallowRef<readonly GanttTask[]>(initial.tasks)
const dependencies = shallowRef<readonly GanttDependency[]>(
  initial.dependencies,
)
const range = {
  start: june(1),
  finish: june(count > 0 ? count / 2 : Math.max(chain + 9, 21)),
}
const today = count > 0 ? undefined : june(4)

/** What the page answers. `wait` leaves the request open until `settle`. */
const answer = shallowRef<'accept' | 'reject' | 'wait'>('accept')
const requests: GanttChangeRequest[] = []
let settle: (outcome: GanttOutcome) => void = () => undefined

function requestChange(
  request: GanttChangeRequest,
): GanttOutcome | Promise<GanttOutcome> {
  requests.push(request)
  const accept = (): GanttOutcome => {
    const next = applyGanttChanges(
      { tasks: tasks.value, dependencies: dependencies.value },
      request.changes,
    )
    tasks.value = next.tasks
    dependencies.value = next.dependencies ?? []
    return { status: 'accepted' }
  }
  if (answer.value === 'reject') {
    return { status: 'rejected', message: 'Design is signed off.' }
  }
  if (answer.value === 'accept') return accept()
  return new Promise((resolve) => {
    settle = (outcome) => {
      resolve(outcome.status === 'accepted' ? accept() : outcome)
    }
  })
}

const isMarked = !query.has('plain')
const planning = useGhostGanttPlanning({
  gaps: query.get('gaps') === 'close' ? 'close' : 'keep',
  showCritical: isMarked,
  showFloat: isMarked,
})
const rowWindow = count > 0 ? useGhostGanttRowWindow() : undefined
const chart = useTemplateRef<GanttExposed>('chart')

window.ganttPlanning = {
  answer,
  requests,
  tasks,
  chart,
  planning,
  settle: (outcome) => {
    settle(outcome)
  },
}
</script>

<script lang="ts">
export interface GanttPlanningPage {
  answer: { value: 'accept' | 'reject' | 'wait' }
  requests: GanttChangeRequest[]
  tasks: { value: readonly GanttTask[] }
  chart: Readonly<{ value: GanttExposed | null }>
  planning: ReturnType<typeof useGhostGanttPlanning>
  settle: (outcome: GanttOutcome) => void
}
declare global {
  interface Window {
    ganttPlanning: GanttPlanningPage
  }
}
</script>

<template>
  <h1>Planning</h1>
  <GhostGantt
    ref="chart"
    aria-label="Release plan"
    class="planning-chart"
    :tasks="tasks"
    :dependencies="dependencies"
    :range="range"
    :today="today"
    :is-non-working-day="isNonWorkingDay"
    :features="query.has('off') ? [] : [planning]"
    :request-change="requestChange"
    :row-window="rowWindow"
    :columns="[]"
    :default-split="25"
  />
</template>

<style>
body {
  margin: 0;
  background: var(--ghost-surface-bg);
}

h1 {
  margin: 12px 20px;
  font-size: 16px;
}

.planning-chart {
  margin-inline: 20px;
  max-block-size: 620px;
}
</style>
