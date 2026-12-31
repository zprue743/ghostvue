<script setup lang="ts">
import {
  GhostButton,
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostComboboxTrigger,
  GhostDatePicker,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostInput,
  GhostInputGroup,
  GhostNumberInput,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTabs,
  GhostTabsList,
  GhostTabsTrigger,
  GhostTagsInput,
  GhostTimePicker,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  GhostToggleGroup,
  GhostToggleGroupItem,
} from '@ghostvue/themes'

/*
 * Browser fixture for the shared control size scale. Each density row holds
 * one toolbar per size with a GhostButton, a GhostInput and the controls that
 * take `size` (segmented control, toggle group, tab list, select trigger,
 * combobox input and trigger, date and time picker, tags input), so one spec
 * compares every control with the input beside it. A number input is there too.
 * Toolbars align to the start, never stretch, so each control keeps its own
 * height. The last section holds the vertical and unequal-label cases.
 */
const densities = ['compact', 'comfortable', 'spacious'] as const
const sizes = ['sm', 'md', 'lg'] as const
const tagsInputs = { 'tags-input-empty': [], 'tags-input-one': ['urgent'] }
const manyTags = ['a', 'b', 'c', 'design', 'frontend', 'platform', 'research']
const longTag = 'platform'.repeat(9)
</script>

