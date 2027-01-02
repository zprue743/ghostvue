<script setup lang="ts">
// Styles for every feature. This one needs only gantt.css and gantt-planning.css.
import '@ghostvue/themes/recipes/gantt-all.css'
import { isWeekend } from '@internationalized/date'
import { ref, shallowRef, useTemplateRef } from 'vue'

import { applyGanttChanges } from '@ghostvue/core/gantt'
import { GhostSwitch } from '@ghostvue/themes'
import {
  CalendarDate,
  GhostGantt,
  useGhostGanttPlanning,
  type GanttChangeRequest,
  type GanttDependency,
  type GanttOutcome,
  type GanttProject,
} from '@ghostvue/vue'

const june = (day: number) => new CalendarDate(2027, 6, day)
const span = (start: number, finish: number) => ({
  kind: 'span' as const,
  start: june(start),
  finish: june(finish),
})
const range = { start: june(1), finish: june(30) }
const isNonWorkingDay = (date: CalendarDate) => isWeekend(date, 'en-US')

const link = (predecessorId: string, successorId: string): GanttDependency => ({
  id: `${predecessorId}-${successorId}`,
  type: 'finish-to-start',
  predecessorId,
  successorId,
})

const project = shallowRef<GanttProject>({
  isNonWorkingDay,
  tasks: [
    { id: 'design', title: 'Design', schedule: span(1, 3), editable: true },
    { id: 'roof', title: 'Roof repair', schedule: span(4, 10), editable: true },
    { id: 'paint', title: 'Painting', schedule: span(11, 15), editable: true },
    {
      id: 'shelves',
      title: 'Shelves',
      schedule: span(8, 10),
      // The supplier can't deliver before that day.
      constraints: { startNoEarlierThan: june(8) },
      editable: true,
    },
    {
      id: 'opening',
      title: 'Opening',
      schedule: { kind: 'milestone', date: june(16) },
      deadline: june(18),
      editable: true,
    },
  ],
  dependencies: [
    link('design', 'roof'),
    link('roof', 'paint'),
    link('paint', 'opening'),
    link('design', 'shelves'),
    link('shelves', 'opening'),
  ],
})

const showCritical = ref(true)
const showFloat = ref(true)
const planning = useGhostGanttPlanning({ showCritical, showFloat })

/* One drag is one request, with every task that moves. This page saves at once. */
function requestChange({ changes }: GanttChangeRequest): GanttOutcome {
  project.value = applyGanttChanges(project.value, changes)
  return { status: 'accepted' }
}

// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')
</script>

<template>
  <div class="ghost-themed-scope live-planning">
    <div class="live-planning__bar">
      <label><GhostSwitch v-model="showCritical" /> Critical path</label>
      <label><GhostSwitch v-model="showFloat" /> Float</label>
    </div>
    <GhostGantt
      aria-label="Library renovation"
      v-bind="project"
      :columns="[]"
      :range="range"
      time-scale="week"
      :features="[planning]"
      :request-change="requestChange"
      :portal-to="portalHost ?? 'body'"
    />
    <div ref="portalHost" />
  </div>
</template>

<style scoped>
.live-planning {
  display: grid;
  gap: var(--ghost-space-gap-md);
  /* One shrinkable track, so the chart scrolls inside itself. */
  grid-template-columns: minmax(0, 1fr);
}

.live-planning__bar {
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-md);
}

.live-planning__bar label {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}
</style>
