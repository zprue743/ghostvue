<script setup lang="ts">
import {
  GhostInteractiveSurface,
  type InteractiveEffect,
  type InteractiveSurfaceRest,
} from '../src'

const effects: InteractiveEffect[] = [
  'spotlight',
  'tilt',
  'magnetic',
  'edge-light',
  'x-ray',
  'deep-space',
  'holographic',
]
// Effects kept in a constant are readonly.
const constant = ['edge-light', 'tilt'] as const
const rest: InteractiveSurfaceRest = 'visible'
</script>

<template>
  <GhostInteractiveSurface :effects="effects" as="aside">
    <template #reveal><span /></template>
    <template #background><span /></template>
    <template #foreground><span /></template>
    <button type="button">Action</button>
  </GhostInteractiveSurface>
  <GhostInteractiveSurface :effects="constant" />
  <!-- @vue-expect-error an unknown effect name -->
  <GhostInteractiveSurface :effects="['sparkle']" />
  <GhostInteractiveSurface :rest="rest" />
  <GhostInteractiveSurface rest="hidden" />
  <!-- @vue-expect-error an unknown rest value -->
  <GhostInteractiveSurface rest="always" />
</template>
