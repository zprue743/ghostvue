<script setup lang="ts">
import { GhostButton, GhostIcon } from '@ghostvue/themes'

const variants = ['solid', 'soft', 'outline', 'ghost'] as const
const tones = ['accent', 'neutral', 'danger'] as const
const plus = 'M12 5v14M5 12h14'
</script>

<template>
  <div class="buttons">
    <div v-for="variant in variants" :key="variant" class="buttons__row">
      <GhostButton
        v-for="tone in tones"
        :key="tone"
        :variant="variant"
        :tone="tone"
        >{{ `${variant} ${tone}` }}</GhostButton
      >
    </div>
    <div class="buttons__row">
      <GhostButton size="sm">Small</GhostButton>
      <GhostButton>Medium</GhostButton>
      <GhostButton size="lg">Large</GhostButton>
      <GhostButton icon-only aria-label="Add"
        ><GhostIcon :path="plus"
      /></GhostButton>
    </div>
    <div class="buttons__row">
      <GhostButton loading>Saving</GhostButton>
      <GhostButton disabled>Disabled</GhostButton>
      <GhostButton variant="outline" tone="neutral" disabled
        >Disabled outline</GhostButton
      >
    </div>
  </div>
</template>

<style scoped>
.buttons {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.buttons__row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}
</style>
