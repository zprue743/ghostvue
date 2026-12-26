<script setup lang="ts">
import { GhostColorSwatch } from '@ghostvue/vue'

const labels = [
  { name: 'Bug', color: 'crimson' },
  { name: 'Feature', color: 'oklch(0.55 0.2 260)' },
  { name: 'Question', color: 'rebeccapurple' },
]
</script>

<template>
  <ul class="labels">
    <li v-for="label in labels" :key="label.name">
      <GhostColorSwatch class="dot" :color="label.color" />
      {{ label.name }}
    </li>
  </ul>
</template>

<style scoped>
.labels {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.labels li {
  align-items: center;
  display: inline-flex;
  gap: 0.5rem;
}

.dot {
  background-color: var(--ghost-color-swatch-color);
  block-size: 0.75rem;
  border: 1px solid currentColor;
  border-radius: 50%;
  display: inline-block;
  forced-color-adjust: none;
  inline-size: 0.75rem;
}
</style>
