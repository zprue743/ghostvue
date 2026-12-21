<script setup lang="ts">
import {
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <GhostTooltip :delay-duration="300" :close-delay="150">
    <GhostTooltipTrigger aria-label="Archive row">
      <span aria-hidden="true">📦</span>
    </GhostTooltipTrigger>
    <GhostTooltipContent class="archive-tooltip" :offset="6">
      Move this dataset to long-term archive storage.
    </GhostTooltipContent>
  </GhostTooltip>
</template>

<style scoped>
/*
 * Bare state styles keyed on the parts' data hooks; copy and restyle.
 * The label portals to <body> but carries this file's scope attribute, so
 * no :deep() is needed. Positioning comes from the component.
 */
/*
 * An opaque, layered label above page content. The label is mounted only
 * while open, so data-state is always "open" here.
 */
.archive-tooltip[data-state='open'] {
  z-index: 50;
  max-inline-size: min(16rem, calc(100vw - 2rem));
  box-sizing: border-box;
  padding: 0.25rem 0.5rem;
  /* Transparent until forced colors draws it, since the fill is dropped. */
  border: 1px solid transparent;
  border-radius: 0.25rem;
  background: var(--ghost-surface-inverse-bg, CanvasText);
  color: var(--ghost-surface-inverse-fg, Canvas);
  font-size: 0.8125rem;
  line-height: 1.4;
}
</style>
