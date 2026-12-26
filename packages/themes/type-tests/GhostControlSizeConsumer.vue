<script setup lang="ts">
import {
  GhostCombobox,
  GhostComboboxInput,
  GhostComboboxTrigger,
  GhostDatePicker,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSelect,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTabs,
  GhostTabsList,
  GhostTabsTrigger,
  GhostTagsInput,
  GhostTimePicker,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  GhostToggleGroup,
  GhostToggleGroupItem,
  type GhostButtonSize,
  type GhostComboboxSize,
  type GhostDatePickerInputSize,
  type GhostDatePickerTriggerSize,
  type GhostSegmentedControlSize,
  type GhostSelectTriggerSize,
  type GhostTabsListSize,
  type GhostTagsInputSize,
  type GhostTimePickerInputSize,
  type GhostTimePickerTriggerSize,
  type GhostToggleGroupSize,
} from '../src/components'

// Every union matches GhostButtonSize, so one toolbar size binds to each.
const toolbarSize: GhostButtonSize = 'sm'
const segmentedSize: GhostSegmentedControlSize = toolbarSize
const toggleSize: GhostToggleGroupSize = toolbarSize
const tabsSize: GhostTabsListSize = toolbarSize
const selectSize: GhostSelectTriggerSize = toolbarSize
const comboboxSize: GhostComboboxSize = toolbarSize
const dateInputSize: GhostDatePickerInputSize = toolbarSize
const dateTriggerSize: GhostDatePickerTriggerSize = toolbarSize
const timeInputSize: GhostTimePickerInputSize = toolbarSize
const timeTriggerSize: GhostTimePickerTriggerSize = toolbarSize
const tagsSize: GhostTagsInputSize = toolbarSize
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

  <GhostDatePicker>
    <GhostDatePickerInput :size="dateInputSize" block aria-label="Due date" />
    <GhostDatePickerTrigger :size="dateTriggerSize" />
    <!-- @vue-expect-error `size` accepts only 'sm', 'md' or 'lg'. -->
    <GhostDatePickerInput size="xl" aria-label="Due date" />
    <!-- @vue-expect-error The native width in characters is not a size. -->
    <GhostDatePickerInput :size="20" aria-label="Due date" />
    <!-- @vue-expect-error `size` accepts only 'sm', 'md' or 'lg'. -->
    <GhostDatePickerTrigger size="xl" />
  </GhostDatePicker>

  <GhostTimePicker>
    <GhostTimePickerInput :size="timeInputSize" aria-label="Start time" />
    <GhostTimePickerTrigger :size="timeTriggerSize" aria-label="Show times" />
    <!-- @vue-expect-error `size` accepts only 'sm', 'md' or 'lg'. -->
    <GhostTimePickerTrigger size="xl" aria-label="Show times" />
  </GhostTimePicker>

  <GhostTagsInput :size="tagsSize" aria-label="Labels" />
  <!-- @vue-expect-error `size` accepts only 'sm', 'md' or 'lg'. -->
  <GhostTagsInput size="xl" aria-label="Labels" />
</template>
