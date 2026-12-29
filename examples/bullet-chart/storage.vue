<script setup lang="ts">
import '@ghostvue/themes/recipes/bullet-chart.css'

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
  <div class="storage-demo ghost-themed-scope">
    <label>
      <input v-model="emptied" type="checkbox" />
      Show an empty bucket
    </label>
    <GhostBulletChart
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

<style scoped>
.storage-demo {
  color: var(--ghost-surface-fg, CanvasText);
  display: grid;
  font-size: 0.875rem;
  gap: 0.75rem;
  max-inline-size: 36rem;
}
</style>
