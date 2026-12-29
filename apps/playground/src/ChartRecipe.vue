<script setup lang="ts">
import { computed } from 'vue'

import {
  GhostBarChart,
  GhostComboChart,
  GhostLineChart,
  GhostScatterChart,
  type BarChartSeries,
  type GhostScatterChartSeries,
  type LineChartPoint,
  type LineChartReferenceBand,
  type LineChartReferenceLine,
  type LineChartReferencePoint,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * Browser fixture for the opt-in chart recipes (tests/e2e/chart-recipe.spec.ts)
 * with no consumer CSS, so every visual comes from the recipe. The data brings
 * every styled part into one picture: a fifth series that starts the colors
 * again, a missing value, a reference line, a band, an opened value, a legend
 * of buttons and an open values table. The line chart adds an area and a
 * marked point.
 *
 * `crossed` is a line chart whose series run through all three kinds of
 * reference labels.
 *
 * `combo` and `scatter` have no recipe. They are here for the image export
 * (tests/e2e/chart-export.spec.ts), with colors and a height of their own.
 *
 * The `my-chart` class only gives the cascade test a single-class consumer
 * selector to aim at.
 */
const props = defineProps<{ chart: string }>()

const points: LineChartPoint[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(
  (label) => ({ key: label.toLowerCase(), label }),
)
const rows: [label: string, values: (number | undefined)[]][] = [
  ['Mail', [12, 9, 14, 8, 11]],
  ['Chat', [9, 7, undefined, 9, 10]],
  ['Phone', [4, 3, 5, 6, 2]],
  ['Forum', [2, 5, 3, 1, 4]],
  ['Visit', [1, 2, 1, 3, 1]],
]
const series: (LineChartSeries & BarChartSeries)[] = rows.map(
  ([label, values]) => ({
    key: label.toLowerCase(),
    label,
    values: points.flatMap((point, i) => {
      const value = values[i]
      return value === undefined ? [] : [{ pointKey: point.key, value }]
    }),
  }),
)

const isLine = computed(() => props.chart === 'line')
const lines = computed<LineChartReferenceLine[]>(() => [
  { value: isLine.value ? 13 : 24, label: 'Limit' },
])
const bands: LineChartReferenceBand[] = [{ from: 2, to: 5, label: 'Usual' }]
const marks: LineChartReferencePoint[] = [{ pointKey: 'thu', label: 'Release' }]

const shared = {
  class: 'my-chart',
  label: 'Requests by day',
  points,
  series,
  'reference-bands': bands,
  'interactive-legend': true,
  'values-table-open': true,
  activatable: true,
  'opened-point': { seriesKey: 'mail', pointKey: 'wed' },
}

/* On a fixed scale of 0 to 12, just above the line at 8, just above the band
 * that ends at 5, and at the top, through the foot of the marked point's label. */
const crossing: LineChartSeries[] = [
  { key: 'high', label: 'High', data: [8.6, 8.6, 8.6, 12, 12] },
  { key: 'low', label: 'Low', data: [5.6, 5.6, 5.6, 5.6, 5.6] },
].map(({ key, label, data }) => ({
  key,
  label,
  values: points.map((point, i) => ({
    pointKey: point.key,
    value: data[i] ?? 0,
  })),
}))

const bubbles: GhostScatterChartSeries[] = ['North', 'South'].map(
  (label, seriesIndex) => ({
    key: label.toLowerCase(),
    label,
    points: [1, 2, 3, 4].map((n) => ({
      key: String(n),
      label: `Shop ${String(n)}`,
      x: n * 10 + seriesIndex * 4,
      y: ((n * 7) % 5) + seriesIndex,
      size: n * 20,
    })),
  }),
)
</script>

<template>
  <GhostLineChart
    v-if="isLine"
    v-bind="shared"
    :reference-lines="lines"
    :reference-points="marks"
    area
    x-label="Day"
    y-label="Requests"
  />
  <GhostLineChart
    v-else-if="chart === 'crossed'"
    class="my-chart"
    label="Requests by day"
    :points="points"
    :series="crossing"
    :y-domain="[0, 12]"
    :reference-lines="[{ value: 8, label: 'Limit' }]"
    :reference-bands="bands"
    :reference-points="marks"
  />
  <GhostComboChart
    v-else-if="chart === 'combo'"
    class="my-chart plain-chart"
    label="Requests by day"
    :points="points"
    :bars="series.slice(0, 2)"
    :lines="series.slice(2, 3)"
    interactive-legend
  />
  <GhostScatterChart
    v-else-if="chart === 'scatter'"
    class="my-chart plain-chart"
    label="Shops"
    x-label="Visitors"
    y-label="Rating"
    size-label="Sales"
    :series="bubbles"
    interactive-legend
  />
  <GhostBarChart
    v-else
    v-bind="shared"
    :reference-lines="lines"
    :orientation="chart === 'rows' ? 'horizontal' : 'vertical'"
    :style="{ '--ghost-bar-chart-rows': points.length }"
    point-label="Day"
    value-label="Requests"
  />
</template>

<style>
.plain-chart [data-part='plot'] {
  block-size: 20rem;
}
.plain-chart [data-series-index='0'] {
  color: var(--ghost-chart-series-0);
}
.plain-chart [data-series-index='1'] {
  color: var(--ghost-chart-series-1);
}
.plain-chart [data-dimmed] {
  opacity: 0.25;
  transition: opacity 150ms;
}
</style>
