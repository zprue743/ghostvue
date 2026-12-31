<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInputGroup,
  GhostTimePicker,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  Time,
} from '@ghostvue/themes'

// The latest time is before the earliest one, so the range runs through
// midnight.
const shiftStarts = new Time(22)
const shiftEnds = new Time(6)

const breakAt = shallowRef<Time | null>(new Time(2))
</script>

<template>
  <GhostTimePicker
    v-model="breakAt"
    locale="en-GB"
    :min-value="shiftStarts"
    :max-value="shiftEnds"
    :step="5"
  >
    <GhostField>
      <GhostFieldLabel>Break</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInputGroup v-slot="control" v-bind="field" class="break-time">
          <GhostTimePickerInput v-bind="control" />
          <GhostTimePickerTrigger />
        </GhostInputGroup>
        <GhostTimePickerContent />
      </GhostFieldControl>
      <GhostFieldDescription>
        During the night shift, 22:00 to 06:00.
      </GhostFieldDescription>
      <GhostFieldError />
    </GhostField>
  </GhostTimePicker>
</template>

<style scoped></style>

<style scoped>
/* As wide as a time needs. */
.break-time {
  max-inline-size: 12rem;
}
</style>
