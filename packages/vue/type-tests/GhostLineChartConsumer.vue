<script setup lang="ts">
import { nextTick, ref, shallowRef, useTemplateRef } from 'vue'

import {
  GhostLineChart,
  chartToPng,
  chartToSvg,
  type ChartImageOptions,
  type GhostScatterChartExposed,
  type LineChartActivation,
  type LineChartExposed,
  type LineChartMeasuredObservation,
  type LineChartMessages,
  type LineChartPoint,
  type LineChartPointRef,
  type LineChartReadoutSlotProps,
  type LineChartReferenceLine,
  type LineChartReferenceLineText,
  type LineChartSeries,
} from '../src'

import { markUsed } from './mark-used'

/* TSeries and TPoint flow from `series` and `points` to every callback. */
interface Team extends LineChartSeries {
  readonly teamId: string
}

interface Week extends LineChartPoint {
  readonly start: string
}

const points: Week[] = [
  { key: '2027-W01', label: 'Week 1', start: '2027-01-04' },
]
const series = shallowRef<Team[]>([
  {
    key: 'platform',
    label: 'Platform',
    teamId: 'T-1',
    values: [{ pointKey: '2027-W01', value: 4 }],
  },
])
const chart = ref<LineChartExposed | null>(null)
const tableOpen = ref(false)
const hiddenKeys = ref<string[]>([])
const linkedKey = ref<string>()
const opened = shallowRef<LineChartActivation<Team, Week> | undefined>()

function onActivate(activation: LineChartActivation<Team, Week>): void {
  const team: string = activation.series.teamId
  const start: string = activation.point.start
  const value: number = activation.value
  markUsed(team, start, value)
  opened.value = activation
  // A LineChartActivation is a LineChartPointRef: it returns focus directly.
  void nextTick(() => {
    if (!chart.value?.focusPoint(activation, { origin: activation.origin })) {
      chart.value?.focusPlot()
    }
  })
}

function activatable(
  observation: LineChartMeasuredObservation<Team, Week>,
): boolean {
  // `value` is a number for measured observations.
  return observation.value > 0 && observation.series.teamId !== ''
}

// The records of the app reach the address, and a value may have none.
function valueHref({
  series,
  point,
}: LineChartMeasuredObservation<Team, Week>): string | undefined {
  return series.teamId === '' ? undefined : `/${series.teamId}/${point.start}`
}

function formatValue(
  value: number,
  observation?: LineChartMeasuredObservation<Team, Week>,
): string {
  return observation
    ? `${String(value)} (${observation.point.start})`
    : String(value)
}

function readoutText(props: LineChartReadoutSlotProps<Team, Week>): string {
  return props.rows.map((row) => `${row.series.teamId} ${row.text}`).join()
}

const messages: Partial<LineChartMessages> = {
  noData: 'No closures',
  cellName: (observation, valueText) =>
    `${observation.series.label} ${observation.point.label} ${valueText}`,
}

// Application records may extend the reference line type.
interface Limit extends LineChartReferenceLine {
  readonly policyId: string
}
const limits: readonly Limit[] = [
  { value: 8, label: 'Capacity', policyId: 'P-1' },
]

const limitMessages: Partial<LineChartMessages> = {
  referenceLineSummary: (lines: readonly LineChartReferenceLineText[]) =>
    lines.map(({ line, valueText }) => `${line.label}: ${valueText}`).join(),
}
const writeLimits: LineChartMessages['referenceLineSummary'] = (lines) =>
  String(lines[0]?.line.value)

// @ts-expect-error A reference line needs a label.
const unlabelled: LineChartReferenceLine = { value: 8 }

// @ts-expect-error A reference value is a number.
const textValue: LineChartReferenceLine = { value: '8', label: 'Capacity' }

// Application records reach `pointPosition` without a cast.
function startOf(week: Week): number {
  return Date.parse(week.start)
}

const ref1: LineChartPointRef = { seriesKey: 'platform', pointKey: '2027-W01' }

// @ts-expect-error Keys are strings, never indexes.
const badRef: LineChartPointRef = { seriesKey: 0, pointKey: 1 }

const badSeries: LineChartSeries = {
  key: 'a',
  label: 'A',
  // @ts-expect-error A missing observation has no entry; there is no null value.
  values: [{ pointKey: 'p', value: null }],
}

