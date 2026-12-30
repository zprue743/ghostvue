<script setup lang="ts">
import { GhostSlider } from '@ghostvue/themes'
</script>

<template>
  <div class="sliders">
    <GhostSlider aria-label="Volume" :default-value="60" />
    <GhostSlider
      aria-label="Price"
      range
      :default-value="[20, 70]"
      tone="neutral"
    />
    <GhostSlider aria-label="Risk" :default-value="80" tone="danger" />
    <GhostSlider aria-label="Locked volume" :default-value="40" disabled />
  </div>
</template>

<style scoped>
.sliders {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
}
</style>
