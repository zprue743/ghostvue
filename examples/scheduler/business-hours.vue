<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'
import {
  GhostScheduler,
  parseZonedDateTime,
  type SchedulerEvent,
  type SchedulerExposed,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerShadedInterval,
  type SchedulerView,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * A support desk in Chicago that is open from 8 AM to 6 PM on weekdays, in
 * the week the clocks go forward (Sunday, March 14, 2027). The page works
 * out each closed time in the desk's own zone and passes the instants as
 * `shadedIntervals`. Choosing another display zone rewrites the text, but
 * the shading, the calls and the scroll position stay where they are,
 * because they are instants. The page calls `scrollToTime` when it mounts,
 * so it opens shortly before the first opening. The scheduler has no booking
 * rules: this page rejects a call while the desk is closed.
 */

const deskZone = 'America/Chicago'
/** A wall-clock time in Chicago; the parser finds its offset. */
const desk = (value: string): ZonedDateTime =>
  parseZonedDateTime(`${value}[${deskZone}]`)

const range = { start: desk('2027-03-11T00:00'), end: desk('2027-03-18T00:00') }

/*
 * `add` and `set` keep the wall clock of the desk's zone, so 8 AM stays 8 AM
 * after the clocks change. The elapsed time from one opening to the next
 * does not stay the same.
 */
const days = Array.from({ length: 7 }, (_, index) =>
  range.start.add({ days: index }),
)
const isWeekend = (day: ZonedDateTime) => {
  const weekday = new Date(Date.UTC(day.year, day.month - 1, day.day))
  return weekday.getUTCDay() % 6 === 0
}
const openings = days
  .filter((day) => !isWeekend(day))
  .map((day) => ({ start: day.set({ hour: 8 }), end: day.set({ hour: 18 }) }))

/* The time between two openings, and before the first and after the last. */
const closed: readonly SchedulerShadedInterval[] = [
  range.start,
  ...openings.map((opening) => opening.end),
].map((start, index) => ({
  label: 'Desk closed',
  start,
  end: openings[index]?.start ?? range.end,
}))

const calls = shallowRef<readonly SchedulerEvent[]>([
  {
    id: 'onboarding',
    title: 'Onboarding call',
    start: desk('2027-03-11T09:00'),
    end: desk('2027-03-11T10:00'),
    editable: true,
  },
  {
    id: 'renewal',
    title: 'Renewal review',
    start: desk('2027-03-12T08:30'),
    end: desk('2027-03-12T10:00'),
    editable: true,
  },
  {
    id: 'patch',
    title: 'Emergency patch',
    start: desk('2027-03-14T00:30'),
    end: desk('2027-03-14T04:00'),
  },
  {
    id: 'planning',
    title: 'Weekly planning',
    start: desk('2027-03-15T08:30'),
    end: desk('2027-03-15T09:30'),
    editable: true,
  },
])

const zones = [
  { value: 'America/Chicago', label: 'Chicago' },
  { value: 'Europe/London', label: 'London' },
  { value: 'Asia/Kolkata', label: 'Kolkata' },
  { value: 'Asia/Tokyo', label: 'Tokyo' },
] as const

const timeZone = shallowRef<string>(deskZone)
const zoneLabel = computed(
  () => zones.find((zone) => zone.value === timeZone.value)?.label,
)
const view = shallowRef<SchedulerView>('timeline')

const scheduler = useTemplateRef<SchedulerExposed>('scheduler')
// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

function goTo(value: string): void {
  scheduler.value?.scrollToTime(desk(value))
}

onMounted(() => {
  goTo('2027-03-11T06:00')
})

function requestReschedule(request: SchedulerRequest): SchedulerOutcome {
  const { start, end } = request.proposed
  const open = openings.some(
    (opening) =>
      opening.start.compare(start) <= 0 && end.compare(opening.end) <= 0,
  )
  if (!open) {
    return { status: 'rejected', message: 'The desk is closed at that time.' }
  }
  calls.value = calls.value.map((call) =>
    call.id === request.eventId ? { ...call, start, end } : call,
  )
  return { status: 'accepted' }
}
</script>

<template>
  <div class="business-hours ghost-themed-scope">
    <div class="business-hours__toolbar">
      <GhostSelect v-model="timeZone">
        <GhostSelectTrigger
          size="sm"
          :aria-label="`Display time zone: ${zoneLabel}`"
        >
          <GhostSelectValue />
        </GhostSelectTrigger>
        <GhostSelectContent>
          <GhostSelectOption
            v-for="zone in zones"
            :key="zone.value"
            :value="zone.value"
            >{{ zone.label }}</GhostSelectOption
          >
        </GhostSelectContent>
      </GhostSelect>
      <GhostSegmentedControl v-model="view" aria-label="View" size="sm">
        <GhostSegmentedControlItem value="timeline"
          >Timeline</GhostSegmentedControlItem
        >
        <GhostSegmentedControlItem value="agenda"
          >Agenda</GhostSegmentedControlItem
        >
      </GhostSegmentedControl>
      <GhostButton
        size="sm"
        tone="neutral"
        variant="outline"
        @click="goTo('2027-03-12T06:00')"
        >Go to Friday morning</GhostButton
      >
      <GhostButton
        size="sm"
        tone="neutral"
        variant="outline"
        @click="goTo('2027-03-15T06:00')"
        >Go to Monday morning</GhostButton
      >
    </div>
    <h2 id="business-hours-heading" class="business-hours__heading">
      Support desk calls
    </h2>
    <GhostScheduler
      ref="scheduler"
      aria-labelledby="business-hours-heading"
      :events="calls"
      :time-zone="timeZone"
      :range="range"
      :view="view"
      :shaded-intervals="closed"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    />
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.business-hours {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.business-hours__toolbar {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm, 0.5rem);
}

.business-hours__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}
</style>
