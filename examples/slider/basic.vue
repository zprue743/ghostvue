<script setup lang="ts">
import { ref } from 'vue'

import { GhostSlider } from '@ghostvue/vue'

const amount = ref(35)
</script>

<template>
  <GhostSlider
    v-model="amount"
    aria-label="Donation amount slider"
    :min="0"
    :max="100"
    :step="5"
  />
  <p>{{ amount }} credits</p>
</template>

<style scoped>
/*
 * Bare state styles keyed on the parts' data hooks; copy and restyle.
 * The library positions the rail, range, and thumbs; the root needs a box.
 * Parts render inside GhostSlider, outside this file's scope attribute, so
 * they need :deep(). System colors follow light and dark without a theme.
 */
.ghost-slider {
  block-size: 1.5rem;
  inline-size: min(100%, 20rem);
  position: relative;
}

.ghost-slider :deep([data-part='rail']) {
  background: GrayText;
  border-radius: 999px;
}

.ghost-slider :deep([data-part='range']) {
  background: Highlight;
  border-radius: 999px;
}

.ghost-slider :deep([data-part='thumb']) {
  background: Canvas;
  block-size: 1.125rem;
  border: 2px solid Highlight;
  border-radius: 50%;
  box-sizing: border-box;
  inline-size: 1.125rem;
}

.ghost-slider :deep([data-part='thumb']:focus-visible) {
  outline: 2px solid Highlight;
  outline-offset: 2px;
}

.ghost-slider :deep([data-part='thumb'][aria-disabled='true']) {
  opacity: 0.5;
}
</style>
