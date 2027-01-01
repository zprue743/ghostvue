<script setup lang="ts">
import { GhostSeparator } from '@ghostvue/vue'
</script>

<template>
  <ul role="menu" aria-label="File">
    <li role="menuitem">New</li>
    <li role="menuitem">Open</li>
    <GhostSeparator as="li" class="line" />
    <li role="menuitem">Quit</li>
  </ul>
</template>

<style scoped>
ul {
  inline-size: 10rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.line {
  border-block-start: 1px solid;
  margin-block: 0.5rem;
  opacity: 0.4;
}
</style>
