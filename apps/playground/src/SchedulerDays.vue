<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostScheduler,
  parseDate,
  parseZonedDateTime,
  type SchedulerEvent,
  type SchedulerCreateContext,
  type SchedulerExposed,
  type SchedulerInterval,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerResource,
  type SchedulerView,
} from '@ghostvue/vue'

/*
 * Browser fixture for the day and resource columns of GhostScheduler
 * (tests/e2e/scheduler-days.spec.ts, scheduler-resources.spec.ts and
 * scheduler-all-day.spec.ts) with the recipe. The address says what is shown, so each test names its own events:
 *
 * - `from` and `to`: the dates of the range, `to` excluded.
 * - `events`: a JSON list of `[id, start, end, resource]` in America/Chicago.
 *   The title is the ID.
 * - `resources`: the titles of the resources, with commas. Each is its ID too.
 * - `shaded`: a JSON list of `[start, end, resource]`.
 * - `allDay`: a JSON list of `[title, first date, last date]`. With `open`,
 *   each has a button of the page.
 * - `now`, `resizable`, `reassignable`, `create` and `view`: the props with
 *   those names.
 * - `hour`: the pixels of an hour. The timeline then shows the whole day, so
 *   a drag across it never scrolls.
 *
 * Every request is accepted at once and listed. Drawn spans are listed too.
 */
const params = new URLSearchParams(window.location.search)
const zone = 'America/Chicago'
const at = (value: string) => parseZonedDateTime(`${value}[${zone}]`)

const range: SchedulerInterval = {
  start: at(`${params.get('from') ?? '2027-06-07'}T00:00`),
  end: at(`${params.get('to') ?? '2027-06-14'}T00:00`),
}
const now = params.get('now')
const resources = params
  .get('resources')
  ?.split(',')
  .map((title): SchedulerResource => ({ id: title, title }))
const shaded = (
  JSON.parse(params.get('shaded') ?? '[]') as [string, string, string?][]
).map(([start, end, resourceId]) => ({
  label: 'Closed',
  start: at(start),
  end: at(end),
  ...(resourceId && { resourceId }),
}))
const allDay = (
  JSON.parse(params.get('allDay') ?? '[]') as [string, string, string][]
).map(([title, first, last]) => ({
  id: title,
  title,
  start: parseDate(first),
  end: parseDate(last),
}))
interface Booking extends SchedulerEvent {
  readonly room: string | undefined
}
const events = shallowRef<readonly Booking[]>(
  (
    JSON.parse(params.get('events') ?? '[]') as [
      string,
      string,
      string,
      string?,
    ][]
  ).map(([id, start, end, room]) => ({
    id,
    title: id,
    start: at(start),
    end: at(end),
    room,
    editable: true,
  })),
)
const view = shallowRef<SchedulerView>(
  (params.get('view') as SchedulerView | null) ?? 'days',
)

const requests = shallowRef<readonly string[]>([])
const text = ({ start, end }: SchedulerInterval) =>
  [start, end].map((value) => value.toString().replace(/\[.*/, '')).join(' to ')

function requestReschedule(request: SchedulerRequest): SchedulerOutcome {
  const { eventId, original, proposed, resource } = request
  const rooms = resource
    ? `, ${resource.original} becomes ${resource.proposed}`
    : ''
  requests.value = [
    ...requests.value,
    `${eventId}: ${text(original)} becomes ${text(proposed)}${rooms}`,
  ]
  events.value = events.value.map((event) =>
    event.id === eventId
      ? { ...event, ...proposed, room: resource?.proposed ?? event.room }
      : event,
  )
  return { status: 'accepted' }
}

const startCreate = params.has('create')
  ? (interval: SchedulerInterval, { resourceId }: SchedulerCreateContext) => {
      const room = resourceId === undefined ? '' : `, ${resourceId}`
      requests.value = [...requests.value, `drawn: ${text(interval)}${room}`]
    }
  : undefined

const hour = params.get('hour')
const style = hour ? { '--ghost-scheduler-hour-size': `${hour}px` } : undefined
const scheduler = useTemplateRef<SchedulerExposed>('scheduler')
</script>

<template>
  <main>
    <h1 id="scheduler-heading">Week</h1>
    <p>
      <button
        v-for="name in ['timeline', 'days', 'agenda'] as const"
        :key="name"
        type="button"
        @click="view = name"
      >
        {{ name }}
      </button>
      <button
        type="button"
        @click="scheduler?.scrollToTime(range.end.subtract({ hours: 12 }))"
      >
        Last noon
      </button>
    </p>
    <GhostScheduler
      ref="scheduler"
      :class="{ 'whole-day': hour }"
      :style="style"
      aria-labelledby="scheduler-heading"
      :heading-level="2"
      :time-zone="zone"
      :events="events"
      :range="range"
      :view="view"
      :resources="resources"
      :event-resource="resources ? (event) => event.room : undefined"
      :reassignable="params.has('reassignable')"
      :shaded-intervals="shaded"
      :all-day-events="allDay"
      :now="now === null ? undefined : at(now)"
      :resizable="params.has('resizable')"
      :start-create="startCreate"
      :request-reschedule="requestReschedule"
    >
      <template v-if="params.has('open')" #allDayEvent="{ event }">
        <button type="button" @click="requests = [`opened: ${event.title}`]">
          {{ event.title }}
        </button>
      </template>
    </GhostScheduler>
    <h2>Requests</h2>
    <ol data-testid="requests">
      <li v-for="(request, index) in requests" :key="index">{{ request }}</li>
    </ol>
  </main>
</template>

<style>
.whole-day [data-part='timeline'] {
  max-block-size: none;
}
</style>
