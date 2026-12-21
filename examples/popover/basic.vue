<script setup lang="ts">
import {
  GhostPopover,
  GhostPopoverClose,
  GhostPopoverContent,
  GhostPopoverTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <GhostPopover>
    <GhostPopoverTrigger class="details-trigger">
      Toggle details
    </GhostPopoverTrigger>
    <GhostPopoverContent
      class="details-popover"
      placement="bottom-start"
      :offset="8"
    >
      <p>Non-modal disclosure content anchored to the trigger.</p>
      <GhostPopoverClose>Close</GhostPopoverClose>
    </GhostPopoverContent>
  </GhostPopover>
</template>

<style scoped>
/*
 * Bare state styles keyed on the parts' data hooks; copy and restyle.
 * The panel portals to <body> but carries this file's scope attribute, so
 * no :deep() is needed. Positioning comes from the component.
 */
.details-trigger::after {
  display: inline-block;
  margin-inline-start: 0.375rem;
  content: '\25BE' / '';
}

.details-trigger[data-state='open']::after {
  transform: rotate(180deg);
}

/* An opaque, layered panel above page content. */
.details-popover {
  z-index: 50;
  max-inline-size: min(20rem, calc(100vw - 2rem));
  box-sizing: border-box;
  padding: 0.75rem 1rem;
  border: 1px solid var(--ghost-elevation-3-border, GrayText);
  border-radius: 0.375rem;
  background: var(--ghost-elevation-3-bg, Canvas);
  box-shadow: var(--ghost-elevation-3-shadow, 0 0.5rem 1.5rem rgb(0 0 0 / 20%));
  color: var(--ghost-surface-fg, CanvasText);
}

.details-popover p {
  margin: 0 0 0.5rem;
}
</style>
