<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'
import {
  GhostScheduler,
  parseZonedDateTime,
  type SchedulerEvent,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerResource,
  type SchedulerShadedInterval,
  type SchedulerView,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * One column for each room, over one time axis. Drag a booking to another
 * room, or choose it in the Resource field of the editor. `reassignable` makes
 * the scheduler ask for a new room, so `requestReschedule` has to save
 * `resource.proposed`: without it, an accepted move would jump back.
 *
 * The scheduler draws bookings of one room that overlap side by side and does
 * not judge them. This page allows one booking at a time, so it answers with
 * a rejection when the room is taken or closed.
 */

interface Booking extends SchedulerEvent {
  readonly room: string
}

const zone = 'America/Chicago'
const at = (time: string): ZonedDateTime =>
  parseZonedDateTime(`2027-06-08T${time}[${zone}]`)
const range = { start: at('08:00'), end: at('17:00') }

const rooms: readonly SchedulerResource[] = [
  { id: 'a', title: 'Room A' },
  { id: 'b', title: 'Room B' },
  { id: 'c', title: 'Room C' },
]

const booking = (
  id: string,
  room: string,
  title: string,
  start: string,
  end: string,
): Booking => ({
  id,
  room,
  title,
  start: at(start),
  end: at(end),
  editable: true,
})

const bookings = shallowRef<readonly Booking[]>([
  booking('workshop', 'a', 'Workshop', '09:00', '11:00'),
  booking('interview', 'a', 'Interview', '13:00', '14:00'),
  booking('standup', 'b', 'Standup', '09:30', '10:00'),
  booking('review', 'b', 'Design review', '10:30', '12:00'),
  booking('demo', 'c', 'Demo', '14:00', '15:30'),
])

/* Without a `resourceId` it would be shaded in every room. */
const cleaning: SchedulerShadedInterval = {
  label: 'Cleaning',
  start: at('11:00'),
  end: at('13:00'),
  resourceId: 'c',
}

const roomOf = (item: Booking) => item.room
const view = shallowRef<SchedulerView>('timeline')

const reject = (message: string): SchedulerOutcome => ({
  status: 'rejected',
  message,
})

function requestReschedule({
  eventId,
  proposed,
  resource,
}: SchedulerRequest): SchedulerOutcome {
  // Always present here, because `resources` is supplied.
  const room = resource?.proposed ?? ''
  const meets = (other: { start: ZonedDateTime; end: ZonedDateTime }) =>
    proposed.start.compare(other.end) < 0 &&
    other.start.compare(proposed.end) < 0
  if (room === cleaning.resourceId && meets(cleaning)) {
    return reject('Room C is being cleaned at that time.')
  }
  const taken = bookings.value.find(
    (other) => other.id !== eventId && other.room === room && meets(other),
  )
  if (taken) return reject(`${taken.title} has that room then.`)
  // The room is saved with the times.
  bookings.value = bookings.value.map((item) =>
    item.id === eventId ? { ...item, ...proposed, room } : item,
  )
  return { status: 'accepted' }
}

// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')
</script>

<template>
  <div class="rooms ghost-themed-scope">
    <GhostSegmentedControl v-model="view" aria-label="View" size="sm">
      <GhostSegmentedControlItem value="timeline"
        >Rooms</GhostSegmentedControlItem
      >
      <GhostSegmentedControlItem value="agenda"
        >Agenda</GhostSegmentedControlItem
      >
    </GhostSegmentedControl>
    <h2 id="rooms-heading" class="rooms__heading">Room bookings</h2>
    <GhostScheduler
      aria-labelledby="rooms-heading"
      :events="bookings"
      :time-zone="zone"
      :range="range"
      :view="view"
      :resources="rooms"
      :event-resource="roomOf"
      reassignable
      :shaded-intervals="[cleaning]"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    />
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.rooms {
  /* The hour-label column, which the scheduler recipe also reads. */
  --ghost-scheduler-gutter: 5rem;

  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.rooms__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}

/* The whole day, without a scroll bar of its own. */
.rooms [data-part='timeline'] {
  max-block-size: none;
}
</style>
