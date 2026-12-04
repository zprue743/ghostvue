<script setup lang="ts">
import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSelect,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTabs,
  GhostTabsList,
  GhostTabsTrigger,
  GhostToggleGroup,
  GhostToggleGroupItem,
  type GhostButtonSize,
  type GhostSegmentedControlSize,
  type GhostSelectTriggerSize,
  type GhostTabsListSize,
  type GhostToggleGroupSize,
} from '../src/components'

// All four unions match GhostButtonSize, so one toolbar size binds to each.
const toolbarSize: GhostButtonSize = 'sm'
const segmentedSize: GhostSegmentedControlSize = toolbarSize
const toggleSize: GhostToggleGroupSize = toolbarSize
const tabsSize: GhostTabsListSize = toolbarSize
const selectSize: GhostSelectTriggerSize = toolbarSize
</script>

<template>
  <GhostSegmentedControl :size="segmentedSize" aria-label="Range">
    <GhostSegmentedControlItem value="day">Day</GhostSegmentedControlItem>
  </GhostSegmentedControl>
  <!-- @vue-expect-error `size` accepts only 'sm', 'md' or 'lg'. -->
  <GhostSegmentedControl size="xl" aria-label="Range" />

  <GhostToggleGroup :size="toggleSize" aria-label="Format">
    <GhostToggleGroupItem value="bold">Bold</GhostToggleGroupItem>
  </GhostToggleGroup>
  <!-- @vue-expect-error `size` accepts only 'sm', 'md' or 'lg'. -->
  <GhostToggleGroup size="xl" aria-label="Format" />

  <GhostTabs default-value="all">
    <GhostTabsList :size="tabsSize" aria-label="Filter">
      <GhostTabsTrigger value="all">All</GhostTabsTrigger>
    </GhostTabsList>
    <!-- @vue-expect-error `size` accepts only 'sm', 'md' or 'lg'. -->
    <GhostTabsList size="xl" aria-label="Filter" />
  </GhostTabs>

  <GhostSelect default-value="open">
    <GhostSelectTrigger :size="selectSize" aria-label="Status">
      <GhostSelectValue />
    </GhostSelectTrigger>
    <!-- @vue-expect-error `size` accepts only 'sm', 'md' or 'lg'. -->
    <GhostSelectTrigger size="xl" aria-label="Status" />
  </GhostSelect>
</template>
