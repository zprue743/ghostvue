<script setup lang="ts">
import '@ghostvue/themes/recipes/sparkline.css'

import { GhostSparkline } from '@ghostvue/vue'

/*
 * Every row uses the same scale, so the lines can be compared: Support really
 * closes more than Design. Without `valueDomain` each line fills its own box.
 */

const teams = [
  { name: 'Support', values: [38, 41, 36, 44, 47, 43, 49, 52] },
  { name: 'Platform', values: [22, 25, 19, null, 24, 28, 27, 31] },
  { name: 'Design', values: [6, 8, null, 7, null, 6, 8, null] },
]

const highest = Math.max(
  ...teams.flatMap((team) => team.values.map((value) => value ?? 0)),
)
</script>

<template>
  <div class="ghost-themed-scope">
    <div class="trend">
      <table class="trend-table">
        <caption>
          Tickets closed, last 8 weeks
        </caption>
        <thead>
          <tr>
            <th scope="col">Team</th>
            <th scope="col">Trend</th>
            <th scope="col" class="trend-table__number">This week</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="team in teams" :key="team.name">
            <th scope="row">{{ team.name }}</th>
            <td>
              <GhostSparkline
                :label="`${team.name}, tickets closed`"
                :values="team.values"
                :value-domain="[0, highest]"
              />
            </td>
            <td class="trend-table__number">
              {{ team.values.at(-1) ?? 'No data' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
/* On a phone the space and the lines get smaller, so the page never pans. */
.trend {
  container-type: inline-size;
}
.trend-table {
  --ghost-sparkline-width: min(6rem, 30cqi);

  border-collapse: collapse;
  color: var(--ghost-surface-fg, CanvasText);
  font-size: 0.875rem;
}
.trend-table caption {
  font-weight: 600;
  margin-block-end: 0.5rem;
  text-align: start;
}
.trend-table :is(th, td) {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  padding: 0.5rem min(1rem, 3.5cqi);
  text-align: start;
  vertical-align: middle;
}
.trend-table .trend-table__number {
  font-variant-numeric: tabular-nums;
  text-align: end;
}
</style>
