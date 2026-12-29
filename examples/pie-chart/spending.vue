<script setup lang="ts">
import '@ghostvue/themes/recipes/pie-chart.css'

import { GhostPieChart, type GhostPieChartSlice } from '@ghostvue/vue'

/*
 * A donut with its total in the middle. The table next to it is the legend
 * and has every value, so nothing depends on hovering or on color.
 */

const slices: GhostPieChartSlice[] = [
  { key: 'rent', label: 'Rent', value: 1200 },
  { key: 'food', label: 'Food', value: 540 },
  { key: 'transport', label: 'Transport', value: 210 },
  { key: 'fun', label: 'Fun', value: 150 },
]

const formatValue = (value: number) => `$${value.toLocaleString('en-US')}`
</script>

<template>
  <div class="ghost-themed-scope">
    <GhostPieChart
      label="Spending in November"
      :slices="slices"
      :format-value="formatValue"
    />
  </div>
</template>
