<script setup lang="ts">
/**
 * Test-only fixture for `/date-picker-presets.html`: presets inside and outside
 * the dialog of a required picker in a form. "Whole month" is longer than the
 * range the picker accepts.
 */
import { shallowRef } from 'vue'

import {
  CalendarDate,
  GhostDatePicker,
  GhostDatePickerCalendar,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  type GhostDatePickerRange,
} from '@ghostvue/vue'

const day = (value: number) => new CalendarDate(2026, 11, value)
const stay = shallowRef<GhostDatePickerRange | null>({
  start: day(2),
  end: day(4),
})
const week = { start: day(9), end: day(15) }
const month = { start: day(1), end: day(30) }
const result = shallowRef('none')
const submitted = shallowRef('none')

function validateRange(range: GhostDatePickerRange) {
  return range.end.compare(range.start) > 14
    ? 'Stays are limited to 14 nights'
    : null
}

function onSubmit(event: Event) {
  const data = new FormData(event.target as HTMLFormElement)
  submitted.value = [...data.values()].map(String).join(' to ')
}
</script>

<template>
  <h1>Date picker presets fixture</h1>
  <form @submit.prevent="onSubmit">
    <GhostDatePicker
      v-slot="{ commit }"
      v-model="stay"
      selection-mode="range"
      name="stay"
      required
      :validate-range="validateRange"
    >
      <GhostDatePickerInput part="start" aria-label="Arrival" />
      <GhostDatePickerInput part="end" aria-label="Departure" />
      <GhostDatePickerTrigger aria-label="Choose stay" />
      <button type="button" @click="result = String(commit(month))">
        Whole month outside
      </button>
      <GhostDatePickerContent aria-label="Choose stay">
        <div role="group" aria-label="Quick ranges">
          <button type="button" @click="result = String(commit(week))">
            One week
          </button>
          <button type="button" @click="result = String(commit(month))">
            Whole month
          </button>
        </div>
        <GhostDatePickerCalendar />
      </GhostDatePickerContent>
    </GhostDatePicker>
    <button type="submit">Save</button>
  </form>
  <output data-testid="result">{{ result }}</output>
  <output data-testid="submitted">{{ submitted }}</output>
</template>
