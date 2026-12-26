<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostDatePickerInput,
  GhostDateTimePicker,
  GhostDateTimePickerOccurrence,
  GhostTimePickerInput,
  parseDateTime,
  parseZonedDateTime,
  useGhostDateTimePicker,
  type CalendarDateTime,
  type GhostDateTimePickerError,
  type GhostDateTimePickerErrorCode,
  type GhostDateTimePickerMessages,
  type GhostDateTimePickerOccurrenceExposed,
  type GhostDateTimePickerProps,
  type GhostDateTimePickerSlotProps,
  type GhostDateTimePickerValue,
  type UseGhostDateTimePickerReturn,
  type ZonedDateTime,
} from '../src'

import { markUsed } from './mark-used'

const local = shallowRef<CalendarDateTime | null>(
  parseDateTime('2027-06-08T09:00'),
)
const zoned = shallowRef<ZonedDateTime | null>(
  parseZonedDateTime('2027-06-08T09:00[America/Chicago]'),
)
const zone = shallowRef('America/Chicago')
const choice =
  useTemplateRef<GhostDateTimePickerOccurrenceExposed>('occurrence')

const messages: Partial<GhostDateTimePickerMessages> = {
  required: 'Enter both.',
  skippedTime: ({ date, from, time, to, zone: name }) =>
    [time, date, name, from, to].join(' '),
  occurrenceOption: ({ which, time }) => `${which} ${time}`,
}

const picker: UseGhostDateTimePickerReturn<string> = useGhostDateTimePicker({
  timeZone: zone,
  modelValue: zoned,
  isTimeDisabled: () => (time, date) => time.hour > date.day,
  onValueChange: (next) => {
    zoned.value = next
  },
})
const localPicker = useGhostDateTimePicker({ modelValue: local })
const next: CalendarDateTime | null = localPicker.value.value
const codes: GhostDateTimePickerErrorCode[] = picker.errors.value.map(
  (error: GhostDateTimePickerError) => error.code,
)

function describe(slot: GhostDateTimePickerSlotProps<string>): string {
  const [first] = slot.occurrences
  if (first) slot.chooseOccurrence(first)
  return slot.value?.toAbsoluteString() ?? ''
}

const localValue: GhostDateTimePickerValue<undefined> = local.value
const localProps: GhostDateTimePickerProps<undefined> = {
  minValue: parseDateTime('2027-06-08T09:00'),
}
// @ts-expect-error A Date is not a date and time.
const fromDate: GhostDateTimePickerProps = { modelValue: new Date() }
const wrongBound: GhostDateTimePickerProps<undefined> = {
  // @ts-expect-error A zoned bound needs a time zone.
  minValue: parseZonedDateTime('2027-06-08T09:00[America/Chicago]'),
}

markUsed(codes, next, localValue, localProps, fromDate, wrongBound, choice)
</script>

<template>
  <GhostDateTimePicker v-model="local" :messages="messages">
    <GhostDatePickerInput />
    <GhostTimePickerInput />
  </GhostDateTimePicker>

  <GhostDateTimePicker v-slot="slot" v-model="zoned" :time-zone="zone">
    <GhostDatePickerInput />
    <GhostTimePickerInput />
    <GhostDateTimePickerOccurrence ref="occurrence" class="mine" />
    {{ describe(slot) }}
  </GhostDateTimePicker>

  <!-- @vue-expect-error A local value with a time zone. -->
  <GhostDateTimePicker v-model="local" time-zone="America/Chicago" />
  <!-- @vue-expect-error A zoned value without a time zone. -->
  <GhostDateTimePicker v-model="zoned" />
</template>
