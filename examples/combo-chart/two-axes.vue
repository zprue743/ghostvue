<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

import {
  GhostComboChart,
  type BarChartPoint,
  type BarChartSeries,
  type GhostComboChartActivation,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * Two units, so the line has an axis of its own. Its title, the legend and the
 * unit in every value say which numbers belong to it.
 */

const weeks: BarChartPoint[] = Array.from({ length: 12 }, (_, i) => ({
  key: `week-${String(i + 1)}`,
  label: `Week ${String(i + 1)}`,
}))
const values = (numbers: readonly number[]) =>
  weeks.flatMap(({ key }, i) => {
    const value = numbers[i]
    return value === undefined ? [] : [{ pointKey: key, value }]
  })

const deployments: BarChartSeries[] = [
  {
    key: 'deployments',
    label: 'Deployments',
    values: values([14, 18, 17, 22, 26, 31, 29, 34, 33, 38, 41, 44]),
  },
]
const errors: LineChartSeries[] = [
  {
    key: 'errors',
    label: 'Error rate',
    values: values([2.4, 2.1, 2.6, 2.2, 1.9, 2.3, 3.8, 2.2, 1.8, 2, 1.7, 1.9]),
  },
]

const perThousand = (value: number) => `${value.toFixed(1)} per 1,000`
/* The ticks stand under the title, which has the unit already. */
const rateText = (value: number, observation?: object) =>
  observation ? perThousand(value) : value.toFixed(1)

/* Titles take 16 pixels at each side, which a phone needs for the columns. The
 * unit stays in the values, and the legend names what the title would. */
const wide = ref(true)
let query: MediaQueryList | undefined
const update = () => {
  wide.value = query?.matches ?? true
}
onMounted(() => {
  query = window.matchMedia('(min-width: 40rem)')
  query.addEventListener('change', update)
  update()
})
onBeforeUnmount(() => query?.removeEventListener('change', update))

const valueAxis = computed(() => ({
  label: wide.value ? 'Deployments' : '',
}))
const lineAxis = computed(() => ({
  label: wide.value ? 'Errors per 1,000 requests' : '',
  formatValue: rateText,
}))

const opened = shallowRef<GhostComboChartActivation>()
</script>

<template>
  <div class="combo-chart-demo">
    <p>
      Teams deployed three times as often, and the error rate did not go up with
      it. Week 7 was an outage at a provider.
    </p>
    <GhostComboChart
      label="Deployments and error rate"
      :points="weeks"
      :bars="deployments"
      :lines="errors"
      :value-axis="valueAxis"
      :line-axis="lineAxis"
      :opened-point="opened"
      activatable
      @activate="opened = $event"
    />
    <p role="status">
      <template v-if="opened">
        {{ opened.kind === 'bar' ? 'Deployments in' : 'Errors in' }}
        {{ opened.point.label }}:
        {{
          opened.kind === 'bar'
            ? `${opened.value} releases`
            : perThousand(opened.value)
        }}.
      </template>
      <template v-else>
        Press Enter on a value, or click it, to see its week here.
      </template>
    </p>
  </div>
</template>

<style>
/*
 * GhostComboChart ships positions, ARIA and state attributes and draws with
 * currentColor, so this sample brings its own CSS. It is unscoped so the block
 * can be copied into an app stylesheet as is. Every combo chart example carries
 * this same block, so copy it once per app.
 *
 * It reads semantic tokens of the GhostVue palettes, and falls back to system
 * colors or fixed colors without a theme. Set the four custom properties to use
 * your app's own series colors: the bars take the first ones and the lines the
 * ones after them. Patterns, markers and dashes stay as the cue that needs no
 * color.
 */

.combo-chart-demo {
  --combo-chart-demo-series-0: var(
    --ghost-chart-series-0,
    light-dark(#002c3c, #c2ebff)
  );
  --combo-chart-demo-series-1: var(
    --ghost-chart-series-1,
    light-dark(#b06100, #bc6900)
  );
  --combo-chart-demo-series-2: var(
    --ghost-chart-series-2,
    light-dark(#4e1500, #ffded2)
  );
  --combo-chart-demo-series-3: var(
    --ghost-chart-series-3,
    light-dark(#2370ea, #2e79f5)
  );

  color: var(--ghost-surface-fg, CanvasText);
  container-type: inline-size;
  font-size: 0.875rem;
  margin: 0;
  max-inline-size: 60rem;
}

.combo-chart-demo__title {
  font-weight: 600;
  margin-block-end: 0.5rem;
}

/* The plot's height comes from CSS; the chart measures it: a
 * third of the container's width, but never under 16rem. */
.combo-chart-demo [data-part='plot'] {
  block-size: max(16rem, 33cqi);
}

.combo-chart-demo [data-part='legend'] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  list-style: none;
  margin: 0 0 0.25rem;
  padding: 0;
}
.combo-chart-demo [data-part='legend-item'] {
  align-items: center;
  display: inline-flex;
  gap: 0.375rem;
}

/* With `interactive-legend` the items are toggle buttons. A hidden series is
 * struck through, so the state does not rest on a color. */
.combo-chart-demo button[data-part='legend-item'] {
  background: none;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  cursor: pointer;
  font: inherit;
  min-block-size: 1.75rem;
  padding: 0.125rem 0.5rem;
}
.combo-chart-demo [data-part='legend-item'][data-hidden] > svg {
  opacity: 0.4;
}
.combo-chart-demo [data-part='legend-item'][data-hidden] > span {
  text-decoration: line-through;
}
@media (pointer: coarse) {
  .combo-chart-demo button[data-part='legend-item'] {
    min-block-size: 2.75rem;
  }
}
/* The other series, while a legend button has the pointer or focus. */
.combo-chart-demo [data-dimmed] {
  opacity: 0.25;
}

/* Series colors by index; the fill pattern stays the redundant cue. */
.combo-chart-demo :is([data-series-index='0'], [data-series-index='4']) {
  --combo-chart-demo-series: var(--combo-chart-demo-series-0);
}
.combo-chart-demo :is([data-series-index='1'], [data-series-index='5']) {
  --combo-chart-demo-series: var(--combo-chart-demo-series-1);
}
.combo-chart-demo :is([data-series-index='2'], [data-series-index='6']) {
  --combo-chart-demo-series: var(--combo-chart-demo-series-2);
}
.combo-chart-demo :is([data-series-index='3'], [data-series-index='7']) {
  --combo-chart-demo-series: var(--combo-chart-demo-series-3);
}
.combo-chart-demo [data-series-index] {
  color: var(--combo-chart-demo-series);
}
/* Text keeps the page's text color, so your own series colors need only the
 * contrast of a shape (3:1). In the readout a small square or line shows them. */
.combo-chart-demo [data-part='legend-item'] > span,
.combo-chart-demo [data-part='readout-row'] {
  color: var(--ghost-surface-fg, CanvasText);
}
.combo-chart-demo [data-part='readout-row']::before {
  background: var(--combo-chart-demo-series);
  block-size: 0.625rem;
  content: '';
  display: inline-block;
  inline-size: 0.625rem;
  margin-inline-end: 0.25rem;
}
.combo-chart-demo [data-part='readout-row'][data-kind='line']::before {
  block-size: 0.1875rem;
  vertical-align: middle;
}

.combo-chart-demo [data-part='tick'],
.combo-chart-demo [data-part='axis-title'] {
  fill: var(--ghost-text-muted, GrayText);
  font-size: 0.75rem;
}

/* What sets a line off from the bars behind it. */
.combo-chart-demo :is([data-part='line-casing'], [data-part='marker-casing']) {
  stroke: var(--ghost-surface-bg, Canvas);
}
.combo-chart-demo [data-part='marker-casing'] {
  fill: var(--ghost-surface-bg, Canvas);
}

/* The focused cell's own box is the focus indicator. A second ring in the
 * surface color keeps it visible on a bar of a similar color. */
.combo-chart-demo [data-part='cell'] {
  border-radius: 0.125rem;
}
.combo-chart-demo [data-part='cell']:focus {
  outline: none;
}
.combo-chart-demo [data-part='cell'][data-opened] {
  outline: 2px solid var(--ghost-surface-fg, CanvasText);
  outline-offset: 1px;
}
.combo-chart-demo [data-part='cell'][data-focus-visible] {
  outline: 2px solid var(--ghost-focus-ring-color, Highlight);
  outline-offset: 2px;
  box-shadow: 0 0 0 2px var(--ghost-surface-bg, Canvas);
}

/* SVG text and shapes keep their own colors in forced colors, so set them. */
@media (forced-colors: active) {
  .combo-chart-demo [data-part='drawing'],
  .combo-chart-demo [data-part='legend-sample'] {
    color: CanvasText;
  }
  .combo-chart-demo [data-part='drawing'] [data-series-index] {
    color: inherit;
  }
  .combo-chart-demo :is([data-part='tick'], [data-part='axis-title']) {
    fill: CanvasText;
  }
  .combo-chart-demo
    :is([data-part='line-casing'], [data-part='marker-casing']) {
    stroke: Canvas;
  }
  .combo-chart-demo [data-part='marker-casing'] {
    fill: Canvas;
  }
  /* Every sample would be the same color. */
  .combo-chart-demo [data-part='readout-row']::before {
    display: none;
  }
  .combo-chart-demo [data-part='cell'][data-focus-visible] {
    outline-color: Highlight;
  }
}

.combo-chart-demo [data-part='grid'][data-press-activates] {
  cursor: pointer;
}

/* A narrow chart's readout wraps to two lines, so its band is taller. */
@container (max-width: 36rem) {
  .combo-chart-demo [data-part='root'] {
    --ghost-combo-chart-readout-band-height: 3.5rem;
  }
}
/* Large text there wraps it further, and the axes must leave room for the bars. */
@container (max-width: 16rem) {
  .combo-chart-demo [data-part='root'] {
    --ghost-combo-chart-readout-band-height: 8.75rem;
    --ghost-combo-chart-line-axis-size: 2rem;
  }
  .combo-chart-demo [data-part='root'] [data-part='readout'] {
    box-sizing: border-box;
    padding-inline: 0.25rem;
    white-space: normal;
  }
}

/* The readout sits in its band above the plot, beside the inspected column. */
.combo-chart-demo [data-part='readout'] {
  background: var(--ghost-surface-bg, Canvas);
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-md, 0.375rem);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.75rem;
  gap: 0 0.75rem;
  inset-block-end: 0.5rem;
  max-inline-size: calc(100% - 0.5rem);
  padding: 0.25rem 0.5rem;
  position: absolute;
  white-space: nowrap;
}
.combo-chart-demo [data-part='readout'][data-side='start'] {
  inset-inline-start: clamp(
    0.25rem,
    var(--ghost-combo-chart-readout-x),
    max(0.25rem, calc(100% - 24rem))
  );
}
.combo-chart-demo [data-part='readout'][data-side='end'] {
  inset-inline-end: clamp(
    0.25rem,
    calc(100% - var(--ghost-combo-chart-readout-x)),
    max(0.25rem, calc(100% - 24rem))
  );
}
.combo-chart-demo [data-dir='rtl'] [data-part='readout'][data-side='start'] {
  inset-inline-start: clamp(
    0.25rem,
    calc(100% - var(--ghost-combo-chart-readout-x)),
    max(0.25rem, calc(100% - 24rem))
  );
}
.combo-chart-demo [data-dir='rtl'] [data-part='readout'][data-side='end'] {
  inset-inline-end: clamp(
    0.25rem,
    var(--ghost-combo-chart-readout-x),
    max(0.25rem, calc(100% - 24rem))
  );
}
.combo-chart-demo [data-part='readout-heading'],
.combo-chart-demo [data-part='readout-total'] {
  font-weight: 600;
}

.combo-chart-demo [data-part='table-toggle'],
.combo-chart-demo [data-part='table-button'] {
  background: none;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  color: inherit;
  font: inherit;
  min-block-size: 1.5rem;
  min-inline-size: 1.5rem;
  padding: 0.125rem 0.5rem;
}
.combo-chart-demo [data-part='table-toggle'] {
  margin-block-start: 0.5rem;
}
.combo-chart-demo [data-part='table-button'][data-opened] {
  font-weight: 600;
}
@media (pointer: coarse) {
  .combo-chart-demo [data-part='table-button'] {
    min-block-size: 2.75rem;
    min-inline-size: 2.75rem;
  }
}

.combo-chart-demo [data-part='table'] {
  border-collapse: collapse;
  margin-block-start: 0.5rem;
}
.combo-chart-demo [data-part='table'] caption {
  font-weight: 600;
  text-align: start;
}
.combo-chart-demo [data-part='table'] :is(th, td) {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  padding: 0.25rem 0.75rem;
  text-align: start;
}

.combo-chart-demo [data-part='empty'],
.combo-chart-demo [data-part='all-hidden'] {
  padding: 2rem;
  text-align: center;
}
</style>
