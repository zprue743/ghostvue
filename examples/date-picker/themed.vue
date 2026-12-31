<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  CalendarDate,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInputGroup,
  type GhostDatePickerValue,
} from '@ghostvue/themes'

const trip = shallowRef<GhostDatePickerValue>({
  start: new CalendarDate(2026, 12, 4),
  end: new CalendarDate(2026, 12, 8),
})
const today = new CalendarDate(2026, 11, 17)
</script>

<template>
  <div class="date-picker-themed">
    <div
      class="date-picker-themed__group"
      role="group"
      aria-labelledby="date-picker-themed-legend"
    >
      <span id="date-picker-themed-legend" class="date-picker-themed__legend">
        Trip booking
      </span>
      <GhostDatePicker
        v-model="trip"
        selection-mode="range"
        :today="today"
        name="trip"
      >
        <GhostField>
          <GhostFieldLabel>Departure</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInputGroup v-slot="control" v-bind="field">
              <GhostDatePickerInput v-bind="control" part="start" />
            </GhostInputGroup>
          </GhostFieldControl>
        </GhostField>
        <GhostField>
          <GhostFieldLabel>Return</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInputGroup v-slot="control" v-bind="field">
              <GhostDatePickerInput v-bind="control" part="end" />
              <GhostDatePickerTrigger aria-label="Choose trip dates" />
            </GhostInputGroup>
          </GhostFieldControl>
        </GhostField>
        <GhostDatePickerContent />
      </GhostDatePicker>
    </div>
  </div>
</template>

<style scoped>
.date-picker-themed__group {
  align-items: end;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.date-picker-themed__legend {
  flex-basis: 100%;
  font-weight: var(--ghost-type-weight-semibold);
}
</style>
