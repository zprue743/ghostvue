<script setup lang="ts">
import '@ghostvue/themes/recipes/bar-chart.css'

import {
  GhostBarChart,
  type BarChartPoint,
  type BarChartReferenceLine,
  type BarChartSeries,
} from '@ghostvue/vue'

/*
 * No chart CSS here: the opt-in stylesheet brings the look, and works inside a
 * theme scope. That is `.ghost-theme` on the app, or `.ghost-themed-scope`
 * here. A row chart needs its number of rows, because CSS cannot count them.
 */

const teams: BarChartPoint[] = [
  { key: 'accounts', label: 'Accounts' },
  { key: 'billing', label: 'Billing' },
  { key: 'mobile', label: 'Mobile' },
  { key: 'platform', label: 'Platform' },
  { key: 'search', label: 'Search' },
]

function kind(
  key: string,
  label: string,
  hours: readonly number[],
): BarChartSeries {
  return {
    key,
    label,
    values: teams.map((team, i) => ({
      pointKey: team.key,
      value: hours[i] ?? 0,
    })),
  }
}

const series: BarChartSeries[] = [
  kind('features', 'Features', [58, 41, 66, 39, 52]),
  kind('fixes', 'Fixes', [24, 37, 18, 29, 21]),
  kind('support', 'Support', [12, 26, 9, 34, 8]),
]
const lines: BarChartReferenceLine[] = [{ value: 100, label: 'Capacity' }]
</script>

<template>
  <div class="ghost-themed-scope">
    <GhostBarChart
      label="Planned hours by team"
      :points="teams"
      :series="series"
      :reference-lines="lines"
      :style="{ '--ghost-bar-chart-rows': teams.length }"
      orientation="horizontal"
      interactive-legend
      value-label="Hours"
    />
  </div>
</template>
