<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue'

import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'
import {
  GhostScheduler,
  parseZonedDateTime,
  type SchedulerEvent,
  type SchedulerExposed,
  type SchedulerOutcome,
  type SchedulerRequest,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * One column for each day. The scheduler shows the days of `range`, so a day,
 * a work week and a week are three ranges from the page, and so would be
 * "next week". All columns share one clock axis: 9:00 AM is at one height.
 *
 * The week is the one in which the clocks go forward in Chicago, on Sunday,
 * March 14. Choose Week: 2:00 to 3:00 AM is hatched in that column. An event
 * moved to it keeps its clock time and its length. Maintenance and On call go
 * past midnight; each is one event that is drawn in two columns.
 */

const zone = 'America/Chicago'
const at = (date: number, time: string): ZonedDateTime =>
  parseZonedDateTime(
    `2027-03-${String(date).padStart(2, '0')}T${time}[${zone}]`,
  )
const event = (
  id: string,
  title: string,
  start: ZonedDateTime,
  end: ZonedDateTime,
): SchedulerEvent => ({ id, title, start, end, editable: true })

const events = shallowRef<readonly SchedulerEvent[]>([
  event('planning', 'Planning', at(8, '09:00'), at(8, '10:30')),
  event('interview', 'Interview', at(8, '10:00'), at(8, '11:00')),
  event('review', 'Design review', at(9, '11:00'), at(9, '12:00')),
  event('workshop', 'Workshop', at(10, '09:00'), at(10, '12:00')),
  event('maintenance', 'Maintenance', at(10, '22:00'), at(11, '10:00')),
  event('support', 'Support hours', at(11, '13:00'), at(11, '15:00')),
  event('demo', 'Demo', at(12, '10:00'), at(12, '11:00')),
  event('on-call', 'On call', at(13, '20:00'), at(14, '12:00')),
])

/* The first date, and how many days from there. */
const spans = {
  day: { name: 'Day', first: 9, days: 1 },
  'work-week': { name: 'Work week', first: 8, days: 5 },
  week: { name: 'Week', first: 8, days: 7 },
} as const
const shown = shallowRef<keyof typeof spans>('work-week')
const range = computed(() => {
  const { first, days } = spans[shown.value]
  const start = at(first, '00:00')
  // Days, not hours: the day of a clock change has 23 or 25 of them.
  return { start, end: start.add({ days }) }
})

/* Open at 8 AM. Midnight would show a page of empty hours. */
const scheduler = useTemplateRef<SchedulerExposed>('scheduler')
const scrollToMorning = () => {
  scheduler.value?.scrollToTime(range.value.start.set({ hour: 8 }))
}
onMounted(scrollToMorning)
watch(shown, scrollToMorning, { flush: 'post' })

function requestReschedule({
  eventId,
  proposed,
}: SchedulerRequest): SchedulerOutcome {
  events.value = events.value.map((candidate) =>
    candidate.id === eventId ? { ...candidate, ...proposed } : candidate,
  )
  return { status: 'accepted' }
}

// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')
</script>

<template>
  <div class="work-week ghost-themed-scope">
    <GhostSegmentedControl v-model="shown" aria-label="Days shown" size="sm">
      <GhostSegmentedControlItem
        v-for="(span, value) in spans"
        :key="value"
        :value="value"
        >{{ span.name }}</GhostSegmentedControlItem
      >
    </GhostSegmentedControl>
    <h2 id="work-week-heading" class="work-week__heading">Team schedule</h2>
    <GhostScheduler
      ref="scheduler"
      view="days"
      aria-labelledby="work-week-heading"
      :events="events"
      :time-zone="zone"
      :range="range"
      :now="at(9, '09:40')"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    />
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.work-week {
  /* The hour-label column, which the scheduler recipe also reads. */
  --ghost-scheduler-gutter: 5rem;
  /* A work week fits here without scrolling sideways. */
  --ghost-scheduler-column-min-size: 7rem;

  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.work-week__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}
</style>
