<script setup lang="ts">
import { GhostColorSwatch } from '@ghostvue/themes'

const sizes = ['sm', 'md', 'lg'] as const
const colors = [
  { name: 'Opaque', color: '#7c3aed' },
  { name: 'Half transparent', color: 'rgb(124 58 237 / 50%)' },
  { name: 'Transparent', color: 'transparent' },
]
</script>

<template>
  <ul class="swatch-transparency">
    <li v-for="{ name, color } in colors" :key="name">
      <GhostColorSwatch
        v-for="size in sizes"
        :key="size"
        :color="color"
        :size="size"
      />
      {{ name }}
    </li>
    <li>
      <GhostColorSwatch class="large-circle" color="rgb(124 58 237 / 50%)" />
      Your own size and shape
    </li>
  </ul>
</template>

<style scoped>
.swatch-transparency {
  display: grid;
  gap: var(--ghost-space-gap-md);
  list-style: none;
  margin: 0;
  padding: 0;
}

.swatch-transparency li {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.large-circle {
  --ghost-color-swatch-size: 3rem;

  border-radius: 50%;
}
</style>
