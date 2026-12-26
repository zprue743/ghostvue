<script setup lang="ts">
import {
  GhostCombobox,
  GhostComboboxInput,
  GhostComboboxTrigger,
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
  type GhostComboboxSize,
  type GhostSegmentedControlSize,
  type GhostSelectTriggerSize,
  type GhostTabsListSize,
  type GhostToggleGroupSize,
} from '../src/components'

// All five unions match GhostButtonSize, so one toolbar size binds to each.
const toolbarSize: GhostButtonSize = 'sm'
const segmentedSize: GhostSegmentedControlSize = toolbarSize
const toggleSize: GhostToggleGroupSize = toolbarSize
const tabsSize: GhostTabsListSize = toolbarSize
const selectSize: GhostSelectTriggerSize = toolbarSize
const comboboxSize: GhostComboboxSize = toolbarSize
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

  <GhostCombobox>
    <GhostComboboxInput :size="comboboxSize" aria-label="Owner" />
    <GhostComboboxTrigger :size="comboboxSize" aria-label="Show owners" />
    <!-- @vue-expect-error `size` accepts only 'sm', 'md' or 'lg'. -->
    <GhostComboboxInput size="xl" aria-label="Owner" />
    <!-- @vue-expect-error `size` accepts only 'sm', 'md' or 'lg'. -->
    <GhostComboboxTrigger size="xl" aria-label="Show owners" />
  </GhostCombobox>
</template>
