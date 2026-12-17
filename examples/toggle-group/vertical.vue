<script setup lang="ts">
import { ref } from 'vue'

import { GhostToggleGroup, GhostToggleGroupItem } from '@ghostvue/themes'

type Alignment = 'top' | 'middle' | 'bottom'

const alignment = ref<Alignment>('top')
</script>

<template>
  <!--
    orientation="vertical" stacks the items and moves focus with ArrowDown and
    ArrowUp. The root renders data-orientation="vertical" for styling; it has
    no aria-orientation, which ARIA does not allow on role="group".
  -->
  <GhostToggleGroup
    v-model="alignment"
    orientation="vertical"
    aria-label="Vertical alignment"
  >
    <GhostToggleGroupItem value="top">Top</GhostToggleGroupItem>
    <GhostToggleGroupItem value="middle">Middle</GhostToggleGroupItem>
    <GhostToggleGroupItem value="bottom">Bottom</GhostToggleGroupItem>
  </GhostToggleGroup>
</template>
