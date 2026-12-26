<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostTimePicker,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  parseTime,
  Time,
  useGhostTimePicker,
  type GhostTimePickerContentProps,
  type GhostTimePickerError,
  type GhostTimePickerErrorCode,
  type GhostTimePickerHourCycle,
  type GhostTimePickerInputExposed,
  type GhostTimePickerInputProps,
  type GhostTimePickerMessages,
  type GhostTimePickerOption,
  type GhostTimePickerPartExposed,
  type GhostTimePickerProps,
  type GhostTimePickerSlotProps,
  type GhostTimePickerValue,
  type UseGhostTimePickerOptions,
  type UseGhostTimePickerReturn,
} from '../src'

import { markUsed } from './mark-used'

const value = shallowRef<GhostTimePickerValue>(parseTime('09:30'))
const isOpen = shallowRef(false)
const hourCycle: GhostTimePickerHourCycle = 'h23'
const input = useTemplateRef<GhostTimePickerInputExposed>('input')
const content = useTemplateRef<GhostTimePickerPartExposed>('content')

const messages: Partial<GhostTimePickerMessages> = {
  outOfRange: (min, max) => `${min?.toUpperCase() ?? ''}${max ?? ''}`,
}
const props: GhostTimePickerProps = { step: 15, hourCycle, messages }
const inputProps: GhostTimePickerInputProps = { invalid: true }
const contentProps: GhostTimePickerContentProps = { placement: 'top-end' }

const options: UseGhostTimePickerOptions = {
  modelValue: value,
  isTimeDisabled: () => (time) => time.hour > 12,
  onValueChange: (next) => {
    value.value = next
  },
}
const picker: UseGhostTimePickerReturn = useGhostTimePicker(options)
const codes: GhostTimePickerErrorCode[] = picker.errors.value.map(
  (error: GhostTimePickerError) => error.code,
)

function describe(slot: GhostTimePickerSlotProps): string {
  return `${slot.value?.toString() ?? ''}${slot.errors.map((error) => error.message).join()}`
}

function label(option: GhostTimePickerOption): string {
  return option.disabled ? option.text : option.time.toString()
}

// @ts-expect-error A string is not a time.
const fromString: GhostTimePickerProps = { modelValue: '09:30' }
// @ts-expect-error A Date is not a time.
const fromDate: GhostTimePickerProps = { minValue: new Date() }
// @ts-expect-error Only two cycles exist.
const cycle: GhostTimePickerProps = { hourCycle: 'h11' }

markUsed(codes, fromString, fromDate, cycle, input, content)
</script>

<template>
  <GhostTimePicker
    v-slot="slot"
    v-bind="props"
    v-model="value"
    v-model:open="isOpen"
    :min-value="new Time(8)"
  >
    <GhostTimePickerInput ref="input" v-bind="inputProps" placeholder="Time" />
    <GhostTimePickerTrigger>{{ describe(slot) }}</GhostTimePickerTrigger>
    <GhostTimePickerContent ref="content" v-bind="contentProps">
      <template #option="option">{{ label(option) }}</template>
    </GhostTimePickerContent>
  </GhostTimePicker>
</template>
