<script setup lang="ts">
import { GhostColorSwatch } from '@ghostvue/themes'

const tokens = [
  { name: 'Primary action', token: '--ghost-action-primary-bg' },
  { name: 'Danger action', token: '--ghost-action-danger-bg' },
  { name: 'Success text', token: '--ghost-status-success-fg' },
  { name: 'Page background', token: '--ghost-surface-bg' },
  { name: 'Strong border', token: '--ghost-border-strong' },
]
</script>

<template>
  <ul class="swatch-tokens">
    <li v-for="{ name, token } in tokens" :key="token">
      <!-- The text beside it names the color, so the swatch is decorative. -->
      <GhostColorSwatch :color="token" />
      <span>{{ name }}</span>
      <code>{{ token }}</code>
    </li>
  </ul>
</template>

<style scoped>
.swatch-tokens {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.swatch-tokens li {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.swatch-tokens code {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}
</style>
