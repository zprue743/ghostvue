<script setup lang="ts">
import { computed, nextTick, ref, shallowRef } from 'vue'

import {
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostLineChart,
  type LineChartActivation,
  type LineChartExposed,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

import {
  teamSeries,
  weeks,
  type TeamSeries,
  type WeekPoint,
} from '../../../packages/vue/test-fixtures/line-chart-weekly-closures'

/*
 * Manual fixture for GhostLineChart (docs/components/line-chart-spec.md,
 * "Documentation plan"): data changes while a cell has focus, a fixed
 * yDomain that clips, many series, RTL, the empty state, a GhostDialog
 * opened from activate, and a chart inside a dialog for Escape layering.
 * Every data button waits three seconds when "Delay updates" is checked, so
 * there is time to focus a cell first.
 */

const series = shallowRef<TeamSeries[]>(teamSeries())
const dir = ref<'ltr' | 'rtl'>('ltr')
const clipped = ref(false)
const delayed = ref(false)
const width = ref<'auto' | 'narrow'>('auto')
const chart = ref<LineChartExposed | null>(null)
const last = shallowRef<
  LineChartActivation<TeamSeries, WeekPoint> | undefined
>()
const dialogOpen = ref(false)

function later(update: () => void): void {
  if (delayed.value) setTimeout(update, 3000)
  else update()
}

function removeDesign(): void {
  later(() => {
    series.value = series.value.filter((entry) => entry.key !== 'design')
  })
}

function restore(): void {
  later(() => {
    series.value = teamSeries()
  })
}

/* New records with the same keys: cells keep their elements. */
function replaceWithEqualKeys(): void {
  later(() => {
    series.value = teamSeries().map((entry) => ({ ...entry }))
  })
}

function clear(): void {
  later(() => {
    series.value = []
  })
}

const manyNames = [
  'Platform',
  'Design',
  'Mobile',
  'Data',
  'Payments',
  'Search',
  'Growth',
  'Support',
]

function many(): void {
  later(() => {
    series.value = manyNames.map((label, index) => ({
      key: label.toLowerCase(),
      label,
      teamId: `T-${String(index + 1)}`,
      values: weeks.map((week, i) => ({
        pointKey: week.key,
        value: (i * (index + 3) + index * 5) % 15,
      })),
    }))
  })
}

function onActivate(activation: LineChartActivation<TeamSeries, WeekPoint>) {
  last.value = activation
  dialogOpen.value = true
}

async function resizeWhileOpen(): Promise<void> {
  width.value = width.value === 'auto' ? 'narrow' : 'auto'
  await nextTick()
}

const lastText = computed(() =>
  last.value
    ? `${last.value.series.label}, ${last.value.point.label}: ${String(last.value.value)} (${last.value.origin})`
    : 'None',
)

/* A small chart for the dialog: read-only, three points. */
const smallPoints: LineChartPoint[] = [
  { key: 'q1', label: 'Q1' },
  { key: 'q2', label: 'Q2' },
  { key: 'q3', label: 'Q3' },
]
const smallSeries: LineChartSeries[] = [
  {
    key: 'revenue',
    label: 'Revenue',
    values: [
      { pointKey: 'q1', value: 3 },
      { pointKey: 'q2', value: 5 },
      { pointKey: 'q3', value: 4 },
    ],
  },
]
</script>

<template>
  <section aria-labelledby="line-chart-heading" class="line-chart-reference">
    <h2 id="line-chart-heading">GhostLineChart</h2>
    <fieldset>
      <legend>Line chart data</legend>
      <label
        ><input v-model="delayed" type="checkbox" /> Delay updates (3 s)</label
      >
      <button type="button" @click="removeDesign">Remove Design</button>
      <button type="button" @click="replaceWithEqualKeys">
        Replace series (same keys)
      </button>
      <button type="button" @click="many">Eight series</button>
      <button type="button" @click="clear">Clear series</button>
      <button type="button" @click="restore">Restore series</button>
      <label
        ><input v-model="clipped" type="checkbox" /> Fixed domain 0 to 5</label
      >
      <label>
        Direction
        <select v-model="dir">
          <option value="ltr">LTR</option>
          <option value="rtl">RTL</option>
        </select>
      </label>
    </fieldset>
    <div
      class="line-chart-reference__frame"
      :data-width="width"
      data-testid="line-chart-reference-frame"
    >
      <GhostLineChart
        ref="chart"
        label="Reference closures"
        :points="weeks"
        :series="series"
        :dir="dir"
        :y-domain="clipped ? [0, 5] : undefined"
        x-label="Week"
        activatable
        @activate="onActivate"
      >
        <template #empty>No teams to chart.</template>
      </GhostLineChart>
    </div>
    <p data-testid="line-chart-last-activation">
      Last activation: {{ lastText }}
    </p>

    <GhostDialog v-model:open="dialogOpen">
      <GhostDialogOverlay class="line-chart-reference__overlay" />
      <GhostDialogContent class="line-chart-reference__dialog">
        <GhostDialogTitle>Opened {{ lastText }}</GhostDialogTitle>
        <button type="button" @click="resizeWhileOpen">Resize chart</button>
        <button type="button" @click="replaceWithEqualKeys">
          Replace series (same keys)
        </button>
        <GhostDialogClose>Close</GhostDialogClose>
      </GhostDialogContent>
    </GhostDialog>

    <GhostDialog>
      <GhostDialogTrigger>Open chart in a dialog</GhostDialogTrigger>
      <GhostDialogOverlay class="line-chart-reference__overlay" />
      <GhostDialogContent class="line-chart-reference__dialog">
        <GhostDialogTitle>Quarterly revenue</GhostDialogTitle>
        <GhostLineChart
          label="Quarterly revenue"
          :points="smallPoints"
          :series="smallSeries"
        />
        <GhostDialogClose>Close</GhostDialogClose>
      </GhostDialogContent>
    </GhostDialog>
  </section>
</template>

<style scoped>
.line-chart-reference :deep([data-part='plot']),
.line-chart-reference__dialog :deep([data-part='plot']) {
  height: 18rem;
}
.line-chart-reference__frame[data-width='narrow'] {
  max-width: 375px;
}
.line-chart-reference :deep([data-part='legend']),
.line-chart-reference__dialog :deep([data-part='legend']) {
  display: flex;
  gap: 1rem;
  list-style: none;
  padding: 0;
}
.line-chart-reference :deep([data-part='readout']),
.line-chart-reference__dialog :deep([data-part='readout']) {
  background: Canvas;
  border: 1px solid GrayText;
  display: flex;
  gap: 0.5rem;
  inset-inline-start: 0.25rem;
  padding: 0.25rem;
  position: absolute;
  top: 0.25rem;
}
.line-chart-reference__overlay {
  background: rgb(0 0 0 / 30%);
  inset: 0;
  position: fixed;
}
.line-chart-reference__dialog {
  background: Canvas;
  inset: 10% 20%;
  padding: 1rem;
  position: fixed;
}
</style>
