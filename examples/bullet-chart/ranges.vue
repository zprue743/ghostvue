<script setup lang="ts">
import '@ghostvue/themes/recipes/bullet-chart.css'

import { GhostBulletChart, type GhostBulletChartRange } from '@ghostvue/vue'

/*
 * One amount with ranges behind it. Each range has a row, so the shades are
 * named, and the row of the range that holds the score says so.
 */

const ranges: GhostBulletChartRange[] = [
  { to: 50, label: 'Poor' },
  { to: 80, label: 'Fair' },
  { to: 100, label: 'Good' },
]
</script>

<template>
  <div class="chart-page ghost-themed-scope">
    <GhostBulletChart
      label="Customer satisfaction"
      :segments="[{ key: 'score', label: 'Score', value: 74 }]"
      :target="{ label: 'Goal', value: 85 }"
      :ranges="ranges"
    />
  </div>
</template>

<style scoped>
.chart-page {
  display: block;
  max-inline-size: 36rem;
}
</style>
