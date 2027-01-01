<script setup lang="ts">
import { GhostBadge } from '@ghostvue/themes'
import {
  GhostSchedulerAgenda,
  GhostSchedulerRoot,
  parseZonedDateTime,
  type SchedulerEvent,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler-base.css'
import '@ghostvue/themes/recipes/scheduler-agenda.css'

/*
 * One view and nothing else: the shifts of a volunteer, as a list for a
 * phone. `GhostScheduler` always brings the timeline and the editor along.
 * The root with the agenda leaves them out, and the page is about 48 kB
 * smaller, compressed.
 *
 * Nobody moves a shift here, so there is no `requestReschedule` and no
 * `editable`, and no editor is missing.
 */

interface Shift extends SchedulerEvent {
  readonly place: string
  readonly openSpots: number
}

const zone = 'America/Chicago'
const at = (date: number, time: string): ZonedDateTime =>
  parseZonedDateTime(
    `2027-06-${String(date).padStart(2, '0')}T${time}[${zone}]`,
  )
const range = { start: at(8, '00:00'), end: at(11, '00:00') }

const shifts: readonly Shift[] = [
  {
    id: 'sorting',
    title: 'Sort donations',
    start: at(8, '09:00'),
    end: at(8, '11:30'),
    place: 'Warehouse, door 3',
    openSpots: 2,
  },
  {
    id: 'kitchen',
    title: 'Kitchen',
    start: at(8, '16:00'),
    end: at(8, '19:00'),
    place: 'Oak Street Center',
    openSpots: 0,
  },
  {
    id: 'driving',
    title: 'Deliver boxes',
    start: at(10, '10:00'),
    end: at(10, '13:00'),
    place: 'Van 2, keys at the front desk',
    openSpots: 1,
  },
]

// A part cannot see the type of `events`, so name it once for the slots.
const ShiftAgenda = GhostSchedulerAgenda<Shift>
</script>

<template>
  <div class="only-agenda ghost-themed-scope">
    <h2 id="only-agenda-heading" class="only-agenda__heading">Your shifts</h2>
    <GhostSchedulerRoot
      aria-labelledby="only-agenda-heading"
      :events="shifts"
      :time-zone="zone"
      :range="range"
    >
      <ShiftAgenda>
        <template #event="{ event }">
          <span class="only-agenda__shift">
            <span>{{ event.title }}</span>
            <GhostBadge v-if="event.openSpots > 0" size="sm" tone="accent"
              >{{ event.openSpots }} open</GhostBadge
            >
          </span>
          <span class="only-agenda__place">{{ event.place }}</span>
        </template>
        <template #emptyDay>No shift on this day</template>
      </ShiftAgenda>
    </GhostSchedulerRoot>
  </div>
</template>

<style>
.only-agenda {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
  inline-size: 100%;
  max-inline-size: 26rem;
}

.only-agenda__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}

.only-agenda__shift {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm, 0.5rem);
}

.only-agenda__place {
  color: var(--ghost-text-muted, GrayText);
  display: block;
  font-weight: var(--ghost-type-weight-regular, 400);
}
</style>
