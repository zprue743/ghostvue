<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'

import {
  GhostBarChart,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  type BarChartActivation,
  type BarChartLayout,
  type BarChartOrientation,
  type BarChartPoint,
  type BarChartSeries,
} from '@ghostvue/vue'

/*
 * Manual fixture for GhostBarChart (docs/components/bar-chart-spec.md,
 * "Documentation plan"): negative values, both orientations, RTL, a fixed
 * domain that clips, every layout, value labels with a target and a range, the
 * empty state, a GhostDialog opened from activate, and
 * a chart inside a dialog for Escape layering.
 */

const weeks: BarChartPoint[] = [1, 2, 3, 4, 5].map((week) => ({
  key: `w${String(week)}`,
  label: `Week ${String(week)}`,
}))

function values(numbers: readonly number[]) {
  return numbers.map((value, i) => ({ pointKey: `w${String(i + 1)}`, value }))
}

/* Findings added and removed each week. Week 5 only removes. */
const changes: BarChartSeries[] = [
  { key: 'new', label: 'New', values: values([6, 4, 9, 2, 0]) },
  { key: 'reopened', label: 'Reopened', values: values([1, 3, 0, 2, 0]) },
  { key: 'fixed', label: 'Fixed', values: values([-3, -5, -4, -8, -2]) },
  { key: 'accepted', label: 'Accepted', values: values([-1, 0, -2, -1, -4]) },
]

const orientation = ref<BarChartOrientation>('vertical')
const dir = ref<'ltr' | 'rtl'>('ltr')
const clipped = ref(false)
const empty = ref(false)
const annotated = ref(false)
const layout = ref<BarChartLayout>('stacked')
const dialogOpen = ref(false)
const last = shallowRef<BarChartActivation>()

function onActivate(activation: BarChartActivation): void {
  last.value = activation
  dialogOpen.value = true
}

const lastText = computed(() =>
  last.value
    ? `${last.value.series.label}, ${last.value.point.label}: ${String(last.value.value)}`
    : 'None',
)
</script>

<template>
  <section aria-labelledby="bar-chart-heading" class="bar-chart-reference">
    <h2 id="bar-chart-heading">GhostBarChart</h2>
    <fieldset>
      <legend>Bar chart options</legend>
      <label>
        Orientation
        <select v-model="orientation">
          <option value="vertical">Vertical</option>
          <option value="horizontal">Horizontal</option>
        </select>
      </label>
      <label>
        Bar direction
        <select v-model="dir">
          <option value="ltr">LTR</option>
          <option value="rtl">RTL</option>
        </select>
      </label>
      <label>
        Bar layout
        <select v-model="layout">
          <option value="stacked">Stacked</option>
          <option value="grouped">Grouped</option>
          <option value="percent">Percent</option>
        </select>
      </label>
      <label
        ><input v-model="annotated" type="checkbox" /> Value labels, target and
        range</label
      >
      <label
        ><input v-model="clipped" type="checkbox" /> Fixed domain -5 to 5</label
      >
      <label><input v-model="empty" type="checkbox" /> No weeks</label>
    </fieldset>
    <GhostBarChart
      label="Weekly change"
      :points="empty ? [] : weeks"
      :series="changes"
      :orientation="orientation"
      :dir="dir"
      :layout="layout"
      :value-domain="clipped ? [-5, 5] : undefined"
      :value-labels="annotated"
      :reference-lines="annotated ? [{ value: 5, label: 'Target' }] : []"
      :reference-bands="annotated ? [{ from: -4, to: -2, label: 'Usual' }] : []"
      point-label="Week"
      activatable
      @activate="onActivate"
    >
      <template #empty>No weeks to chart.</template>
    </GhostBarChart>

    <GhostDialog v-model:open="dialogOpen">
      <GhostDialogOverlay class="bar-chart-reference__overlay" />
      <GhostDialogContent class="bar-chart-reference__dialog">
        <GhostDialogTitle>Opened {{ lastText }}</GhostDialogTitle>
        <GhostDialogClose>Close</GhostDialogClose>
      </GhostDialogContent>
    </GhostDialog>

    <GhostDialog>
      <GhostDialogTrigger>Open bar chart in a dialog</GhostDialogTrigger>
      <GhostDialogOverlay class="bar-chart-reference__overlay" />
      <GhostDialogContent class="bar-chart-reference__dialog">
        <GhostDialogTitle>Change by week</GhostDialogTitle>
        <GhostBarChart
          label="Change by week"
          :points="weeks"
          :series="changes"
          orientation="horizontal"
        />
        <GhostDialogClose>Close</GhostDialogClose>
      </GhostDialogContent>
    </GhostDialog>
  </section>
</template>

<style scoped>
.bar-chart-reference :deep([data-part='plot']),
.bar-chart-reference__dialog :deep([data-part='plot']) {
  height: 18rem;
}
.bar-chart-reference :deep([data-part='legend']),
.bar-chart-reference__dialog :deep([data-part='legend']) {
  display: flex;
  gap: 1rem;
  list-style: none;
  padding: 0;
}
.bar-chart-reference :deep([data-part='readout']),
.bar-chart-reference__dialog :deep([data-part='readout']) {
  background: Canvas;
  border: 1px solid GrayText;
  display: flex;
  gap: 0.5rem;
  inset-inline-start: 0.25rem;
  padding: 0.25rem;
  position: absolute;
  top: 0.25rem;
}
.bar-chart-reference__overlay {
  background: rgb(0 0 0 / 30%);
  inset: 0;
  position: fixed;
}
.bar-chart-reference__dialog {
  background: Canvas;
  inset: 10% 20%;
  padding: 1rem;
  position: fixed;
}
</style>
