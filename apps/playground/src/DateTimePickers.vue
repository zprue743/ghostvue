<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostButton,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostDateTimePicker,
  GhostDateTimePickerOccurrence,
  GhostDialog,
  GhostDialogContent,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  parseZonedDateTime,
} from '@ghostvue/themes'

const repeated = parseZonedDateTime('2027-11-07T01:30-06:00[America/Chicago]')
const entries = shallowRef('')

function submit(event: SubmitEvent) {
  const form = event.currentTarget as HTMLFormElement
  entries.value = JSON.stringify([...new FormData(form)])
}
</script>

<template>
  <form @submit.prevent="submit">
    <GhostDateTimePicker
      name="ends"
      time-zone="America/Chicago"
      :default-value="repeated"
    >
      <GhostDatePickerInput aria-label="Date" />
      <GhostTimePickerInput aria-label="Time" />
      <GhostDateTimePickerOccurrence />
    </GhostDateTimePicker>
    <GhostButton type="submit">Save</GhostButton>
    <GhostButton type="reset">Reset</GhostButton>
    <output>{{ entries }}</output>
  </form>

  <GhostDialog>
    <GhostDialogTrigger>Open dialog</GhostDialogTrigger>
    <GhostDialogContent aria-describedby="">
      <GhostDialogTitle>Reschedule</GhostDialogTitle>
      <GhostDateTimePicker v-slot="{ value }" time-zone="America/Chicago">
        <GhostDatePickerInput aria-label="New date" />
        <GhostDatePickerTrigger />
        <GhostDatePickerContent />
        <GhostTimePickerInput aria-label="New time" />
        <GhostTimePickerTrigger />
        <GhostTimePickerContent />
        <GhostDateTimePickerOccurrence />
        <p data-testid="value">{{ value?.toAbsoluteString() ?? 'empty' }}</p>
      </GhostDateTimePicker>
      <GhostButton>Done</GhostButton>
    </GhostDialogContent>
  </GhostDialog>
</template>
