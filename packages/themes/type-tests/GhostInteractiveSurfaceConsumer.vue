<script setup lang="ts">
import {
  GhostInteractiveSurface,
  type InteractiveSurfaceRest,
} from '../src/ghost-interactive-surface'

// Effects kept in a constant are readonly.
const constant = ['edge-light', 'tilt'] as const
const mutable: ('spotlight' | 'magnetic')[] = ['spotlight', 'magnetic']
const rest: InteractiveSurfaceRest = 'visible'
</script>

<template>
  <GhostInteractiveSurface :effects="constant" />
  <GhostInteractiveSurface :effects="mutable" />
  <GhostInteractiveSurface :rest="rest" />
  <GhostInteractiveSurface rest="hidden" />
  <!-- @vue-expect-error an unknown rest value -->
  <GhostInteractiveSurface rest="always" />
</template>
