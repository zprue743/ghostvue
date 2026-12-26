<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostComboChart,
  type BarChartPoint,
  type BarChartSeries,
  type GhostComboChartActivation,
  type GhostComboChartExposed,
  type GhostComboChartMeasuredObservation,
  type GhostComboChartMessages,
  type LineChartSeries,
} from '../src'

import { markUsed } from './mark-used'

// Application records with fields of their own, different ones in each list.
interface Week extends BarChartPoint {
  readonly startsOn: string
}
interface TeamBar extends BarChartSeries {
  readonly teamId: string
}
interface RateLine extends LineChartSeries {
  readonly metric: number
}
const weeks: readonly Week[] = [
  { key: 'w1', label: 'Week 1', startsOn: '2026-01-05' },
]
const deploys: readonly TeamBar[] = [
  {
    key: 'deploys',
    label: 'Deployments',
    teamId: 'platform',
    pattern: 'solid',
    values: [{ pointKey: 'w1', value: 12 }],
  },
]
const rates: readonly RateLine[] = [
  {
    key: 'errors',
    label: 'Error rate',
    metric: 7,
    dash: 'dashed',
    values: [{ pointKey: 'w1', value: 2.1 }],
  },
]
const hidden = ref<readonly string[]>([])
const open = ref(false)
const chart = ref<GhostComboChartExposed | null>(null)

type Measured = GhostComboChartMeasuredObservation<TeamBar, RateLine, Week>

// `kind` narrows the record without a cast.
const own = (observation: Measured): string =>
  observation.kind === 'bar'
    ? observation.series.teamId
    : observation.series.metric.toFixed()
function onActivate(
  activation: GhostComboChartActivation<TeamBar, RateLine, Week>,
): void {
  if (activation.kind === 'bar') markUsed(activation.series.teamId)
  else {
    const metric: number = activation.series.metric
    markUsed(metric)
    // @ts-expect-error A line has no field of the bars.
    markUsed(activation.series.teamId)
  }
  markUsed(activation.point.startsOn)
  chart.value?.focusPoint(activation, { origin: activation.origin })
}
const messages: Partial<GhostComboChartMessages> = {
  cellName: ({ kind, point }, valueText, total) =>
    `${kind} ${point.label} ${valueText} ${total?.text ?? ''}`,
  legendItem: (series, axis) => `${series}, ${axis}`,
}
</script>

<template>
  <GhostComboChart
    ref="chart"
    v-model:hidden-series="hidden"
    v-model:values-table-open="open"
    class="releases"
    label="Releases"
    :points="weeks"
    :bars="deploys"
    :lines="rates"
    :value-axis="{
      label: 'Deployments',
      domain: [0, 20],
      formatValue: (value, observation) =>
        `${value} ${observation ? own(observation) : ''}`,
    }"
    :line-axis="{
      label: 'Errors',
      formatValue: (value, observation) =>
        observation?.kind === 'line'
          ? `${value} ${observation.series.metric}`
          : String(value),
    }"
    :activatable="(observation) => own(observation) !== ''"
    :opened-point="{ seriesKey: 'errors', pointKey: 'w1' }"
    :messages="messages"
    bar-layout="grouped"
    linked-point="w1"
    dir="rtl"
    interactive-legend
    default-values-table-open
    @activate="onActivate"
    @inspect="(point) => markUsed(point?.pointKey)"
  >
    <template #readout="{ point, rows, total, activeSeriesKey }">
      {{ point.startsOn }} {{ total?.text }} {{ activeSeriesKey }}
      <template v-for="row in rows" :key="row.seriesIndex">
        <i v-if="row.kind === 'bar'"
          >{{ row.series.teamId }} {{ row.pattern }}</i
        >
        <i v-else>{{ row.series.metric.toFixed() }} {{ row.dash }}</i>
      </template>
    </template>
    <template #empty>Nothing yet</template>
  </GhostComboChart>
  <!-- @vue-expect-error Percent would need another axis for the lines. -->
  <GhostComboChart
    label="Releases"
    :points="weeks"
    :bars="deploys"
    :lines="rates"
    bar-layout="percent"
  />
  <!-- @vue-expect-error Both lists are required, also when one is empty. -->
  <GhostComboChart label="Releases" :points="weeks" :bars="deploys" />
</template>
