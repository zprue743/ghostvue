<script setup lang="ts">
import { GhostCard } from '@ghostvue/themes'
</script>

<template>
  <div class="card-surfaces">
    <GhostCard data-elevation="3">
      <strong>Raised</strong>
      <div class="card-surfaces__row">
        <GhostCard class="card-surfaces__dense" data-elevation="0">
          Flat
        </GhostCard>
        <GhostCard class="card-surfaces__dense">Default</GhostCard>
      </div>
    </GhostCard>
    <div class="card-surfaces__stage" data-gradient="aurora">
      <GhostCard data-material="glass">Glass</GhostCard>
      <GhostCard data-material="grain">Grain</GhostCard>
    </div>
  </div>
</template>

<style scoped>
.card-surfaces {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 26rem;
}

.card-surfaces__row,
.card-surfaces__stage {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: 1fr 1fr;
}

.card-surfaces__row {
  margin-block-start: var(--ghost-space-stack-sm);
}

.card-surfaces__stage {
  border-radius: var(--ghost-radius-md);
  padding: var(--ghost-space-inset-md);
}

.card-surfaces__dense {
  padding: var(--ghost-space-inset-sm);
}
</style>
