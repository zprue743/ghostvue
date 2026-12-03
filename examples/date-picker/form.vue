<script setup lang="ts">
import { computed, shallowReactive, shallowRef } from 'vue'

import { GhostForm, type StandardSchemaV1 } from '@ghostvue/vue'
import {
  CalendarDate,
  GhostButton,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  type GhostDatePickerRange,
  type GhostDatePickerValue,
} from '@ghostvue/themes'

interface StayValues {
  checkIn: CalendarDate | null
  checkOut: CalendarDate | null
}

interface Stay {
  checkIn: CalendarDate
  checkOut: CalendarDate
}

const today = new CalendarDate(2026, 11, 17)
const maxNights = 14

// CalendarDate has private fields, so the form values stay shallow.
const values = shallowReactive<StayValues>({ checkIn: null, checkOut: null })

const stay = computed<GhostDatePickerValue>({
  get: () =>
    values.checkIn && values.checkOut
      ? { start: values.checkIn, end: values.checkOut }
      : null,
  set: (next) => {
    const range = next && 'start' in next ? next : null
    values.checkIn = range?.start ?? null
    values.checkOut = range?.end ?? null
  },
})

// The schema sees only committed dates, and the picker commits both ends at
// once, so one stay-level message on the check-in path covers an empty stay.
// The picker reports what it rejects (here, the maximum stay) in the same
// field error, and the check-out field stays clear instead of claiming that a
// date it visibly holds is missing.
const staySchema: StandardSchemaV1<StayValues, Stay> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(raw) {
      const data = raw as StayValues
      if (data.checkIn && data.checkOut) {
        return { value: { checkIn: data.checkIn, checkOut: data.checkOut } }
      }
      return {
        issues: [
          {
            message: 'Choose check-in and check-out dates',
            path: ['checkIn'],
          },
        ],
      }
    },
  },
}

function validateStay(range: GhostDatePickerRange): string | null {
  const nights = range.end.compare(range.start)
  return nights > maxNights
    ? `Stays are limited to ${String(maxNights)} nights`
    : null
}

const booked = shallowRef('')

function onSubmit({ output }: { output: Stay }): void {
  booked.value = `${output.checkIn.toString()} to ${output.checkOut.toString()}`
}

function onReset(): void {
  stay.value = null
  booked.value = ''
}
</script>

<template>
  <GhostForm
    class="ghost-theme date-picker-form"
    :schema="staySchema"
    :values="values"
    @submit="onSubmit"
    @reset="onReset"
  >
    <div
      class="date-picker-form__group"
      role="group"
      aria-labelledby="date-picker-form-legend"
    >
      <span id="date-picker-form-legend" class="date-picker-form__legend">
        Stay (up to {{ maxNights }} nights)
      </span>
      <GhostDatePicker
        v-model="stay"
        selection-mode="range"
        :today="today"
        :min-value="today"
        :validate-range="validateStay"
      >
        <GhostField name="checkIn">
          <GhostFieldLabel>Check-in</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostDatePickerInput v-bind="field" part="start" />
          </GhostFieldControl>
          <GhostFieldError />
        </GhostField>
        <GhostField name="checkOut">
          <GhostFieldLabel>Check-out</GhostFieldLabel>
          <!-- The trigger sits beside the last input, so it stays aligned
               when a field error appears below. -->
          <span class="date-picker-form__control">
            <GhostFieldControl v-slot="field">
              <GhostDatePickerInput v-bind="field" part="end" />
            </GhostFieldControl>
            <GhostDatePickerTrigger aria-label="Choose stay dates" />
          </span>
          <GhostFieldError />
        </GhostField>
        <GhostDatePickerContent />
      </GhostDatePicker>
    </div>
    <div class="date-picker-form__actions">
      <GhostButton type="submit">Book</GhostButton>
      <GhostButton type="reset" variant="outline">Reset</GhostButton>
    </div>
    <output>{{ booked ? `Booked ${booked}` : 'Not booked yet' }}</output>
  </GhostForm>
</template>

<style scoped>
.date-picker-form {
  display: grid;
  gap: var(--ghost-space-gap-md);
  justify-items: start;
}

.date-picker-form__group {
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.date-picker-form__legend {
  flex-basis: 100%;
  font-weight: var(--ghost-type-weight-semibold);
}

.date-picker-form__control {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-xs);
}

.date-picker-form__actions {
  display: flex;
  gap: var(--ghost-space-gap-sm);
}
</style>
