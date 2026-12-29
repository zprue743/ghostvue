<script setup lang="ts">
import '@ghostvue/themes/recipes/combo-chart.css'

import {
  GhostComboChart,
  type BarChartPoint,
  type BarChartSeries,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * Sales and their plan have the same unit, so they share one axis. The total of
 * the columns is what the line is compared with.
 */

const months: BarChartPoint[] = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
].map((label) => ({ key: label.toLowerCase(), label }))
const values = (numbers: readonly number[]) =>
  months.flatMap(({ key }, i) => {
    const value = numbers[i]
    return value === undefined ? [] : [{ pointKey: key, value }]
  })

const sales: BarChartSeries[] = [
  {
    key: 'online',
    label: 'Online',
    values: values([42, 47, 51, 49, 58, 63, 66, 70]),
  },
  {
    key: 'stores',
    label: 'Stores',
    values: values([38, 36, 40, 35, 37, 34, 33, 31]),
  },
]
const plan: LineChartSeries[] = [
  {
    key: 'plan',
    label: 'Plan',
    values: values([80, 82, 85, 88, 91, 94, 97, 100]),
  },
]

const thousands = (value: number) => `$${String(value)}k`
</script>

<template>
  <div class="chart-page ghost-themed-scope">
    <p>
      Sales passed the plan in most months, because online sales grew faster
      than sales in stores fell.
    </p>
    <GhostComboChart
      label="Sales and plan by month"
      :points="months"
      :bars="sales"
      :lines="plan"
      :value-axis="{ label: 'Sales', formatValue: thousands }"
    />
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
