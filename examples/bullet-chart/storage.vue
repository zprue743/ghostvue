<script setup lang="ts">
import { ref } from 'vue'

import { GhostBulletChart, type GhostBulletChartSegment } from '@ghostvue/vue'

/*
 * A stacked meter. The capacity is the target, so the table can say "3 GB
 * over": `max` would only end the scale.
 */

const segments: GhostBulletChartSegment[] = [
  { key: 'images', label: 'Images', value: 61.4 },
  { key: 'video', label: 'Video', value: 28.9 },
  { key: 'documents', label: 'Documents', value: 9.7 },
  { key: 'other', label: 'Other', value: 3 },
]

// Without segments the chart shows its `empty` slot instead.
const emptied = ref(false)

const formatValue = (value: number) => `${value.toLocaleString('en-US')} GB`
</script>

<template>
  <div class="storage-demo">
    <label>
      <input v-model="emptied" type="checkbox" />
      Show an empty bucket
    </label>
    <GhostBulletChart
      class="bullet-chart-demo"
      label="Storage by file type"
      :segments="emptied ? [] : segments"
      :target="{ label: 'Capacity', value: 100 }"
      :format-value="formatValue"
      :messages="{ partColumn: 'File type', valueColumn: 'Used' }"
    >
      <template #empty>Nothing is stored yet.</template>
    </GhostBulletChart>
  </div>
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

<style scoped>
.storage-demo {
  color: var(--ghost-surface-fg, CanvasText);
  display: grid;
  font-size: 0.875rem;
  gap: 0.75rem;
}
</style>
