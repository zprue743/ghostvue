<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostHeatmap,
  type GhostHeatmapActivation,
  type GhostHeatmapExposed,
  type GhostHeatmapLevel,
  type GhostHeatmapMessages,
  type LineChartMeasuredObservation,
  type LineChartPoint,
  type LineChartSeries,
} from '../src'

import { markUsed } from './mark-used'

// Application records with fields of their own.
interface Hour extends LineChartPoint {
  readonly startsAt: number
}
interface Service extends LineChartSeries {
  readonly owner: string
}
const hours: readonly Hour[] = [{ key: '9', label: '09:00', startsAt: 9 }]
const services: readonly Service[] = [
  {
    key: 'search',
    label: 'Search',
    owner: 'Discovery',
    values: [{ pointKey: '9', value: 340 }],
  },
]
const heatmap = ref<GhostHeatmapExposed | null>(null)

const owned = (cell: LineChartMeasuredObservation<Service, Hour>): boolean =>
  cell.value > 200 && cell.series.owner !== '' && cell.point.startsAt > 8

function onActivate(activation: GhostHeatmapActivation<Service, Hour>): void {
  const owner: string = activation.series.owner
  const startsAt: number = activation.point.startsAt
  const value: number = activation.value
  markUsed(owner, startsAt, value, heatmap.value?.focusPoint(activation))
}

const range = (level: GhostHeatmapLevel | undefined): string =>
  `${String(level?.from ?? '')}-${String(level?.to ?? '')}`

const messages: Partial<GhostHeatmapMessages> = {
  legendLabel: 'Response time',
  level: (level, from, to) =>
    level.includesTo ? `${from ?? ''} to ${to ?? ''}` : (from ?? ''),
  cellName: ({ series, point }, text) =>
    `${series.label} at ${point.label}: ${text}`,
}

markUsed(owned, onActivate, range, messages)
</script>

<template>
  <GhostHeatmap
    ref="heatmap"
    label="Response time by service and hour"
    :points="hours"
    :series="services"
    series-label="Service"
    :show-values="false"
    :value-domain="[0, 400]"
    :thresholds="[200, 500, 1000]"
    :format-value="
      (value, cell) => `${String(value)} ms ${cell?.series.owner ?? ''}`
    "
    :activatable="owned"
    :opened-point="{ seriesKey: 'search', pointKey: '9' }"
    :messages="messages"
    dir="rtl"
    locale="en-US"
    data-testid="heatmap"
    @activate="onActivate"
  >
    <template #readout="{ series, point, text, level, value }">
      {{ series.owner }} {{ point.startsAt }} {{ text }} {{ range(level) }}
      {{ value?.toFixed(1) }}
    </template>
    <template #empty>Nothing measured</template>
  </GhostHeatmap>
  <!-- @vue-expect-error A heatmap has no value of its own. -->
  <GhostHeatmap label="No data" :points="hours" />
</template>