markUsed(readoutText, ref1, badRef, badSeries)
markUsed(writeLimits, unlabelled, textValue)

/* The image functions take the ref of any of the four charts, or an element. */
const lineChart = useTemplateRef<LineChartExposed>('chart')
const scatterChart = shallowRef<GhostScatterChartExposed | null>(null)
const imageOptions: ChartImageOptions = { title: 'Closures', legend: false }

async function save(element: HTMLElement): Promise<void> {
  // @ts-expect-error The ref is null until the chart is mounted.
  chartToSvg(lineChart.value)
  if (!lineChart.value || !scatterChart.value) return
  const svg: string = chartToSvg(lineChart.value, imageOptions)
  const png: Blob = await chartToPng(scatterChart.value, { scale: 3 })
  markUsed(svg, png, chartToSvg(element, { background: 'white' }))
  // @ts-expect-error A string is not a chart.
  chartToSvg('#chart')
}
markUsed(save)
</script>

<template>
  <GhostLineChart
    ref="chart"
    v-model:values-table-open="tableOpen"
    label="Weekly issue closures by team"
    :points="points"
    :series="series"
    :activatable="activatable"
    :get-value-href="valueHref"
    :format-value="formatValue"
    :opened-point="opened"
    :messages="messages"
    x-label="Week"
    y-label="Issues closed"
    :y-domain="[0, 20]"
    :point-position="startOf"
    dir="rtl"
    class="chart"
    @activate="onActivate"
  >
    <template #readout="{ point, rows, activeSeriesKey }"
      >{{ point.start }} {{ rows[0]?.series.teamId }}
      {{ activeSeriesKey }}</template
    >
    <template #empty>Nothing to chart</template>
  </GhostLineChart>

  <GhostLineChart
    label="Read-only"
    :points="points"
    :series="series"
    :activatable="false"
    :reference-lines="limits"
    :messages="limitMessages"
    values-table="visible"
    direct-labels="never"
    :initial-size="{ width: 375, height: 280 }"
  />

  <GhostLineChart
    label="Inferred point"
    :points="points"
    :series="series"
    :point-position="(week) => Date.parse(week.start)"
  />

  <!-- @vue-expect-error a position is a number, not a date text. -->
  <GhostLineChart
    label="Bad position"
    :points="points"
    :series="series"
    :point-position="(week) => week.start"
  />

  <GhostLineChart
    label="Area and step"
    :points="points"
    :series="series"
    curve="step"
    area
  />

  <GhostLineChart
    label="Bands and marks"
    :points="points"
    :series="series"
    :reference-bands="[{ from: 2, to: 6, label: 'Normal' }]"
    :reference-points="[{ pointKey: '2027-W01', label: 'Outage' }]"
    :messages="{
      referenceBandSummary: (bands) =>
        bands.map((entry) => entry.fromText + entry.band.label).join(),
      referencePointSummary: (marks) =>
        marks.map((entry) => entry.mark.label + entry.point.label).join(),
    }"
  />

  <!-- @vue-expect-error a band needs both ends. -->
  <GhostLineChart
    label="Open band"
    :points="points"
    :series="series"
    :reference-bands="[{ from: 2, label: 'Normal' }]"
  />

  <GhostLineChart
    v-model:hidden-series="hiddenKeys"
    label="Legend and link"
    :points="points"
    :series="series"
    :linked-point="linkedKey"
    :default-hidden-series="['design']"
    interactive-legend
    @inspect="linkedKey = $event?.pointKey"
  />

  <!-- @vue-expect-error hidden series are named by key, not by position. -->
  <GhostLineChart
    label="Bad hidden series"
    :points="points"
    :series="series"
    :hidden-series="[0]"
  />

  <!-- @vue-expect-error smooth curves are not drawn. -->
  <GhostLineChart
    label="Bad curve"
    :points="points"
    :series="series"
    curve="smooth"
  />

  <!-- @vue-expect-error series is required. -->
  <GhostLineChart label="Missing series" :points="points" />

  <!-- @vue-expect-error a reference line needs a label. -->
  <GhostLineChart
    label="Bad limit"
    :points="points"
    :series="series"
    :reference-lines="[{ value: 8 }]"
  />

  <!-- @vue-expect-error valuesTable accepts only toggle or visible. -->
  <GhostLineChart
    label="Bad"
    :points="points"
    :series="series"
    values-table="hidden"
  />
</template>
