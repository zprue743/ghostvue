<script setup lang="ts">
import '@ghostvue/themes/recipes/bullet-chart.css'

import { GhostBulletChart, type GhostBulletChartSegment } from '@ghostvue/vue'

/*
 * One amount made of parts, against a goal. The table says how much is left,
 * so nobody has to measure the gap.
 */

const segments: GhostBulletChartSegment[] = [
  { key: 'platform', label: 'Platform', value: 18 },
  { key: 'design', label: 'Design', value: 9 },
  { key: 'support', label: 'Support', value: undefined },
]
</script>

<template>
  <div class="chart-page ghost-themed-scope">
    <GhostBulletChart
      label="Closed toward the six-week goal"
      :segments="segments"
      :target="{ label: 'Goal', value: 40 }"
    />
  </div>
</template>

<style scoped>
.chart-page {
  display: block;
  max-inline-size: 36rem;
}
</style>
