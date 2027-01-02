<script setup lang="ts">
import { onMounted, ref, shallowRef, useTemplateRef, type Ref } from 'vue'

import {
  GhostScheduler,
  parseDate,
  parseZonedDateTime,
  useGhostSchedulerRows,
  type SchedulerCreateContext,
  type SchedulerEvent,
  type SchedulerExposed,
  type SchedulerInterval,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerResource,
  type SchedulerSnapMinutes,
  type SchedulerView,
} from '@ghostvue/vue'

/*
 * Browser fixture for GhostScheduler with a row for each resource
 * (tests/e2e/scheduler-rows.spec.ts) and the recipe. The address says what is shown:
 *
 * - `from` and `to`: the dates of the range, `to` excluded. `zone`: the time zone.
 * - `resources`: a JSON list of `[id, parentId, acceptsEvents]`. The title is the ID.
 * - `events`: a JSON list of `[id, start, end, resource]`. The title is the ID.
 * - `large`: this many resources in groups of ten, with ten events each.
 * - `shaded`: a JSON list of `[start, end, resource]`.
 * - `allDay`: a JSON list of `[title, first date, last date]`.
 * - `zoom`, `open` (a JSON list), `now`, `create`, `select`, `view`: what their names say.
 * - `snap`: the minutes of a step. `dir`: the direction of the page.
 * - `refuse`: the resource or the start date where `checkReschedule` allows nothing.
 * - `keep`: events keep their resource.
 * - `time`: what the page scrolls to when it mounts.
 * - `styles`: `all`, `base` or `none`; see `scheduler-rows-main.ts`.
 */
declare global {
  interface Window {
    schedulerRows: {
      events: Ref<readonly Booking[]>
      resources: Ref<readonly SchedulerResource[]>
      expanded: Ref<readonly string[]>
      setDates: (from: string, to: string) => void
      /** Another zoom and another time at once, as a button of an app does. */
      show: (zoom: number, time: string) => void
    }
  }
}

const params = new URLSearchParams(window.location.search)
const snapMinutes = Number(params.get('snap') ?? 15) as SchedulerSnapMinutes
const zone = params.get('zone') ?? 'America/Chicago'
const at = (value: string) => parseZonedDateTime(`${value}[${zone}]`)
const list = (name: string): unknown => JSON.parse(params.get(name) ?? '[]')

const between = (from: string, to: string): SchedulerInterval => ({
  start: at(`${from}T00:00`),
  end: at(`${to}T00:00`),
})
const range = shallowRef(
  between(params.get('from') ?? '2027-06-07', params.get('to') ?? '2027-06-14'),
)
const now = params.has('now') ? at(params.get('now') ?? '') : undefined
const large = Number(params.get('large') ?? 0)

interface Booking extends SchedulerEvent {
  readonly room: string
}

const resources = shallowRef<readonly SchedulerResource[]>(
  large > 0
    ? Array.from({ length: large }, (_, index) => ({
        id: `r${String(index)}`,
        title:
          index % 10 === 0
            ? `Group ${String(index / 10)}`
            : `Person ${String(index)}`,
        ...(index % 10 > 0 && {
          parentId: `r${String(index - (index % 10))}`,
        }),
      }))
    : (list('resources') as [string, (string | null)?, boolean?][]).map(
        ([id, parentId = null, acceptsEvents = true]) => ({
          id,
          title: id,
          parentId,
          acceptsEvents,
        }),
      ),
)

