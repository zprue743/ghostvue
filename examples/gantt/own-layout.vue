<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { defineComponent, h, shallowRef, useId, useTemplateRef } from 'vue'

import { GhostButton } from '@ghostvue/themes'
import {
  CalendarDate,
  GhostGanttBars,
  GhostGanttDivider,
  GhostGanttEditor,
  GhostGanttGrid,
  GhostGanttLinks,
  GhostGanttRoot,
  GhostGanttTable,
  GhostGanttTimeline,
  GhostGanttView,
  useGhostGantt,
  type GanttDependency,
  type GanttEditRequest,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * The parts of GhostGantt in their usual order, with two parts of the page's own: a
 * bar of buttons above the chart, and a release freeze that is drawn under the bars.
 */

const day = (value: number) => new CalendarDate(2027, 6, value)
const range = { start: day(1), finish: day(24) }
const freeze = { start: day(14), finish: day(16) }

const tasks = shallowRef<readonly GanttTask[]>([
  {
    id: 'gateway',
    title: 'Edge gateway',
    schedule: { kind: 'span', start: day(1), finish: day(11) },
  },
  {
    id: 'limits',
    title: 'Rate limits',
    parentId: 'gateway',
    schedule: { kind: 'span', start: day(1), finish: day(7) },
    editable: true,
  },
  {
    id: 'beta',
    title: 'Beta',
    parentId: 'gateway',
    schedule: { kind: 'milestone', date: day(11) },
    editable: true,
  },
  {
    id: 'rollout',
    title: 'Rollout',
    schedule: { kind: 'span', start: day(17), finish: day(22) },
    editable: true,
  },
  {
    id: 'launch',
    title: 'Launch',
    schedule: { kind: 'milestone', date: day(23) },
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
  link('limits', 'beta'),
  link('beta', 'rollout'),
  link('rollout', 'launch'),
]

/* Anything inside GhostGanttRoot can ask for the chart. */
const MilestoneButtons = defineComponent(() => {
  const { rows, focusTask } = useGhostGantt()
  return () =>
    rows.value
      .filter(({ task }) => task.schedule.kind === 'milestone')
      .map(({ task }) =>
        h(
          GhostButton,
          {
            key: task.id,
            variant: 'outline',
            size: 'sm',
            onClick: () => focusTask(task.id),
          },
          () => `Go to ${task.title}`,
        ),
      )
})

/* `xOf` counts from the start edge, so the same code works right to left. */
const ReleaseFreeze = defineComponent(() => {
  const { timeline } = useGhostGantt()
  return () => {
    const start = timeline.xOf(freeze.start)
    const end = timeline.xOf(freeze.finish.add({ days: 1 }))
    return h('div', {
      class: 'release__freeze',
      style: {
        insetInlineStart: `${String(start)}px`,
        inlineSize: `${String(end - start)}px`,
      },
    })
  }
})

const noteId = useId()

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
    <GhostGanttRoot
      class="release"
      aria-label="Gateway release"
      :aria-describedby="noteId"
      :tasks="tasks"
      :dependencies="dependencies"
      :columns="[]"
      :range="range"
      :portal-to="portalHost ?? 'body'"
      @edit-request="onEditRequest"
    >
      <div class="release__bar">
        <MilestoneButtons />
        <!-- The timeline is a picture, so what it marks is also said in words. -->
        <p :id="noteId" class="release__note">
          No releases from June 14 to June 16.
        </p>
      </div>
      <GhostGanttView>
        <GhostGanttTable />
        <GhostGanttDivider />
        <GhostGanttTimeline>
          <GhostGanttGrid />
          <ReleaseFreeze />
          <GhostGanttLinks />
          <GhostGanttBars />
        </GhostGanttTimeline>
      </GhostGanttView>
      <GhostGanttEditor />
    </GhostGanttRoot>
    <div ref="portalHost" />
  </div>
</template>

<style scoped>
.release {
  --ghost-gantt-day-width: 1.5rem;
  --ghost-gantt-task-width: 8rem;
}

.release__bar {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-end: 0.75rem;
}

.release__note {
  color: var(--ghost-text-muted);
  margin: 0;
}

.release :deep(.release__freeze) {
  background: repeating-linear-gradient(
    135deg,
    color-mix(in srgb, var(--ghost-status-warning-fg) 30%, transparent) 0 2px,
    transparent 2px 8px
  );
  border-inline: 1px dashed var(--ghost-status-warning-fg);
  box-sizing: border-box;
  inset-block: 0;
  position: absolute;
}
</style>
