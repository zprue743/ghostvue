<script setup lang="ts">
import { GhostPieChart, type GhostPieChartSlice } from '@ghostvue/vue'

/*
 * A full circle. The smallest part is far below 1%: it is still drawn, as a
 * line, and its share reads "<1%" and never "0%".
 */

const slices: GhostPieChartSlice[] = [
  { key: 'desktop', label: 'Desktop', value: 6120 },
  { key: 'phone', label: 'Phone', value: 3480 },
  { key: 'tablet', label: 'Tablet', value: 390 },
  { key: 'tv', label: 'TV', value: 10 },
]
</script>

<template>
  <GhostPieChart
    class="pie-chart-demo"
    label="Visits by device"
    shape="pie"
    :slices="slices"
    :messages="{ partColumn: 'Device', valueColumn: 'Visits' }"
  />
</template>

<style>
/*
 * GhostPieChart ships shapes, patterns and state attributes and draws with
 * currentColor, so this sample brings its own CSS. It is unscoped so the block
 * can be copied into an app stylesheet as is. Every pie chart example carries
 * this same block, so copy it once per app.
 *
 * It reads semantic tokens of the GhostVue palettes, and falls back to system
 * colors or fixed colors without a theme.
 */
.pie-chart-demo {
  align-items: center;
  color: var(--ghost-surface-fg, CanvasText);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.875rem;
  /* The table moves below the drawing when both do not fit. */
  gap: 1rem 2rem;
}
.pie-chart-demo [data-part='drawing'] {
  container-type: inline-size;
  inline-size: 13rem;
}
/* Never wider than the hole, also with large text on a small screen. */
.pie-chart-demo [data-part='center'] {
  font-size: min(1.125rem, 10cqi);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.pie-chart-demo [data-part='outline'] {
  color: var(--ghost-border-default, GrayText);
}
/* A dashed outline says that a part is missing, so it needs more contrast. */
.pie-chart-demo [data-part='outline'][data-incomplete] {
  color: inherit;
}

/* Colors by position. The fill pattern is the cue that needs no color. */
.pie-chart-demo :is([data-series-index='0'], [data-series-index='4']) {
  color: var(--ghost-chart-series-0, light-dark(#002c3c, #c2ebff));
}
.pie-chart-demo :is([data-series-index='1'], [data-series-index='5']) {
  color: var(--ghost-chart-series-1, light-dark(#b06100, #bc6900));
}
.pie-chart-demo [data-series-index='2'] {
  color: var(--ghost-chart-series-2, light-dark(#4e1500, #ffded2));
}
.pie-chart-demo [data-series-index='3'] {
  color: var(--ghost-chart-series-3, light-dark(#2370ea, #2e79f5));
}

.pie-chart-demo [data-part='table'] {
  border-collapse: collapse;
}
.pie-chart-demo caption {
  font-weight: 600;
  margin-block-end: 0.25rem;
  text-align: start;
}
.pie-chart-demo :is(th, td) {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  font-weight: 400;
  /* In pixels, so larger text does not also make the columns wider. */
  padding: 4px 8px;
  text-align: start;
}
.pie-chart-demo :is(td, thead th:not(:first-child)) {
  font-variant-numeric: tabular-nums;
  text-align: end;
}
.pie-chart-demo thead th {
  color: var(--ghost-text-muted, GrayText);
}
.pie-chart-demo [data-part='sample'] {
  margin-inline-end: 0.25rem;
  vertical-align: text-bottom;
}
.pie-chart-demo [data-part='total'] > * {
  font-weight: 600;
}

/* The slice and the row under the mouse. */
.pie-chart-demo [data-part='slice'][data-highlighted] {
  stroke-width: 4;
}
.pie-chart-demo [data-part='row'][data-highlighted] > * {
  text-decoration: underline;
}
</style>
