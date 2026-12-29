<script setup lang="ts">
import '@ghostvue/themes/recipes/scatter-chart.css'

import { computed, ref } from 'vue'

import { GhostScatterChart, type GhostScatterChartSeries } from '@ghostvue/vue'

/*
 * Ratings from 1 to 5 fall on few places, so marks cover each other. The
 * readout says how many more are there; the arrow keys and the table reach
 * each of them.
 */

/** One answer for each pair of digits: ease, then usefulness. */
const answers = (key: string, label: string, pairs: string) => ({
  key,
  label,
  points: pairs.split(' ').map((pair, index) => ({
    key: String(index),
    label: `Answer ${String(index + 1)}`,
    x: Number(pair[0]),
    y: Number(pair[1]),
  })),
})

const answered: GhostScatterChartSeries[] = [
  answers('new', 'New customers', '23 34 23 12 33 23 45 34 22 23 13 33 24'),
  answers('returning', 'Returning customers', '45 44 55 45 34 44 45 54 43 45'),
]

const none = ref(false)
const series = computed(() => (none.value ? [] : answered))
const hidden = ref<readonly string[]>([])
</script>

<template>
  <div class="chart-page ghost-themed-scope">
    <p v-if="!none">
      Returning customers rate the product as easier and as more useful than new
      customers do.
    </p>
    <GhostScatterChart
      v-model:hidden-series="hidden"
      class="chart"
      label="Ratings by customers"
      x-label="Ease of use"
      y-label="Usefulness"
      :series="series"
      :x-domain="[1, 5]"
      :y-domain="[1, 5]"
      interactive-legend
      style="--ghost-scatter-chart-tick-spacing: 40px"
    >
      <template #empty>Nobody has answered yet.</template>
    </GhostScatterChart>
    <label>
      <input v-model="none" type="checkbox" />
      Before the first answer
    </label>
  </div>
</template>

<style scoped>
/* Only the page around the chart. The recipe has the look of the chart. */
.chart-page {
  color: var(--ghost-surface-fg, CanvasText);
  container-type: inline-size;
  display: block;
  font-size: 0.875rem;
  max-inline-size: 48rem;
}
/* On a phone with large text, a narrower axis leaves more room for the marks. */
@container (max-width: 16rem) {
  .chart {
    --ghost-scatter-chart-y-axis-width: 1.875rem;
  }
}
</style>
