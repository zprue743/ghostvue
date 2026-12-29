<script setup lang="ts">
import '@ghostvue/themes/recipes/heatmap.css'

import { computed, ref, shallowRef } from 'vue'

import {
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogOverlay,
  GhostDialogTitle,
} from '@ghostvue/themes'
import {
  GhostHeatmap,
  type GhostHeatmapActivation,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * A new level starts at each limit of the team, so a shade means "over the
 * limit" and not "one fifth of the range". The heatmap hands back the service
 * itself, with its own fields, so the dialog needs no lookup.
 */

interface Service extends LineChartSeries {
  readonly owner: string
}

const days: LineChartPoint[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(
  (label) => ({ key: label, label }),
)

const service = (
  label: string,
  owner: string,
  ...times: (number | undefined)[]
): Service => ({
  key: label,
  label,
  owner,
  values: times.flatMap((value, index) => {
    const pointKey = days[index]?.key
    return value === undefined || pointKey === undefined
      ? []
      : [{ pointKey, value }]
  }),
})

const services = [
  service('Checkout', 'Payments', 182, 195, 1240, 610, 204),
  service('Search', 'Discovery', 340, 355, 372, 348, 361),
  service('Profile', 'Accounts', 96, 104, 99, undefined, 101),
  service('Reports', 'Insights', 820, 905, 1010, 870, 1000),
]

const numbers = ref(true)
const none = ref(false)
const shown = computed(() => (none.value ? [] : services))

type Activation = GhostHeatmapActivation<Service>

const open = ref(false)
const opened = shallowRef<Activation>()
/* Marked only while the dialog shows it. */
const openedPoint = computed(() => (open.value ? opened.value : undefined))

function onActivate(activation: Activation) {
  opened.value = activation
  open.value = true
}
</script>

<template>
  <div class="chart-page ghost-themed-scope">
    <p v-if="!none">
      Checkout went over 1,000 ms on Wednesday. Reports is close to it every
      day.
    </p>
    <GhostHeatmap
      label="Response time by service and day"
      :points="days"
      :series="shown"
      series-label="Service"
      :thresholds="[200, 500, 1000]"
      :format-value="(value) => `${value.toLocaleString('en-US')} ms`"
      :show-values="numbers"
      :opened-point="openedPoint"
      activatable
      @activate="onActivate"
    >
      <template #empty>No service reports its times yet.</template>
    </GhostHeatmap>
    <label>
      <input v-model="numbers" type="checkbox" />
      Show the numbers
    </label>
    <label>
      <input v-model="none" type="checkbox" />
      Before the first service
    </label>
    <GhostDialog v-model:open="open">
      <GhostDialogOverlay />
      <GhostDialogContent>
        <GhostDialogTitle>
          {{ opened?.series.label }} on {{ opened?.point.label }}
        </GhostDialogTitle>
        <GhostDialogDescription>
          {{ opened?.value }} ms. The {{ opened?.series.owner }} team owns this
          service.
        </GhostDialogDescription>
        <GhostDialogClose>Close</GhostDialogClose>
      </GhostDialogContent>
    </GhostDialog>
  </div>
</template>

<style scoped>
/* Only the page around the chart. The recipe has the look of the chart. */
.chart-page {
  background: var(--ghost-surface-bg, Canvas);
  border-radius: var(--ghost-radius-md, 0.375rem);
  color: var(--ghost-surface-fg, CanvasText);
  display: block;
  font-size: 0.875rem;
  max-inline-size: 60rem;
  padding: 0.75rem;
}
</style>
