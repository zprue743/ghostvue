<script setup lang="ts">
import { GhostBadge } from '@ghostvue/themes'

const variants = ['solid', 'soft', 'outline', 'ghost'] as const
const tones = ['accent', 'neutral', 'success', 'warning', 'danger'] as const
</script>

<template>
  <div class="badges">
    <div v-for="variant in variants" :key="variant" class="badges__row">
      <GhostBadge
        v-for="tone in tones"
        :key="tone"
        :variant="variant"
        :tone="tone"
        >{{ `${variant} ${tone}` }}</GhostBadge
      >
    </div>
    <div class="badges__row">
      <GhostBadge size="sm">Small</GhostBadge>
      <span class="badges__live"><GhostBadge dot tone="success" /> Live</span>
    </div>
  </div>
</template>

<style scoped>
.badges {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.badges__row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.badges__live {
  align-items: center;
  display: inline-flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-xs);
}
</style>
