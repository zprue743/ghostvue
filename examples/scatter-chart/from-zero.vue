<script setup lang="ts">
import '@ghostvue/themes/recipes/scatter-chart.css'

import { computed, ref } from 'vue'

import { GhostScatterChart, type GhostScatterChartSeries } from '@ghostvue/vue'

/*
 * The axes fit the points and need not include 0, because a position does not
 * stand for an amount as a bar does. A fixed range shows the same points on a
 * scale from 0. A point outside of it sits at the edge, and its text keeps the
 * real number.
 */

const series: GhostScatterChartSeries[] = [
  {
    key: 'pages',
    label: 'Pages',
    points: [
      { key: 'home', label: 'Home', x: 310, y: 1.62 },
      { key: 'pricing', label: 'Pricing', x: 280, y: 1.55 },
      { key: 'docs', label: 'Docs', x: 190, y: 1.41 },
      { key: 'blog', label: 'Blog', x: 420, y: 1.78 },
      { key: 'gallery', label: 'Gallery', x: 980, y: 2.35 },
      { key: 'search', label: 'Search', x: 240, y: 1.7 },
      { key: 'account', label: 'Account', x: 360, y: 1.66 },
      { key: 'checkout', label: 'Checkout', x: 450, y: 1.84 },
    ],
  },
]

const fromZero = ref(false)
const domains = computed(() =>
  fromZero.value
    ? { xDomain: [0, 1000] as const, yDomain: [0, 2] as const }
    : {},
)

const formatY = (value: number) =>
  `${value.toLocaleString('en-US', { maximumFractionDigits: 2 })} s`
</script>

<template>
  <div class="chart-page ghost-themed-scope">
    <label>
      <input v-model="fromZero" type="checkbox" />
      Both axes from 0, up to 2 seconds
    </label>
    <GhostScatterChart
      class="chart"
      label="Load time by page size"
      x-label="Page size in kB"
      y-label="Load time"
      :series="series"
      :format-y="formatY"
      v-bind="domains"
    />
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
