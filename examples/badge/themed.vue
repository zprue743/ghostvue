<script setup lang="ts">
import { GhostBadge } from '@ghostvue/themes'
</script>

<template>
  <div class="badge-tones">
    <GhostBadge>Draft</GhostBadge>
    <GhostBadge tone="success">Paid</GhostBadge>
    <GhostBadge tone="warning">Refunded</GhostBadge>
    <GhostBadge variant="outline" tone="danger">Past due</GhostBadge>
  </div>
</template>

<style scoped>
.badge-tones {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}
</style>
