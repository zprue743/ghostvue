<script setup lang="ts">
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
  <div class="scatter-chart-demo">
    <p>
      The two largest changes took the longest to review and got the most
      comments.
    </p>
    <GhostScatterChart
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

<style>
/*
 * GhostScatterChart ships positions, ARIA and state attributes and draws with
 * currentColor, so this sample brings its own CSS. It is unscoped so the block
 * can be copied into an app stylesheet as is. Every scatter chart example
 * carries this same block, so copy it once per app.
 *
 * It reads semantic tokens of the GhostVue palettes, and falls back to system
 * colors or fixed colors without a theme.
 */
.scatter-chart-demo {
  color: var(--ghost-surface-fg, CanvasText);
  container-type: inline-size;
  font-size: 0.875rem;
  max-inline-size: 48rem;
}

/* The plot's height comes from CSS; the chart measures it. */
.scatter-chart-demo [data-part='plot'] {
  block-size: max(18rem, 45cqi);
}

.scatter-chart-demo [data-part='legend'] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  list-style: none;
  margin: 0 0 0.25rem;
  padding: 0;
}
.scatter-chart-demo [data-part='legend-item'] {
  align-items: center;
  display: inline-flex;
  gap: 0.375rem;
}
/* With `interactive-legend` the items are toggle buttons. A hidden series is
 * struck through, so the state does not rest on a color. */
.scatter-chart-demo button[data-part='legend-item'] {
  background: none;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  cursor: pointer;
  font: inherit;
  min-block-size: 1.75rem;
  padding: 0.125rem 0.5rem;
}
.scatter-chart-demo [data-part='legend-item'][data-hidden] > svg {
  opacity: 0.4;
}
.scatter-chart-demo [data-part='legend-item'][data-hidden] > span {
  text-decoration: line-through;
}
/* The other series, while a legend button has the pointer or focus. */
.scatter-chart-demo [data-dimmed] {
  opacity: 0.25;
}
.scatter-chart-demo [data-part='size-note'] {
  color: var(--ghost-text-muted, GrayText);
  margin: 0;
}

/* Series colors by index. The marker shape is the cue that needs no color. */
.scatter-chart-demo :is([data-series-index='0'], [data-series-index='4']) {
  color: var(--ghost-chart-series-0, light-dark(#002c3c, #c2ebff));
}
.scatter-chart-demo :is([data-series-index='1'], [data-series-index='5']) {
  color: var(--ghost-chart-series-1, light-dark(#b06100, #bc6900));
}
.scatter-chart-demo :is([data-series-index='2'], [data-series-index='6']) {
  color: var(--ghost-chart-series-2, light-dark(#4e1500, #ffded2));
}
.scatter-chart-demo :is([data-series-index='3'], [data-series-index='7']) {
  color: var(--ghost-chart-series-3, light-dark(#2370ea, #2e79f5));
}
.scatter-chart-demo [data-part='legend-item'] > span {
  color: var(--ghost-surface-fg, CanvasText);
}
/* The outline of a filled mark is the color behind it, which keeps marks that
 * cover each other apart. */
.scatter-chart-demo [data-part='marker'][stroke='Canvas'] {
  stroke: var(--ghost-surface-bg, Canvas);
}

.scatter-chart-demo :is([data-part='tick'], [data-part='axis-title']) {
  fill: var(--ghost-text-muted, GrayText);
  font-size: 0.75rem;
}

/* The box of the focused cell is a ring around its mark. */
.scatter-chart-demo [data-part='cell'] {
  border-radius: 999px;
}
.scatter-chart-demo [data-part='cell']:focus {
  outline: none;
}
.scatter-chart-demo [data-part='cell'][data-opened] {
  box-shadow: 0 0 0 2px currentColor;
}
.scatter-chart-demo [data-part='cell'][data-focus-visible] {
  box-shadow: 0 0 0 2px var(--ghost-focus-ring-color, Highlight);
}
.scatter-chart-demo [data-part='grid'][data-press-activates] {
  cursor: pointer;
}

/* A narrow chart's readout wraps, and with large text into more lines, so its
 * band is taller. */
@container (max-width: 36rem) {
  .scatter-chart-demo [data-part='root'] {
    --ghost-scatter-chart-readout-band-height: 3.5rem;
  }
}
@container (max-width: 16rem) {
  .scatter-chart-demo [data-part='root'] {
    --ghost-scatter-chart-readout-band-height: 8.75rem;
    --ghost-scatter-chart-y-axis-width: 1.875rem;
  }
}

/* The readout sits in its band above the plot. */
.scatter-chart-demo [data-part='readout'] {
  background: var(--ghost-surface-bg, Canvas);
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-md, 0.375rem);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.75rem;
  gap: 0 0.75rem;
  inset-block-end: 0.25rem;
  inset-inline-start: 0.25rem;
  max-inline-size: calc(100% - 0.5rem);
  padding: 0.25rem 0.5rem;
  position: absolute;
}
.scatter-chart-demo [data-part='readout-heading'] {
  font-weight: 600;
}

.scatter-chart-demo
  :is([data-part='table-toggle'], [data-part='table-button']) {
  background: none;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  color: inherit;
  font: inherit;
  min-block-size: 1.5rem;
  min-inline-size: 1.5rem;
  padding: 0.125rem 0.5rem;
}
.scatter-chart-demo [data-part='table-toggle'] {
  margin-block-start: 0.5rem;
}
.scatter-chart-demo [data-part='table-button'][data-opened] {
  font-weight: 600;
}
@media (pointer: coarse) {
  .scatter-chart-demo button {
    min-block-size: 2.75rem;
    min-inline-size: 2.75rem;
  }
}

.scatter-chart-demo [data-part='table'] {
  border-collapse: collapse;
  margin-block-start: 0.5rem;
}
.scatter-chart-demo [data-part='table'] caption {
  font-weight: 600;
  text-align: start;
}
.scatter-chart-demo [data-part='table'] :is(th, td) {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  padding: 0.25rem 0.5rem;
  text-align: start;
}

.scatter-chart-demo :is([data-part='empty'], [data-part='all-hidden']) {
  padding: 2rem;
  text-align: center;
}

/* Forced colors leaves colors of SVG parts alone and removes box shadows. */
@media (forced-colors: active) {
  .scatter-chart-demo [data-series-index] {
    color: CanvasText;
  }
  .scatter-chart-demo [data-part='marker'][stroke='Canvas'] {
    stroke: Canvas;
  }
  .scatter-chart-demo :is([data-part='tick'], [data-part='axis-title']) {
    fill: CanvasText;
  }
  .scatter-chart-demo [data-part='cell'][data-opened] {
    outline: 2px solid CanvasText;
  }
  .scatter-chart-demo [data-part='cell'][data-focus-visible] {
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }
}
</style>
