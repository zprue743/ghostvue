<script setup lang="ts">
import {
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <!-- Trigger, Content and Title are the minimal composition. -->
  <GhostDialog>
    <GhostDialogTrigger>Open dialog</GhostDialogTrigger>
    <!-- Optional: the backdrop. -->
    <GhostDialogOverlay class="dialog-overlay" />
    <GhostDialogContent class="dialog-content">
      <GhostDialogTitle>Account settings</GhostDialogTitle>
      <!-- Optional: Escape and outside clicks also close the dialog. -->
      <GhostDialogClose>Close</GhostDialogClose>
    </GhostDialogContent>
  </GhostDialog>
</template>

<style scoped>
/*
 * Bare state styles keyed on the parts' data hooks; copy and restyle.
 * Overlay and content portal to <body> but carry this file's scope
 * attribute, so no :deep() is needed.
 */
.dialog-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
}

.dialog-overlay[data-state='open'] {
  background: rgb(0 0 0 / 50%);
}

.dialog-content {
  position: fixed;
  inset-block-start: 50%;
  /* Physical left so the -50% translate centers it in RTL too. */
  left: 50%;
  z-index: 50;
  translate: -50% -50%;
  inline-size: min(24rem, calc(100vw - 2rem));
  box-sizing: border-box;
  padding: 1rem;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: 0.5rem;
  background: var(--ghost-elevation-3-bg, Canvas);
  color: var(--ghost-surface-fg, CanvasText);
}

.dialog-content [data-part='title'] {
  margin: 0 0 1rem;
  font-size: 1.125rem;
}
</style>
