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
 * One day of meetings, rescheduled from the timeline or the agenda. The
 * scheduler only proposes a new start; this page decides. As a team calendar
 * it accepts a move that overlaps another meeting. As a room booking it
 * rejects it with a reason, and the editor stays open with the draft so the
 * planner can pick another time. The opt-in scheduler recipe themes the
 * headless timeline and agenda inside the theme scope, and the editor picks
 * up the dialog, field, picker, alert and button recipes; only the toolbar
 * layout is styled below.
 */

interface Meeting extends SchedulerEvent {
  readonly room: string
}

const zone = 'America/Chicago'
const at = (time: string): ZonedDateTime =>
  parseZonedDateTime(`2027-06-08T${time}-05:00[${zone}]`)

const range = {
  start: at('07:00'),
  end: at('18:00'),
}

const meetings = shallowRef<readonly Meeting[]>([
  {
    id: 'workshop',
    title: 'Workshop',
    room: 'Room 4',
    start: at('09:00'),
    end: at('10:00'),
    editable: true,
  },
  {
    id: 'standup',
    title: 'Standup',
    room: 'Room 2',
    start: at('09:30'),
    end: at('09:45'),
    editable: true,
  },
  {
    id: 'review',
    title: 'Design review',
    room: 'Room 4',
    start: at('11:00'),
    end: at('11:30'),
    editable: true,
  },
  {
    id: 'lunch',
    title: 'Lunch',
    room: 'Cafe',
    start: at('12:00'),
    end: at('13:00'),
  },
  {
    id: 'call',
    title: 'Planning call',
    room: 'Room 4',
    // Stored in UTC by the server; shown at 2:00 PM Chicago time.
    start: parseZonedDateTime('2027-06-08T19:00+00:00[UTC]'),
    end: parseZonedDateTime('2027-06-08T19:45+00:00[UTC]'),
    editable: true,
  },
])

type Policy = 'team' | 'rooms'
const policy = shallowRef<Policy>('team')
const view = shallowRef<SchedulerView>('timeline')

// The editor and its date picker teleport here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

const ms = (value: ZonedDateTime) => value.toDate().getTime()

/* The room booking's rule: one meeting per room at a time. */
function roomConflict(request: SchedulerRequest): Meeting | undefined {
  const moving = meetings.value.find(
    (meeting) => meeting.id === request.eventId,
  )
  if (!moving) return undefined
  return meetings.value.find(
    (meeting) =>
      meeting.id !== moving.id &&
      meeting.room === moving.room &&
      ms(meeting.start) < ms(request.proposed.end) &&
      ms(request.proposed.start) < ms(meeting.end),
  )
}

const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: zone,
})

async function requestReschedule(
  request: SchedulerRequest,
): Promise<SchedulerOutcome> {
  // Stand-in for a network save.
  await new Promise((resolve) => setTimeout(resolve, 400))
  const conflict = policy.value === 'rooms' ? roomConflict(request) : undefined
  if (conflict) {
    return {
      status: 'rejected',
      message: `${conflict.room} is booked from ${timeFormat.format(
        conflict.start.toDate(),
      )} to ${timeFormat.format(conflict.end.toDate())} for ${conflict.title}.`,
    }
  }
  // Apply the move before answering, so the scheduler reads the new times.
  meetings.value = meetings.value.map((meeting) =>
    meeting.id === request.eventId
      ? { ...meeting, start: request.proposed.start, end: request.proposed.end }
      : meeting,
  )
  return { status: 'accepted' }
}
</script>

<template>
  <div class="team-calendar ghost-themed-scope">
    <div class="team-calendar__toolbar">
      <GhostSegmentedControl
        v-model="policy"
        aria-label="Booking rule"
        size="sm"
      >
        <GhostSegmentedControlItem value="team"
          >Team calendar</GhostSegmentedControlItem
        >
        <GhostSegmentedControlItem value="rooms"
          >Room booking</GhostSegmentedControlItem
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
    <h2 id="team-calendar-heading" class="team-calendar__heading">
      Tuesday meetings
    </h2>
    <GhostScheduler
      aria-labelledby="team-calendar-heading"
      :events="meetings"
      :time-zone="zone"
      :range="range"
      :view="view"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    >
      <template #event="{ event }">
        {{ event.title }}{{ ' ' }}
        <span class="team-calendar__room">{{ event.room }}</span>
      </template>
    </GhostScheduler>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.team-calendar {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.team-calendar__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm, 0.5rem);
}

.team-calendar__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}

/* The room is app content in the event slot; the title stays the emphasis. */
.team-calendar__room {
  font-weight: var(--ghost-type-weight-regular, 400);
}
</style>
