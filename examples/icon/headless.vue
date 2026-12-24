<script setup lang="ts">
import { h, type FunctionalComponent } from 'vue'

import { GhostIcon } from '@ghostvue/vue'

// Stands in for a component from the icon library your app already uses.
const LibraryBell: FunctionalComponent = () =>
  h('svg', { viewBox: '0 0 16 16', fill: 'currentColor' }, [
    h('path', { d: 'M8 1a4 4 0 0 0-4 4v3l-2 3h12l-2-3V5a4 4 0 0 0-4-4z' }),
    h('path', { d: 'M6 12.5a2 2 0 0 0 4 0z' }),
  ])
</script>

<template>
  <ul class="sources">
    <li>
      <GhostIcon
        :path="['M12 15V4', 'M7.5 8.5 12 4l4.5 4.5', 'M4 15v5h16v-5']"
      />
      Line paths
    </li>
    <li>
      <GhostIcon filled path="M13 2 4 14h6l-1 8 9-12h-6z" />
      One filled path
    </li>
    <li>
      <GhostIcon><LibraryBell /></GhostIcon>
      A library's icon component
    </li>
    <li>
      <GhostIcon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="12" cy="12" r="9" stroke-width="2" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </svg>
      </GhostIcon>
      Your own SVG
    </li>
  </ul>
</template>

<style scoped>
.sources {
  display: grid;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

/*
 * The icon is 1em wide and tall, so the font size sets its size. The slot's
 * root is a span, and an SVG without a width would grow past it.
 */
.sources .ghost-icon {
  block-size: 1em;
  display: inline-block;
  font-size: 1.5rem;
  inline-size: 1em;
  margin-inline-end: 0.25rem;
  vertical-align: middle;
}

.sources .ghost-icon :deep(svg) {
  block-size: 100%;
  display: block;
  inline-size: 100%;
}
</style>
