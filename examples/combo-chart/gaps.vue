<script setup lang="ts">
import '@ghostvue/themes/recipes/combo-chart.css'

import { computed, ref } from 'vue'

import {
  GhostComboChart,
  type BarChartPoint,
  type BarChartSeries,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * Columns side by side, a week without a count, and values on both sides of
 * zero. A missing value is a dashed mark in the columns and a gap in the line.
 */

const weeks: BarChartPoint[] = Array.from({ length: 6 }, (_, i) => ({
  key: `week-${String(i + 1)}`,
  label: `Week ${String(i + 1)}`,
}))
const values = (numbers: readonly (number | undefined)[]) =>
  weeks.flatMap(({ key }, i) => {
    const value = numbers[i]
    return value === undefined ? [] : [{ pointKey: key, value }]
  })

const counted: BarChartSeries[] = [
  {
    key: 'opened',
    label: 'Opened',
    values: values([12, 9, 14, undefined, 8, 7]),
  },
  {
    key: 'closed',
    label: 'Closed',
    values: values([8, 11, 9, undefined, 12, 0]),
  },
]
const change: LineChartSeries[] = [
  {
    key: 'change',
    label: 'Change of the backlog',
    values: values([4, -2, 5, undefined, -4, 7]),
  },
]

const none = ref(false)
const bars = computed(() => (none.value ? [] : counted))
const lines = computed(() => (none.value ? [] : change))
const hidden = ref<readonly string[]>([])
</script>

<template>
  <div class="chart-page ghost-themed-scope">
    <p v-if="!none">
      The backlog grew in weeks 1, 3 and 6. Nobody counted in week 4.
    </p>
    <GhostComboChart
      v-model:hidden-series="hidden"
      label="Issues opened and closed, and the change of the backlog"
      :points="weeks"
      :bars="bars"
      :lines="lines"
      bar-layout="grouped"
      :value-axis="{ label: 'Issues' }"
      interactive-legend
    >
      <template #empty>Nothing is counted yet.</template>
    </GhostComboChart>
    <label>
      <input v-model="none" type="checkbox" />
      Before the first count
    </label>
  </div>
</template>

<style scoped>
/* Only the page around the chart. The recipe has the look of the chart. */
.chart-page {
  color: var(--ghost-surface-fg, CanvasText);
  display: block;
  font-size: 0.875rem;
  max-inline-size: 60rem;
}
</style>
