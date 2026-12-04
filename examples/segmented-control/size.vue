<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostInput,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'

type Range = 'day' | 'week' | 'month'

const range = ref<Range>('week')
const search = ref('')
</script>

<template>
  <!--
    Every control in the toolbar takes size="sm", so the segmented track is as
    tall as the small input and button beside it.
  -->
  <div class="report-toolbar">
    <GhostInput
      v-model="search"
      size="sm"
      type="search"
      aria-label="Search projects"
      placeholder="Search projects"
    />
    <GhostSegmentedControl v-model="range" size="sm" aria-label="Report range">
      <GhostSegmentedControlItem value="day">Day</GhostSegmentedControlItem>
      <GhostSegmentedControlItem value="week">Week</GhostSegmentedControlItem>
      <GhostSegmentedControlItem value="month">
        Month
      </GhostSegmentedControlItem>
    </GhostSegmentedControl>
    <GhostButton size="sm" variant="outline" tone="neutral">Export</GhostButton>
  </div>
</template>

<style scoped>
.report-toolbar {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}
</style>
