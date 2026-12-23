<script setup lang="ts">
import { GhostSwitch } from '@ghostvue/vue'
</script>

<template>
  <div class="switch-row">
    <label for="airplane">Airplane mode</label>
    <GhostSwitch id="airplane" />
  </div>
</template>

<style scoped>
/*
 * Bare state styles keyed on the parts' data hooks; copy and restyle.
 * GhostSwitch renders two root elements, so neither the button nor its track
 * and thumb carry this file's scope attribute: they need :deep(). System
 * colors follow light and dark mode without a theme.
 */
.switch-row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.switch-row :deep([data-part='track']) {
  background: Canvas;
  block-size: 1.25rem;
  border: 1px solid GrayText;
  border-radius: 999px;
  box-sizing: border-box;
  display: block;
  inline-size: 2.25rem;
  position: relative;
}

.switch-row :deep([data-part='thumb']) {
  background: GrayText;
  block-size: 0.875rem;
  border-radius: 50%;
  inline-size: 0.875rem;
  inset-block-start: calc(50% - 0.4375rem);
  inset-inline-start: 0.125rem;
  position: absolute;
}

.switch-row :deep([data-state='checked'] > [data-part='track']) {
  background: Highlight;
  border-color: Highlight;
}

.switch-row :deep([data-state='checked'] [data-part='thumb']) {
  background: HighlightText;
  inset-inline-start: calc(100% - 1rem);
}

.switch-row :deep([data-part='root']:disabled) {
  opacity: 0.5;
}
</style>
