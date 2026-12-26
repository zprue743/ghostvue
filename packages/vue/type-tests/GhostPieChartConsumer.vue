<script setup lang="ts">
import {
  GhostPieChart,
  type GhostPieChartMessages,
  type GhostPieChartProps,
  type GhostPieChartSlice,
  type GhostPieChartTotal,
} from '../src'

import { markUsed } from './mark-used'

// Application records with fields of their own and a missing value.
interface Team extends GhostPieChartSlice {
  readonly lead: string
}
const teams: readonly Team[] = [
  { key: 'platform', label: 'Platform', value: 18, lead: 'ada' },
  { key: 'design', label: 'Design', value: null, lead: 'max', pattern: 'dots' },
]
const messages: Partial<GhostPieChartMessages> = {
  incompleteTotal: (value) => `${value} so far`,
}
const props: GhostPieChartProps = { label: 'Hours', slices: teams }
const centerText = (total: GhostPieChartTotal): string =>
  total.incomplete ? total.text : String(total.value ?? 0)

markUsed(props)
</script>

<template>
  <GhostPieChart label="Hours" :slices="teams" />
  <GhostPieChart
    id="hours"
    class="hours"
    label="Hours"
    shape="pie"
    :slices="teams"
    :format-value="(value) => value.toFixed(1)"
    :messages="messages"
    locale="de-DE"
  >
    <template #center="{ total }">{{ centerText(total) }}</template>
    <template #empty>Nothing yet</template>
  </GhostPieChart>
  <!-- @vue-expect-error The label is required: it is the table's caption. -->
  <GhostPieChart :slices="teams" />
  <!-- @vue-expect-error There are two shapes. -->
  <GhostPieChart label="Hours" :slices="teams" shape="gauge" />
</template>
