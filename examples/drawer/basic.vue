<script setup lang="ts">
import {
  GhostDrawer,
  GhostDrawerClose,
  GhostDrawerContent,
  GhostDrawerOverlay,
  GhostDrawerTitle,
  GhostDrawerTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <!-- Trigger, Content and Title are the minimal composition. -->
  <GhostDrawer>
    <GhostDrawerTrigger>Open filters</GhostDrawerTrigger>
    <!-- Optional: the backdrop. -->
    <GhostDrawerOverlay class="drawer-overlay" />
    <GhostDrawerContent class="drawer-content">
      <GhostDrawerTitle>Filters</GhostDrawerTitle>
      <!-- Optional: Escape and outside clicks also close the drawer. -->
      <GhostDrawerClose>Close</GhostDrawerClose>
    </GhostDrawerContent>
  </GhostDrawer>
</template>

<style scoped>
/*
 * Bare state styles keyed on the parts' data hooks; copy and restyle.
 * Overlay and content portal to <body> but carry this file's scope
 * attribute, so no :deep() is needed.
 */
.drawer-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
}

.drawer-overlay[data-state='open'] {
  background: rgb(0 0 0 / 50%);
}

.drawer-content {
  position: fixed;
  inset-block: 0;
  z-index: 50;
  inline-size: min(20rem, calc(100vw - 3rem));
  box-sizing: border-box;
  padding: 1rem;
  background: var(--ghost-elevation-3-bg, Canvas);
  color: var(--ghost-surface-fg, CanvasText);
}

/*
 * A fixed panel resolves inline insets against <html>, not the trigger's
 * subtree, so map data-side and data-dir to a physical edge. Add top and
 * bottom sheets the same way.
 */
.drawer-content:is(
  [data-side='end'][data-dir='ltr'],
  [data-side='start'][data-dir='rtl']
) {
  right: 0;
  border-left: 1px solid var(--ghost-border-default, GrayText);
}

.drawer-content:is(
  [data-side='start'][data-dir='ltr'],
  [data-side='end'][data-dir='rtl']
) {
  left: 0;
  border-right: 1px solid var(--ghost-border-default, GrayText);
}

.drawer-content [data-part='title'] {
  margin: 0 0 1rem;
  font-size: 1.125rem;
}
</style>
