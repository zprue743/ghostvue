<script setup lang="ts">
import { GhostInteractiveSurface, type InteractiveEffect } from '../src'

const effects: InteractiveEffect[] = [
  'spotlight',
  'tilt',
  'magnetic',
  'edge-light',
  'x-ray',
  'deep-space',
  'holographic',
]
</script>

<template>
  <GhostInteractiveSurface :effects="effects" as="aside">
    <template #reveal><span /></template>
    <template #background><span /></template>
    <template #foreground><span /></template>
    <button type="button">Action</button>
  </GhostInteractiveSurface>
</template>
