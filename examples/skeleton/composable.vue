<script setup lang="ts">
import { useGhostSkeleton } from '@ghostvue/vue'

const { rootProps } = useGhostSkeleton()
</script>

<template>
  <span v-bind="rootProps" class="placeholder" />
</template>

<style scoped>
.placeholder {
  background: color-mix(in srgb, currentColor 15%, transparent);
  block-size: 1rem;
  border-radius: 0.25rem;
  display: inline-block;
  inline-size: 12rem;
}
</style>
