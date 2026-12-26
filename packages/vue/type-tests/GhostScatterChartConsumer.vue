<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostScatterChart,
  type GhostScatterChartActivation,
  type GhostScatterChartExposed,
  type GhostScatterChartMessages,
  type GhostScatterChartObservation,
  type GhostScatterChartPoint,
  type GhostScatterChartSeries,
} from '../src'

import { markUsed } from './mark-used'

// Application records with fields of their own, on points and on series.
interface Change extends GhostScatterChartPoint {
  readonly author: string
}
interface Team extends GhostScatterChartSeries<Change> {
  readonly lead: string
}
const teams: readonly Team[] = [
  {
    key: 'platform',
    label: 'Platform',
    lead: 'ada',
    marker: 'square',
    points: [
      { key: '1', label: 'GV-1', x: 120, y: 3, size: null, author: 'max' },
    ],
  },
]
const hidden = ref<readonly string[]>([])
const open = ref(false)
const chart = ref<GhostScatterChartExposed | null>(null)

function onActivate(activation: GhostScatterChartActivation<Team>): void {
  const names: string[] = [activation.series.lead, activation.point.author]
  markUsed(names)
  chart.value?.focusPoint(activation, { origin: activation.origin })
}
const byAda = (observation: GhostScatterChartObservation<Team>): boolean =>
  observation.point.author === 'ada' && observation.series.lead !== ''
const messages: Partial<GhostScatterChartMessages> = {
  cellName: ({ point }, measures) =>
    `${point.label}: ${measures.map(({ axis, text }) => `${axis} ${text}`).join()}`,
}
</script>

<template>
  <GhostScatterChart
    ref="chart"
    v-model:hidden-series="hidden"
    v-model:values-table-open="open"
    class="reviews"
    label="Reviews"
    x-label="Lines"
    y-label="Hours"
    size-label="Comments"
    :series="teams"
    :x-domain="[0, 1000]"
    :format-x="(value, point) => `${value} ${point?.author ?? ''}`"
    :activatable="byAda"
    :opened-point="{ seriesKey: 'platform', pointKey: '1' }"
    :messages="messages"
    dir="rtl"
    interactive-legend
    default-values-table-open
    @activate="onActivate"
  >
    <template #readout="{ point, series, measures, overlapping }">
      {{ point.author }} {{ series.lead }} {{ measures.length + overlapping }}
    </template>
    <template #empty>Nothing yet</template>
  </GhostScatterChart>
  <!-- @vue-expect-error Both axes need a title: it is in every name. -->
  <GhostScatterChart label="Reviews" x-label="Lines" :series="teams" />
  <!-- @vue-expect-error A point is named by its series too. -->
  <GhostScatterChart
    label="R"
    x-label="x"
    y-label="y"
    :series="teams"
    :opened-point="{ pointKey: '1' }"
  />
</template>