/* The same ones each time, spread over the days and hours of the range. */
function manyEvents(): Booking[] {
  const { start: first, end } = range.value
  const days = Math.round(
    (end.toDate().getTime() - first.toDate().getTime()) / 86_400_000,
  )
  return Array.from({ length: large * 10 }, (_, index) => {
    const start = first.add({
      days: (index * 3) % days,
      hours: 7 + ((index * 5) % 11),
      minutes: (index % 4) * 15,
    })
    return {
      id: `e${String(index)}`,
      title: `Visit ${String(index)}`,
      start,
      end: start.add({ minutes: 45 + (index % 5) * 30 }),
      room: `r${String(Math.floor(index / 10))}`,
      editable: true,
    }
  })
}
const events = shallowRef<readonly Booking[]>(
  large > 0
    ? manyEvents()
    : (list('events') as [string, string, string, string][]).map(
        ([id, start, end, room]) => ({
          id,
          title: id,
          start: at(start),
          end: at(end),
          room,
          editable: true,
        }),
      ),
)
const shaded = (list('shaded') as [string, string, string?][]).map(
  ([start, end, resourceId]) => ({
    label: 'Closed',
    start: at(start),
    end: at(end),
    ...(resourceId && { resourceId }),
  }),
)
const allDay = (list('allDay') as [string, string, string][]).map(
  ([title, first, last]) => ({
    id: title,
    title,
    start: parseDate(first),
    end: parseDate(last),
  }),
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
const refused = params.get('refuse')
const checkReschedule = ({ proposed, resource }: SchedulerRequest) =>
  refused !== null &&
  (resource?.proposed === refused ||
    proposed.start.toString().startsWith(refused))
    ? `${refused} is closed.`
    : undefined
const startCreate = params.has('create')
  ? (interval: SchedulerInterval, { resourceId }: SchedulerCreateContext) => {
      requests.value = [
        ...requests.value,
        `new: ${text(interval)}, ${resourceId ?? ''}`,
      ]
    }
  : undefined

const zoom = ref(Number(params.get('zoom') ?? 960))
const visible = shallowRef('')
const open = params.get('open')
const expanded = shallowRef<readonly string[]>(
  JSON.parse(open ?? '[]') as string[],
)
const rows = useGhostSchedulerRows({
  zoom,
  ...(open !== null && { expanded }),
  onVisibleChange: ({ interval, resourceIds }) => {
    visible.value = `${text(interval)}, ${String(resourceIds.length)} rows`
  },
})
const view = shallowRef<SchedulerView>(
  (params.get('view') as SchedulerView | null) ?? 'rows',
)
const scheduler = useTemplateRef<SchedulerExposed>('scheduler')

/* For a test that changes the data. */
window.schedulerRows = {
  events,
  resources,
  expanded,
  setDates: (from, to) => {
    range.value = between(from, to)
  },
  show: (size, time) => {
    zoom.value = size
    scheduler.value?.scrollToTime(at(time))
  },
}
document.documentElement.dir = params.get('dir') ?? 'ltr'
const opensAt = params.get('time')
onMounted(() => {
  if (opensAt) scheduler.value?.scrollToTime(at(opensAt))
})

/* Not in the template, which would make new ones each time the page renders, and
 * then all events are arranged again. */
const roomOf = (event: Booking) => event.room
const attrsOf = ({ room }: Booking) => ({ 'data-room': room })
</script>

<template>
  <main>
    <h1 id="scheduler-heading">Plan</h1>
    <p>
      <button
        v-for="name in ['rows', 'timeline', 'days', 'agenda'] as const"
        :key="name"
        type="button"
        @click="view = name"
      >
        {{ name }}
      </button>
      <button
        v-for="size in [24, 80, 200, 960]"
        :key="size"
        type="button"
        @click="zoom = size"
      >
        {{ size }} pixels
      </button>
      <button
        type="button"
        @click="scheduler?.scrollToTime(range.end.subtract({ hours: 12 }))"
      >
        Last noon
      </button>
      <button
        type="button"
        @click="scheduler?.focusEvent(events.at(-1)?.id ?? '')"
      >
        Last event
      </button>
    </p>
    <GhostScheduler
      ref="scheduler"
      aria-labelledby="scheduler-heading"
      :heading-level="2"
      :features="[rows]"
      :time-zone="zone"
      :events="events"
      :range="range"
      :view="view"
      :resources="resources"
      :event-resource="roomOf"
      :event-attrs="attrsOf"
      :shaded-intervals="shaded"
      :all-day-events="allDay"
      :now="now"
      :start-create="startCreate"
      :default-selected-events="params.has('select') ? [] : undefined"
      :request-reschedule="requestReschedule"
      :check-reschedule="checkReschedule"
      :snap-minutes="snapMinutes"
      :reassignable="!params.has('keep')"
      resizable
    />
    <p><button type="button">After</button></p>
    <p data-testid="visible">{{ visible }}</p>
    <ol data-testid="requests">
      <li v-for="(request, index) in requests" :key="index">{{ request }}</li>
    </ol>
  </main>
</template>
