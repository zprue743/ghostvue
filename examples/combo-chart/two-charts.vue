<script setup lang="ts">
import '@ghostvue/themes/recipes/bar-chart.css'
import '@ghostvue/themes/recipes/line-chart.css'
import { ref } from 'vue'

import {
  GhostBarChart,
  GhostLineChart,
  type BarChartPoint,
  type BarChartSeries,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * The numbers of the chart with two axes, in two charts. They are linked by
 * week, each has its own scale from 0, and nothing suggests that the line and
 * the columns meet anywhere.
 */

const weeks: BarChartPoint[] = Array.from({ length: 12 }, (_, i) => ({
  key: `week-${String(i + 1)}`,
  label: `Week ${String(i + 1)}`,
}))
const values = (numbers: readonly number[]) =>
  weeks.flatMap(({ key }, i) => {
    const value = numbers[i]
    return value === undefined ? [] : [{ pointKey: key, value }]
  })

const deployments: BarChartSeries[] = [
  {
    key: 'deployments',
    label: 'Deployments',
    values: values([14, 18, 17, 22, 26, 31, 29, 34, 33, 38, 41, 44]),
  },
]
const errors: LineChartSeries[] = [
  {
    key: 'errors',
    label: 'Error rate',
    values: values([2.4, 2.1, 2.6, 2.2, 1.9, 2.3, 3.8, 2.2, 1.8, 2, 1.7, 1.9]),
  },
]

const week = ref<string>()
</script>

<template>
  <div class="two-charts ghost-themed-scope">
    <figure>
      <figcaption>Deployments</figcaption>
      <GhostBarChart
        label="Deployments"
        :points="weeks"
        :series="deployments"
        :linked-point="week"
        @inspect="week = $event?.pointKey"
      />
    </figure>
    <figure>
      <figcaption>Error rate</figcaption>
      <GhostLineChart
        label="Error rate"
        :points="weeks"
        :series="errors"
        :format-value="(value) => value.toFixed(1)"
        y-label="Errors per 1,000 requests"
        direct-labels="never"
        :linked-point="week"
        @inspect="week = $event?.pointKey"
      />
    </figure>
  </div>
</template>

<style scoped>
.two-charts {
  display: grid;
  gap: 1rem;
  max-inline-size: 60rem;
  /* Room for the last week's label, which is centered on the end of the plot. */
  padding-inline-end: 1rem;
}
.two-charts figure {
  margin: 0;
}
.two-charts figcaption {
  font-weight: 600;
}
</style>
