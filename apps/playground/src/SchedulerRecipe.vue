<script setup lang="ts">
import { computed, shallowRef } from 'vue'

import {
  GhostScheduler,
  parseZonedDateTime,
  type SchedulerEvent,
  type SchedulerOutcome,
  type SchedulerOverlapPredicate,
  type SchedulerRequest,
  type SchedulerView,
  type ZonedDateTime,
} from '@ghostvue/vue'

/*
 * Browser fixture for the opt-in scheduler recipe
 * (tests/e2e/scheduler-recipe.spec.ts). No consumer CSS styles a scheduler:
 * every visual comes from the recipe. The `recipe-schedule` class only gives
 * the cascade test a single-class consumer selector to aim at.
 *
 * - `team` (default): the team-calendar day with every state the recipe must
 *   show. Early shift starts before the range and Planning call ends after
 *   it (clipped), Design review is selected, Standup is a 15-minute event,
 *   and the selected interval and now marker are set. The answers are
 *   scripted: a move of Lunch never answers (pending), a move of Workshop is
 *   rejected after 600 ms, others are accepted.
 * - `clock`: the clock-change week (clocks go back) and a spring night
 *   (clocks go forward), so both marker directions are in view.
 * - `print-day` and `print-week`: a 14-hour day (the team day plus three
 *   evening events) and the 7-day week, both taller than the timeline's
 *   screen height, for print emulation and the page keys.
 * - `resources`: two telescopes on one timeline with an overlap predicate and
 *   no CSS that places them apart, so South comet watch is drawn over North
 *   deep field.
 * - `lanes`: two events at once on each of two days, with titles and times that
 *   wrap in half a column, and the Select buttons. `view=days` gives each day a
 *   column.
 */

type Fixture =
  'team' | 'clock' | 'print-day' | 'print-week' | 'resources' | 'lanes'

const params = new URLSearchParams(window.location.search)
const fixture: Fixture =
  (['clock', 'print-day', 'print-week', 'resources', 'lanes'] as const).find(
    (name) => name === params.get('fixture'),
  ) ?? 'team'

const chicago = (value: string): ZonedDateTime =>
  parseZonedDateTime(`${value}[America/Chicago]`)
const june8 = (time: string) => chicago(`2027-06-08T${time}-05:00`)

const teamEvents = (): SchedulerEvent[] => [
  {
    id: 'early',
    title: 'Early shift',
    start: june8('07:30'),
    end: june8('08:30'),
  },
  {
    id: 'workshop',
    title: 'Workshop',
    start: june8('08:30'),
    end: june8('10:30'),
    editable: true,
  },
  {
    id: 'standup',
    title: 'Standup',
    start: june8('09:30'),
    end: june8('09:45'),
    editable: true,
  },
  {
    id: 'review',
    title: 'Design review',
    start: june8('11:00'),
    end: june8('11:30'),
    editable: true,
  },
  {
    id: 'lunch',
    title: 'Lunch',
    start: june8('12:00'),
    end: june8('13:00'),
    editable: true,
  },
  {
    id: 'call',
    title: 'Planning call',
    // Stored in UTC; 2:00 PM to 3:30 PM in Chicago, past the range end.
    start: parseZonedDateTime('2027-06-08T19:00+00:00[UTC]'),
    end: parseZonedDateTime('2027-06-08T20:30+00:00[UTC]'),
    editable: true,
  },
]

const weekEvents = (): SchedulerEvent[] => [
  ...[1, 2, 3, 4, 5].map((day) => ({
    id: `standup-${String(day)}`,
    title: 'Standup',
    start: chicago(`2027-11-0${String(day)}T09:30-05:00`),
    end: chicago(`2027-11-0${String(day)}T09:45-05:00`),
    editable: true,
  })),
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
    start: chicago('2027-11-07T01:30-05:00'),
    end: chicago('2027-11-07T01:30-06:00'),
    editable: true,
  },
  {
    id: 'reindex',
    title: 'Search reindex',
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
]

const weekRange = {
  start: chicago('2027-11-01T07:00-05:00'),
  end: chicago('2027-11-08T00:00-06:00'),
}

const springEvents: readonly SchedulerEvent[] = [
  {
    id: 'deploy',
    title: 'Night deploy',
    start: chicago('2027-03-14T01:00-06:00'),
    end: chicago('2027-03-14T03:30-05:00'),
  },
]

const springRange = {
  start: chicago('2027-03-14T00:00-06:00'),
  end: chicago('2027-03-14T06:00-05:00'),
}

/* Later rows, so the page keys land on different rows at each density. */
const eveningEvents = (): SchedulerEvent[] => [
  { id: 'retro', title: 'Retro', start: june8('16:00'), end: june8('17:00') },
  {
    id: 'wrap-up',
    title: 'Wrap-up',
    start: june8('17:30'),
    end: june8('18:00'),
  },
  { id: 'dinner', title: 'Dinner', start: june8('19:00'), end: june8('19:30') },
]

