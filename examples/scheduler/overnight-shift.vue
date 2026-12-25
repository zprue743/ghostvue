<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostScheduler,
  parseZonedDateTime,
  type SchedulerEvent,
  type SchedulerOutcome,
  type SchedulerRequest,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * An overnight timeline, 6:00 PM to 6:00 AM. Changing only Start time keeps
 * the draft's date, so moving the 1:15 AM Batch run to 10:15 PM proposes
 * 10:15 PM on the next evening, after the timeline ends. The editor notes
 * that the start is outside the times shown and leaves the decision to the
 * planner. This page accepts every move and never extends `range`, so a move
 * outside it leaves the view.
 */

const zone = 'America/Chicago'
const at = (local: string): ZonedDateTime =>
  parseZonedDateTime(`${local}-05:00[${zone}]`)

const range = {
  start: at('2027-06-08T18:00'),
  end: at('2027-06-09T06:00'),
}

const jobs = shallowRef<readonly SchedulerEvent[]>([
  {
    id: 'batch',
    title: 'Batch run',
    start: at('2027-06-09T01:15'),
    end: at('2027-06-09T02:15'),
    editable: true,
  },
  {
    id: 'handover',
    title: 'Handover',
    start: at('2027-06-09T05:30'),
    end: at('2027-06-09T06:00'),
  },
])

// The editor and its date picker teleport here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

async function requestReschedule(
  request: SchedulerRequest,
): Promise<SchedulerOutcome> {
  // Stand-in for a network save.
  await new Promise((resolve) => setTimeout(resolve, 400))
  // Apply the move before answering, so the scheduler reads the new times.
  jobs.value = jobs.value.map((job) =>
    job.id === request.eventId
      ? { ...job, start: request.proposed.start, end: request.proposed.end }
      : job,
  )
  return { status: 'accepted' }
}
</script>

<template>
  <div class="overnight-shift ghost-themed-scope">
    <h2 id="overnight-shift-heading" class="overnight-shift__heading">
      Overnight shift
    </h2>
    <GhostScheduler
      aria-labelledby="overnight-shift-heading"
      :events="jobs"
      :time-zone="zone"
      :range="range"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    />
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.overnight-shift {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.overnight-shift__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}
</style>
