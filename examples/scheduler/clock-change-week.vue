<script setup lang="ts">
import { parseZonedDateTime, type ZonedDateTime } from '@internationalized/date'
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'
import {
  GhostScheduler,
  type SchedulerEvent,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerView,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * A working week in America/Chicago that ends on Sunday, November 7, 2027, when the
 * clocks go back at 2:00 AM. The axis gives every elapsed hour the same
 * height, so Sunday is 25 hours tall and 1:00 AM appears twice with its
 * offsets. Switching the display zone rewrites the text, hour labels and
 * agenda days, but never moves an event: its instant and its position on
 * the elapsed axis stay the same. Reschedule asks which 1:30 AM is meant
 * when a typed time occurs twice. The opt-in scheduler recipe draws the
 * timeline, the clock-change marker and the agenda; only the toolbar layout
 * is styled below.
 */

const range = {
  start: parseZonedDateTime('2027-11-01T07:00-05:00[America/Chicago]'),
  end: parseZonedDateTime('2027-11-08T00:00-06:00[America/Chicago]'),
}

const chicago = (value: string): ZonedDateTime =>
  parseZonedDateTime(`${value}[America/Chicago]`)

const standups: SchedulerEvent[] = [1, 2, 3, 4, 5].map((day) => ({
  id: `standup-${String(day)}`,
  title: 'Standup',
  start: chicago(`2027-11-0${String(day)}T09:30-05:00`),
  end: chicago(`2027-11-0${String(day)}T09:45-05:00`),
  editable: true,
}))

const events = shallowRef<readonly SchedulerEvent[]>([
  ...standups,
  {
    id: 'release',
    title: 'Release',
    start: chicago('2027-11-06T10:00-05:00'),
    end: chicago('2027-11-06T11:00-05:00'),
    editable: true,
  },
  {
    id: 'backup',
    title: 'Backup',
    // The first 1:30 AM; it ends at the second 1:30 AM, one hour later.
    start: chicago('2027-11-07T01:30-05:00'),
    end: chicago('2027-11-07T01:30-06:00'),
    editable: true,
  },
  {
    id: 'reindex',
    title: 'Search reindex',
    // The second 1:30 AM, one elapsed hour after the backup starts.
    start: chicago('2027-11-07T01:30-06:00'),
    end: chicago('2027-11-07T02:00-06:00'),
    editable: true,
  },
  {
    id: 'handoff',
    title: 'On-call handoff',
    start: chicago('2027-11-07T09:00-06:00'),
    end: chicago('2027-11-07T09:30-06:00'),
  },
])

const zones = [
  { value: 'America/Chicago', label: 'Chicago' },
  { value: 'Europe/London', label: 'London' },
  { value: 'Asia/Tokyo', label: 'Tokyo' },
] as const

const timeZone = shallowRef<string>('America/Chicago')
const view = shallowRef<SchedulerView>('timeline')
const portalHost = useTemplateRef<HTMLElement>('portalHost')

function requestReschedule(request: SchedulerRequest): SchedulerOutcome {
  // The app stores whatever instant was proposed; offsets travel with it.
  events.value = events.value.map((event) =>
    event.id === request.eventId
      ? { ...event, start: request.proposed.start, end: request.proposed.end }
      : event,
  )
  return { status: 'accepted' }
}
</script>

<template>
  <div class="clock-change-week ghost-themed-scope">
    <div class="clock-change-week__toolbar">
      <GhostSegmentedControl
        v-model="timeZone"
        aria-label="Display time zone"
        size="sm"
      >
        <GhostSegmentedControlItem
          v-for="zone in zones"
          :key="zone.value"
          :value="zone.value"
          >{{ zone.label }}</GhostSegmentedControlItem
        >
      </GhostSegmentedControl>
      <GhostSegmentedControl v-model="view" aria-label="View" size="sm">
        <GhostSegmentedControlItem value="timeline"
          >Timeline</GhostSegmentedControlItem
        >
        <GhostSegmentedControlItem value="agenda"
          >Agenda</GhostSegmentedControlItem
        >
      </GhostSegmentedControl>
    </div>
    <h2 id="clock-change-week-heading" class="clock-change-week__heading">
      Operations week
    </h2>
    <GhostScheduler
      aria-labelledby="clock-change-week-heading"
      :events="events"
      :time-zone="timeZone"
      :range="range"
      :view="view"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    />
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.clock-change-week {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.clock-change-week__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm, 0.5rem);
}

.clock-change-week__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}
</style>
