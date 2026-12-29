<script setup lang="ts">
import '@ghostvue/themes/recipes/pie-chart.css'

import { computed, ref } from 'vue'

import { GhostPieChart, type GhostPieChartSlice } from '@ghostvue/vue'

/*
 * A zero and a missing value are not the same. Marketing spent nothing.
 * Support has not reported, so the total is incomplete, and the outline is
 * dashed because a full circle would pass for the whole.
 */

const reported: GhostPieChartSlice[] = [
  { key: 'platform', label: 'Platform', value: 320 },
  { key: 'design', label: 'Design', value: 180 },
  { key: 'marketing', label: 'Marketing', value: 0 },
  { key: 'support', label: 'Support', value: null },
]

const view = ref<'some' | 'none' | 'empty'>('some')
const slices = computed(() =>
  view.value === 'empty'
    ? []
    : reported.map((slice) =>
        view.value === 'none' ? { ...slice, value: null } : slice,
      ),
)
</script>

<template>
  <div class="missing-parts ghost-themed-scope">
    <label>
      Data
      <select v-model="view">
        <option value="some">Three of four teams</option>
        <option value="none">No team has reported</option>
        <option value="empty">No teams</option>
      </select>
    </label>
    <GhostPieChart
      label="Hours by team"
      :slices="slices"
      :messages="{ partColumn: 'Team', valueColumn: 'Hours' }"
    >
      <template #center="{ total }">
        {{ total.value ?? 'No data' }}
        <small v-if="total.value !== undefined">hours so far</small>
      </template>
      <template #empty>Add a team to see its hours.</template>
    </GhostPieChart>
  </div>
</template>

<style scoped>
.missing-parts {
  color: var(--ghost-surface-fg, CanvasText);
  display: grid;
  font-size: 0.875rem;
  gap: 1rem;
}
.missing-parts select {
  background: var(--ghost-surface-bg, Canvas);
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  color: inherit;
  font: inherit;
  min-block-size: 1.75rem;
}
@media (pointer: coarse) {
  .missing-parts select {
    min-block-size: 2.75rem;
  }
}
.missing-parts small {
  display: block;
  font-size: 0.7em;
  font-weight: 400;
}
</style>
