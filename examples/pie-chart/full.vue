<script setup lang="ts">
import '@ghostvue/themes/recipes/pie-chart.css'

import { GhostPieChart, type GhostPieChartSlice } from '@ghostvue/vue'

/*
 * A full circle. The smallest part is far below 1%: it is still drawn, as a
 * line, and its share reads "<1%" and never "0%".
 */

const slices: GhostPieChartSlice[] = [
  { key: 'desktop', label: 'Desktop', value: 6120 },
  { key: 'phone', label: 'Phone', value: 3480 },
  { key: 'tablet', label: 'Tablet', value: 390 },
  { key: 'tv', label: 'TV', value: 10 },
]
</script>

<template>
  <div class="ghost-themed-scope">
    <GhostPieChart
      label="Visits by device"
      shape="pie"
      :slices="slices"
      :messages="{ partColumn: 'Device', valueColumn: 'Visits' }"
    />
  </div>
</template>
