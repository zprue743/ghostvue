<script setup lang="ts">
import { computed } from 'vue'

import {
  GhostBarChart,
  GhostLineChart,
  type BarChartSeries,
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
 * The `my-chart` class only gives the cascade test a single-class consumer
 * selector to aim at.
 */
const props = defineProps<{ chart: string }>()

const points: LineChartPoint[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(
  (label) => ({ key: label.toLowerCase(), label }),
)
const rows: [label: string, values: (number | undefined)[]][] = [
  ['Mail', [12, 9, 14, 8, 11]],
  ['Chat', [6, 7, undefined, 9, 10]],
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
