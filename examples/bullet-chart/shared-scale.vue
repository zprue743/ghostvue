<script setup lang="ts">
import '@ghostvue/themes/recipes/bullet-chart.css'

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
  <ul class="bullet-chart-list ghost-themed-scope">
    <li v-for="team in teams" :key="team.name">
      <span aria-hidden="true">
        {{ team.name }}: {{ team.closed }} of {{ team.goal }}
      </span>
      <GhostBulletChart
        details="hidden"
        :label="`${team.name}, closed this month`"
        :segments="[{ key: 'closed', label: 'Closed', value: team.closed }]"
        :target="{ label: 'Goal', value: team.goal }"
        :max="max"
      />
    </li>
  </ul>
</template>

<style scoped>
.bullet-chart-list {
  color: var(--ghost-surface-fg, CanvasText);
  display: block;
  font-size: 0.875rem;
  list-style: none;
  margin: 0;
  max-inline-size: 36rem;
  padding: 0;
}
</style>
