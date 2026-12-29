<script setup lang="ts">
import { computed } from 'vue'

import {
  GhostBarChart,
  GhostBulletChart,
  GhostComboChart,
  GhostHeatmap,
  GhostLineChart,
  GhostPieChart,
  GhostScatterChart,
  GhostSparkline,
  type BarChartSeries,
  type GhostBulletChartSegment,
  type GhostPieChartSlice,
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
 * reference labels, `slices` a pie chart with the most slices it is meant for,
 * `all` one chart for each recipe, and `slotted` charts in the empty text of
 * others.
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

const lines: LineChartReferenceLine[] = [{ value: 13, label: 'Limit' }]
const barLines: LineChartReferenceLine[] = [{ value: 24, label: 'Limit' }]
const bands: LineChartReferenceBand[] = [{ from: 2, to: 5, label: 'Usual' }]
const marks: LineChartReferencePoint[] = [{ pointKey: 'thu', label: 'Release' }]

const kinds = [
  'line',
  'bar',
  'combo',
  'scatter',
  'bullet',
  'pie',
  'heatmap',
  'sparkline',
]
const shown = computed(() => (props.chart === 'all' ? kinds : [props.chart]))

const shared = {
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

const bubbles: GhostScatterChartSeries[] = rows.map(([label], seriesIndex) => ({
  key: label.toLowerCase(),
  label,
  points: [1, 2, 3, 4].map((n) => ({
    key: String(n),
    label: `Shop ${String(n)}`,
    x: n * 10 + seriesIndex * 2,
    y: ((n * 7) % 5) + seriesIndex,
    size: n * 20,
  })),
}))

const segments: GhostBulletChartSegment[] = [
  ...rows.map(([label], i) => ({ key: label, label, value: 9 - i })),
  { key: 'fax', label: 'Fax', value: undefined },
]
const slices: GhostPieChartSlice[] = Array.from({ length: 12 }, (_, i) => ({
  key: String(i),
  label: `Team ${String(i + 1)}`,
  value: 20 - i,
}))
</script>

<template>
  <template v-for="kind in shown" :key="kind">
    <GhostLineChart
      v-if="kind === 'line'"
      v-bind="shared"
      class="my-chart"
      :reference-lines="lines"
      :reference-points="marks"
      area
      x-label="Day"
      y-label="Requests"
    />
    <GhostLineChart
      v-else-if="kind === 'crossed'"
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
      v-else-if="kind === 'combo'"
      class="my-chart"
      label="Requests by day"
      :points="points"
      :bars="series.slice(0, 2)"
      :lines="series.slice(2)"
      interactive-legend
      values-table-open
      activatable
      :opened-point="shared['opened-point']"
    />
    <GhostScatterChart
      v-else-if="kind === 'scatter'"
      class="my-chart"
      label="Shops"
      x-label="Visitors"
      y-label="Rating"
      size-label="Sales"
      :series="bubbles"
      interactive-legend
      values-table-open
      activatable
      :opened-point="{ seriesKey: 'mail', pointKey: '3' }"
    />
    <GhostBulletChart
      v-else-if="kind === 'bullet'"
      class="my-chart"
      label="Requests by channel"
      :segments="segments"
      :target="{ label: 'Goal', value: 40 }"
      :ranges="[
        { to: 20, label: 'Low' },
        { to: 45, label: 'Usual' },
      ]"
    />
    <GhostPieChart
      v-else-if="kind === 'pie' || kind === 'slices'"
      class="my-chart"
      label="Hours by team"
      :slices="kind === 'pie' ? slices.slice(0, 5) : slices"
    />
    <template v-else-if="kind === 'slotted'">
      <component
        :is="outer"
        v-for="(outer, i) in [GhostPieChart, GhostBulletChart, GhostHeatmap]"
        :key="i"
        class="my-chart"
        label="Nothing yet"
        :slices="[]"
        :segments="[]"
        :points="[]"
        :series="[]"
        series-label="Channel"
      >
        <template #empty>
          <GhostScatterChart
            label="Shops"
            x-label="Visitors"
            y-label="Rating"
            :series="bubbles"
            values-table-open
          />
          <GhostHeatmap
            label="Requests by channel and day"
            :points="points"
            :series="series"
            series-label="Channel"
          />
          <GhostPieChart label="Hours by team" :slices="slices" />
          <GhostBulletChart label="Requests by channel" :segments="segments" />
        </template>
      </component>
    </template>
    <GhostHeatmap
      v-else-if="kind === 'heatmap'"
      class="my-chart"
      label="Requests by channel and day"
      :points="points"
      :series="series"
      series-label="Channel"
      activatable
      :opened-point="shared['opened-point']"
    />
    <GhostSparkline
      v-else-if="kind === 'sparkline'"
      class="my-chart"
      label="Requests"
      :values="[12, 9, 14, null, 11]"
    />
    <GhostBarChart
      v-else
      v-bind="shared"
      class="my-chart"
      :reference-lines="barLines"
      :orientation="kind === 'rows' ? 'horizontal' : 'vertical'"
      :style="{ '--ghost-bar-chart-rows': points.length }"
      point-label="Day"
      value-label="Requests"
    />
  </template>
</template>
