<script setup lang="ts">
import { nextTick, ref, shallowRef } from 'vue'

import {
  GhostBarChart,
  type BarChartActivation,
  type BarChartExposed,
  type BarChartLayout,
  type BarChartMeasuredObservation,
  type BarChartMessages,
  type BarChartPattern,
  type BarChartPoint,
  type BarChartPointRef,
  type BarChartReadoutSlotProps,
  type BarChartReferenceBand,
  type BarChartReferenceLine,
  type BarChartSeries,
  type LineChartSeries,
} from '../src'

import { markUsed } from './mark-used'

/* TSeries and TPoint flow from `series` and `points` to every callback. */
interface Severity extends BarChartSeries {
  readonly level: number
}

interface Scan extends BarChartPoint {
  readonly scanId: number
}

const points: Scan[] = [{ key: 'scan-1', label: 'Scan 1', scanId: 1 }]
const series = shallowRef<Severity[]>([
  {
    key: 'high',
    label: 'High',
    level: 2,
    values: [{ pointKey: 'scan-1', value: 4 }],
    pattern: 'dots',
  },
])
const chart = ref<BarChartExposed | null>(null)
const tableOpen = ref(false)
const layout = ref<BarChartLayout>('grouped')
const hiddenKeys = ref<string[]>([])
const linkedKey = ref<string>()
const opened = shallowRef<BarChartActivation<Severity, Scan> | undefined>()

function onActivate(activation: BarChartActivation<Severity, Scan>): void {
  const level: number = activation.series.level
  const scanId: number = activation.point.scanId
  const value: number = activation.value
  markUsed(level, scanId, value)
  opened.value = activation
  // A BarChartActivation is a BarChartPointRef: it returns focus directly.
  void nextTick(() => {
    if (!chart.value?.focusPoint(activation, { origin: activation.origin })) {
      chart.value?.focusPlot()
    }
  })
}

function activatable(
  observation: BarChartMeasuredObservation<Severity, Scan>,
): boolean {
  // `value` is a number for measured observations.
  return observation.value > 0 && observation.series.level > 0
}

function formatValue(
  value: number,
  observation?: BarChartMeasuredObservation<Severity, Scan>,
): string {
  return observation
    ? `${String(value)} (${String(observation.point.scanId)})`
    : String(value)
}

function readoutText(props: BarChartReadoutSlotProps<Severity, Scan>): string {
  const patterns: BarChartPattern[] = props.rows.map((row) => row.pattern)
  const share: number | undefined = props.rows[0]?.share
  return `${patterns.join()} ${String(share)} ${props.total?.text ?? ''}`
}

const messages: Partial<BarChartMessages> = {
  noData: 'Not scanned',
  cellName: (observation, valueText, total) =>
    `${observation.series.label} ${valueText} ${total?.text ?? ''}`,
}

const targets: BarChartReferenceLine[] = [{ value: 10, label: 'Target' }]
const ranges: BarChartReferenceBand[] = [{ from: 2, to: 6, label: 'Usual' }]

// One dataset fits both charts.
const lineSeries: LineChartSeries[] = [
  { key: 'a', label: 'A', values: [], marker: 'circle' },
]

// @ts-expect-error Keys are strings, never indexes.
const badRef: BarChartPointRef = { seriesKey: 0, pointKey: 1 }

const badSeries: BarChartSeries = {
  key: 'a',
  label: 'A',
  values: [],
  // @ts-expect-error Unknown pattern.
  pattern: 'zigzag',
}

markUsed(readoutText, badRef, badSeries)
</script>

<template>
  <GhostBarChart
    ref="chart"
    v-model:values-table-open="tableOpen"
    label="Findings by severity"
    :points="points"
    :series="series"
    orientation="horizontal"
    :activatable="activatable"
    :format-value="formatValue"
    :opened-point="opened"
    :messages="messages"
    :totals="false"
    point-label="Scan"
    value-label="Findings"
    :value-domain="[0, 20]"
    dir="rtl"
    class="chart"
    @activate="onActivate"
  >
    <template #readout="{ point, rows, total, activeSeriesKey }"
      >{{ point.scanId }} {{ rows[0]?.series.level }} {{ total?.text }}
      {{ activeSeriesKey }}</template
    >
    <template #empty>Nothing to chart</template>
  </GhostBarChart>

  <GhostBarChart
    label="Read-only"
    :points="points"
    :series="lineSeries"
    :activatable="false"
    values-table="visible"
    :initial-size="{ width: 375, height: 280 }"
  />

  <GhostBarChart
    v-model:hidden-series="hiddenKeys"
    label="Legend and link"
    :points="points"
    :series="series"
    :linked-point="linkedKey"
    interactive-legend
    :layout="layout"
    :reference-lines="targets"
    :reference-bands="ranges"
    value-labels
    :totals="undefined"
    @inspect="linkedKey = $event?.pointKey"
  />

  <!-- @vue-expect-error points is required. -->
  <GhostBarChart label="Missing points" :series="series" />

  <!-- @vue-expect-error layout accepts only stacked, grouped or percent. -->
  <GhostBarChart
    label="Bad"
    :points="points"
    :series="series"
    layout="overlaid"
  />

  <!-- @vue-expect-error orientation accepts only vertical or horizontal. -->
  <GhostBarChart
    label="Bad"
    :points="points"
    :series="series"
    orientation="diagonal"
  />
</template>
