<script setup lang="ts">
import { GhostBulletChart, type GhostBulletChartSegment } from '@ghostvue/vue'

/*
 * One amount made of parts, against a goal. The table says how much is left,
 * so nobody has to measure the gap.
 */

const segments: GhostBulletChartSegment[] = [
  { key: 'platform', label: 'Platform', value: 18 },
  { key: 'design', label: 'Design', value: 9 },
  { key: 'support', label: 'Support', value: undefined },
]
</script>

<template>
  <GhostBulletChart
    class="bullet-chart-demo"
    label="Closed toward the six-week goal"
    :segments="segments"
    :target="{ label: 'Goal', value: 40 }"
  />
</template>

<style>
/*
 * GhostBulletChart ships positions, patterns and state attributes and draws
 * with currentColor, so this sample brings its own CSS. It is unscoped so the
 * block can be copied into an app stylesheet as is. Every bullet chart example
 * carries this same block, so copy it once per app.
 *
 * It reads semantic tokens of the GhostVue palettes, and falls back to system
 * colors or fixed colors without a theme.
 */
.bullet-chart-demo {
  color: var(--ghost-surface-fg, CanvasText);
  font-size: 0.875rem;
  max-inline-size: 36rem;
}
/* Room for the target, which reaches 4 pixels past the bar. */
.bullet-chart-demo [data-part='bar'] {
  block-size: 1.75rem;
  margin-block: 0.25rem 0.75rem;
}
/* What sets the target off from a bar of a similar color. */
.bullet-chart-demo [data-part='target'] {
  stroke: var(--ghost-surface-bg, Canvas);
}

/* Colors by position. The fill pattern is the cue that needs no color. */
.bullet-chart-demo [data-series-index='0'] {
  color: var(--ghost-chart-series-0, light-dark(#002c3c, #c2ebff));
}
.bullet-chart-demo [data-series-index='1'] {
  color: var(--ghost-chart-series-1, light-dark(#b06100, #bc6900));
}
.bullet-chart-demo [data-series-index='2'] {
  color: var(--ghost-chart-series-2, light-dark(#4e1500, #ffded2));
}
.bullet-chart-demo [data-series-index='3'] {
  color: var(--ghost-chart-series-3, light-dark(#2370ea, #2e79f5));
}

.bullet-chart-demo [data-part='table'] {
  border-collapse: collapse;
  inline-size: 100%;
}
.bullet-chart-demo caption {
  font-weight: 600;
  margin-block-end: 0.25rem;
  text-align: start;
}
.bullet-chart-demo :is(th, td) {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  font-weight: 400;
  padding: 0.25rem 0.5rem;
  text-align: start;
}
.bullet-chart-demo td,
.bullet-chart-demo th:last-child {
  font-variant-numeric: tabular-nums;
  text-align: end;
}
.bullet-chart-demo thead th {
  color: var(--ghost-text-muted, GrayText);
}
.bullet-chart-demo [data-part='sample'] {
  margin-inline-end: 0.25rem;
  vertical-align: text-bottom;
}
.bullet-chart-demo :is([data-part='total'], [data-current]) > * {
  font-weight: 600;
}
</style>
