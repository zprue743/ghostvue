<script setup lang="ts">
import '@ghostvue/themes/recipes/line-chart.css'

import {
  GhostLineChart,
  type LineChartPoint,
  type LineChartReferenceLine,
  type LineChartReferencePoint,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * No chart CSS here: the opt-in stylesheet brings the look, and works inside a
 * theme scope. That is `.ghost-theme` on the app, or `.ghost-themed-scope` here.
 */

const points: LineChartPoint[] = Array.from({ length: 10 }, (_, i) => ({
  key: `week-${String(i + 1)}`,
  label: `Week ${String(i + 1)}`,
}))

function plan(
  key: string,
  label: string,
  counts: readonly number[],
): LineChartSeries {
  return {
    key,
    label,
    values: counts.map((value, i) => ({
      pointKey: `week-${String(i + 1)}`,
      value,
    })),
  }
}

const series: LineChartSeries[] = [
  plan('free', 'Free', [118, 124, 131, 127, 139, 152, 158, 171, 169, 184]),
  plan('team', 'Team', [61, 64, 70, 74, 73, 81, 97, 104, 112, 121]),
  plan('business', 'Business', [22, 24, 23, 29, 31, 34, 33, 41, 46, 52]),
]
const lines: LineChartReferenceLine[] = [{ value: 90, label: 'Team goal' }]
const marks: LineChartReferencePoint[] = [
  { pointKey: 'week-6', label: 'New pricing' },
]
</script>

<template>
  <div class="ghost-themed-scope">
    <GhostLineChart
      label="Active workspaces by plan"
      :points="points"
      :series="series"
      :reference-lines="lines"
      :reference-points="marks"
      interactive-legend
      y-label="Workspaces"
    />
  </div>
</template>
