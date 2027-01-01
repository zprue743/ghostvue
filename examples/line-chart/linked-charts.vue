<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostBarChart,
  GhostLineChart,
  type BarChartSeries,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * Two units, two charts. Both have the same week keys, so the week that is
 * inspected in one of them is shown in the other, and neither needs a second
 * axis.
 */

const weeks: LineChartPoint[] = Array.from({ length: 10 }, (_, i) => ({
  key: `week-${String(i + 1)}`,
  label: `Week ${String(i + 1)}`,
}))
const values = (numbers: readonly number[]) =>
  weeks.map((week, i) => ({ pointKey: week.key, value: numbers[i] ?? 0 }))

const latency: LineChartSeries[] = [
  {
    key: 'median',
    label: 'Median',
    values: values([120, 118, 125, 131, 190, 240, 180, 132, 124, 119]),
  },
  {
    key: 'slowest',
    label: 'Slowest 5%',
    values: values([310, 305, 322, 340, 520, 690, 480, 350, 330, 312]),
  },
]
const requests: BarChartSeries[] = [
  {
    key: 'web',
    label: 'Web',
    values: values([42, 44, 47, 52, 71, 88, 69, 50, 46, 45]),
  },
  {
    key: 'api',
    label: 'API',
    values: values([18, 19, 21, 24, 39, 52, 37, 23, 20, 19]),
  },
]

const week = ref<string>()
const milliseconds = (value: number) => `${String(value)} ms`
const thousands = (value: number) => `${String(value)}k`
</script>

<template>
  <div class="linked-charts">
    <figure class="line-chart-demo">
      <figcaption class="line-chart-demo__title">Response time</figcaption>
      <GhostLineChart
        label="Response time"
        :points="weeks"
        :series="latency"
        :format-value="milliseconds"
        :linked-point="week"
        @inspect="week = $event?.pointKey"
      />
    </figure>
    <figure class="bar-chart-demo">
      <figcaption class="bar-chart-demo__title">Requests</figcaption>
      <GhostBarChart
        label="Requests"
        :points="weeks"
        :series="requests"
        :format-value="thousands"
        :linked-point="week"
        interactive-legend
        @inspect="week = $event?.pointKey"
      />
    </figure>
  </div>
</template>

<style>
/*
 * Headless GhostLineChart draws every line and marker with currentColor and
 * ships positions, ARIA and state attributes only, so this sample brings its
 * own consumer CSS. It is unscoped on purpose so the block can be copied into
 * an app stylesheet as is; the `line-chart-demo` class keeps it from reaching
 * other charts. Every line chart example carries this same block
 * (tests/integration/line-chart-examples-styles.test.ts keeps the copies
 * identical), so copy it once per app.
 *
 * It reads only semantic tokens the GhostVue palettes define, so a themed page
 * follows the active palette and color mode, and falls back to CSS system
 * colors or fixed colors without a theme.
 *
 * The four series colors default to the themes' chart.series tokens, which
 * have at least 4.5:1 contrast against surface.bg and 3:1 against the next
 * series in every flagship palette and mode. Set the four custom properties to
 * use your app's own colors. A fifth series starts the colors again, and each
 * series' marker shape and dash pattern stay as the cue that needs no color.
 */

