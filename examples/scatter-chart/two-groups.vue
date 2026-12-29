<script setup lang="ts">
import '@ghostvue/themes/recipes/scatter-chart.css'

import { GhostScatterChart, type GhostScatterChartSeries } from '@ghostvue/vue'

/*
 * Two groups of records, each at its own two numbers. The sentence above the
 * chart says what the cloud shows, because its shape is not put into words for
 * someone who cannot see it.
 */

/** Lines changed and hours to review of each change, by its issue key. */
const group = (
  key: string,
  label: string,
  records: Record<string, readonly [lines: number, hours: number]>,
): GhostScatterChartSeries => ({
  key,
  label,
  points: Object.entries(records).map(([id, [x, y]]) => ({
    key: id,
    label: id,
    x,
    y,
  })),
})

const series = [
  group('platform', 'Platform', {
    'GV-1041': [120, 3],
    'GV-1042': [40, 1],
    'GV-1045': [85, 4],
    'GV-1046': [210, 7],
    'GV-1050': [330, 12],
    'GV-1052': [160, 5],
    'GV-1053': [505, 26],
    'GV-1057': [620, 31],
    'GV-1060': [270, 9],
    'GV-1061': [18, 2],
    'GV-1066': [440, 25],
    'GV-1070': [890, 52],
  }),
  group('design', 'Design', {
    'GV-1043': [30, 2],
    'GV-1044': [140, 9],
    'GV-1047': [230, 14],
    'GV-1049': [75, 5],
    'GV-1051': [310, 18],
    'GV-1055': [410, 28],
    'GV-1058': [120, 7],
    'GV-1062': [560, 39],
    'GV-1064': [190, 11],
  }),
]
</script>

<template>
  <div class="chart-page ghost-themed-scope">
    <p>
      Changes of more than 400 lines took over a day to review in both teams.
      Design needed more time than Platform for a change of the same size.
    </p>
    <GhostScatterChart
      class="chart"
      label="Review time by change size"
      x-label="Lines changed"
      y-label="Hours to review"
      :series="series"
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
