<script setup lang="ts">
import { computed, shallowRef } from 'vue'

import {
  CalendarDate,
  GhostCalendar,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarMonthSelect,
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
  GhostCalendarYearSelect,
  GhostCard,
} from '@ghostvue/themes'

// The archive holds every day between these two, so no other year is listed.
const firstEntry = new CalendarDate(1931, 5, 1)
const lastEntry = new CalendarDate(1996, 10, 31)

const day = shallowRef(new CalendarDate(1969, 7, 20))

const dayFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'UTC',
})
const summary = computed(
  () => `Log entry for ${dayFormat.format(day.value.toDate('UTC'))}`,
)
</script>

<template>
  <GhostCard class="weather-archive">
    <template #header>
      <h2 class="weather-archive__title">Weather station archive</h2>
    </template>

    <GhostCalendar v-model="day" :min-value="firstEntry" :max-value="lastEntry">
      <GhostCalendarHeader>
        <GhostCalendarPrevButton />
        <GhostCalendarMonthSelect />
        <GhostCalendarYearSelect />
        <GhostCalendarNextButton />
      </GhostCalendarHeader>
      <GhostCalendarGrid />
    </GhostCalendar>

    <template #footer>
      <p class="weather-archive__summary" role="status">{{ summary }}</p>
    </template>
  </GhostCard>
</template>

<style scoped>
.weather-archive {
  inline-size: 100%;
  max-inline-size: 22rem;
}

/* Reset the docs prose heading so the card title keeps the card's type scale. */
.weather-archive__title {
  border: 0;
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.weather-archive__summary {
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
