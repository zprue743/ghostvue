<script setup lang="ts" generic="Mode extends 'single' | 'many' = 'single'">
import type { GhostPanelProps } from './ghost-panel'

defineProps<GhostPanelProps<Mode>>()
</script>

<template>
  <div />
</template>
