<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  CalendarDateTime,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostDateTimePicker,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostFieldset,
  GhostInputGroup,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  type GhostDateTimePickerValue,
} from '@ghostvue/themes'

// No time zone: the reminder is due when the wall clock shows this time.
const remindAt = shallowRef<GhostDateTimePickerValue<undefined>>(
  new CalendarDateTime(2027, 6, 8, 9, 0),
)
</script>

<template>
  <GhostDateTimePicker v-model="remindAt" name="remindAt">
    <GhostFieldset>
      <template #legend>Remind me</template>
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
    </GhostFieldset>
  </GhostDateTimePicker>
</template>

<style scoped>
.halves {
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-md);
}
</style>
