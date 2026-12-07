<script setup lang="ts">
import { parseZonedDateTime } from '@internationalized/date'
import { computed, shallowRef, useTemplateRef } from 'vue'

import {
  GhostScheduler,
  type SchedulerEvent,
  type SchedulerExposed,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerView,
} from '@ghostvue/vue'

/*
 * Manual fixture for GhostScheduler (docs/components/scheduler-spec.md,
 * "Documentation plan"): both views, dragging, zone changes, and external
 * updates while a row has focus, the Reschedule editor is open, or an event
 * is being dragged. Each update button waits three seconds, so there is
 * time to focus a row, open the editor or start a drag first. Requests are
 * listed, then answered after a second with the chosen outcome; accepted
 * moves are applied to the events. The spring and fall fixtures are the
 * specification's clock-change traces in America/Chicago.
 */

const chicago = (time: string, offset = '-05:00') =>
  parseZonedDateTime(`2027-06-08T${time}${offset}[America/Chicago]`)
const zonedChicago = (value: string) =>
  parseZonedDateTime(`${value}[America/Chicago]`)

type Fixture = 'day' | 'spring' | 'fall'

const ranges = {
  day: { start: chicago('08:00'), end: chicago('16:00') },
  spring: {
    start: zonedChicago('2027-03-14T00:00-06:00'),
    end: zonedChicago('2027-03-15T00:00-05:00'),
  },
  fall: {
    start: zonedChicago('2027-11-07T00:00-05:00'),
    end: zonedChicago('2027-11-08T00:00-06:00'),
  },
} as const

const springEvents = (): SchedulerEvent[] => [
  {
    id: 'deploy',
    title: 'Night deploy',
    start: zonedChicago('2027-03-14T00:00-06:00'),
    end: zonedChicago('2027-03-14T01:30-06:00'),
    editable: true,
  },
]

const fallEvents = (): SchedulerEvent[] => [
  {
    id: 'backup',
    title: 'Backup',
    start: zonedChicago('2027-11-07T00:30-05:00'),
    end: zonedChicago('2027-11-07T01:30-05:00'),
    editable: true,
  },
]

const dayEvents = (): SchedulerEvent[] => [
  {
    id: 'workshop',
    title: 'Workshop',
    start: chicago('09:00'),
    end: chicago('10:00'),
    editable: true,
  },
  {
    id: 'standup',
    title: 'Standup',
    start: chicago('09:30'),
    end: chicago('09:45'),
    editable: true,
  },
  {
    id: 'review',
    title: 'Design review',
    start: chicago('11:00'),
    end: chicago('11:30'),
    editable: true,
  },
  {
    id: 'lunch',
    title: 'Lunch',
    start: chicago('12:00'),
    end: chicago('13:00'),
  },
  {
    id: 'call',
    title: 'Planning call',
    start: parseZonedDateTime('2027-06-08T19:00+00:00[UTC]'),
    end: parseZonedDateTime('2027-06-08T19:45+00:00[UTC]'),
    editable: true,
  },
]

const fixture = shallowRef<Fixture>('day')
const initialEvents = (): SchedulerEvent[] =>
  fixture.value === 'spring'
    ? springEvents()
    : fixture.value === 'fall'
      ? fallEvents()
      : dayEvents()
const range = computed(() => ranges[fixture.value])

const events = shallowRef<readonly SchedulerEvent[]>(initialEvents())
const view = shallowRef<SchedulerView>('timeline')
const timeZone = shallowRef('America/Chicago')
const selected = shallowRef<readonly string[]>([])
const outcome = shallowRef<'accept' | 'reject'>('accept')
const requests = shallowRef<readonly string[]>([])
const scheduler = useTemplateRef<SchedulerExposed>('scheduler')

function later(update: () => void): void {
  window.setTimeout(update, 3000)
}

const update = (id: string, change: Partial<SchedulerEvent>) => {
  events.value = events.value.map((event) =>
    event.id === id ? { ...event, ...change } : event,
  )
}

const moveWorkshop = () => {
  update('workshop', { start: chicago('10:00'), end: chicago('11:00') })
}
const renameWorkshop = () => {
  update('workshop', { title: 'Team workshop' })
}
const makeWorkshopReadOnly = () => {
  update('workshop', { editable: false })
}
const removeStandup = () => {
  events.value = events.value.filter((event) => event.id !== 'standup')
}
const removeWorkshop = () => {
  events.value = events.value.filter((event) => event.id !== 'workshop')
}
/* A reorder: a new record first in `events`, before every other one. */
const insertBreakfast = () => {
  events.value = [
    {
      id: 'breakfast',
      title: 'Breakfast',
      start: chicago('08:00'),
      end: chicago('08:30'),
    },
    ...events.value,
  ]
}
const nextFixture = () => {
  fixture.value =
    fixture.value === 'day'
      ? 'spring'
      : fixture.value === 'spring'
        ? 'fall'
        : 'day'
  reset()
}
const reset = () => {
  events.value = initialEvents()
  requests.value = []
}

const clear = () => {
  events.value = []
}

