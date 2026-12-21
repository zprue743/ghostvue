<script setup lang="ts">
import {
  GhostLineChart,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

// Twelve reporting weeks. Keys are stable identities, never array indexes.
const points: LineChartPoint[] = Array.from({ length: 12 }, (_, i) => ({
  key: `2027-W${String(i + 1).padStart(2, '0')}`,
  label: `Week ${String(i + 1)}`,
}))

// Values are sparse: Platform has no entry for week 3, so the chart draws a
// gap there and its cell says "No data". Design's 0 in week 4 is a
// measurement and sits on the baseline.
const counts = {
  platform: [4, 5, undefined, 6, 3, 0, 7, 9, 8, 6, 10, 12],
  design: [2, 1, 3, 0, 3, 0, 2, 4, 3, 5, 4, 6],
}

const series: LineChartSeries[] = [
  { key: 'platform', label: 'Platform', values: valuesOf(counts.platform) },
  { key: 'design', label: 'Design', values: valuesOf(counts.design) },
]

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
      Weekly issue closures by team
    </figcaption>
    <GhostLineChart
      label="Weekly issue closures by team"
      :points="points"
      :series="series"
      x-label="Week"
      y-label="Issues closed"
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
 * The four series colors are example inputs, not library API: replace them
 * with your app's own series colors. The defaults reuse the primary and status
 * text tones because the themes define no categorical chart colors yet; a
 * status tone can suggest a meaning (such as "danger") the data does not
 * have. Each default has at least 3:1 contrast against surface.bg in every
 * flagship palette and mode. Neighboring defaults do not reach 3:1 against
 * each other, so each series' marker shape and dash pattern carry the
 * difference.
 */

.line-chart-demo {
  --line-chart-demo-series-0: var(--ghost-text-primary, LinkText);
  --line-chart-demo-series-1: var(--ghost-text-warning, #a15c00);
  --line-chart-demo-series-2: var(--ghost-text-success, #1f7a3a);
  --line-chart-demo-series-3: var(--ghost-text-danger, #d1242f);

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
 * leave the focused cell with no indicator; draw it as a system-color
 * outline instead. */
@media (forced-colors: active) {
  .line-chart-demo [data-part='cell'][data-focus-visible] {
    box-shadow: none;
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }
}

.line-chart-demo [data-part='grid'][data-press-activates] {
  cursor: pointer;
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
.line-chart-demo [data-part='table'] :is(th, td) {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  padding: 0.25rem 0.75rem;
  text-align: start;
}

.line-chart-demo [data-part='empty'] {
  padding: 2rem;
  text-align: center;
}
</style>
