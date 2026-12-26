<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostScatterChart, type GhostScatterChartSeries } from '@ghostvue/vue'

/*
 * The axes fit the points and need not include 0, because a position does not
 * stand for an amount as a bar does. A fixed range shows the same points on a
 * scale from 0. A point outside of it sits at the edge, and its text keeps the
 * real number.
 */

const series: GhostScatterChartSeries[] = [
  {
    key: 'pages',
    label: 'Pages',
    points: [
      { key: 'home', label: 'Home', x: 310, y: 1.62 },
      { key: 'pricing', label: 'Pricing', x: 280, y: 1.55 },
      { key: 'docs', label: 'Docs', x: 190, y: 1.41 },
      { key: 'blog', label: 'Blog', x: 420, y: 1.78 },
      { key: 'gallery', label: 'Gallery', x: 980, y: 2.35 },
      { key: 'search', label: 'Search', x: 240, y: 1.7 },
      { key: 'account', label: 'Account', x: 360, y: 1.66 },
      { key: 'checkout', label: 'Checkout', x: 450, y: 1.84 },
    ],
  },
]

const fromZero = ref(false)
const domains = computed(() =>
  fromZero.value
    ? { xDomain: [0, 1000] as const, yDomain: [0, 2] as const }
    : {},
)

const formatY = (value: number) =>
  `${value.toLocaleString('en-US', { maximumFractionDigits: 2 })} s`
</script>

<template>
  <div class="scatter-chart-demo">
    <label>
      <input v-model="fromZero" type="checkbox" />
      Both axes from 0, up to 2 seconds
    </label>
    <GhostScatterChart
      label="Load time by page size"
      x-label="Page size in kB"
      y-label="Load time"
      :series="series"
      :format-y="formatY"
      v-bind="domains"
    />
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
