<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  CalendarDate,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarMonthSelect,
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
  GhostCalendarYearSelect,
  GhostDatePicker,
  GhostDatePickerCalendar,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
} from '@ghostvue/themes'

const today = new CalendarDate(2026, 11, 17)
const oldest = today.subtract({ years: 120 })

const birthday = shallowRef<CalendarDate | null>(null)
</script>

<template>
  <div class="birthday">
    <GhostDatePicker
      v-model="birthday"
      name="birthday"
      :today="today"
      :min-value="oldest"
      :max-value="today"
      :default-visible-month="today.subtract({ years: 30 })"
    >
      <GhostField>
        <GhostFieldLabel>Date of birth</GhostFieldLabel>
        <div class="birthday__row">
          <GhostFieldControl v-slot="field">
            <GhostDatePickerInput
              v-bind="field"
              autocomplete="bday"
              class="birthday__input"
            />
          </GhostFieldControl>
          <GhostDatePickerTrigger aria-label="Choose date of birth" />
        </div>
        <GhostFieldDescription>Year, month and day</GhostFieldDescription>
        <GhostFieldError />
      </GhostField>
      <GhostDatePickerContent>
        <GhostDatePickerCalendar>
          <GhostCalendarHeader>
            <GhostCalendarPrevButton />
            <GhostCalendarMonthSelect />
            <GhostCalendarYearSelect />
            <GhostCalendarNextButton />
          </GhostCalendarHeader>
          <GhostCalendarGrid />
        </GhostDatePickerCalendar>
      </GhostDatePickerContent>
    </GhostDatePicker>
  </div>
</template>

<style scoped>
.birthday__row {
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.birthday__input {
  inline-size: 10rem;
}
</style>
