<script setup lang="ts">
import { computed, shallowRef } from 'vue'

import {
  CalendarDate,
  GhostCalendar,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarHeading,
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
  GhostCard,
} from '@ghostvue/themes'

// A fixed "today" keeps the demo, its tests, and its screenshots stable.
const today = new CalendarDate(2024, 6, 3)
const visibleMonth = new CalendarDate(2024, 6, 1)

// Deadlines keyed by ISO date, the same string `CalendarDate#toString` gives.
const deadlines: Readonly<Record<string, readonly string[]>> = {
  '2024-06-07': ['Design review'],
  '2024-06-14': ['Copy freeze', 'Beta build'],
  '2024-06-21': ['Release notes'],
  '2024-06-28': ['Launch'],
}

function deadlinesOn(date: CalendarDate): readonly string[] {
  return deadlines[date.toString()] ?? []
}

const selected = shallowRef<CalendarDate>(new CalendarDate(2024, 6, 14))

const dayFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

/*
 * The dot under a day is decorative, and each cell keeps its own accessible
 * name (the full date), so the deadlines are also written out here as text.
 * The status updates when a day is picked with the pointer or keyboard.
 */
const summary = computed(() => {
  const day = dayFormat.format(selected.value.toDate('UTC'))
  const due = deadlinesOn(selected.value)
  return due.length === 0
    ? `${day}: no deadlines.`
    : `${day}: ${due.join(', ')}.`
})
</script>

<template>
  <GhostCard class="release-deadlines">
    <template #header>
      <div class="release-deadlines__header">
        <h2 class="release-deadlines__title">Release deadlines</h2>
        <p class="release-deadlines__meta">
          A dot marks a day with a deadline.
        </p>
      </div>
    </template>

    <GhostCalendar
      v-model="selected"
      :default-visible-month="visibleMonth"
      :today="today"
    >
      <GhostCalendarHeader class="release-deadlines__nav">
        <GhostCalendarHeading />
        <GhostCalendarPrevButton />
        <GhostCalendarNextButton />
      </GhostCalendarHeader>
      <GhostCalendarGrid>
        <!--
          Slot content replaces only what the cell shows. Render the day
          number yourself; the cell still names itself with the full date
          (the `accessibleLabel` slot prop), so the marker stays aria-hidden.
        -->
        <template #cell="{ date }">
          <span class="release-deadlines__day">
            {{ date.day }}
            <span
              v-if="deadlinesOn(date).length > 0"
              class="release-deadlines__marker"
              aria-hidden="true"
            />
          </span>
        </template>
      </GhostCalendarGrid>
    </GhostCalendar>

    <template #footer>
      <p class="release-deadlines__summary" role="status" aria-live="polite">
        {{ summary }}
      </p>
    </template>
  </GhostCard>
</template>

<style scoped>
.release-deadlines {
  inline-size: 100%;
  max-inline-size: 22rem;
}

.release-deadlines__header {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

/* Reset the docs prose heading so the card title keeps the card's type scale. */
.release-deadlines__title {
  border: 0;
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.release-deadlines__meta {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  margin: 0;
}

.release-deadlines__nav :deep(.ghost-calendar-heading) {
  text-align: start;
}

/*
 * The marker is positioned under the number instead of stacked with it, so
 * days with and without a deadline keep their number on the same baseline
 * and the square cell never grows.
 */
.release-deadlines__day {
  line-height: 1;
  position: relative;
}

/*
 * `currentColor` follows the cell's text color, so the dot stays visible on
 * selected, today, outside-month, and forced-colors cells without extra rules.
 */
.release-deadlines__marker {
  background-color: currentColor;
  block-size: 0.25rem;
  border-radius: 50%;
  inline-size: 0.25rem;
  inset-block-start: calc(100% + 0.125rem);
  inset-inline: 0;
  margin-inline: auto;
  position: absolute;
}

.release-deadlines__summary {
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
