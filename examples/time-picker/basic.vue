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

const opens = new Time(8)
const closes = new Time(18)

// `Time` has private fields, so it goes in a shallow ref.
const startsAt = shallowRef<Time | null>(new Time(9, 30))
</script>

<template>
  <GhostTimePicker
    v-model="startsAt"
    name="startsAt"
    :min-value="opens"
    :max-value="closes"
  >
    <GhostField>
      <GhostFieldLabel>Meeting starts</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInputGroup v-slot="control" v-bind="field" class="meeting-time">
          <GhostTimePickerInput v-bind="control" />
          <GhostTimePickerTrigger />
        </GhostInputGroup>
        <GhostTimePickerContent />
      </GhostFieldControl>
      <GhostFieldDescription>
        The office is open from 8:00 AM to 6:00 PM.
      </GhostFieldDescription>
      <GhostFieldError />
    </GhostField>
  </GhostTimePicker>
</template>

<style scoped></style>

<style scoped>
/* As wide as a time needs. */
.meeting-time {
  max-inline-size: 12rem;
}
</style>