.line-chart-demo {
  --line-chart-demo-series-0: var(
    --ghost-chart-series-0,
    light-dark(#002c3c, #c2ebff)
  );
  --line-chart-demo-series-1: var(
    --ghost-chart-series-1,
    light-dark(#b06100, #bc6900)
  );
  --line-chart-demo-series-2: var(
    --ghost-chart-series-2,
    light-dark(#4e1500, #ffded2)
  );
  --line-chart-demo-series-3: var(
    --ghost-chart-series-3,
    light-dark(#2370ea, #2e79f5)
  );

  color: var(--ghost-surface-fg, CanvasText);
  container-type: inline-size;
  font-size: 0.875rem;
  margin: 0;
  max-inline-size: 60rem;
}

.line-chart-demo__title {
  font-weight: 600;
  margin-block-end: 0.5rem;
}

/* The plot's height comes from CSS; the chart measures it. A third of the
 * container's width, but never under 16rem. (aspect-ratio with a minimum
 * height would turn that minimum into a minimum width.) */
.line-chart-demo [data-part='plot'] {
  block-size: max(16rem, 33cqi);
}

.line-chart-demo [data-part='legend'] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  list-style: none;
  margin: 0 0 0.25rem;
  padding: 0;
}

.line-chart-demo [data-part='legend-item'] {
  align-items: center;
  display: inline-flex;
  gap: 0.375rem;
}

/* With `interactive-legend` the items are toggle buttons. A hidden series is
 * struck through, so the state does not rest on a color. */
.line-chart-demo button[data-part='legend-item'] {
  background: none;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  cursor: pointer;
  font: inherit;
  min-block-size: 1.75rem;
  padding: 0.125rem 0.5rem;
}
.line-chart-demo [data-part='legend-item'][data-hidden] > svg {
  opacity: 0.4;
}
.line-chart-demo [data-part='legend-item'][data-hidden] > span {
  text-decoration: line-through;
}
@media (pointer: coarse) {
  .line-chart-demo button[data-part='legend-item'] {
    min-block-size: 2.75rem;
  }
}
/* The other series, while a legend button has the pointer or focus. */
.line-chart-demo [data-dimmed] {
  opacity: 0.25;
}

/* Series colors by index; marker shape and dash stay the redundant cue. */
.line-chart-demo :is([data-series-index='0'], [data-series-index='4']) {
  color: var(--line-chart-demo-series-0);
}
.line-chart-demo :is([data-series-index='1'], [data-series-index='5']) {
  color: var(--line-chart-demo-series-1);
}
.line-chart-demo :is([data-series-index='2'], [data-series-index='6']) {
  color: var(--line-chart-demo-series-2);
}
.line-chart-demo :is([data-series-index='3'], [data-series-index='7']) {
  color: var(--line-chart-demo-series-3);
}
.line-chart-demo [data-part='legend-item'] > span {
  color: var(--ghost-surface-fg, CanvasText);
}

.line-chart-demo [data-part='tick'],
.line-chart-demo [data-part='axis-title'] {
  fill: var(--ghost-text-muted, GrayText);
  font-size: 0.75rem;
}

.line-chart-demo [data-part='direct-label'] {
  font-size: 0.75rem;
  font-weight: 600;
}

/* Reference lines, bands and marked points are not series, so they take a
 * neutral text color. */
.line-chart-demo [data-reference-index] {
  color: var(--ghost-text-muted, GrayText);
}
/* Labels are drawn over the series. An outline in the surface color keeps them
 * readable where a line runs through. */
.line-chart-demo text[data-reference-index] {
  font-size: 0.75rem;
  stroke: var(--ghost-surface-bg, Canvas);
}

/* The focused cell's own box is the focus indicator: a ring around the
 * marker, or a column band for a missing value. */
.line-chart-demo [data-part='cell'] {
  border-radius: 999px;
}
.line-chart-demo [data-part='cell'][data-missing] {
  border-radius: 0.25rem;
}
.line-chart-demo [data-part='cell']:focus {
  outline: none;
}
.line-chart-demo [data-part='cell'][data-focus-visible] {
  box-shadow: 0 0 0 2px var(--ghost-focus-ring-color, Highlight);
}
.line-chart-demo [data-part='cell'][data-missing][data-focus-visible] {
  background: color-mix(
    in srgb,
    var(--ghost-focus-ring-color, Highlight) 12%,
    transparent
  );
}
.line-chart-demo [data-part='cell'][data-opened] {
  box-shadow: 0 0 0 2px currentColor;
}
/* Forced colors removes box-shadows and replaces backgrounds, which would
 * leave the opened and the focused cell with no indicator; draw them as
 * system-color outlines instead. The focus outline comes second so it wins
 * on a focused opened cell.
 *
 * The browser does not replace colors set on SVG parts, so a series color
 * the app sets, a fallback hex color or a muted tick fill would stay on the
 * forced background with too little contrast. Every series, reference line
 * and axis text uses the forced text color; marker shape and dash tell
 * series apart. */
@media (forced-colors: active) {
  .line-chart-demo [data-series-index],
  .line-chart-demo [data-reference-index] {
    color: CanvasText;
  }
  .line-chart-demo text[data-reference-index] {
    stroke: Canvas;
  }
  .line-chart-demo [data-part='tick'],
  .line-chart-demo [data-part='axis-title'] {
    fill: CanvasText;
  }
  .line-chart-demo [data-part='cell'][data-opened] {
    box-shadow: none;
    outline: 2px solid CanvasText;
  }
  .line-chart-demo [data-part='cell'][data-focus-visible] {
    box-shadow: none;
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }
}

.line-chart-demo [data-part='grid'][data-press-activates] {
  cursor: pointer;
}

/* Large text in a narrow container wraps the readout, so its band is taller. */
@container (max-width: 16rem) {
  .line-chart-demo [data-part='root'] {
    --ghost-line-chart-readout-band-height: 4.25rem;
  }
}

/* The readout sits in its band above the plot and follows the guide line. */
.line-chart-demo [data-part='readout'] {
  background: var(--ghost-surface-bg, Canvas);
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-md, 0.375rem);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.75rem;
  gap: 0 0.75rem;
  inset-block-start: 0.25rem;
  max-inline-size: calc(100% - 0.5rem);
  padding: 0.25rem 0.5rem;
  position: absolute;
  white-space: nowrap;
}
.line-chart-demo [data-part='readout'][data-side='start'] {
  inset-inline-start: clamp(
    0.25rem,
    var(--ghost-line-chart-readout-x),
    calc(100% - 16rem)
  );
}
.line-chart-demo [data-part='readout'][data-side='end'] {
  inset-inline-end: clamp(
    0.25rem,
    calc(100% - var(--ghost-line-chart-readout-x)),
    calc(100% - 16rem)
  );
}
.line-chart-demo [data-dir='rtl'] [data-part='readout'][data-side='start'] {
  inset-inline-start: clamp(
    0.25rem,
    calc(100% - var(--ghost-line-chart-readout-x)),
    calc(100% - 16rem)
  );
}
.line-chart-demo [data-dir='rtl'] [data-part='readout'][data-side='end'] {
  inset-inline-end: clamp(
    0.25rem,
    var(--ghost-line-chart-readout-x),
    calc(100% - 16rem)
  );
}
.line-chart-demo [data-part='readout-heading'] {
  font-weight: 600;
}

.line-chart-demo [data-layout='narrow'] [data-part='readout'] {
  inset-inline: 0.25rem;
}

.line-chart-demo [data-part='table-toggle'],
.line-chart-demo [data-part='table-button'] {
  background: none;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  color: inherit;
  font: inherit;
  min-block-size: 1.5rem;
  min-inline-size: 1.5rem;
  padding: 0.125rem 0.5rem;
}
.line-chart-demo [data-part='table-toggle'] {
  margin-block-start: 0.5rem;
}
.line-chart-demo [data-part='table-button'][data-opened] {
  font-weight: 600;
}
@media (pointer: coarse) {
  .line-chart-demo [data-part='table-button'] {
    min-block-size: 2.75rem;
    min-inline-size: 2.75rem;
  }
}

.line-chart-demo [data-part='table'] {
  border-collapse: collapse;
  margin-block-start: 0.5rem;
}
.line-chart-demo [data-part='table'] caption {
  font-weight: 600;
  text-align: start;
}
.line-chart-demo [data-part^='caption-reference-'] {
  display: block;
  font-weight: 400;
}
.line-chart-demo [data-part='table'] :is(th, td) {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  padding: 0.25rem 0.75rem;
  text-align: start;
}

.line-chart-demo [data-part='empty'],
.line-chart-demo [data-part='all-hidden'] {
  padding: 2rem;
  text-align: center;
}
</style>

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

<style scoped>
.linked-charts {
  display: grid;
  gap: 1.5rem;
  /* Let the charts shrink to the container on narrow screens. */
  grid-template-columns: minmax(0, 1fr);
  /* The last week's label is wider than the last bar, which is at the plot's
     end. This keeps its far half inside a narrow container. */
  padding-inline-end: 1rem;
  /* The same room for the values of both, so that the weeks line up. */
  --ghost-line-chart-y-axis-width: 3rem;
  --ghost-bar-chart-value-axis-size: 3rem;
}
/* Values with a unit are longer, so readouts wrap. */
@container (max-width: 30rem) {
  .linked-charts [data-ghost-line-chart] {
    --ghost-line-chart-readout-band-height: 4.25rem;
  }
}
</style>
