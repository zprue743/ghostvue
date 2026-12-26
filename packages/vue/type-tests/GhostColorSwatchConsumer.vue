<script setup lang="ts">
import { GhostColorSwatch, type GhostColorSwatchProps } from '../src'

const swatch: GhostColorSwatchProps = {
  color: 'var(--brand)',
  title: 'Brand',
}
</script>

<template>
  <GhostColorSwatch v-bind="swatch" />
  <GhostColorSwatch
    id="brand"
    class="chip"
    color="#1d4ed8"
    aria-label="Brand, #1d4ed8"
  />
  <!-- @vue-expect-error `color` is required. -->
  <GhostColorSwatch aria-label="Brand" />
  <!-- @vue-expect-error `color` is a string. -->
  <GhostColorSwatch :color="0x1d4ed8" />
</template>
