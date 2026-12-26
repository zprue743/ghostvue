<script setup lang="ts">
import { h, type FunctionalComponent } from 'vue'

import { GhostButton, GhostIcon } from '@ghostvue/themes'

const bookmark = 'M6 4h12v16l-6-4.5L6 20V4Z'

// Stands in for a component from an icon library. Like most of them, it brings
// its own size in pixels.
const Bookmark: FunctionalComponent = () =>
  h(
    'svg',
    {
      width: 24,
      height: 24,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    },
    [h('path', { d: bookmark })],
  )
</script>

<template>
  <dl class="sizes">
    <!-- The text says it all, so these icons stay decorative. -->
    <dt>From path data</dt>
    <dd data-source="path">
      <small><GhostIcon :path="bookmark" /> Saved</small>
      <span class="sizes__large"><GhostIcon :path="bookmark" /> Saved</span>
      <GhostButton size="sm" variant="outline" tone="neutral">
        <GhostIcon :path="bookmark" /> Save
      </GhostButton>
    </dd>

    <dt>From a component</dt>
    <dd data-source="component">
      <small
        ><GhostIcon><Bookmark /></GhostIcon> Saved</small
      >
      <span class="sizes__large">
        <GhostIcon><Bookmark /></GhostIcon> Saved
      </span>
      <GhostButton size="sm" variant="outline" tone="neutral">
        <GhostIcon><Bookmark /></GhostIcon> Save
      </GhostButton>
    </dd>

    <!-- Nothing beside this one says what it means, so it has a name. -->
    <dt>With a name</dt>
    <dd>
      <span
        >Release notes <GhostIcon aria-label="Saved" :path="bookmark"
      /></span>
    </dd>
  </dl>
</template>

<style scoped>
.sizes {
  align-items: baseline;
  color: var(--ghost-text-default);
  display: grid;
  font-family: var(--ghost-type-family-sans);
  gap: var(--ghost-space-stack-sm) var(--ghost-space-gap-lg);
  grid-template-columns: auto 1fr;
  margin: 0;
}

.sizes dt {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}

.sizes dd {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-md);
  margin: 0;
}

.sizes__large {
  font-size: var(--ghost-type-size-xl);
}
</style>
