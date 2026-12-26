<script setup lang="ts">
import { ref } from 'vue'

import { GhostColorPicker, GhostColorPickerPanel } from '@ghostvue/themes'

const series = ref<string | null>('#0f766e')
const swatches = [
  { value: '#0f766e', label: 'Lagoon' },
  { value: '#1d4ed8', label: 'Cobalt' },
  { value: '#b45309', label: 'Amber' },
]
const bars = [40, 65, 52, 88, 71]
</script>

<template>
  <div class="editor">
    <GhostColorPicker v-model="series" :swatches="swatches">
      <GhostColorPickerPanel aria-label="Color of the revenue bars" />
    </GhostColorPicker>
    <div
      class="chart"
      role="img"
      aria-label="Revenue rising over five months"
      :style="{ '--series': series ?? 'transparent' }"
    >
      <span
        v-for="bar in bars"
        :key="bar"
        :style="{ blockSize: `${bar}%` }"
      ></span>
    </div>
  </div>
</template>

<style scoped>
.editor {
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-lg);
}

.chart {
  align-items: end;
  block-size: 10rem;
  border-block-end: 1px solid var(--ghost-border-strong);
  display: flex;
  gap: var(--ghost-space-gap-xs);
  inline-size: 14rem;
  max-inline-size: 100%;
}

.chart span {
  background: var(--series);
  border: 1px solid var(--ghost-border-strong);
  border-block-end: 0;
  flex: 1;
}
</style>
