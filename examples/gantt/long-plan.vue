<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import { nextTick, shallowRef, useTemplateRef } from 'vue'

import { GhostButton } from '@ghostvue/themes'
import {
  CalendarDate,
  GhostGantt,
  useGhostGanttRowWindow,
  type GanttDependency,
  type GanttExposed,
  type GanttTask,
} from '@ghostvue/vue'

const first = new CalendarDate(2027, 1, 4)
const range = { start: first, finish: new CalendarDate(2027, 12, 31) }

const steps = [
  { title: 'Sign the lease', from: 0, days: 10 },
  { title: 'Fit out the shop', from: 10, days: 30 },
  { title: 'Hire the staff', from: 40, days: 14 },
  { title: 'Fill the shelves', from: 54, days: 6 },
]

/* 20 regions with 50 shops each: 1,000 shops, and 5,000 tasks to open them. */
const tasks: GanttTask[] = []
const dependencies: GanttDependency[] = []
for (let region = 1; region <= 20; region += 1) {
  const regionId = `region-${String(region)}`
  tasks.push({
    id: regionId,
    title: `Region ${String(region)}`,
    schedule: {
      kind: 'span',
      start: first.add({ days: region * 5 }),
      finish: first.add({ days: region * 5 + 49 * 4 + 60 }),
    },
  })
  for (let shop = 1; shop <= 50; shop += 1) {
    const id = `${regionId}-shop-${String(shop)}`
    const start = first.add({ days: region * 5 + (shop - 1) * 4 })
    tasks.push({
      id,
      parentId: regionId,
      title: `Shop ${String((region - 1) * 50 + shop)}`,
      schedule: { kind: 'span', start, finish: start.add({ days: 60 }) },
    })
    const parts = steps.map(({ title, from, days }, at) => ({
      id: `${id}-${String(at)}`,
      parentId: id,
      title,
      schedule: {
        kind: 'span' as const,
        start: start.add({ days: from }),
        finish: start.add({ days: from + days - 1 }),
      },
    }))
    const opening = {
      id: `${id}-open`,
      parentId: id,
      title: 'Open',
      schedule: {
        kind: 'milestone' as const,
        date: start.add({ days: 60 }),
      },
    }
    tasks.push(...parts, opening)
    ;[...parts.slice(1), opening].forEach((task, at) => {
      dependencies.push({
        id: `${id}-link-${String(at)}`,
        type: 'finish-to-start',
        predecessorId: parts[at]?.id ?? '',
        successorId: task.id,
      })
    })
  }
}
const parents = [
  ...new Set(tasks.flatMap(({ parentId }) => (parentId ? [parentId] : []))),
]

const rowWindow = useGhostGanttRowWindow()
const expanded = shallowRef<string[]>(['region-1', 'region-1-shop-1'])
const chart = useTemplateRef<GanttExposed>('chart')

function openAll(): void {
  expanded.value = parents
}

/* The row may be in a closed region, and it does not have to be in the page. */
async function goToShop(): Promise<void> {
  const shop = 'region-13-shop-40'
  expanded.value = [...new Set([...expanded.value, 'region-13', shop])]
  await nextTick()
  chart.value?.focusTask(shop)
}
</script>

<template>
  <div class="ghost-themed-scope">
    <div class="long-plan">
      <div class="long-plan__actions">
        <GhostButton size="sm" variant="outline" @click="openAll"
          >Open all regions</GhostButton
        >
        <GhostButton size="sm" variant="outline" @click="goToShop"
          >Go to shop 640</GhostButton
        >
      </div>
      <GhostGantt
        ref="chart"
        v-model:expanded="expanded"
        class="long-plan__chart"
        aria-label="Shop openings"
        time-scale="week"
        :tasks="tasks"
        :dependencies="dependencies"
        :range="range"
        :columns="[]"
        :row-window="rowWindow"
      />
    </div>
  </div>
</template>

<style scoped>
.long-plan {
  display: grid;
  /* One shrinkable track, so the chart scrolls inside itself. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-md);
  min-inline-size: 0;
}

.long-plan__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

/* Low rows: without other columns, a row holds at most two lines. */
.long-plan__chart {
  --ghost-gantt-row-height: 3rem;
}

/* The rows scroll in here. Without a limit, all of them are in the page. */
.long-plan__chart :deep([data-part='treegrid']) {
  max-block-size: 26rem;
}
</style>
