<script setup lang="ts">
import { GhostBulletChart } from '@ghostvue/vue'

/*
 * The same `max` makes the bars comparable. The text above each bar has the
 * numbers, so `details="hidden"` keeps the charts' tables for assistive
 * technology only.
 */

const teams = [
  { name: 'Support', closed: 52, goal: 45 },
  { name: 'Platform', closed: 31, goal: 40 },
  { name: 'Design', closed: 12, goal: 12 },
]

const max = Math.max(...teams.flatMap(({ closed, goal }) => [closed, goal]))
</script>

<template>
  <ul class="bullet-chart-list">
    <li v-for="team in teams" :key="team.name">
      <span aria-hidden="true">
        {{ team.name }}: {{ team.closed }} of {{ team.goal }}
      </span>
      <GhostBulletChart
        class="bullet-chart-demo"
        details="hidden"
        :label="`${team.name}, closed this month`"
        :segments="[{ key: 'closed', label: 'Closed', value: team.closed }]"
        :target="{ label: 'Goal', value: team.goal }"
        :max="max"
      />
    </li>
  </ul>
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
.bullet-chart-list {
  color: var(--ghost-surface-fg, CanvasText);
  font-size: 0.875rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
</style>