const resourceEvents = (): SchedulerEvent[] => [
  {
    id: 'n1',
    title: 'North deep field',
    start: june8('09:00'),
    end: june8('11:00'),
    editable: true,
  },
  {
    id: 's1',
    title: 'South comet watch',
    start: june8('09:30'),
    end: june8('10:30'),
    editable: true,
  },
]

const laneEvents = (): SchedulerEvent[] =>
  ['2027-06-08', '2027-06-09'].flatMap((date) =>
    ['Quarterly planning review', 'Interview with a designer'].map(
      (title, index) => ({
        id: `${date.slice(-2)}-${String(index + 1)}`,
        title,
        start: chicago(`${date}T10:00-05:00`),
        end: chicago(`${date}T11:15-05:00`),
        editable: true,
      }),
    ),
  )

const sameTelescope: SchedulerOverlapPredicate = (a, b) =>
  a.title.split(' ')[0] === b.title.split(' ')[0]

const events = shallowRef<readonly SchedulerEvent[]>(
  fixture === 'clock' || fixture === 'print-week'
    ? weekEvents()
    : fixture === 'print-day'
      ? [...teamEvents(), ...eveningEvents()]
      : fixture === 'resources'
        ? resourceEvents()
        : fixture === 'lanes'
          ? laneEvents()
          : teamEvents(),
)

const range = computed(() => {
  if (fixture === 'clock' || fixture === 'print-week') return weekRange
  if (fixture === 'print-day')
    return { start: june8('06:00'), end: june8('20:00') }
  if (fixture === 'lanes')
    return { start: june8('00:00'), end: chicago('2027-06-10T00:00-05:00') }
  return { start: june8('08:00'), end: june8('15:00') }
})

const heading =
  fixture === 'clock' || fixture === 'print-week'
    ? 'Operations week'
    : fixture === 'resources'
      ? 'Telescope sessions'
      : 'Tuesday meetings'

const view = shallowRef<SchedulerView>(
  (['agenda', 'days'] as const).find((name) => name === params.get('view')) ??
    'timeline',
)
const selected = shallowRef<readonly string[]>(['review'])
// Only `lanes` has Select buttons: without a value nothing can be selected.
const chosen = shallowRef<readonly string[] | undefined>(
  fixture === 'lanes' ? [] : undefined,
)
const isTeam = fixture === 'team'

function requestReschedule(
  request: SchedulerRequest,
): SchedulerOutcome | Promise<SchedulerOutcome> {
  if (isTeam && request.eventId === 'lunch') {
    // Never answers, so Lunch stays pending.
    return new Promise<SchedulerOutcome>(() => undefined)
  }
  if (isTeam && request.eventId === 'workshop') {
    return new Promise((resolve) =>
      setTimeout(() => {
        resolve({ status: 'rejected', message: 'Room 4 is booked then.' })
      }, 600),
    )
  }
  events.value = events.value.map((event) =>
    event.id === request.eventId
      ? { ...event, start: request.proposed.start, end: request.proposed.end }
      : event,
  )
  return { status: 'accepted' }
}
</script>

<template>
  <div class="scheduler-recipe-page">
    <button
      type="button"
      data-testid="toggle-view"
      @click="view = view === 'timeline' ? 'agenda' : 'timeline'"
    >
      Show {{ view === 'timeline' ? 'agenda' : 'timeline' }}
    </button>
    <h1 id="scheduler-heading">{{ heading }}</h1>
    <GhostScheduler
      v-if="isTeam"
      v-model:selected-events="selected"
      :heading-level="2"
      class="recipe-schedule"
      aria-labelledby="scheduler-heading"
      selection-mode="multiple"
      time-zone="America/Chicago"
      :events="events"
      :range="range"
      :view="view"
      :now="june8('11:45')"
      :selected-interval="{ start: june8('10:30'), end: june8('11:00') }"
      :request-reschedule="requestReschedule"
    />
    <GhostScheduler
      v-else
      v-model:selected-events="chosen"
      :heading-level="2"
      class="recipe-schedule"
      aria-labelledby="scheduler-heading"
      time-zone="America/Chicago"
      :events="events"
      :range="range"
      :view="view"
      :counts-as-overlap="fixture === 'resources' ? sameTelescope : undefined"
      :request-reschedule="requestReschedule"
    />
    <template v-if="fixture === 'clock'">
      <h2 id="spring-heading">Spring night</h2>
      <GhostScheduler
        aria-labelledby="spring-heading"
        :heading-level="3"
        time-zone="America/Chicago"
        :events="springEvents"
        :range="springRange"
        :view="view"
      />
    </template>
  </div>
</template>

<style scoped>
/* Page chrome only; nothing here reaches a scheduler. */
.scheduler-recipe-page {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
}

h1,
h2 {
  font-size: 1.125rem;
  margin: 0;
}

button {
  justify-self: start;
}
</style>
