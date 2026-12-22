<script setup lang="ts">
import { parseZonedDateTime, type ZonedDateTime } from '@internationalized/date'

import { GhostScheduler, type SchedulerEvent } from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * A read-only day on an elapsed-time axis. Without requestReschedule no
 * event offers Reschedule; the timeline is still one Tab stop whose rows
 * read their title, times and overlaps. Overlapping events sit side by side
 * in lanes, and the app-supplied selected interval is drawn as a band and
 * described with the zone label. The opt-in scheduler recipe styles it
 * inside the theme scope.
 */

const zone = 'America/Chicago'
const at = (time: string): ZonedDateTime =>
  parseZonedDateTime(`2027-06-08T${time}-05:00[${zone}]`)

const range = { start: at('08:00'), end: at('15:00') }

const events: readonly SchedulerEvent[] = [
  { id: 'workshop', title: 'Workshop', start: at('09:00'), end: at('10:00') },
  { id: 'standup', title: 'Standup', start: at('09:30'), end: at('09:45') },
  { id: 'interview', title: 'Interview', start: at('09:30'), end: at('10:30') },
  {
    id: 'review',
    title: 'Design review',
    start: at('11:00'),
    end: at('11:30'),
  },
  { id: 'lunch', title: 'Lunch', start: at('12:00'), end: at('13:00') },
  { id: 'call', title: 'Planning call', start: at('14:00'), end: at('14:45') },
]

// The app's selection: a free slot it is offering. Display only.
const selectedInterval = { start: at('10:30'), end: at('11:00') }
</script>

<template>
  <div class="read-only-day ghost-themed-scope">
    <h2 id="read-only-day-heading" class="read-only-day__heading">
      Tuesday, June 8
    </h2>
    <GhostScheduler
      aria-labelledby="read-only-day-heading"
      :events="events"
      :time-zone="zone"
      :range="range"
      :selected-interval="selectedInterval"
    />
  </div>
</template>

<style>
.read-only-day {
  display: grid;
  gap: var(--ghost-space-gap-sm, 0.5rem);
  grid-template-columns: minmax(0, 1fr);
}

.read-only-day__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}
</style>
