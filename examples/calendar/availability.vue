<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'

import {
  CalendarDate,
  GhostButton,
  GhostCalendar,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarHeading,
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
  GhostCard,
} from '@ghostvue/themes'

/** Range mode proposes inclusive `{ start, end }` values. */
interface BookingRange {
  start: CalendarDate
  end: CalendarDate
}

// A fixed "today" keeps the demo, its tests, and its screenshots stable.
const today = new CalendarDate(2024, 6, 3)
const visibleMonth = new CalendarDate(2024, 6, 1)

// Days another team already holds. They render struck through and cannot be
// picked, but a range may still be dragged across them, so the summary
// checks for overlap before the request can be sent.
const booked = [
  new CalendarDate(2024, 6, 12),
  new CalendarDate(2024, 6, 13),
  new CalendarDate(2024, 6, 24),
  new CalendarDate(2024, 6, 25),
  new CalendarDate(2024, 6, 26),
]

function isBooked(date: CalendarDate): boolean {
  return booked.some((day) => day.compare(date) === 0)
}

const range = shallowRef<BookingRange | null>({
  start: new CalendarDate(2024, 6, 17),
  end: new CalendarDate(2024, 6, 20),
})

/*
 * The calendar treats any one-day value as an open start, so after a
 * finished one-day booking its next proposal would extend that day instead
 * of starting a new booking. The example tracks the open start itself:
 * `select` fires after `update:modelValue` for every accepted click, so a
 * click with no open start replaces the proposal with a fresh one-day start,
 * and the next click completes it (the same day twice is a one-day booking).
 */
const awaitingEnd = shallowRef(false)

function onSelect(date: CalendarDate): void {
  if (awaitingEnd.value) {
    awaitingEnd.value = false
    return
  }
  range.value = { start: date, end: date }
  awaitingEnd.value = true
}

const grid = useTemplateRef<{ focus: () => void }>('grid')

function clear(): void {
  // `null` keeps the calendar controlled while empty and drops a pending start.
  range.value = null
  awaitingEnd.value = false
  // The button turns itself off, so focus moves to the calendar.
  grid.value?.focus()
}

const dayFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

function formatDay(date: CalendarDate): string {
  return dayFormat.format(date.toDate('UTC'))
}

const conflict = computed(() => {
  const value = range.value
  if (!value || awaitingEnd.value) return false
  return booked.some(
    (day) => day.compare(value.start) >= 0 && day.compare(value.end) <= 0,
  )
})

const summary = computed(() => {
  const value = range.value
  if (!value) return 'Choose the first day of your booking.'
  if (awaitingEnd.value) {
    return `Starts ${formatDay(value.start)}. Choose the last day.`
  }
  if (conflict.value) {
    return 'This range includes booked days. Choose dates without a strikethrough.'
  }
  // `end` is inclusive, so a one-day booking still counts as one day.
  const days = value.end.compare(value.start) + 1
  const dates =
    days === 1
      ? formatDay(value.start)
      : `${formatDay(value.start)} – ${formatDay(value.end)}`
  return `${dates} · ${String(days)} ${days === 1 ? 'day' : 'days'}`
})

const canRequest = computed(
  () => range.value !== null && !awaitingEnd.value && !conflict.value,
)

const requested = shallowRef<string | null>(null)

function request(): void {
  requested.value = summary.value
}
</script>

<template>
  <GhostCard class="studio-booking">
    <template #header>
      <div class="studio-booking__header">
        <h2 class="studio-booking__title">Book Studio B</h2>
        <p class="studio-booking__meta">
          Struck-through days are booked or already past.
        </p>
      </div>
    </template>

    <GhostCalendar
      v-model="range"
      selection-mode="range"
      :default-visible-month="visibleMonth"
      :today="today"
      :min-value="today"
      :is-date-disabled="isBooked"
      @select="onSelect"
    >
      <GhostCalendarHeader class="studio-booking__nav">
        <GhostCalendarHeading />
        <GhostCalendarPrevButton />
        <GhostCalendarNextButton />
      </GhostCalendarHeader>
      <GhostCalendarGrid ref="grid" />
    </GhostCalendar>

    <template #footer>
      <div class="studio-booking__footer">
        <p
          class="studio-booking__summary"
          :data-conflict="conflict || undefined"
          role="status"
          aria-live="polite"
        >
          {{ summary }}
        </p>
        <div class="studio-booking__actions">
          <GhostButton
            variant="outline"
            tone="neutral"
            size="sm"
            :disabled="range === null"
            @click="clear"
          >
            Clear dates
          </GhostButton>
          <GhostButton size="sm" :disabled="!canRequest" @click="request">
            Request booking
          </GhostButton>
        </div>
        <p v-if="requested" class="studio-booking__requested">
          Requested: {{ requested }}
        </p>
      </div>
    </template>
  </GhostCard>
</template>

<style scoped>
.studio-booking {
  inline-size: 100%;
  max-inline-size: 22rem;
}

.studio-booking__header {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

/* Reset the docs prose heading so the card title keeps the card's type scale. */
.studio-booking__title {
  border: 0;
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.studio-booking__meta,
.studio-booking__requested {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  margin: 0;
}

.studio-booking__nav :deep(.ghost-calendar-heading) {
  text-align: start;
}

.studio-booking__footer {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  inline-size: 100%;
}

.studio-booking__summary {
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-sm);
  font-variant-numeric: tabular-nums;
  margin: 0;
}

.studio-booking__summary[data-conflict] {
  color: var(--ghost-text-danger);
}

.studio-booking__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
  justify-content: flex-end;
}
</style>
