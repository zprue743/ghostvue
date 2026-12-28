<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'

import {
  GhostCalendar,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarHeading,
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
} from '@ghostvue/themes'
import {
  CalendarDate,
  GhostScheduler,
  parseZonedDateTime,
  toZoned,
  type SchedulerEvent,
  type SchedulerInterval,
  type SchedulerOutcome,
  type SchedulerRequest,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * A month of bookings for a community hall. The month is a `GhostCalendar`
 * whose `cell` slot shows the first titles of each day. Choosing a day sets
 * the `range` of the scheduler below, which lists that day as an agenda with
 * Reschedule. A booking that moves to another day takes both views with it.
 *
 * `cellText` puts the text that a day shows into its name, so a screen reader
 * reads it and "click Yoga" works by voice. Titles in a cell cannot be dragged
 * or focused: the status line says how many bookings the chosen day has, and
 * the agenda has everything else.
 */

const zone = 'America/Chicago'
const at = (value: string): ZonedDateTime =>
  parseZonedDateTime(`${value}[${zone}]`)

function booking(id: string, title: string, start: string, end: string) {
  return { id, title, start: at(start), end: at(end), editable: true }
}

const bookings = shallowRef<readonly SchedulerEvent[]>([
  booking('choir-1', 'Choir', '2027-12-01T18:30', '2027-12-01T20:00'),
  booking('market', 'Winter market', '2027-12-04T10:00', '2027-12-04T16:00'),
  booking('choir-2', 'Choir', '2027-12-08T18:30', '2027-12-08T20:00'),
  booking('first-aid', 'First aid', '2027-12-11T09:00', '2027-12-11T12:00'),
  booking('yoga', 'Yoga', '2027-12-15T08:00', '2027-12-15T09:00'),
  booking('lunch', 'Seniors lunch', '2027-12-15T11:30', '2027-12-15T13:30'),
  booking('council', 'Council', '2027-12-15T16:00', '2027-12-15T17:30'),
  booking('choir-3', 'Choir', '2027-12-15T18:30', '2027-12-15T20:00'),
  booking('concert', 'Concert', '2027-12-18T19:00', '2027-12-18T21:30'),
  booking('blood', 'Blood drive', '2027-12-21T09:00', '2027-12-21T15:00'),
  // Over midnight, so it belongs to two days, in two years.
  booking('party', 'New Year party', '2027-12-31T21:00', '2028-01-01T01:00'),
  booking('swap', 'Toy swap', '2028-01-08T10:00', '2028-01-08T13:00'),
])

// A fixed "today" keeps the demo, its tests, and its screenshots stable.
const today = new CalendarDate(2027, 12, 14)
const day = shallowRef(new CalendarDate(2027, 12, 15))
const month = shallowRef(new CalendarDate(2027, 12, 1))

/*
 * Local midnight to the next one. `toZoned` finds both, so a day on which the
 * clocks change is 23 or 25 hours long here too.
 */
function wholeDay(date: CalendarDate): SchedulerInterval {
  return {
    start: toZoned(date, zone),
    end: toZoned(date.add({ days: 1 }), zone),
  }
}

const range = computed(() => wholeDay(day.value))

function bookingsOn(date: CalendarDate): readonly SchedulerEvent[] {
  const { start, end } = wholeDay(date)
  return bookings.value
    .filter(
      (entry) => entry.start.compare(end) < 0 && start.compare(entry.end) < 0,
    )
    .sort((a, b) => a.start.compare(b.start))
}

/* The parts of the text that a day shows, and that its name has too. */
function partsOf(date: CalendarDate): readonly string[] {
  const titles = bookingsOn(date).map((entry) => entry.title)
  if (titles.length === 0) return []
  const more = titles.length > 2 ? [`${String(titles.length - 2)} more`] : []
  return [String(date.day), ...titles.slice(0, 2), ...more]
}

const dayFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})

const summary = computed(() => {
  const count = bookingsOn(day.value).length
  const text =
    count === 0
      ? 'no bookings'
      : count === 1
        ? '1 booking'
        : `${String(count)} bookings`
  return `${dayFormat.format(day.value.toDate('UTC'))}: ${text}.`
})

