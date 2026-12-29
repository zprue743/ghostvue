<script setup lang="ts">
import '@ghostvue/themes/recipes/pie-chart.css'
import '@ghostvue/themes/recipes/bar-chart.css'

import {
  GhostBarChart,
  GhostPieChart,
  type GhostPieChartSlice,
} from '@ghostvue/vue'

/*
 * The same data twice. The pie shows that two parts make up about half. Which
 * of the five is largest is easier to see from the bars.
 */

const slices: GhostPieChartSlice[] = [
  { key: 'search', label: 'Search', value: 230 },
  { key: 'direct', label: 'Direct', value: 220 },
  { key: 'referral', label: 'Referral', value: 200 },
  { key: 'email', label: 'Email', value: 180 },
  { key: 'social', label: 'Social', value: 170 },
]

const signups = {
  key: 'signups',
  label: 'Signups',
  values: slices.map(({ key, value }) => ({
    pointKey: key,
    value: value ?? 0,
  })),
}
</script>

<template>
  <div class="pie-or-bars ghost-themed-scope">
    <GhostPieChart label="Signups by source" :slices="slices" />
    <GhostBarChart
      label="Signups by source, as bars"
      orientation="horizontal"
      value-labels
      :points="slices"
      :series="[signups]"
      :style="{ '--ghost-bar-chart-rows': slices.length }"
    />
  </div>
</template>

<style scoped>
.pie-or-bars {
  display: grid;
  gap: 2rem;
  /* Not wider than the page when the text is large. */
  grid-template-columns: minmax(0, 1fr);
}
</style>
