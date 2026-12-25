<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue'

import {
  GhostBarChart,
  GhostButton,
  type BarChartActivation,
  type BarChartExposed,
  type BarChartPoint,
  type BarChartSeries,
} from '@ghostvue/vue'

/*
 * Findings by status for each scan, with drill-down. The chart shows counts
 * the application already has. Activating a value hands back its scan and
 * status, the application lists the matching findings, and focusPoint returns
 * to the value.
 */

type Status = 'open' | 'accepted' | 'fixed'

interface Scan extends BarChartPoint {
  readonly description: string
}

interface StatusSeries extends BarChartSeries {
  readonly key: Status
}

const scans: Scan[] = [
  { key: 'scan-1', label: 'Scan 1', description: 'Dec 1' },
  { key: 'scan-2', label: 'Scan 2', description: 'Dec 4' },
  { key: 'scan-3', label: 'Scan 3', description: 'Dec 8' },
  { key: 'scan-4', label: 'Scan 4', description: 'Dec 11' },
  { key: 'scan-5', label: 'Scan 5', description: 'Dec 15' },
  { key: 'scan-6', label: 'Scan 6', description: 'Dec 18' },
  { key: 'scan-7', label: 'Scan 7', description: 'Dec 22' },
  { key: 'scan-8', label: 'Scan 8', description: 'Dec 29' },
]

// Scan 3 never reported its accepted findings, so that entry is missing
// rather than 0. Scan 6 ran on an empty target and found nothing.
function values(counts: readonly (number | undefined)[]) {
  return scans.flatMap((scan, i) => {
    const value = counts[i]
    return value === undefined ? [] : [{ pointKey: scan.key, value }]
  })
}

const statuses: StatusSeries[] = [
  { key: 'open', label: 'Open', values: values([9, 8, 7, 5, 6, 0, 3, 2]) },
  {
    key: 'accepted',
    label: 'Accepted',
    values: values([2, 2, undefined, 3, 3, 0, 4, 4]),
  },
  { key: 'fixed', label: 'Fixed', values: values([3, 4, 5, 8, 7, 0, 9, 12]) },
]

const titles = [
  'Outdated TLS version',
  'Default admin password',
  'World-readable log file',
  'Missing audit rule',
  'Unsigned package source',
]

const chart = useTemplateRef<BarChartExposed>('chart')
const heading = useTemplateRef<HTMLElement>('heading')
const opened = shallowRef<BarChartActivation<StatusSeries, Scan>>()

const findings = computed(() => {
  const current = opened.value
  return current
    ? Array.from({ length: current.value }, (_, i) => ({
        id: `F-${String(scans.indexOf(current.point) + 1)}0${String(i + 1)}`,
        title: titles[i % titles.length],
      }))
    : []
})

async function open(
  activation: BarChartActivation<StatusSeries, Scan>,
): Promise<void> {
  opened.value = activation
  await nextTick()
  heading.value?.focus()
}

function backToChart(): void {
  const from = opened.value
  opened.value = undefined
  if (from) chart.value?.focusPoint(from, { origin: from.origin })
}
</script>

<template>
  <div class="findings-demo">
    <figure class="bar-chart-demo">
      <figcaption class="bar-chart-demo__title">Findings by status</figcaption>
      <GhostBarChart
        ref="chart"
        label="Findings by status"
        :points="scans"
        :series="statuses"
        point-label="Scan"
        value-label="Findings"
        :activatable="(observation) => observation.value > 0"
        :opened-point="opened"
        @activate="open"
      />
    </figure>
    <section v-if="opened" class="findings-demo__results">
      <h3 ref="heading" tabindex="-1">
        {{ opened.series.label }} findings, {{ opened.point.label }}
      </h3>
      <ul>
        <li v-for="finding in findings" :key="finding.id">
          {{ finding.id }}: {{ finding.title }}
        </li>
      </ul>
      <GhostButton data-variant="outline" @click="backToChart">
        Back to chart
      </GhostButton>
    </section>
  </div>
</template>

<style>
/*
 * Headless GhostBarChart draws every bar with currentColor and ships
 * positions, ARIA and state attributes only, so this sample brings its own
 * consumer CSS. It is unscoped on purpose so the block can be copied into an
 * app stylesheet as is; the `bar-chart-demo` class keeps it from reaching
 * other charts. Every bar chart example carries this same block
 * (tests/integration/bar-chart-examples-styles.test.ts keeps the copies
 * identical), so copy it once per app.
 *
 * It reads only semantic tokens the GhostVue palettes define, so a themed page
 * follows the active palette and color mode, and falls back to CSS system
 * colors or fixed colors without a theme.
 *
 * The four series colors default to the themes' chart.series tokens. Set the
 * four custom properties to use your app's own colors. A fifth series starts
 * the colors again, and each series' fill pattern stays as the cue that needs
 * no color.
 */

