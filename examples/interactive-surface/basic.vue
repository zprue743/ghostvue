<script setup lang="ts">
import { GhostInteractiveSurface } from '@ghostvue/themes'
</script>

<template>
  <div class="surface-basic-example">
    <GhostInteractiveSurface class="surface-basic-example__card">
      <span class="report-card__title">Quarterly report</span>
      <span class="report-card__copy">
        The glow follows the pointer. Copy stays readable without it.
      </span>
    </GhostInteractiveSurface>
  </div>
</template>

<style scoped>
.surface-basic-example {
  display: grid;
}

.report-card__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.report-card__copy {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}
</style>

<!--
  Unscoped on purpose: the themed surface forwards `class` to its inner
  element, which does not carry this file's scoped attribute.
-->
<style>
.surface-basic-example__card {
  align-content: start;
  background-color: var(--ghost-elevation-1-bg, Canvas);
  border: var(--ghost-border-hairline-width, 1px) solid
    var(--ghost-elevation-1-border, CanvasText);
  border-radius: var(--ghost-radius-md, 0.5rem);
  box-sizing: border-box;
  display: grid;
  gap: var(--ghost-space-gap-xs);
  min-block-size: 8rem;
  padding: var(--ghost-space-inset-md);
}
</style>
