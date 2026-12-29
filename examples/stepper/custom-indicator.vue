<script setup lang="ts">
import { ref } from 'vue'

import { GhostStepper, GhostVisuallyHidden } from '@ghostvue/vue'

const steps = [
  {
    value: 'upload',
    label: 'Upload',
    hint: 'CSV or XLSX',
    icon: 'M12 16V4m0 0-4 4m4-4 4 4M4 20h16',
    completed: true,
  },
  {
    value: 'map',
    label: 'Map columns',
    hint: '12 columns',
    icon: 'M4 6h16M4 12h16M4 18h10',
  },
  {
    value: 'import',
    label: 'Import',
    hint: 'About 2 minutes',
    icon: 'M5 13l4 4L19 7',
  },
]

const current = ref('map')
</script>

<template>
  <GhostStepper
    v-model="current"
    :steps="steps"
    aria-label="Import steps"
    class="import-steps"
  >
    <template #indicator="{ step }">
      <svg viewBox="0 0 24 24" width="16" height="16" focusable="false">
        <path
          :d="step.icon"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
        />
      </svg>
    </template>
    <template #label="{ step }">
      <span class="import-steps__name">{{ step.label }}</span>
      <span class="import-steps__hint">
        <GhostVisuallyHidden>, </GhostVisuallyHidden>{{ step.hint }}
      </span>
    </template>
  </GhostStepper>
</template>

<style scoped>
/* Headless: every rule below is consumer CSS on the data-part hooks. */
.import-steps :deep([data-part='list']) {
  /* A step that does not fit moves to the next line on a phone. */
  flex-wrap: wrap;
  gap: 0.5rem;
}

.import-steps :deep([data-part='item']) {
  align-items: center;
  display: flex;
  flex: 1 1 0;
  gap: 0.5rem;
}

.import-steps :deep([data-part='item']:last-child) {
  flex: 0 1 auto;
}

.import-steps :deep([data-part='trigger']) {
  align-items: center;
  background: transparent;
  border: 0;
  color: var(--ghost-text-default, CanvasText);
  cursor: pointer;
  display: flex;
  font: inherit;
  gap: 0.5rem;
  min-block-size: 2.75rem;
  padding: 0 0.25rem;
  position: relative;
  text-align: start;
}

.import-steps :deep([data-part='trigger']:disabled) {
  cursor: not-allowed;
  opacity: 0.6;
}

.import-steps :deep([data-part='indicator']) {
  align-items: center;
  border: 1px solid currentColor;
  border-radius: 0.5rem;
  display: inline-flex;
  flex: none;
  block-size: 2rem;
  inline-size: 2rem;
  justify-content: center;
}

.import-steps :deep([data-state='current'] > [data-part='indicator']) {
  background: var(--ghost-action-primary-bg, Highlight);
  border-color: var(--ghost-action-primary-bg, Highlight);
  color: var(--ghost-action-primary-fg, HighlightText);
}

.import-steps :deep([data-part='label']) {
  display: grid;
}

.import-steps__hint {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.8125rem;
}

.import-steps :deep([data-part='separator']) {
  background: var(--ghost-border-default, GrayText);
  block-size: 1px;
  flex: 1 1 1rem;
}

/* Muted text is not gray in forced colors, so a disabled step sets it. */
@media (forced-colors: active) {
  .import-steps :deep([data-part='trigger']:disabled) {
    color: GrayText;
    opacity: 1;
  }

  .import-steps :deep([data-part='trigger']:disabled .import-steps__hint) {
    color: inherit;
  }
}
</style>
