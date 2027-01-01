<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { shallowRef, useTemplateRef } from 'vue'

import { applyGanttChanges, setGanttTask } from '@ghostvue/core/gantt'
import { GhostButton } from '@ghostvue/themes'
import {
  CalendarDate,
  GhostGantt,
  type GanttChangeRequest,
  type GanttExposed,
  type GanttOutcome,
  type GanttProject,
  type GanttTask,
} from '@ghostvue/vue'

const day = (value: number) => new CalendarDate(2027, 6, value)
const range = { start: day(1), finish: day(30) }
const freeze = day(25)

const project = shallowRef<GanttProject>({
  tasks: [
    {
      id: 'design',
      title: 'Design',
      schedule: { kind: 'span', start: day(2), finish: day(4) },
      editable: true,
    },
    {
      id: 'build',
      title: 'Build',
      schedule: { kind: 'span', start: day(7), finish: day(11) },
      editable: true,
    },
    {
      id: 'launch',
      title: 'Launch',
      schedule: { kind: 'milestone', date: day(14) },
      editable: true,
    },
  ],
  dependencies: [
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
  ],
})

function isInFreeze({ schedule }: GanttTask): boolean {
  if (schedule.kind === 'unscheduled') return false
  const last = schedule.kind === 'span' ? schedule.finish : schedule.date
  return last.compare(freeze) >= 0
}

/* In place of your server. It takes a second, and it has a rule of its own. */
async function save(changed: GanttProject): Promise<string | undefined> {
  await new Promise((resolve) => setTimeout(resolve, 1000))
  return changed.tasks.some(isInFreeze)
    ? 'The release freeze starts June 25.'
    : undefined
}

// Also on the page, because a narrow chart shows only the titles of its tasks.
const refusal = shallowRef('')

/* Every change comes here: from a drag, from Edit dates and from the button. */
async function requestChange({
  changes,
}: GanttChangeRequest): Promise<GanttOutcome> {
  refusal.value = ''
  const message = await save(applyGanttChanges(project.value, changes))
  if (message !== undefined) {
    refusal.value = `Not saved. ${message}`
    return { status: 'rejected', message }
  }
  // Applied to the data of now, which can be newer than when the save began.
  project.value = applyGanttChanges(project.value, changes)
  return { status: 'accepted' }
}

const chart = useTemplateRef<GanttExposed>('chart')

/* A control of your own sends the same request as a drag. */
function delayBuild(): void {
  const build = project.value.tasks.find(({ id }) => id === 'build')
  if (build?.schedule.kind !== 'span') return
  const { start, finish } = build.schedule
  void chart.value?.request('edit', [
    setGanttTask(build, {
      schedule: {
        kind: 'span',
        start: start.add({ weeks: 1 }),
        finish: finish.add({ weeks: 1 }),
      },
    }),
  ])
}
</script>

<template>
  <div class="ghost-themed-scope save-changes">
    <div class="save-changes__bar">
      <GhostButton variant="outline" tone="neutral" @click="delayBuild"
        >Delay Build by a week</GhostButton
      >
      <span>{{ refusal }}</span>
    </div>
    <GhostGantt
      ref="chart"
      aria-label="Release plan"
      :tasks="project.tasks"
      :dependencies="project.dependencies"
      :columns="[]"
      :range="range"
      :request-change="requestChange"
    />
  </div>
</template>

<style scoped>
.save-changes {
  display: grid;
  gap: var(--ghost-space-gap-md);
  /* One shrinkable track, so the chart scrolls inside itself. */
  grid-template-columns: minmax(0, 1fr);
}

.save-changes__bar {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
}
</style>
