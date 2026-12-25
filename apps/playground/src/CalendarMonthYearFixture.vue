<script setup lang="ts">
/**
 * Test-only fixture for `/calendar-month-year.html`: the month and year selects
 * on a leap day, with bounds inside a year, and inside a date picker dialog.
 */
import {
  CalendarDate,
  GhostCalendar,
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
} from '@ghostvue/vue'

const leapDay = new CalendarDate(2028, 2, 29)
const min = new CalendarDate(2024, 10, 15)
const max = new CalendarDate(2026, 3, 10)
</script>

<template>
  <h1>Calendar month and year fixture</h1>
  <section aria-label="Leap day">
    <GhostCalendar :default-value="leapDay">
      <GhostCalendarHeader>
        <GhostCalendarPrevButton />
        <GhostCalendarMonthSelect />
        <GhostCalendarYearSelect />
        <GhostCalendarNextButton />
      </GhostCalendarHeader>
      <GhostCalendarGrid />
    </GhostCalendar>
  </section>
  <section aria-label="Bounds">
    <GhostCalendar
      :default-value="new CalendarDate(2025, 12, 24)"
      :min-value="min"
      :max-value="max"
    >
      <GhostCalendarHeader>
        <GhostCalendarPrevButton />
        <GhostCalendarMonthSelect />
        <GhostCalendarYearSelect />
        <GhostCalendarNextButton />
      </GhostCalendarHeader>
      <GhostCalendarGrid />
    </GhostCalendar>
  </section>
  <section aria-label="Date picker">
    <GhostDatePicker :default-value="leapDay">
      <GhostDatePickerInput aria-label="Date of birth" />
      <GhostDatePickerTrigger />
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
  </section>
</template>