function requestReschedule(request: SchedulerRequest): SchedulerOutcome {
  const { start, end } = request.proposed
  bookings.value = bookings.value.map((entry) =>
    entry.id === request.eventId ? { ...entry, start, end } : entry,
  )
  // Follow the booking, so that focus can go to it on its new day.
  day.value = new CalendarDate(start.year, start.month, start.day)
  month.value = day.value.set({ day: 1 })
  return { status: 'accepted' }
}

// The editor and its date picker teleport here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')
</script>

<template>
  <div class="month-overview-frame ghost-themed-scope">
    <div class="month-overview">
      <GhostCalendar
        v-model="day"
        v-model:visible-month="month"
        class="month-overview__calendar"
        :today="today"
      >
        <GhostCalendarHeader>
          <GhostCalendarHeading />
          <GhostCalendarPrevButton />
          <GhostCalendarNextButton />
        </GhostCalendarHeader>
        <GhostCalendarGrid :cell-text="({ date }) => partsOf(date).join(' ')">
          <!--
            The day's name has the full date and the same text, from
            `cellText`, so what is shown here stays aria-hidden.
          -->
          <template #cell="{ date }">
            <span class="month-overview__day" aria-hidden="true">
              <span>{{ date.day }}</span>
              <template
                v-for="(part, index) in partsOf(date).slice(1)"
                :key="index"
              >
                {{ ' ' }}<span class="month-overview__title">{{ part }}</span>
              </template>
              <span
                v-if="partsOf(date).length > 0"
                class="month-overview__mark"
              />
            </span>
          </template>
        </GhostCalendarGrid>
      </GhostCalendar>

      <p class="month-overview__summary" role="status">{{ summary }}</p>

      <GhostScheduler
        aria-label="Bookings of the chosen day"
        view="agenda"
        :events="bookings"
        :time-zone="zone"
        :range="range"
        :request-reschedule="requestReschedule"
        :portal-to="portalHost ?? 'body'"
      />
      <div ref="portalHost" class="ghost-themed-scope" />
    </div>
  </div>
</template>

<style>
/*
 * The frame is the container; the query below restyles what is in it. A theme
 * scope has no box of its own, and a container needs one.
 */
.month-overview-frame {
  container: month-overview / inline-size;
  display: block;
}

.month-overview {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

/* The recipe's day is a small square. Here it fills its column. */
.month-overview__calendar .ghost-calendar-cell {
  align-items: stretch;
  aspect-ratio: auto;
  border-color: var(--ghost-border-muted, GrayText);
  max-inline-size: none;
  min-block-size: 5.5rem;
  min-inline-size: 0;
}

.month-overview__calendar .ghost-calendar-cell[data-today] {
  border-color: var(--ghost-border-primary, Highlight);
}

.month-overview__day {
  align-content: start;
  display: grid;
  gap: 0.125rem;
  grid-template-columns: minmax(0, 1fr);
  inline-size: 100%;
  line-height: 1.25;
  padding: var(--ghost-space-gap-xs, 0.25rem);
  text-align: start;
}

.month-overview__title {
  font-size: var(--ghost-type-size-xs, 0.75rem);
  font-weight: normal;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.month-overview__mark {
  display: none;
}

.month-overview__summary {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-type-size-sm, 0.875rem);
  margin: 0;
}

/* Too narrow for titles: a mark shows that the day has bookings. */
@container month-overview (inline-size < 36rem) {
  .month-overview__calendar .ghost-calendar-cell {
    min-block-size: 3rem;
  }

  .month-overview__day {
    justify-items: center;
    padding-inline: 0;
  }

  .month-overview__title {
    display: none;
  }

  /* `currentColor` stays visible on a selected day and in forced colors. */
  .month-overview__mark {
    background-color: currentColor;
    block-size: 0.375rem;
    border-radius: 50%;
    display: block;
    forced-color-adjust: none;
    inline-size: 0.375rem;
  }
}
</style>
