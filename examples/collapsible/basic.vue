<script setup lang="ts">
import {
  GhostCollapsible,
  GhostCollapsibleContent,
  GhostCollapsibleTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <GhostCollapsible>
    <!-- GhostCollapsible renders no element; this block is the example root. -->
    <div class="collapsible">
      <GhostCollapsibleTrigger>Show fulfillment trace</GhostCollapsibleTrigger>
      <GhostCollapsibleContent>
        <p>
          Carrier scan events stay in document order for assistive technology.
        </p>
      </GhostCollapsibleContent>
    </div>
  </GhostCollapsible>
</template>

<style scoped>
/* Bare state styles keyed on the parts' data hooks; copy and restyle. */
.collapsible [data-part='trigger'] {
  padding: 0.25rem 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
}

.collapsible [data-part='trigger']::before {
  display: inline-block;
  margin-inline-end: 0.5rem;
  content: '\25B8';
}

.collapsible [data-part='trigger'][data-state='open']::before {
  transform: rotate(90deg);
}

.collapsible [data-part='trigger']:disabled {
  opacity: 0.5;
}

.collapsible [data-part='content'][data-state='open'] {
  margin-block-start: 0.5rem;
  padding-inline-start: 0.75rem;
  border-inline-start: 2px solid var(--ghost-border-default, GrayText);
}

.collapsible [data-part='content'] p {
  margin: 0;
}
</style>
