<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue'

import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'
import {
  GhostScheduler,
  parseDate,
  parseZonedDateTime,
  type SchedulerAllDayEvent,
  type SchedulerEvent,
  type SchedulerExposed,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerView,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * All-day events have dates and no times, so they are a list of their own.
 * Each date counts, the last one too: the conference is on three days. In day
 * columns they are banners over their dates, on the timeline a list above the
 * hours, and in the agenda the first item of each date.
 *
 * They are for reading. The scheduler lets a meeting move onto the holiday,
 * and this page is what refuses it.
 */

const zone = 'America/Chicago'
const at = (date: number, time: string): ZonedDateTime =>
  parseZonedDateTime(
    `2027-06-${String(date).padStart(2, '0')}T${time}[${zone}]`,
  )

const allDayEvents: readonly SchedulerAllDayEvent[] = [
  {
    // It began the week before, so its banner is open at the start.
    id: 'move',
    title: 'Office move',
    start: parseDate('2027-06-03'),
    end: parseDate('2027-06-07'),
  },
  {
    id: 'conference',
    title: 'Conference',
    start: parseDate('2027-06-08'),
    end: parseDate('2027-06-10'),
  },
  {
    id: 'inventory',
    title: 'Inventory',
    start: parseDate('2027-06-09'),
    end: parseDate('2027-06-09'),
  },
  {
    id: 'holiday',
    title: 'Company holiday',
    start: parseDate('2027-06-11'),
    end: parseDate('2027-06-11'),
  },
]
/* The holiday in this office's zone, for the answer to a move. */
const closed = { start: at(11, '00:00'), end: at(12, '00:00') }

const event = (
  id: string,
  title: string,
  start: ZonedDateTime,
  end: ZonedDateTime,
): SchedulerEvent => ({ id, title, start, end, editable: true })
const events = shallowRef<readonly SchedulerEvent[]>([
  event('planning', 'Planning', at(7, '09:00'), at(7, '10:30')),
  event('keynote', 'Keynote', at(8, '09:00'), at(8, '10:00')),
  event('interview', 'Interview', at(8, '11:00'), at(8, '12:00')),
  event('workshop', 'Workshop', at(9, '09:30'), at(9, '12:00')),
  event('review', 'Design review', at(10, '10:00'), at(10, '11:00')),
])

const views: Record<'days' | 'timeline' | 'agenda', string> = {
  days: 'Week',
  timeline: 'Tuesday',
  agenda: 'Agenda',
}
const view = shallowRef<SchedulerView>('days')
const range = computed(() =>
  view.value === 'timeline'
    ? { start: at(8, '08:00'), end: at(8, '18:00') }
    : { start: at(7, '00:00'), end: at(12, '00:00') },
)

/* Open at 8 AM. Midnight would show a page of empty hours. */
const scheduler = useTemplateRef<SchedulerExposed>('scheduler')
const scrollToMorning = () => {
  scheduler.value?.scrollToTime(range.value.start.set({ hour: 8 }))
}
onMounted(scrollToMorning)
watch(view, scrollToMorning, { flush: 'post' })

function requestReschedule({
  eventId,
  proposed,
}: SchedulerRequest): SchedulerOutcome {
  if (
    proposed.end.compare(closed.start) > 0 &&
    proposed.start.compare(closed.end) < 0
  ) {
    return { status: 'rejected', message: 'The office is closed on Friday.' }
  }
  events.value = events.value.map((candidate) =>
    candidate.id === eventId ? { ...candidate, ...proposed } : candidate,
  )
  return { status: 'accepted' }
}

// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')
</script>

<template>
  <div class="all-day ghost-themed-scope">
    <GhostSegmentedControl v-model="view" aria-label="View" size="sm">
      <GhostSegmentedControlItem
        v-for="(name, value) in views"
        :key="value"
        :value="value"
        >{{ name }}</GhostSegmentedControlItem
      >
    </GhostSegmentedControl>
    <h2 id="all-day-heading" class="all-day__heading">Office calendar</h2>
    <GhostScheduler
      ref="scheduler"
      aria-labelledby="all-day-heading"
      :all-day-events="allDayEvents"
      :events="events"
      :time-zone="zone"
      :range="range"
      :view="view"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    />
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.all-day {
  /* The hour-label column, which the scheduler recipe also reads. */
  --ghost-scheduler-gutter: 5rem;
  /* The five days fit here without scrolling sideways. */
  --ghost-scheduler-column-min-size: 7rem;

  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.all-day__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}
</style>
