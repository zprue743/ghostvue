<script setup lang="ts">
import '@ghostvue/themes/recipes/scatter-chart.css'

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
  GhostScatterChart,
  type GhostScatterChartActivation,
  type GhostScatterChartPoint,
  type GhostScatterChartSeries,
} from '@ghostvue/vue'

/*
 * The size of a bubble is a third number. The chart hands back the record
 * itself, with its own fields, so the dialog needs no lookup.
 */

interface Change extends GhostScatterChartPoint {
  readonly title: string
}

const change = (
  key: string,
  title: string,
  x: number,
  y: number,
  size?: number,
): Change => ({ key, label: key, title, x, y, size })

const series: GhostScatterChartSeries<Change>[] = [
  {
    key: 'platform',
    label: 'Platform',
    points: [
      change('GV-1041', 'Fix login redirect loop', 120, 3, 8),
      change('GV-1042', 'Update time zone data', 40, 1, 0),
      change('GV-1046', 'Retry failed exports', 210, 7, 6),
      change('GV-1050', 'Split the billing service', 640, 31, 31),
      change('GV-1053', 'Cache team permissions', 505, 26, 14),
      change('GV-1060', 'Move jobs to the new queue', 270, 9),
    ],
  },
  {
    key: 'design',
    label: 'Design',
    points: [
      change('GV-1044', 'New empty states', 140, 9, 12),
      change('GV-1051', 'Larger touch targets', 310, 18, 9),
      change('GV-1055', 'Rebuild the settings page', 590, 28, 24),
      change('GV-1058', 'Icons for file types', 130, 6, 3),
    ],
  },
]

type Activation = GhostScatterChartActivation<GhostScatterChartSeries<Change>>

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
    <p>
      The two largest changes took the longest to review and got the most
      comments.
    </p>
    <GhostScatterChart
      class="chart"
      label="Review time and comments by change size"
      x-label="Lines changed"
      y-label="Hours to review"
      size-label="Comments"
      :series="series"
      :opened-point="openedPoint"
      activatable
      @activate="onActivate"
    />
    <GhostDialog v-model:open="open">
      <GhostDialogOverlay />
      <GhostDialogContent>
        <GhostDialogTitle>{{ opened?.point.title }}</GhostDialogTitle>
        <GhostDialogDescription>
          {{ opened?.point.key }}, {{ opened?.series.label }}:
          {{ opened?.point.x }} lines, {{ opened?.point.y }} hours to review,
          {{ opened?.point.size ?? 'no count of' }} comments.
        </GhostDialogDescription>
        <GhostDialogClose>Close</GhostDialogClose>
      </GhostDialogContent>
    </GhostDialog>
  </div>
</template>

<style scoped>
/* Only the page around the chart. The recipe has the look of the chart. */
.chart-page {
  color: var(--ghost-surface-fg, CanvasText);
  container-type: inline-size;
  display: block;
  font-size: 0.875rem;
  max-inline-size: 48rem;
}
/* On a phone with large text, a narrower axis leaves more room for the marks. */
@container (max-width: 16rem) {
  .chart {
    --ghost-scatter-chart-y-axis-width: 1.875rem;
  }
}
</style>
