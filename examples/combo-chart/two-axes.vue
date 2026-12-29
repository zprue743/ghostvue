<script setup lang="ts">
import '@ghostvue/themes/recipes/combo-chart.css'

import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

import {
  GhostComboChart,
  type BarChartPoint,
  type BarChartSeries,
  type GhostComboChartActivation,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * Two units, so the line has an axis of its own. Its title, the legend and the
 * unit in every value say which numbers belong to it.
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

const perThousand = (value: number) => `${value.toFixed(1)} per 1,000`
/* The ticks stand under the title, which has the unit already. */
const rateText = (value: number, observation?: object) =>
  observation ? perThousand(value) : value.toFixed(1)

/* Titles take 16 pixels at each side, which a phone needs for the columns. The
 * unit stays in the values, and the legend names what the title would. */
const wide = ref(true)
let query: MediaQueryList | undefined
const update = () => {
  wide.value = query?.matches ?? true
}
onMounted(() => {
  query = window.matchMedia('(min-width: 40rem)')
  query.addEventListener('change', update)
  update()
})
onBeforeUnmount(() => query?.removeEventListener('change', update))

const valueAxis = computed(() => ({
  label: wide.value ? 'Deployments' : '',
}))
const lineAxis = computed(() => ({
  label: wide.value ? 'Errors per 1,000 requests' : '',
  formatValue: rateText,
}))

const opened = shallowRef<GhostComboChartActivation>()
</script>

<template>
  <div class="chart-page ghost-themed-scope">
    <p>
      Teams deployed three times as often, and the error rate did not go up with
      it. Week 7 was an outage at a provider.
    </p>
    <GhostComboChart
      class="chart"
      label="Deployments and error rate"
      :points="weeks"
      :bars="deployments"
      :lines="errors"
      :value-axis="valueAxis"
      :line-axis="lineAxis"
      :opened-point="opened"
      activatable
      @activate="opened = $event"
    />
    <p role="status">
      <template v-if="opened">
        {{ opened.kind === 'bar' ? 'Deployments in' : 'Errors in' }}
        {{ opened.point.label }}:
        {{
          opened.kind === 'bar'
            ? `${opened.value} releases`
            : perThousand(opened.value)
        }}.
      </template>
      <template v-else>
        Press Enter on a value, or click it, to see its week here.
      </template>
    </p>
  </div>
</template>

<style scoped>
/* Only the page around the chart. The recipe has the look of the chart. */
.chart-page {
  color: var(--ghost-surface-fg, CanvasText);
  container-type: inline-size;
  display: block;
  font-size: 0.875rem;
  max-inline-size: 60rem;
}
/* On a phone with large text, two axes leave little room for the bars. */
@container (max-width: 16rem) {
  .chart {
    --ghost-combo-chart-line-axis-size: 2rem;
  }
}
</style>
