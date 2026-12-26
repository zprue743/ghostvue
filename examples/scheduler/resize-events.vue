<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'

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
  type SchedulerView,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * Overnight jobs on two server racks in America/Chicago, on the night the
 * clocks go forward at 2:00 AM. With `resizable`, a job's end can be dragged
 * on the timeline, and the editor has a Duration field, the keyboard path.
 * Lengths are elapsed time, so a job made one hour longer across the change
 * ends at a clock reading two hours later. The page saves both
 * `proposed.start` and `proposed.end`, and it rejects a change that puts two
 * jobs on the same rack at once. Jobs on different racks may share time; the
 * overlap predicate leaves them out of each other's overlap text, and page
 * CSS keyed by `eventAttrs` gives each rack half of the column. The table
 * below shows the saved instants in UTC.
 */

type Rack = 'rack-a' | 'rack-b'

interface Job extends SchedulerEvent {
  readonly rack: Rack
}

const zone = 'America/Chicago'
const at = (value: string): ZonedDateTime =>
  parseZonedDateTime(`2027-03-14T${value}[${zone}]`)

const range = {
  start: at('00:00-06:00'),
  end: at('09:00-05:00'),
}

const rackNames: Readonly<Record<Rack, string>> = {
  'rack-a': 'Rack A',
  'rack-b': 'Rack B',
}

const jobs = shallowRef<readonly Job[]>([
  {
    id: 'deploy',
    title: 'Night deploy',
    rack: 'rack-a',
    start: at('00:00-06:00'),
    end: at('01:30-06:00'),
    editable: true,
  },
  {
    id: 'backup',
    title: 'Backup',
    rack: 'rack-b',
    start: at('00:30-06:00'),
    end: at('01:30-06:00'),
    editable: true,
  },
  {
    id: 'reindex',
    title: 'Search reindex',
    rack: 'rack-a',
    start: at('04:00-05:00'),
    end: at('05:00-05:00'),
    editable: true,
  },
  {
    id: 'patching',
    title: 'Patching',
    rack: 'rack-b',
    start: at('06:00-05:00'),
    end: at('07:30-05:00'),
  },
])

const view = shallowRef<SchedulerView>('timeline')

// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

const ms = (value: ZonedDateTime) => value.toDate().getTime()

/* Jobs on different racks never count as overlapping. */
const sameRack = (a: Job, b: Job) => a.rack === b.rack

/* Page CSS gives each rack half of the event column. */
const rackAttrs = (job: Job) => ({ 'data-rack': job.rack })

const clock = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: zone,
})

function requestReschedule(request: SchedulerRequest): SchedulerOutcome {
  const job = jobs.value.find((candidate) => candidate.id === request.eventId)
  if (!job) return { status: 'rejected', message: 'That job is gone.' }
  const conflict = jobs.value.find(
    (other) =>
      other.id !== job.id &&
      other.rack === job.rack &&
      ms(other.start) < ms(request.proposed.end) &&
      ms(request.proposed.start) < ms(other.end),
  )
  if (conflict) {
    return {
      status: 'rejected',
      message: `${rackNames[job.rack]} runs ${conflict.title} from ${clock.format(
        conflict.start.toDate(),
      )}. ${job.title} was not changed.`,
    }
  }
  // Save the start and the end: with `resizable` the length can change too.
  jobs.value = jobs.value.map((candidate) =>
    candidate.id === request.eventId
      ? {
          ...candidate,
          start: request.proposed.start,
          end: request.proposed.end,
        }
      : candidate,
  )
  return { status: 'accepted' }
}

const savedRows = computed(() =>
  jobs.value.map((job) => ({
    id: job.id,
    title: job.title,
    rack: rackNames[job.rack],
    start: job.start.toDate().toISOString(),
    end: job.end.toDate().toISOString(),
  })),
)
</script>

<template>
  <div class="resize-events ghost-themed-scope">
    <GhostSegmentedControl v-model="view" aria-label="View" size="sm">
      <GhostSegmentedControlItem value="timeline"
        >Timeline</GhostSegmentedControlItem
      >
      <GhostSegmentedControlItem value="agenda"
        >Agenda</GhostSegmentedControlItem
      >
    </GhostSegmentedControl>
    <h2 id="resize-events-heading" class="resize-events__heading">
      Overnight jobs
    </h2>
    <GhostScheduler
      aria-labelledby="resize-events-heading"
      :events="jobs"
      :time-zone="zone"
      :range="range"
      :view="view"
      resizable
      :counts-as-overlap="sameRack"
      :event-attrs="rackAttrs"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    >
      <template #event="{ event }"
        >{{ event.title }}, {{ rackNames[event.rack] }}</template
      >
    </GhostScheduler>
    <div ref="portalHost" class="ghost-themed-scope" />
    <!-- Four columns are wider than a small phone, so the table scrolls. -->
    <div
      class="resize-events__scroll"
      role="region"
      aria-label="Saved jobs"
      tabindex="0"
    >
      <table class="resize-events__saved">
        <caption>
          Saved jobs (UTC)
        </caption>
        <thead>
          <tr>
            <th scope="col">Job</th>
            <th scope="col">Rack</th>
            <th scope="col">Start</th>
            <th scope="col">End</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in savedRows" :key="row.id" :data-job="row.id">
            <th scope="row">{{ row.title }}</th>
            <td>{{ row.rack }}</td>
            <td data-saved="start">{{ row.start }}</td>
            <td data-saved="end">{{ row.end }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style>
.resize-events {
  /* The hour-label column, which the scheduler recipe also reads. */
  --ghost-scheduler-gutter: 5rem;

  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

/* The whole night is shown, so the timeline does not scroll. */
.resize-events [data-part='timeline'] {
  max-block-size: none;
}

/* Each rack gets half of the event column; its lanes share that half. */
.resize-events [data-part='row'][data-rack] {
  --resize-events-size: calc(
    (100% - var(--ghost-scheduler-gutter) - 0.25rem) / 2
  );

  inline-size: calc(var(--resize-events-size) / var(--ghost-scheduler-lanes));
  inset-inline-start: calc(
    var(--ghost-scheduler-gutter) + var(--resize-events-size) *
      (
        var(--resize-events-half) + var(--ghost-scheduler-lane) /
          var(--ghost-scheduler-lanes)
      )
  );
}

.resize-events [data-rack='rack-a'] {
  --resize-events-half: 0;
}

.resize-events [data-rack='rack-b'] {
  --resize-events-half: 1;
}

.resize-events__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}

.resize-events__scroll {
  overflow-x: auto;
}

.resize-events__scroll:focus-visible {
  outline: 2px solid var(--ghost-focus-ring-color, Highlight);
  outline-offset: 2px;
}

.resize-events__saved {
  border-collapse: collapse;
  inline-size: 100%;
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-sm-font, 0.875rem);
}

.resize-events__saved caption {
  font-weight: 600;
  text-align: start;
}

.resize-events__saved :is(th, td) {
  border-block-end: 1px solid var(--ghost-border-muted, GrayText);
  padding: 0.25rem 0.5rem;
  text-align: start;
}
</style>
