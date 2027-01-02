<script setup lang="ts">
import { onMounted, shallowRef, useTemplateRef } from 'vue'

import { GhostButton } from '@ghostvue/themes'
import {
  GhostSchedulerEditor,
  GhostSchedulerRoot,
  GhostSchedulerRows,
  parseZonedDateTime,
  useGhostSchedulerRows,
  type SchedulerEvent,
  type SchedulerExposed,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerResource,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler-base.css'
import '@ghostvue/themes/recipes/scheduler-rows.css'

/*
 * Three weeks of a clinic with a row for each person and room, in groups. The
 * rows are a feature of their own, so an app that does not use them does not
 * load them: `useGhostSchedulerRows()` goes in `features`, and their styles are
 * the second recipe. This page has no other view, so it is made from parts. With
 * all of them it is `<GhostScheduler view="rows" :features="[rows]" />`.
 *
 * The functions for the scheduler are here and not in the template, which would
 * make new ones on every render and lay out all events again.
 */

interface Visit extends SchedulerEvent {
  readonly who: string
}

const zone = 'America/Chicago'
const start = parseZonedDateTime(`2027-06-07T00:00[${zone}]`)
const range = { start, end: start.add({ weeks: 3 }) }

/* A heading takes no events: it is no choice in the editor. */
const group = (id: string, title: string): SchedulerResource => ({
  id,
  title,
  acceptsEvents: false,
})
const staff: readonly SchedulerResource[] = [
  group('nurses', 'Nurses'),
  { id: 'ada', title: 'Ada Novak', parentId: 'nurses' },
  { id: 'mei', title: 'Mei Tanaka', parentId: 'nurses' },
  { id: 'tom', title: 'Tom Reyes', parentId: 'nurses' },
  group('doctors', 'Doctors'),
  { id: 'okafor', title: 'Dr. Okafor', parentId: 'doctors' },
  { id: 'lind', title: 'Dr. Lind', parentId: 'doctors' },
  group('rooms', 'Rooms'),
  { id: 'lab', title: 'Lab', parentId: 'rooms' },
  { id: 'ultrasound', title: 'Ultrasound', parentId: 'rooms' },
]

/* Who, what, the weekdays from Monday as 0, the start, and the length in hours. */
const weekly: readonly [string, string, number[], number, number][] = [
  ['ada', 'Morning clinic', [0, 1, 2, 3, 4], 8, 4],
  ['ada', 'Phone hours', [0, 2, 4], 11, 2],
  ['mei', 'Home visits', [0, 1, 3], 9.5, 3],
  ['mei', 'Vaccinations', [2, 4], 13, 3],
  ['okafor', 'Consultations', [0, 1, 2, 3], 9, 3.5],
  ['okafor', 'Rounds', [0, 2], 12, 1.5],
  ['okafor', 'Case review', [0], 12.5, 1],
  ['lind', 'On call', [1, 4], 20, 12],
  ['lind', 'Consultations', [0, 2, 3], 13, 3],
  ['lab', 'Blood samples', [0, 1, 2, 3, 4], 7.5, 2],
  ['ultrasound', 'Scans', [1, 3], 10, 5],
]
const visits = shallowRef<readonly Visit[]>(
  [0, 1, 2].flatMap((week) =>
    weekly.flatMap(([who, title, days, hour, hours]) =>
      days.map((day): Visit => {
        const from = start
          .add({ weeks: week, days: day })
          .add({ minutes: hour * 60 })
        return {
          id: `${who}-${title}-${String(week)}-${String(day)}`,
          who,
          title,
          start: from,
          end: from.add({ minutes: hours * 60 }),
          editable: true,
        }
      }),
    ),
  ),
)
const whoOf = (visit: Visit) => visit.who

/* Saves the person with both times. An app would ask its server first. */
function requestReschedule({
  eventId,
  proposed,
  resource,
}: SchedulerRequest): SchedulerOutcome {
  visits.value = visits.value.map((visit) =>
    visit.id === eventId
      ? { ...visit, ...proposed, who: resource?.proposed ?? visit.who }
      : visit,
  )
  return { status: 'accepted' }
}

const groupOf = (id: string) =>
  staff.find((person) => person.id === id)?.parentId ?? 'other people'

/* Shown while a visit is dragged, and on Save, before anything is requested. */
function checkReschedule(
  { resource }: SchedulerRequest,
  { title, who }: Visit,
): string | undefined {
  const group = groupOf(who)
  return groupOf(resource?.proposed ?? who) === group
    ? undefined
    : `"${title}" stays with the ${group}.`
}

const rows = useGhostSchedulerRows()
const scheduler = useTemplateRef<SchedulerExposed>('scheduler')

/* From the hours of a day to all three weeks. */
function showHours(): void {
  rows.timeline.zoomTo(960)
  scheduler.value?.scrollToTime(start.add({ hours: 7 }))
}
const showWeek = () => {
  rows.timeline.fit(start, start.add({ weeks: 1 }))
}
const showAll = () => {
  rows.timeline.fit(range.start, range.end)
}
// The range starts at midnight, and the clinic opens later.
onMounted(showHours)

// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')
</script>

<template>
  <div class="people ghost-themed-scope">
    <h2 id="people-heading" class="people__heading">Clinic staff</h2>
    <div role="group" aria-label="Time shown" class="people__tools">
      <GhostButton size="sm" tone="neutral" variant="outline" @click="showHours"
        >Hours</GhostButton
      >
      <GhostButton size="sm" tone="neutral" variant="outline" @click="showWeek"
        >Week</GhostButton
      >
      <GhostButton size="sm" tone="neutral" variant="outline" @click="showAll"
        >Three weeks</GhostButton
      >
    </div>
    <GhostSchedulerRoot
      ref="scheduler"
      :features="[rows]"
      aria-labelledby="people-heading"
      :events="visits"
      :time-zone="zone"
      :range="range"
      :resources="staff"
      :event-resource="whoOf"
      reassignable
      resizable
      :check-reschedule="checkReschedule"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    >
      <GhostSchedulerRows />
      <GhostSchedulerEditor />
    </GhostSchedulerRoot>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.people {
  /* The width of the headings, which the recipe of the rows reads. */
  --ghost-scheduler-resource-size: 10rem;

  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.people__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}

.people__tools {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm, 0.5rem);
}
</style>
