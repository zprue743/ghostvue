<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { defineComponent, h } from 'vue'

import {
  CalendarDate,
  GhostGanttGrid,
  GhostGanttRoot,
  GhostGanttTable,
  GhostGanttTimeline,
  GhostGanttView,
  useGhostGantt,
  type GanttColumn,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * A rollout by region. Each step takes a larger share of the traffic, which one bar
 * can't show, so the page draws the steps itself. It also leaves out the divider and
 * the links.
 */

const day = (value: number) => new CalendarDate(2027, 6, value)
const range = { start: day(1), finish: day(18) }

interface Step {
  start: CalendarDate
  /** Of the traffic, in percent. */
  share: number
}
interface Region {
  id: string
  steps: readonly Step[]
  finish: CalendarDate
}

const regions: readonly Region[] = [
  {
    id: 'us-east',
    steps: [
      { start: day(1), share: 5 },
      { start: day(3), share: 25 },
      { start: day(7), share: 100 },
    ],
    finish: day(10),
  },
  {
    id: 'eu-west',
    steps: [
      { start: day(7), share: 10 },
      { start: day(9), share: 50 },
      { start: day(14), share: 100 },
    ],
    finish: day(16),
  },
  {
    id: 'ap-south',
    steps: [
      { start: day(14), share: 50 },
      { start: day(17), share: 100 },
    ],
    finish: day(18),
  },
]
const regionOf = new Map(regions.map((region) => [region.id, region]))

const tasks = regions.map(({ id, steps, finish }): GanttTask => ({
  id,
  title: id,
  schedule: { kind: 'span', start: steps[0]?.start ?? finish, finish },
}))

/* Screen readers don't get the timeline, so the steps are in the table too. */
const columns: readonly GanttColumn[] = [
  {
    id: 'traffic',
    header: 'Traffic',
    text: ({ id }) =>
      (regionOf.get(id)?.steps ?? [])
        .map(({ share }) => `${String(share)}%`)
        .join(', '),
  },
]

/* `mountedRows` has the place of each row, and `xOf` that of a date. */
const RolloutSteps = defineComponent(() => {
  const { mountedRows, timeline } = useGhostGantt()
  const px = (value: number) => `${String(value)}px`

  function drawSteps({ steps, finish }: Region) {
    return steps.map(({ start, share }, index) => {
      const end = steps[index + 1]?.start ?? finish.add({ days: 1 })
      const from = timeline.xOf(start)
      const text = `${String(share)}%`
      const style = {
        insetInlineStart: px(from),
        inlineSize: px(timeline.xOf(end) - from),
        '--share': text,
      }
      return h('span', { key: index, class: 'rollout__step', style }, text)
    })
  }

  return () =>
    mountedRows.value.map(({ task, top, height }) => {
      const region = regionOf.get(task.id)
      return h(
        'div',
        {
          key: task.id,
          class: 'rollout__row',
          style: { insetBlockStart: px(top), blockSize: px(height) },
        },
        region && drawSteps(region),
      )
    })
})
</script>

<template>
  <div class="ghost-themed-scope">
    <GhostGanttRoot
      class="rollout"
      aria-label="Rollout by region"
      :tasks="tasks"
      :columns="columns"
      :range="range"
    >
      <GhostGanttView>
        <GhostGanttTable />
        <GhostGanttTimeline>
          <GhostGanttGrid />
          <RolloutSteps />
        </GhostGanttTimeline>
      </GhostGanttView>
    </GhostGanttRoot>
  </div>
</template>

<style scoped>
.rollout {
  --ghost-gantt-column-width: 9rem;
  --ghost-gantt-day-width: 1.5rem;
  --ghost-gantt-task-width: 7rem;
}

.rollout :deep(.rollout__row) {
  inset-inline: 0;
  position: absolute;
}

/* The line under a row goes on to both ends of the timeline, which cuts it off. */
.rollout :deep(.rollout__row)::after {
  border-block-end: 1px solid var(--ghost-border-muted);
  content: '';
  inset-block-end: 0;
  inset-inline: -100vw;
  position: absolute;
}

/*
 * The fill grows with the share, and the label says the number. Zoomed out, a step can
 * be narrower than its label, which then wraps out of sight as a whole.
 */
.rollout :deep(.rollout__step) {
  align-content: start;
  align-items: end;
  background: linear-gradient(
    to top,
    color-mix(in srgb, var(--ghost-action-primary-bg) 24%, transparent)
      var(--share),
    transparent var(--share)
  );
  border-inline-start: 2px solid var(--ghost-action-primary-bg);
  box-sizing: border-box;
  color: var(--ghost-text-default);
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-xs);
  inset-block: 0;
  overflow: clip;
  padding-inline: 0.25rem;
  position: absolute;
}

.rollout :deep(.rollout__step)::before {
  block-size: calc(100% - 0.125rem);
  content: '';
}
</style>
