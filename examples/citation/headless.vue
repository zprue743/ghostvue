<script setup lang="ts">
import { GhostCitation, type GhostCitationMessages } from '@ghostvue/vue'

const sources = [
  {
    index: 1,
    href: 'https://example.org/tides',
    title: 'Tide tables for the north coast',
    description: 'High and low water for every harbor, updated each morning.',
  },
  { index: 2, href: 'https://weather.example.net/today' },
]

// The marker shows the site, so the site is part of the link's name too.
const messages: Partial<GhostCitationMessages> = {
  label: ({ index, title, host }) =>
    `Source ${String(index)} ${host ?? ''}${title ? `: ${title}` : ''}`,
}
</script>

<template>
  <p class="citation-headless">
    High water is at 14:20 and the wind stays below 10 knots.
    <GhostCitation
      v-for="source in sources"
      :key="source.index"
      class="citation-headless__marker"
      :messages="messages"
      v-bind="source"
    >
      <template #default="{ index, host }">{{ index }} {{ host }}</template>
    </GhostCitation>
  </p>
</template>

<style scoped>
.citation-headless {
  line-height: 1.8;
  margin: 0;
  max-inline-size: 30rem;
}

.citation-headless__marker {
  border: 1px solid currentcolor;
  border-radius: 999px;
  color: inherit;
  font-size: 0.75em;
  margin-inline-end: 0.25em;
  padding: 0.1em 0.6em;
  text-decoration: none;
  white-space: nowrap;
}

.citation-headless__marker:hover,
.citation-headless__marker:focus-visible {
  outline: 2px solid currentcolor;
}
</style>

<style>
/* The preview renders at the end of the page, outside this component. */
.ghost-citation-preview:not([data-themed]) {
  background: Canvas;
  border: 1px solid currentcolor;
  border-radius: 0.375rem;
  color: CanvasText;
  font-family: system-ui, sans-serif;
  max-inline-size: 18rem;
  padding: 0.75rem;
}

.ghost-citation-preview:not([data-themed]) > [data-part='preview-title'] {
  font-weight: 600;
}
</style>
