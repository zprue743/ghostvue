<script setup lang="ts">
import { GhostTag, GhostTagGroup } from '@ghostvue/themes'

const tones = ['neutral', 'accent', 'success', 'warning', 'danger'] as const
const variants = ['soft', 'solid', 'outline', 'ghost'] as const
</script>

<template>
  <div class="tag-tones">
    <GhostTagGroup
      v-for="variant in variants"
      :key="variant"
      :aria-label="`${variant} tags`"
    >
      <GhostTag
        v-for="tone in tones"
        :key="tone"
        removable
        :tone="tone"
        :variant="variant"
      >
        {{ tone }}
      </GhostTag>
      <GhostTag :variant="variant">fixed</GhostTag>
      <GhostTag removable disabled :variant="variant">disabled</GhostTag>
      <GhostTag removable size="sm" :variant="variant">small</GhostTag>
    </GhostTagGroup>
  </div>
</template>

<style scoped>
.tag-tones {
  display: grid;
  gap: var(--ghost-space-gap-md);
}
</style>
