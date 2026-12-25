<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import { Time } from '@internationalized/date'

import {
  GhostScheduler,
  parseZonedDateTime,
  type SchedulerEvent,
  type SchedulerEventId,
  type SchedulerEventSlotProps,
  type SchedulerExposed,
  type SchedulerFormat,
  type SchedulerInterval,
  type SchedulerMessages,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerSnapMinutes,
} from '../src'

import { markUsed } from './mark-used'

/* TEvent flows from `events` to the event slot. */
interface Appointment extends SchedulerEvent {
  readonly room: string
}

const start = parseZonedDateTime('2027-06-08T09:00-05:00[America/Chicago]')
const range: SchedulerInterval = {
  start: start.set({ hour: 0 }),
  end: start.add({ days: 1 }),
}
const events = shallowRef<Appointment[]>([
  {
    id: 'workshop',
    title: 'Workshop',
    start,
    end: start.add({ hours: 1 }),
    room: 'Room 4',
    editable: true,
  },
])
const selected = ref<readonly SchedulerEventId[]>([])
const scheduler = ref<SchedulerExposed | null>(null)

/* SchedulerOutcome narrows by status. */
function reason(outcome: SchedulerOutcome): string | undefined {
  return outcome.status === 'rejected' ? outcome.message : undefined
}

// @ts-expect-error A rejection needs its message.
const missingMessage: SchedulerOutcome = { status: 'rejected' }

/* requestReschedule may answer synchronously or with a promise. */
const syncReschedule = (): SchedulerOutcome => ({ status: 'accepted' })
const asyncReschedule = async (
  request: SchedulerRequest,
): Promise<SchedulerOutcome> => {
  await Promise.resolve(request.proposed.start)
  return { status: 'rejected', message: 'Room 4 is booked.' }
}

const snap: SchedulerSnapMinutes = 30
// @ts-expect-error 7 is not a supported snapping step.
const badSnap: SchedulerSnapMinutes = 7

const messages: Partial<SchedulerMessages> = {
  rescheduleButton: 'Replanifier',
  duration: (hours, minutes) => `${String(hours)} h ${String(minutes)} min`,
}

/* draftOutsideRange is a member, and overriding it stays optional. */
const outside: SchedulerMessages['draftOutsideRange'] = (
  proposed: SchedulerInterval,
  format: SchedulerFormat,
): string => format.time(proposed.start)
const withNote: Partial<SchedulerMessages> = {
  ...messages,
  draftOutsideRange: outside,
}
// @ts-expect-error A complete message object needs the member.
const incomplete: Pick<SchedulerMessages, 'draftOutsideRange'> = {}

function onEvent(props: SchedulerEventSlotProps<Appointment>): string {
  return `${props.event.room} ${String(props.pending)} ${props.rescheduleError ?? ''}`
}

markUsed(reason, missingMessage, badSnap, withNote, incomplete, onEvent, () => {
  const focused: boolean | undefined = scheduler.value?.focusEvent('workshop')
  const opened: boolean | undefined =
    scheduler.value?.openReschedule('workshop')
  scheduler.value?.announce('Follow-up moved.')
  markUsed(focused, opened)
})
</script>

<template>
  <GhostScheduler
    ref="scheduler"
    v-model:selected-events="selected"
    aria-label="Schedule"
    :events="events"
    time-zone="America/Chicago"
    :range="range"
    view="agenda"
    selection-mode="multiple"
    :snap-minutes="snap"
    :request-reschedule="syncReschedule"
    :parse-time="(text: string) => (text ? new Time(9) : undefined)"
    :format-time="(time: Time) => String(time.hour)"
    :heading-level="2"
    :messages="messages"
  >
    <template #event="{ event, overlaps }"
      >{{ event.room }} {{ overlaps.join() }}</template
    >
    <template #emptyDay="{ date }">{{ date.day }}</template>
    <template #empty>Nothing</template>
  </GhostScheduler>

  <GhostScheduler
    aria-label="Schedule"
    :events="events"
    time-zone="America/Chicago"
    :range="range"
    :request-reschedule="asyncReschedule"
  />

  <!-- @vue-expect-error events is required. -->
  <GhostScheduler aria-label="Schedule" time-zone="UTC" :range="range" />

  <!-- @vue-expect-error timeZone is required. -->
  <GhostScheduler aria-label="Schedule" :events="events" :range="range" />

  <!-- @vue-expect-error range is required. -->
  <GhostScheduler aria-label="Schedule" :events="events" time-zone="UTC" />

  <!-- @vue-expect-error snapMinutes accepts only supported steps. -->
  <GhostScheduler
    aria-label="Schedule"
    :events="events"
    time-zone="UTC"
    :range="range"
    :snap-minutes="7"
  />
</template>
