<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostScheduler,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  parseZonedDateTime,
  type SchedulerEvent,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerView,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * Two telescopes planned on one timeline. `countsAsOverlap` counts only
 * sessions on the same telescope, so the lanes, the Overlaps text and the
 * announcements report real conflicts and no others. The scheduler then no
 * longer keeps the two telescopes apart, so the CSS below does: `eventAttrs`
 * marks each session with its telescope, and each telescope gets half of the
 * event column. The titles name the telescope, because an attribute or a
 * color is not read by a screen reader.
 */

interface Session extends SchedulerEvent {
  readonly telescope: 'north' | 'south'
}

const zone = 'America/Chicago'
const at = (time: string): ZonedDateTime =>
  parseZonedDateTime(`2027-06-08T${time}-05:00[${zone}]`)

const range = { start: at('08:00'), end: at('14:00') }

const sessions = shallowRef<readonly Session[]>([
  {
    id: 'n1',
    title: 'North deep field',
    telescope: 'north',
    start: at('09:00'),
    end: at('11:00'),
    editable: true,
  },
  {
    id: 's1',
    title: 'South comet watch',
    telescope: 'south',
    start: at('09:30'),
    end: at('10:30'),
    editable: true,
  },
  {
    id: 'n2',
    title: 'North calibration',
    telescope: 'north',
    start: at('10:30'),
    end: at('11:30'),
    editable: true,
  },
  {
    id: 's2',
    title: 'South survey',
    telescope: 'south',
    start: at('11:00'),
    end: at('12:00'),
    editable: true,
  },
])

// Defined once: a new function on every render lays the events out again.
const sameTelescope = (a: Session, b: Session) => a.telescope === b.telescope
const sessionAttrs = (session: Session) => ({
  'data-telescope': session.telescope,
})

const view = shallowRef<SchedulerView>('timeline')

// The editor and its date picker teleport here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

async function requestReschedule(
  request: SchedulerRequest,
): Promise<SchedulerOutcome> {
  // Stand-in for a network save.
  await new Promise((resolve) => setTimeout(resolve, 400))
  // Apply the move before answering, so the scheduler reads the new times.
  sessions.value = sessions.value.map((session) =>
    session.id === request.eventId
      ? { ...session, start: request.proposed.start, end: request.proposed.end }
      : session,
  )
  return { status: 'accepted' }
}
</script>

<template>
  <div class="two-resources ghost-themed-scope">
    <div class="two-resources__toolbar">
      <GhostSegmentedControl v-model="view" aria-label="View" size="sm">
        <GhostSegmentedControlItem value="timeline"
          >Timeline</GhostSegmentedControlItem
        >
        <GhostSegmentedControlItem value="agenda"
          >Agenda</GhostSegmentedControlItem
        >
      </GhostSegmentedControl>
    </div>
    <h2 id="two-resources-heading" class="two-resources__heading">
      Telescope sessions
    </h2>
    <ul class="two-resources__legend" aria-label="Telescopes">
      <li data-telescope="north">North telescope</li>
      <li data-telescope="south">South telescope</li>
    </ul>
    <GhostScheduler
      aria-labelledby="two-resources-heading"
      :events="sessions"
      :time-zone="zone"
      :range="range"
      :view="view"
      :counts-as-overlap="sameTelescope"
      :event-attrs="sessionAttrs"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    />
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.two-resources {
  /* The hour-label column, which the scheduler recipe also reads. */
  --ghost-scheduler-gutter: 5rem;

  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

/*
 * Taller hours, so a two-hour session in a quarter of the column shows its
 * overlap text whole, and no height limit, so the day does not scroll.
 */
.two-resources [data-ghost-scheduler] {
  --ghost-scheduler-hour-size: 4.5rem;
}

.two-resources [data-part='timeline'] {
  max-block-size: none;
}

.two-resources__toolbar {
  display: flex;
}

.two-resources__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}

/* A color and a border style per telescope, so color is not the only cue. */
.two-resources [data-telescope='north'] {
  --two-resources-border: solid;
  --two-resources-color: var(--ghost-chart-series-3, #2370ea);
  --two-resources-half: 0;
}

.two-resources [data-telescope='south'] {
  --two-resources-border: double;
  --two-resources-color: var(--ghost-chart-series-1, #b06100);
  --two-resources-half: 1;
}

/*
 * Each telescope gets half of the event column, and its lanes share that
 * half. The last 0.25rem keeps the blocks off the timeline's edge.
 */
.two-resources [data-part='row'][data-telescope] {
  --two-resources-size: calc(
    (100% - var(--ghost-scheduler-gutter) - 0.25rem) / 2
  );

  inline-size: calc(var(--two-resources-size) / var(--ghost-scheduler-lanes));
  inset-inline-start: calc(
    var(--ghost-scheduler-gutter) + var(--two-resources-size) *
      (
        var(--two-resources-half) + var(--ghost-scheduler-lane) /
          var(--ghost-scheduler-lanes)
      )
  );
}

.two-resources [data-telescope] > [data-part='event'],
.two-resources__legend > li {
  background-color: color-mix(
    in oklab,
    var(--two-resources-color) 14%,
    var(--ghost-surface-bg, Canvas)
  );
  border-color: var(--two-resources-color);
  border-inline-start-style: var(--two-resources-border);
  border-inline-start-width: 0.375rem;
}

.two-resources [data-part='item'][data-telescope] {
  border-inline-start-color: var(--two-resources-color);
  border-inline-start-style: var(--two-resources-border);
  border-inline-start-width: 0.375rem;
}

.two-resources__legend {
  color: var(--ghost-text-default, CanvasText);
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-sm, 0.875rem);
  gap: var(--ghost-space-gap-sm, 0.5rem);
  list-style: none;
  margin: 0;
  padding: 0;
}

.two-resources__legend > li {
  border-block: 1px solid var(--two-resources-color);
  border-inline-end: 1px solid var(--two-resources-color);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  padding: 0.125rem 0.5rem;
}
</style>
