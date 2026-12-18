<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'

type Panel = 'layers' | 'assets' | 'comments'

const panel = ref<Panel>('layers')
</script>

<template>
  <!--
    orientation="vertical" stacks the segments, slides the indicator along the
    block axis, and moves focus with ArrowDown and ArrowUp. The root renders
    data-orientation="vertical" for styling; it has no aria-orientation, which
    ARIA does not allow on role="group".
  -->
  <GhostSegmentedControl
    v-model="panel"
    orientation="vertical"
    aria-label="Side panel"
  >
    <GhostSegmentedControlItem value="layers">Layers</GhostSegmentedControlItem>
    <GhostSegmentedControlItem value="assets">Assets</GhostSegmentedControlItem>
    <GhostSegmentedControlItem value="comments">
      Comments
    </GhostSegmentedControlItem>
  </GhostSegmentedControl>
</template>
