<script setup lang="ts">
import { GhostBadge, GhostButton, GhostIcon, GhostLink } from '@ghostvue/themes'

const rollBack = ['M4 5v5h5', 'M4.5 10a8 8 0 1 1-.4 4']
const traffic = 'M3 12h4l3-8 4 16 3-8h4'
</script>

<template>
  <div class="controls">
    <GhostButton size="sm" variant="outline" tone="neutral">
      <GhostIcon :path="rollBack" />
      Roll back
    </GhostButton>
    <GhostButton variant="outline" tone="neutral">
      <GhostIcon :path="rollBack" />
      Roll back
    </GhostButton>
    <GhostButton size="lg" variant="outline" tone="neutral">
      <GhostIcon :path="rollBack" />
      Roll back
    </GhostButton>
    <!-- The button carries the name. The icon inside it stays decorative. -->
    <GhostButton icon-only aria-label="Roll back" tone="danger">
      <GhostIcon :path="rollBack" />
    </GhostButton>
    <GhostBadge tone="success">
      <GhostIcon :path="traffic" />
      Live
    </GhostBadge>
    <GhostLink href="#traffic">
      <GhostIcon :path="traffic" />
      API traffic
    </GhostLink>
  </div>
</template>

<style scoped>
.controls {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-family: var(--ghost-type-family-sans);
  gap: var(--ghost-space-gap-md);
}
</style>
