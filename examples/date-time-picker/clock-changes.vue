<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostDateTimePicker,
  GhostDateTimePickerOccurrence,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostFieldset,
  GhostInputGroup,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  parseZonedDateTime,
  type ZonedDateTime,
} from '@ghostvue/themes'

const shift = shallowRef<ZonedDateTime | null>(
  // The second 1:30 AM of that night, after the clocks went back.
  parseZonedDateTime('2027-11-07T01:30:00-06:00[America/Chicago]'),
)
</script>

<template>
  <GhostDateTimePicker
    v-slot="{ value }"
    v-model="shift"
    time-zone="America/Chicago"
  >
    <GhostFieldset>
      <template #legend>Shift ends (Central Time)</template>
      <template #description>
        Clocks go back on November 7, 2027, and forward on March 14, 2027. Try
        2:30 AM on that day.
      </template>
      <div class="halves">
        <GhostField>
          <GhostFieldLabel>Date</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInputGroup v-slot="control" v-bind="field">
              <GhostDatePickerInput v-bind="control" />
              <GhostDatePickerTrigger />
            </GhostInputGroup>
            <GhostDatePickerContent />
          </GhostFieldControl>
          <GhostFieldError />
        </GhostField>
        <GhostField>
          <GhostFieldLabel>Time</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInputGroup v-slot="control" v-bind="field">
              <GhostTimePickerInput v-bind="control" />
              <GhostTimePickerTrigger />
            </GhostInputGroup>
            <GhostTimePickerContent />
          </GhostFieldControl>
          <GhostFieldError />
        </GhostField>
      </div>
      <GhostDateTimePickerOccurrence />
    </GhostFieldset>
    <p class="moment">UTC: {{ value?.toAbsoluteString() ?? 'none' }}</p>
  </GhostDateTimePicker>
</template>

<style scoped>
.halves {
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-md);
}

.moment {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin-block: var(--ghost-space-stack-md) 0;
  overflow-wrap: anywhere;
}
</style>
