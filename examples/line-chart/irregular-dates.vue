<script setup lang="ts">
import {
  GhostLineChart,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

// One count of open bugs per release. Releases come when they are ready, so
// the dates are 4 to 41 days apart.
interface Release extends LineChartPoint {
  readonly date: string
}

const points: Release[] = [
  release('4.0', '2027-01-08', 'Jan 8'),
  release('4.0.1', '2027-01-12', 'Jan 12'),
  release('4.1', '2027-02-22', 'Feb 22'),
  release('4.1.1', '2027-02-26', 'Feb 26'),
  release('4.2', '2027-03-19', 'Mar 19'),
  release('4.3', '2027-04-23', 'Apr 23'),
  release('4.4', '2027-05-14', 'May 14'),
]

// Nobody counted Design's bugs at release 4.2. The point stays, without a
// value, so the chart shows a gap instead of joining the neighbors.
const counts = {
  platform: [14, 9, 21, 12, 10, 16, 8],
  design: [6, 5, 9, 7, undefined, 4, 3],
}

const series: LineChartSeries[] = [
  { key: 'platform', label: 'Platform', values: valuesOf(counts.platform) },
  { key: 'design', label: 'Design', values: valuesOf(counts.design) },
]

// Any growing number works. A date without a time is read as UTC, so the
// spacing is the same on the server and in every time zone.
function dateOf(point: Release): number {
  return Date.parse(point.date)
}

function release(version: string, date: string, label: string): Release {
  return { key: version, label, description: `release ${version}`, date }
}

function valuesOf(list: readonly (number | undefined)[]) {
  return points.flatMap((point, i) => {
    const value = list[i]
    return value === undefined ? [] : [{ pointKey: point.key, value }]
  })
}
</script>

<template>
  <figure class="line-chart-demo">
    <figcaption class="line-chart-demo__title">
      Open bugs at each release
    </figcaption>
    <GhostLineChart
      label="Open bugs at each release"
      :points="points"
      :series="series"
      :point-position="dateOf"
      x-label="Date"
      y-label="Open bugs"
    />
  </figure>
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
