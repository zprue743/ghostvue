<script setup lang="ts">
import { GhostCard } from '@ghostvue/themes'

const guides = [
  { title: 'First steps', text: 'Set up a project and add your team.' },
  { title: 'Importing data', text: 'Bring a spreadsheet and check it.' },
  { title: 'Sharing', text: 'Decide who can see and who can edit.' },
  { title: 'Reports', text: 'Send a summary every Monday.' },
  { title: 'Shortcuts', text: 'Do the common things from the keyboard.' },
]
</script>

<template>
  <!-- Tab stop and name, so that the keyboard can scroll it. -->
  <div class="guides" role="region" aria-label="Guides" tabindex="0">
    <GhostCard v-for="guide in guides" :key="guide.title" class="guides__card">
      <template #header>{{ guide.title }}</template>
      {{ guide.text }}
    </GhostCard>
  </div>
</template>

<style scoped>
.guides {
  display: grid;
  gap: 1rem;
  grid-auto-columns: 13rem;
  grid-auto-flow: column;
  max-inline-size: 40rem;
  overflow-x: auto;
  padding-block-end: 0.75rem;
  scroll-snap-type: x proximity;
}

.guides__card {
  scroll-snap-align: start;
}

.guides:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: 2px;
}
</style>
