<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'

import {
  GhostBarChart,
  GhostComboChart,
  GhostLineChart,
  GhostScatterChart,
  type GhostLineChartProps,
} from '@ghostvue/vue'

/*
 * Browser fixture for the values table and the legend of the charts
 * (tests/e2e/chart-values-table.spec.ts). A `chart-options` event changes the
 * options, so a test can do it while focus is in the chart, which a control on
 * the page would take away.
 */
defineProps<{ chart: string }>()

type Options = Pick<
  GhostLineChartProps,
  'valuesTable' | 'defaultValuesTableOpen' | 'interactiveLegend'
> & { oneSeries?: boolean }

const options = shallowRef<Options>({})
function change(event: Event): void {
  const { detail } = event as CustomEvent<Options>
  options.value = { ...options.value, ...detail }
}
onMounted(() => {
  window.addEventListener('chart-options', change)
})
onBeforeUnmount(() => {
  window.removeEventListener('chart-options', change)
})

// Short labels, so they fit under a chart of 168 pixels.
const points = ['W1', 'W2', 'W3', 'W4'].map((label, i) => ({
  key: `w${String(i + 1)}`,
  label,
}))
const teams = [
  { key: 'platform', label: 'Platform', counts: [4, 5, 7, 6] },
  { key: 'design', label: 'Design', counts: [2, 1, 3, 2] },
]
const series = teams.map(({ key, label, counts }) => ({
  key,
  label,
  values: counts.map((value, i) => ({ pointKey: `w${String(i + 1)}`, value })),
}))
const dots = teams.map(({ key, label, counts }) => ({
  key,
  label,
  points: counts.map((y, i) => ({
    key: `w${String(i + 1)}`,
    label: `${label} ${String(i + 1)}`,
    x: i,
    y,
  })),
}))
const shown = <T,>(list: readonly T[]) =>
  options.value.oneSeries ? list.slice(0, 1) : list

const shared = () => {
  const props: Options = { ...options.value }
  delete props.oneSeries
  return { class: 'chart', label: 'Closures', activatable: true, ...props }
}
</script>

<template>
  <h1>Closures by week</h1>
  <GhostLineChart
    v-if="chart === 'line'"
    v-bind="shared()"
    :points="points"
    :series="shown(series)"
  />
  <GhostBarChart
    v-else-if="chart === 'bar'"
    v-bind="shared()"
    :points="points"
    :series="shown(series)"
  />
  <GhostComboChart
    v-else-if="chart === 'combo'"
    v-bind="shared()"
    class="plain-chart"
    :points="points"
    :bars="series.slice(0, 1)"
    :lines="options.oneSeries ? [] : series.slice(1)"
  />
  <GhostScatterChart
    v-else
    v-bind="shared()"
    class="plain-chart"
    x-label="Week"
    y-label="Closed"
    :series="shown(dots)"
  />
  <button type="button">After the chart</button>
</template>

<style>
h1 {
  font-size: 1rem;
  margin: 0;
}
/* The combo and scatter charts have no recipe. */
.plain-chart [data-part='plot'] {
  block-size: 20rem;
}
</style>
