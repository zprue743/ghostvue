<script setup lang="ts">
import { GhostInteractiveSurface } from '../src/ghost-interactive-surface'

// Effects kept in a constant are readonly.
const constant = ['edge-light', 'tilt'] as const
const mutable: ('spotlight' | 'magnetic')[] = ['spotlight', 'magnetic']
</script>

<template>
  <GhostInteractiveSurface :effects="constant" />
  <GhostInteractiveSurface :effects="mutable" />
</template>
