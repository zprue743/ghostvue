<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { computed, shallowRef, useTemplateRef } from 'vue'

import {
  GhostBadge,
  GhostCheckbox,
  type GhostBadgeTone,
} from '@ghostvue/themes'
import {
  CalendarDate,
  GhostGantt,
  type GanttColumn,
  type GanttDependency,
  type GanttEditRequest,
  type GanttTask,
} from '@ghostvue/vue'

const day = (value: number) => new CalendarDate(2027, 6, value)
const range = { start: day(1), finish: day(30) }
const today = day(4)

const tasks = shallowRef<readonly GanttTask[]>([
  {
    id: 'design',
    title: 'Design',
    schedule: { kind: 'span', start: day(1), finish: day(3) },
    editable: true,
  },
  {
    id: 'build',
    title: 'Build',
    schedule: { kind: 'span', start: day(4), finish: day(8) },
    editable: true,
  },
  {
    id: 'review',
    title: 'Review',
    schedule: { kind: 'span', start: day(9), finish: day(10) },
    editable: true,
  },
  {
    id: 'launch',
    title: 'Launch',
    schedule: { kind: 'milestone', date: day(11) },
    editable: true,
  },
])

const link = (from: string, to: string): GanttDependency => ({
  id: `${from}-${to}`,
  type: 'finish-to-start',
  predecessorId: from,
  successorId: to,
})
const dependencies = [
  link('design', 'build'),
  link('build', 'review'),
  link('review', 'launch'),
]

/* What the app knows about its tasks. The chart asks for it by task. */
const details: Readonly<Record<string, { owner: string; status: string }>> = {
  design: { owner: 'Ada', status: 'Done' },
  build: { owner: 'Grace', status: 'In progress' },
  review: { owner: 'Ada', status: 'Blocked' },
  launch: { owner: '', status: 'Planned' },
}
const tones: Readonly<Record<string, GhostBadgeTone>> = {
  Done: 'success',
  'In progress': 'accent',
  Blocked: 'danger',
}

const owner: GanttColumn = {
  id: 'owner',
  header: 'Owner',
  // An empty text is an empty cell: nobody owns the launch yet.
  text: (task) => details[task.id]?.owner ?? '',
}
const status: GanttColumn = {
  id: 'status',
  header: 'Status',
  text: (task) => details[task.id]?.status ?? '',
}

/*
 * Task and Dates always come first. Without 'dependencies' that column is out
 * of view, and screen readers still hear what each task waits for.
 */
const showsDependencies = shallowRef(false)
const columns = computed(() =>
  showsDependencies.value
    ? ([owner, status, 'dependencies'] as const)
    : [owner, status],
)

// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

function onEditRequest({ taskId, proposed }: GanttEditRequest): void {
  tasks.value = tasks.value.map((task) =>
    task.id === taskId ? { ...task, schedule: proposed } : task,
  )
}
</script>

<template>
  <div class="ghost-themed-scope">
    <div class="plan">
      <label class="plan__toggle">
        <GhostCheckbox v-model="showsDependencies" />
        Show the Dependencies column
      </label>
      <GhostGantt
        class="plan__chart"
        aria-label="Release plan with owners"
        :tasks="tasks"
        :dependencies="dependencies"
        :columns="columns"
        :range="range"
        :today="today"
        :portal-to="portalHost ?? 'body'"
        @edit-request="onEditRequest"
      >
        <template #cell="{ column, task }">
          <GhostBadge
            v-if="column.id === 'status'"
            :tone="tones[column.text(task)] ?? 'neutral'"
            >{{ column.text(task) }}</GhostBadge
          >
          <template v-else>{{ column.text(task) }}</template>
        </template>
      </GhostGantt>
    </div>
    <div ref="portalHost" />
  </div>
</template>

<style scoped>
.plan {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}

.plan__toggle {
  align-items: center;
  display: inline-flex;
  gap: 0.5rem;
}

/* The recipe reads both widths. They leave more room for the timeline. */
.plan__chart {
  --ghost-gantt-column-width: 7rem;
  --ghost-gantt-task-width: 6rem;

  inline-size: 100%;
}
</style>
