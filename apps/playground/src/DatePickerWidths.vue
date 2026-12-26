<script setup lang="ts">
import {
  CalendarDate,
  GhostDatePicker,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
} from '@ghostvue/themes'

/*
 * Browser fixture for the width of a themed date picker: at each size, one
 * input as wide as a date, and `block` inputs in a 240px grid cell and in a
 * wide one. The rows are the flex rows that the date-picker/full-width example
 * shows. The spec sets the text direction and the density.
 */
const sizes = ['sm', 'md', 'lg'] as const
const date = new CalendarDate(2026, 12, 26)
const range = { start: date, end: new CalendarDate(2026, 12, 28) }
</script>

<template>
  <h1>Date picker widths</h1>

  <section v-for="size in sizes" :key="size" class="cells" :data-testid="size">
    <h2>{{ size }}</h2>

    <div data-testid="plain">
      <GhostDatePicker>
        <GhostDatePickerInput
          :size="size"
          :aria-label="`Plain ${size}`"
          placeholder="YYYY-MM-DD"
        />
      </GhostDatePicker>
    </div>

    <div data-testid="alone">
      <GhostDatePicker :default-value="date">
        <GhostDatePickerInput
          :size="size"
          block
          :aria-label="`Alone ${size}`"
        />
      </GhostDatePicker>
    </div>

    <GhostDatePicker :default-value="date">
      <GhostField invalid data-testid="field">
        <GhostFieldLabel>Due date {{ size }}</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <div class="row" data-testid="single">
            <GhostDatePickerInput v-bind="field" :size="size" block />
            <GhostDatePickerTrigger :size="size" />
          </div>
        </GhostFieldControl>
        <GhostFieldError>Choose a working day.</GhostFieldError>
      </GhostField>
    </GhostDatePicker>

    <div
      v-for="width in ['narrow', 'wide'] as const"
      :key="width"
      :class="['row', width]"
      :data-testid="`range-${width}`"
      role="group"
      :aria-label="`Range ${width} ${size}`"
    >
      <GhostDatePicker selection-mode="range" :default-value="range">
        <div class="dates">
          <GhostField class="date">
            <GhostFieldLabel>From</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostDatePickerInput
                v-bind="field"
                part="start"
                :size="size"
                block
              />
            </GhostFieldControl>
          </GhostField>
          <GhostField class="date">
            <GhostFieldLabel>To</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostDatePickerInput
                v-bind="field"
                part="end"
                :size="size"
                block
              />
            </GhostFieldControl>
          </GhostField>
        </div>
        <GhostDatePickerTrigger :size="size" />
      </GhostDatePicker>
    </div>
  </section>
</template>

<style>
body {
  margin: 0;
  padding: 1rem;
}

.cells {
  display: grid;
  gap: 1rem;
  grid-template-columns: 240px;
}

.row {
  align-items: end;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.wide {
  inline-size: 480px;
}

.dates {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.dates .date {
  flex: 1 1 0;
}
</style>
