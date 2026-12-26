<script setup lang="ts">
import { GhostColorSwatch, type GhostColorSwatchSize } from '../src/components'

const size: GhostColorSwatchSize = 'lg'
</script>

<template>
  <GhostColorSwatch color="red" :size="size" aria-label="Red" />
  <!-- @vue-expect-error The swatch has three sizes. -->
  <GhostColorSwatch color="red" size="xl" />
  <!-- @vue-expect-error `color` is required. -->
  <GhostColorSwatch size="sm" />
</template>