async function requestReschedule(
  request: SchedulerRequest,
): Promise<SchedulerOutcome> {
  requests.value = [
    ...requests.value,
    `${request.eventId}: ${request.proposed.start.toString()} to ${request.proposed.end.toString()}`,
  ]
  await new Promise((resolve) => setTimeout(resolve, 1000))
  if (outcome.value === 'reject') {
    return {
      status: 'rejected',
      message: 'The scheduler reference rejects every move.',
    }
  }
  update(request.eventId, {
    start: request.proposed.start,
    end: request.proposed.end,
  })
  return { status: 'accepted' }
}
</script>

<template>
  <section
    aria-labelledby="scheduler-reference-heading"
    data-testid="scheduler-reference"
    class="scheduler-reference"
  >
    <h2 id="scheduler-reference-heading">GhostScheduler</h2>
    <div class="scheduler-reference__controls">
      <button
        type="button"
        @click="view = view === 'timeline' ? 'agenda' : 'timeline'"
      >
        Scheduler view: {{ view }}
      </button>
      <button
        type="button"
        @click="
          timeZone =
            timeZone === 'America/Chicago' ? 'Europe/Berlin' : 'America/Chicago'
        "
      >
        Scheduler display: {{ timeZone }}
      </button>
      <button type="button" @click="nextFixture">
        Scheduler fixture: {{ fixture }}
      </button>
      <button
        type="button"
        @click="outcome = outcome === 'accept' ? 'reject' : 'accept'"
      >
        Scheduler outcome: {{ outcome }}
      </button>
      <button type="button" @click="later(moveWorkshop)">
        Move Workshop to 10:00 AM in 3 s
      </button>
      <button type="button" @click="later(renameWorkshop)">
        Rename Workshop in 3 s
      </button>
      <button type="button" @click="later(makeWorkshopReadOnly)">
        Make Workshop read-only in 3 s
      </button>
      <button type="button" @click="later(removeStandup)">
        Remove Standup in 3 s
      </button>
      <button type="button" @click="later(removeWorkshop)">
        Remove Workshop in 3 s
      </button>
      <button type="button" @click="later(insertBreakfast)">
        Insert Breakfast first in 3 s
      </button>
      <button
        type="button"
        @click="scheduler?.announce('Scheduler reference announcement.')"
      >
        Announce in the scheduler
      </button>
      <button type="button" @click="reset">Reset scheduler</button>
      <button type="button" @click="clear">Clear scheduler</button>
      <button type="button" @click="later(reset)">
        Reset scheduler in 3 s
      </button>
    </div>
    <GhostScheduler
      ref="scheduler"
      v-model:selected-events="selected"
      class="scheduler-reference__schedule"
      aria-labelledby="scheduler-reference-heading"
      selection-mode="multiple"
      :events="events"
      :time-zone="timeZone"
      :range="range"
      :view="view"
      :request-reschedule="requestReschedule"
    >
      <template #empty>No appointments.</template>
    </GhostScheduler>
    <h3>Scheduler requests</h3>
    <ol data-testid="scheduler-reference-requests">
      <li v-for="(request, index) in requests" :key="index">{{ request }}</li>
    </ol>
  </section>
</template>

<style>
/* A minimal layout; the scheduler examples carry the full copyable stylesheet. */
.scheduler-reference__controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-end: 0.75rem;
}

.scheduler-reference__schedule [data-part='timeline'] {
  --ghost-scheduler-hour-size: 48px;
  border: 1px solid GrayText;
  max-block-size: 20rem;
  overflow-y: auto;
  position: relative;
}

.scheduler-reference__schedule [data-part='axis'] {
  block-size: calc(
    var(--ghost-scheduler-range-minutes) * var(--ghost-scheduler-hour-size) / 60
  );
  position: relative;
}

.scheduler-reference__schedule [data-part='hour'] {
  border-top: 1px solid GrayText;
  font-size: 0.75rem;
  inset-inline: 0;
  position: absolute;
  top: calc(
    var(--ghost-scheduler-offset) * var(--ghost-scheduler-hour-size) / 60
  );
}

.scheduler-reference__schedule [data-part='row'][data-event-id] {
  background: Canvas;
  block-size: calc(
    var(--ghost-scheduler-length) * var(--ghost-scheduler-hour-size) / 60
  );
  border: 1px solid CanvasText;
  box-sizing: border-box;
  font-size: 0.75rem;
  inline-size: calc((100% - 6rem) / var(--ghost-scheduler-lanes));
  inset-inline-start: calc(
    6rem + (100% - 6rem) * var(--ghost-scheduler-lane) /
      var(--ghost-scheduler-lanes)
  );
  overflow: hidden;
  position: absolute;
  top: calc(
    var(--ghost-scheduler-offset) * var(--ghost-scheduler-hour-size) / 60
  );
}

.scheduler-reference__schedule [data-part='row']:focus-within {
  overflow: visible;
  z-index: 1;
}

.scheduler-reference__schedule [data-part='row']:focus-visible {
  outline: 2px solid Highlight;
  outline-offset: -2px;
}

.scheduler-reference__schedule [data-part='reschedule-button'],
.scheduler-reference__schedule [data-part='select-button'] {
  min-block-size: 24px;
  min-inline-size: 24px;
}

.scheduler-reference__schedule [data-part='agenda'] {
  border: 1px solid GrayText;
  max-block-size: 20rem;
  overflow-y: auto;
}
</style>