.bar-chart-demo {
  --bar-chart-demo-series-0: var(
    --ghost-chart-series-0,
    light-dark(#002c3c, #c2ebff)
  );
  --bar-chart-demo-series-1: var(
    --ghost-chart-series-1,
    light-dark(#b06100, #bc6900)
  );
  --bar-chart-demo-series-2: var(
    --ghost-chart-series-2,
    light-dark(#4e1500, #ffded2)
  );
  --bar-chart-demo-series-3: var(
    --ghost-chart-series-3,
    light-dark(#2370ea, #2e79f5)
  );

  color: var(--ghost-surface-fg, CanvasText);
  container-type: inline-size;
  font-size: 0.875rem;
  margin: 0;
  max-inline-size: 60rem;
}

.bar-chart-demo__title {
  font-weight: 600;
  margin-block-end: 0.5rem;
}

/* The plot's height comes from CSS; the chart measures it. Columns take a
 * third of the container's width, but never under 16rem. Rows take a fixed
 * height per row: set --bar-chart-demo-rows on the chart. */
.bar-chart-demo [data-orientation='vertical'] [data-part='plot'] {
  block-size: max(16rem, 33cqi);
}
.bar-chart-demo [data-orientation='horizontal'] [data-part='plot'] {
  block-size: calc(var(--bar-chart-demo-rows, 4) * 2.5rem + 5.5rem);
}

.bar-chart-demo [data-part='legend'] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  list-style: none;
  margin: 0 0 0.25rem;
  padding: 0;
}
.bar-chart-demo [data-part='legend-item'] {
  align-items: center;
  display: inline-flex;
  gap: 0.375rem;
}

/* With `interactive-legend` the items are toggle buttons. A hidden series is
 * struck through, so the state does not rest on a color. */
.bar-chart-demo button[data-part='legend-item'] {
  background: none;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  cursor: pointer;
  font: inherit;
  min-block-size: 1.75rem;
  padding: 0.125rem 0.5rem;
}
.bar-chart-demo [data-part='legend-item'][data-hidden] > svg {
  opacity: 0.4;
}
.bar-chart-demo [data-part='legend-item'][data-hidden] > span {
  text-decoration: line-through;
}
@media (pointer: coarse) {
  .bar-chart-demo button[data-part='legend-item'] {
    min-block-size: 2.75rem;
  }
}
/* The other series, while a legend button has the pointer or focus. */
.bar-chart-demo [data-dimmed] {
  opacity: 0.25;
}

/* Series colors by index; the fill pattern stays the redundant cue. */
.bar-chart-demo :is([data-series-index='0'], [data-series-index='4']) {
  --bar-chart-demo-series: var(--bar-chart-demo-series-0);
}
.bar-chart-demo :is([data-series-index='1'], [data-series-index='5']) {
  --bar-chart-demo-series: var(--bar-chart-demo-series-1);
}
.bar-chart-demo :is([data-series-index='2'], [data-series-index='6']) {
  --bar-chart-demo-series: var(--bar-chart-demo-series-2);
}
.bar-chart-demo :is([data-series-index='3'], [data-series-index='7']) {
  --bar-chart-demo-series: var(--bar-chart-demo-series-3);
}
.bar-chart-demo [data-series-index] {
  color: var(--bar-chart-demo-series);
}
/* Text keeps the page's text color, so your own series colors need only the
 * contrast of a shape (3:1). In the readout a small square shows them. */
.bar-chart-demo [data-part='legend-item'] > span,
.bar-chart-demo [data-part='readout-row'],
.bar-chart-demo [data-part='value-label'] {
  color: var(--ghost-surface-fg, CanvasText);
}
.bar-chart-demo [data-part='readout-row']::before {
  background: var(--bar-chart-demo-series);
  block-size: 0.625rem;
  content: '';
  display: inline-block;
  inline-size: 0.625rem;
  margin-inline-end: 0.25rem;
}

.bar-chart-demo [data-part='tick'],
.bar-chart-demo [data-part='axis-title'] {
  fill: var(--ghost-text-muted, GrayText);
  font-size: 0.75rem;
}

.bar-chart-demo
  :is([data-part='reference-label'], [data-part='reference-band-label']) {
  font-size: 0.75rem;
}
/* What sets a line off from the bars, and a value from a line through it. */
.bar-chart-demo
  :is([data-part='reference-line-casing'], [data-part='value-label']) {
  stroke: var(--ghost-surface-bg, Canvas);
}

/* The focused cell's own box is the focus indicator. A second ring in the
 * surface color keeps it visible on a bar of a similar color. */
.bar-chart-demo [data-part='cell'] {
  border-radius: 0.125rem;
}
.bar-chart-demo [data-part='cell']:focus {
  outline: none;
}
.bar-chart-demo [data-part='cell'][data-opened] {
  outline: 2px solid var(--ghost-surface-fg, CanvasText);
  outline-offset: 1px;
}
.bar-chart-demo [data-part='cell'][data-focus-visible] {
  outline: 2px solid var(--ghost-focus-ring-color, Highlight);
  outline-offset: 2px;
  box-shadow: 0 0 0 2px var(--ghost-surface-bg, Canvas);
}

/* SVG text and shapes keep their own colors in forced colors, so set them. */
@media (forced-colors: active) {
  .bar-chart-demo [data-part='drawing'],
  .bar-chart-demo [data-part='legend-sample'] {
    color: CanvasText;
  }
  .bar-chart-demo [data-part='drawing'] [data-series-index] {
    color: inherit;
  }
  .bar-chart-demo :is([data-part='tick'], [data-part='axis-title']) {
    fill: CanvasText;
  }
  .bar-chart-demo
    :is([data-part='reference-line-casing'], [data-part='value-label']) {
    stroke: Canvas;
  }
  /* Every square would be the same color. */
  .bar-chart-demo [data-part='readout-row']::before {
    display: none;
  }
  .bar-chart-demo [data-part='cell'][data-focus-visible] {
    outline-color: Highlight;
  }
}

.bar-chart-demo [data-part='grid'][data-press-activates] {
  cursor: pointer;
}

/* A narrow chart's readout wraps to two lines, so its band is taller. */
@container (max-width: 36rem) {
  .bar-chart-demo [data-part='root'] {
    --ghost-bar-chart-readout-band-height: 3.5rem;
  }
}
/* Large text there wraps it further, and row labels must leave room for bars. */
@container (max-width: 16rem) {
  .bar-chart-demo [data-part='root'] {
    --ghost-bar-chart-readout-band-height: 8.75rem;
  }
  .bar-chart-demo [data-orientation='horizontal'] {
    --ghost-bar-chart-point-axis-size: 3rem;
    --ghost-bar-chart-readout-band-height: 9.75rem;
  }
  .bar-chart-demo [data-part='root'] [data-part='readout'] {
    box-sizing: border-box;
    padding-inline: 0.25rem;
    white-space: normal;
  }
}

/* The readout sits in its band above the plot, beside the inspected column or
 * the end of the inspected row. */
.bar-chart-demo [data-part='readout'] {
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
.bar-chart-demo [data-part='readout'][data-side='start'] {
  inset-inline-start: clamp(
    0.25rem,
    var(--ghost-bar-chart-readout-x),
    max(0.25rem, calc(100% - 24rem))
  );
}
.bar-chart-demo [data-part='readout'][data-side='end'] {
  inset-inline-end: clamp(
    0.25rem,
    calc(100% - var(--ghost-bar-chart-readout-x)),
    max(0.25rem, calc(100% - 24rem))
  );
}
.bar-chart-demo [data-dir='rtl'] [data-part='readout'][data-side='start'] {
  inset-inline-start: clamp(
    0.25rem,
    calc(100% - var(--ghost-bar-chart-readout-x)),
    max(0.25rem, calc(100% - 24rem))
  );
}
.bar-chart-demo [data-dir='rtl'] [data-part='readout'][data-side='end'] {
  inset-inline-end: clamp(
    0.25rem,
    var(--ghost-bar-chart-readout-x),
    max(0.25rem, calc(100% - 24rem))
  );
}
.bar-chart-demo [data-part='readout-heading'],
.bar-chart-demo [data-part='readout-total'] {
  font-weight: 600;
}

.bar-chart-demo [data-part='table-toggle'],
.bar-chart-demo [data-part='table-button'] {
  background: none;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  color: inherit;
  font: inherit;
  min-block-size: 1.5rem;
  min-inline-size: 1.5rem;
  padding: 0.125rem 0.5rem;
}
.bar-chart-demo [data-part='table-toggle'] {
  margin-block-start: 0.5rem;
}
.bar-chart-demo [data-part='table-button'][data-opened] {
  font-weight: 600;
}
@media (pointer: coarse) {
  .bar-chart-demo [data-part='table-button'] {
    min-block-size: 2.75rem;
    min-inline-size: 2.75rem;
  }
}

.bar-chart-demo [data-part='table'] {
  border-collapse: collapse;
  margin-block-start: 0.5rem;
}
.bar-chart-demo [data-part='table'] caption {
  font-weight: 600;
  text-align: start;
}
.bar-chart-demo [data-part='table'] :is(th, td) {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  padding: 0.25rem 0.75rem;
  text-align: start;
}

.bar-chart-demo [data-part='empty'],
.bar-chart-demo [data-part='all-hidden'] {
  padding: 2rem;
  text-align: center;
}
</style>

<style>
.findings-demo {
  display: grid;
  gap: 1rem;
  /* Let the chart shrink to the container on narrow screens. */
  grid-template-columns: minmax(0, 1fr);
}
.findings-demo__results h3 {
  font-size: 1rem;
  margin: 0;
}
.findings-demo__results ul {
  margin-block: 0.5rem;
  padding-inline-start: 1.25rem;
}
</style>
