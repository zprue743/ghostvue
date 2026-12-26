<script setup lang="ts">
import { GhostSparkline } from '@ghostvue/vue'

/*
 * The tile states the current value and what the trend covers. The sparkline
 * adds the way it has been heading, and its summary for a screen reader.
 */

const tiles = [
  {
    label: 'Open tickets',
    now: '18',
    values: [42, 40, 41, 36, 33, 35, 30, 28, 24, 25, 21, 18],
  },
  {
    label: 'New tickets',
    now: '7',
    values: [6, 4, 7, 3, 2, 5, 1, 2, 0, 3, 5, 7],
  },
  {
    label: 'Hours to first reply',
    now: '3.5',
    // The desk was closed for two weeks: a gap, not a zero.
    values: [6, 5.5, 5, 5.5, null, null, 4.5, 4, 4.5, 4, 3, 3.5],
  },
]
</script>

<template>
  <ul class="trend-tiles">
    <li v-for="tile in tiles" :key="tile.label" class="trend-tile">
      <span class="trend-tile__label">{{ tile.label }}</span>
      <span class="trend-tile__value">{{ tile.now }}</span>
      <GhostSparkline
        class="trend-tile__trend"
        :label="`${tile.label}, last 12 weeks`"
        :values="tile.values"
      />
    </li>
  </ul>
</template>

<style scoped>
.trend-tiles {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr));
  list-style: none;
  margin: 0;
  padding: 0;
}
.trend-tile {
  background: var(--ghost-surface-bg, Canvas);
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-md, 0.375rem);
  color: var(--ghost-surface-fg, CanvasText);
  display: grid;
  gap: 0.25rem;
  /* Tiles in one row share their three rows, so a label may wrap. */
  grid-row: span 3;
  grid-template-rows: subgrid;
  padding: 1rem;
}
.trend-tile__label {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.875rem;
}
.trend-tile__value {
  font-size: 1.75rem;
  font-weight: 600;
  line-height: 1.2;
}
.trend-tile__trend {
  align-self: end;
  color: var(--ghost-chart-series-0, currentColor);
}
/* CSS sizes the drawing. The line keeps its thickness at any size. */
.trend-tile__trend :deep([data-part='drawing']) {
  block-size: 2rem;
  display: block;
  margin-block-start: 0.5rem;
  inline-size: 100%;
}
</style>