<template>
  <h1>Control sizes</h1>

  <section
    v-for="density in densities"
    :key="density"
    class="density"
    :data-ghost-density="density"
    :data-testid="`density-${density}`"
    :aria-labelledby="`density-${density}-title`"
  >
    <h2 :id="`density-${density}-title`">{{ density }}</h2>
    <div
      v-for="size in sizes"
      :key="size"
      class="toolbar"
      :data-testid="`toolbar-${density}-${size}`"
    >
      <GhostButton :size="size" data-control="button">Save</GhostButton>
      <GhostInput
        :size="size"
        :aria-label="`Search ${density} ${size}`"
        data-control="input"
        placeholder="Search"
      />
      <GhostSegmentedControl
        :size="size"
        default-value="day"
        :aria-label="`Range ${density} ${size}`"
        data-control="segmented-control"
      >
        <GhostSegmentedControlItem value="day">Day</GhostSegmentedControlItem>
        <GhostSegmentedControlItem value="week">
          Week
        </GhostSegmentedControlItem>
      </GhostSegmentedControl>
      <GhostToggleGroup
        :size="size"
        type="multiple"
        :default-value="['bold']"
        :aria-label="`Format ${density} ${size}`"
        data-control="toggle-group"
      >
        <GhostToggleGroupItem value="bold">Bold</GhostToggleGroupItem>
        <GhostToggleGroupItem value="italic">Italic</GhostToggleGroupItem>
      </GhostToggleGroup>
      <GhostTabs default-value="all">
        <GhostTabsList
          :size="size"
          :aria-label="`Filter ${density} ${size}`"
          data-control="tabs-list"
        >
          <GhostTabsTrigger value="all">All</GhostTabsTrigger>
          <GhostTabsTrigger value="open">Open</GhostTabsTrigger>
        </GhostTabsList>
      </GhostTabs>
      <GhostSelect default-value="open">
        <GhostSelectTrigger
          :size="size"
          :aria-label="`Status ${density} ${size}`"
          data-control="select-trigger"
        >
          <GhostSelectValue />
        </GhostSelectTrigger>
        <GhostSelectContent>
          <GhostSelectOption value="open">Open</GhostSelectOption>
          <GhostSelectOption value="paid">Paid</GhostSelectOption>
        </GhostSelectContent>
      </GhostSelect>
      <GhostCombobox>
        <div class="combobox">
          <GhostComboboxInput
            :size="size"
            :aria-label="`Owner ${density} ${size}`"
            data-control="combobox-input"
          />
          <GhostComboboxTrigger
            :size="size"
            :aria-label="`Show owners ${density} ${size}`"
            data-control="combobox-trigger"
          >
            <span aria-hidden="true">⌄</span>
          </GhostComboboxTrigger>
        </div>
        <GhostComboboxContent>
          <GhostComboboxOption value="ada">Ada</GhostComboboxOption>
        </GhostComboboxContent>
      </GhostCombobox>
      <GhostDatePicker>
        <GhostDatePickerInput
          :size="size"
          :aria-label="`Due date ${density} ${size}`"
          data-control="date-picker-input"
          placeholder="YYYY-MM-DD"
        />
        <GhostDatePickerTrigger
          :size="size"
          :aria-label="`Choose due date ${density} ${size}`"
          data-control="date-picker-trigger"
        />
      </GhostDatePicker>
      <GhostTimePicker>
        <GhostTimePickerInput
          :size="size"
          :aria-label="`Start time ${density} ${size}`"
          data-control="time-picker-input"
        />
        <GhostTimePickerTrigger
          :size="size"
          :aria-label="`Show start times ${density} ${size}`"
          data-control="time-picker-trigger"
        />
        <GhostTimePickerContent />
      </GhostTimePicker>
      <GhostDatePicker>
        <GhostInputGroup
          v-slot="control"
          :size="size"
          data-control="date-group"
        >
          <GhostDatePickerInput
            v-bind="control"
            :aria-label="`Group date ${density} ${size}`"
          />
          <GhostDatePickerTrigger
            :aria-label="`Choose group date ${density} ${size}`"
          />
        </GhostInputGroup>
      </GhostDatePicker>
      <GhostTimePicker>
        <GhostInputGroup
          v-slot="control"
          :size="size"
          data-control="time-group"
        >
          <GhostTimePickerInput
            v-bind="control"
            :aria-label="`Group time ${density} ${size}`"
          />
          <GhostTimePickerTrigger
            :aria-label="`Show group times ${density} ${size}`"
          />
        </GhostInputGroup>
        <GhostTimePickerContent />
      </GhostTimePicker>
      <GhostNumberInput
        :size="size"
        :default-value="12"
        :aria-label="`Seats ${density} ${size}`"
      />
      <!-- Class reaches the root of a tags input, other attributes its entry. -->
      <GhostTagsInput
        v-for="(tags, name) in tagsInputs"
        :key="name"
        :size="size"
        :default-value="tags"
        :class="['tags', name]"
        :aria-label="`${name} ${density} ${size}`"
      />
    </div>
  </section>

  <section aria-labelledby="tags-title" data-testid="tag-rows">
    <h2 id="tags-title">Tag rows</h2>
    <template v-for="density in densities" :key="density">
      <div
        v-for="size in sizes"
        :key="size"
        :data-ghost-density="density"
        :data-testid="`tag-rows-${density}-${size}`"
        class="phone"
      >
        <GhostTagsInput
          :size="size"
          :default-value="manyTags"
          :aria-label="`Rows ${density} ${size}`"
        />
        <GhostTagsInput
          :size="size"
          :default-value="[longTag]"
          :aria-label="`Long tag ${density} ${size}`"
        />
      </div>
    </template>
  </section>

  <section aria-labelledby="layouts-title" data-testid="layouts">
    <h2 id="layouts-title">Layouts</h2>
    <div class="toolbar">
      <GhostTabs default-value="general" orientation="vertical">
        <GhostTabsList
          size="sm"
          aria-label="Vertical settings"
          data-testid="vertical-tabs"
        >
          <GhostTabsTrigger value="general">General</GhostTabsTrigger>
          <GhostTabsTrigger value="billing">Billing</GhostTabsTrigger>
        </GhostTabsList>
      </GhostTabs>
      <GhostSegmentedControl
        v-for="size in ['sm', 'lg'] as const"
        :key="size"
        :size="size"
        default-value="year"
        :aria-label="`Unequal labels ${size}`"
        :data-testid="`unequal-${size}`"
      >
        <GhostSegmentedControlItem value="m">M</GhostSegmentedControlItem>
        <GhostSegmentedControlItem value="year">
          Year to date
        </GhostSegmentedControlItem>
        <GhostSegmentedControlItem value="all">All</GhostSegmentedControlItem>
      </GhostSegmentedControl>
      <!-- A narrow compact track forces the toggle group onto several rows. -->
      <div data-ghost-density="compact" class="narrow">
        <GhostToggleGroup
          size="sm"
          type="multiple"
          aria-label="Wrapped format"
          data-testid="wrapped-toggle-group"
        >
          <GhostToggleGroupItem value="bold">Bold</GhostToggleGroupItem>
          <GhostToggleGroupItem value="italic">Italic</GhostToggleGroupItem>
          <GhostToggleGroupItem value="underline"
            >Underline</GhostToggleGroupItem
          >
          <GhostToggleGroupItem value="strike">Strike</GhostToggleGroupItem>
        </GhostToggleGroup>
      </div>
      <GhostSegmentedControl
        default-value="day"
        aria-label="Default size"
        data-testid="default-segmented"
      >
        <GhostSegmentedControlItem value="day">Day</GhostSegmentedControlItem>
        <GhostSegmentedControlItem value="week">
          Week
        </GhostSegmentedControlItem>
      </GhostSegmentedControl>
    </div>
  </section>
</template>

<style>
body {
  margin: 0;
  padding: 1rem;
}

.toolbar {
  /* Start alignment so a short control is not stretched to its row. */
  align-items: flex-start;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-end: 0.5rem;
}

/* The themed input fills its container, so the pair needs a width. */
.combobox {
  align-items: flex-start;
  display: flex;
  inline-size: 12rem;
}

.tags {
  inline-size: 18rem;
}

.phone {
  inline-size: 320px;
}

.narrow {
  inline-size: 8rem;
}
</style>
