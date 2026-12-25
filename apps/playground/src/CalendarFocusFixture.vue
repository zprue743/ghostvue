<script setup lang="ts">
/**
 * Test-only fixture for `/calendar-focus.html`: calendars whose visible month
 * does not contain the focused date, so the keyboard e2e spec can press Tab
 * into the grid in a real browser. The registered examples always start on a
 * month that holds their selection or `today`.
 */
import { shallowRef } from 'vue'

import {
  CalendarDate,
  GhostCalendar,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarHeading,
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
} from '@ghostvue/vue'

const today = new CalendarDate(2024, 8, 20)
const selected = new CalendarDate(2024, 1, 31)
const past = new CalendarDate(2024, 3, 5)
const future = new CalendarDate(2024, 10, 9)
const month = shallowRef(new CalendarDate(2024, 1, 1))
/** First and last dates the calendar supports, each in its own calendar. */
const limits = [
  { name: 'First supported date', date: new CalendarDate(1, 1, 1) },
  { name: 'Last supported date', date: new CalendarDate(9999, 12, 31) },
]
</script>

<template>
  <h1>Calendar focus fixture</h1>
  <section aria-label="Today outside the initial month">
    <button type="button">Before today calendar</button>
    <!-- No selection or month: January 2024 is shown, `today` is in August. -->
    <GhostCalendar :today="today">
      <GhostCalendarGrid aria-label="Today calendar" />
    </GhostCalendar>
  </section>
  <section aria-label="Parent-controlled month">
    <GhostCalendar v-model:visible-month="month" :default-value="selected">
      <GhostCalendarHeader>
        <GhostCalendarPrevButton />
        <GhostCalendarHeading />
        <GhostCalendarNextButton />
      </GhostCalendarHeader>
      <button type="button" @click="month = new CalendarDate(2024, 6, 1)">
        Show June
      </button>
      <GhostCalendarGrid />
    </GhostCalendar>
  </section>
  <section aria-label="Monday-first locale">
    <GhostCalendar
      locale="en-GB"
      :default-value="new CalendarDate(2025, 3, 12)"
    >
      <GhostCalendarHeading />
      <GhostCalendarGrid />
    </GhostCalendar>
  </section>
  <section aria-label="Past and future dates">
    <GhostCalendar
      :default-value="[future, past]"
      selection-mode="multiple"
      :min-value="today"
    >
      <GhostCalendarHeading />
      <GhostCalendarGrid />
    </GhostCalendar>
  </section>
  <section aria-label="Only past dates">
    <GhostCalendar
      :default-value="[past]"
      selection-mode="multiple"
      :min-value="today"
      :today="today"
      :default-visible-month="today"
    >
      <GhostCalendarHeading />
      <GhostCalendarGrid />
    </GhostCalendar>
  </section>
  <section v-for="limit in limits" :key="limit.name" :aria-label="limit.name">
    <GhostCalendar :default-value="limit.date">
      <GhostCalendarHeader :aria-label="`${limit.name} navigation`">
        <GhostCalendarPrevButton />
        <GhostCalendarHeading />
        <GhostCalendarNextButton />
      </GhostCalendarHeader>
      <GhostCalendarGrid />
    </GhostCalendar>
  </section>
  <section aria-label="No heading">
    <GhostCalendar :today="today" :default-visible-month="today">
      <GhostCalendarGrid />
    </GhostCalendar>
  </section>
</template>
