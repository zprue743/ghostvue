<script setup lang="ts">
import { parseZonedDateTime, type ZonedDateTime } from '@internationalized/date'
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'
import {
  GhostScheduler,
  type SchedulerEvent,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerView,
} from '@ghostvue/vue'

/*
 * One day of meetings, rescheduled from the timeline or the agenda. The
 * scheduler only proposes a new start; this page decides. As a team calendar
 * it accepts a move that overlaps another meeting. As a room booking it
 * rejects it with a reason, and the editor stays open with the draft so the
 * planner can pick another time. @ghostvue/themes has no scheduler recipe:
 * the scheduler is headless, its editor picks up the dialog, field, picker,
 * alert and button recipes through a theme scope, and the timeline and
 * agenda are styled below.
 */

interface Meeting extends SchedulerEvent {
  readonly room: string
}

const zone = 'America/Chicago'
const at = (time: string): ZonedDateTime =>
  parseZonedDateTime(`2027-06-08T${time}-05:00[${zone}]`)

const range = {
  start: at('07:00'),
  end: at('18:00'),
}

const meetings = shallowRef<readonly Meeting[]>([
  {
    id: 'workshop',
    title: 'Workshop',
    room: 'Room 4',
    start: at('09:00'),
    end: at('10:00'),
    editable: true,
  },
  {
    id: 'standup',
    title: 'Standup',
    room: 'Room 2',
    start: at('09:30'),
    end: at('09:45'),
    editable: true,
  },
  {
    id: 'review',
    title: 'Design review',
    room: 'Room 4',
    start: at('11:00'),
    end: at('11:30'),
    editable: true,
  },
  {
    id: 'lunch',
    title: 'Lunch',
    room: 'Cafe',
    start: at('12:00'),
    end: at('13:00'),
  },
  {
    id: 'call',
    title: 'Planning call',
    room: 'Room 4',
    // Stored in UTC by the server; shown at 2:00 PM Chicago time.
    start: parseZonedDateTime('2027-06-08T19:00+00:00[UTC]'),
    end: parseZonedDateTime('2027-06-08T19:45+00:00[UTC]'),
    editable: true,
  },
])

type Policy = 'team' | 'rooms'
const policy = shallowRef<Policy>('team')
const view = shallowRef<SchedulerView>('timeline')

// The editor and its date picker teleport here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

const ms = (value: ZonedDateTime) => value.toDate().getTime()

/* The room booking's rule: one meeting per room at a time. */
function roomConflict(request: SchedulerRequest): Meeting | undefined {
  const moving = meetings.value.find(
    (meeting) => meeting.id === request.eventId,
  )
  if (!moving) return undefined
  return meetings.value.find(
    (meeting) =>
      meeting.id !== moving.id &&
      meeting.room === moving.room &&
      ms(meeting.start) < ms(request.proposed.end) &&
      ms(request.proposed.start) < ms(meeting.end),
  )
}

const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: zone,
})

async function requestReschedule(
  request: SchedulerRequest,
): Promise<SchedulerOutcome> {
  // Stand-in for a network save.
  await new Promise((resolve) => setTimeout(resolve, 400))
  const conflict = policy.value === 'rooms' ? roomConflict(request) : undefined
  if (conflict) {
    return {
      status: 'rejected',
      message: `${conflict.room} is booked from ${timeFormat.format(
        conflict.start.toDate(),
      )} to ${timeFormat.format(conflict.end.toDate())} for ${conflict.title}.`,
    }
  }
  // Apply the move before answering, so the scheduler reads the new times.
  meetings.value = meetings.value.map((meeting) =>
    meeting.id === request.eventId
      ? { ...meeting, start: request.proposed.start, end: request.proposed.end }
      : meeting,
  )
  return { status: 'accepted' }
}
</script>

<template>
  <div class="team-calendar ghost-themed-scope">
    <div class="team-calendar__toolbar">
      <GhostSegmentedControl
        v-model="policy"
        aria-label="Booking rule"
        size="sm"
      >
        <GhostSegmentedControlItem value="team"
          >Team calendar</GhostSegmentedControlItem
        >
        <GhostSegmentedControlItem value="rooms"
          >Room booking</GhostSegmentedControlItem
        >
      </GhostSegmentedControl>
      <GhostSegmentedControl v-model="view" aria-label="View" size="sm">
        <GhostSegmentedControlItem value="timeline"
          >Timeline</GhostSegmentedControlItem
        >
        <GhostSegmentedControlItem value="agenda"
          >Agenda</GhostSegmentedControlItem
        >
      </GhostSegmentedControl>
    </div>
    <h2 id="team-calendar-heading" class="team-calendar__heading">
      Tuesday meetings
    </h2>
    <GhostScheduler
      class="scheduler-demo"
      aria-labelledby="team-calendar-heading"
      :events="meetings"
      :time-zone="zone"
      :range="range"
      :view="view"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    >
      <template #event="{ event }">
        <span class="scheduler-demo__title">{{ event.title }}</span>{{ ' ' }}
        <span class="scheduler-demo__meta">{{ event.room }}</span>
      </template>
    </GhostScheduler>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.team-calendar {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.team-calendar__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm, 0.5rem);
}

.team-calendar__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}

/*
 * Shared scheduler-demo styles: the same block in every scheduler example.
 * Unscoped, because the scheduler renders its own rows, cells and buttons.
 */
.scheduler-demo {
  --scheduler-demo-gutter: 6.5rem;
  color: var(--ghost-text-default, CanvasText);
  display: grid;
  gap: var(--ghost-space-gap-xs, 0.25rem);
  min-inline-size: 0;
}

.scheduler-demo > [data-part='time-zone'] {
  color: var(--ghost-text-muted, GrayText);
  font-size: var(--ghost-control-size-sm-font, 0.875rem);
}

.scheduler-demo [data-part='timeline'] {
  --ghost-scheduler-hour-size: 48px;
  background: var(--ghost-surface-default-bg, Canvas);
  border: 1px solid var(--ghost-border-muted, GrayText);
  border-radius: var(--ghost-radius-md, 0.5rem);
  max-block-size: 24rem;
  overflow-y: auto;
  position: relative;
}

.scheduler-demo [data-part='timeline']:focus-visible,
.scheduler-demo [data-part='agenda']:focus-visible {
  outline: 2px solid var(--ghost-border-focus, Highlight);
  outline-offset: 2px;
}

.scheduler-demo [data-part='axis'] {
  block-size: calc(
    var(--ghost-scheduler-range-minutes) * var(--ghost-scheduler-hour-size) / 60
  );
  position: relative;
}

.scheduler-demo [data-part='hour'],
.scheduler-demo [data-part='clock-change'],
.scheduler-demo [data-part='now'],
.scheduler-demo [data-part='day-start'],
.scheduler-demo [data-part='selected-interval'] {
  inset-inline: 0;
  position: absolute;
  top: calc(
    var(--ghost-scheduler-offset) * var(--ghost-scheduler-hour-size) / 60
  );
}

.scheduler-demo [data-part='hour'] {
  border-top: 1px solid var(--ghost-border-muted, GrayText);
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.75rem;
  inline-size: var(--scheduler-demo-gutter);
  inset-inline-end: auto;
  padding-inline: 0.375rem;
}

.scheduler-demo [data-part='hour']::after {
  border-top: 1px solid var(--ghost-border-muted, GrayText);
  content: '';
  inline-size: calc(100cqi - var(--scheduler-demo-gutter));
  inset-block-start: -1px;
  inset-inline-start: var(--scheduler-demo-gutter);
  opacity: 0.5;
  position: absolute;
}

.scheduler-demo [data-part='timeline'] {
  container-type: inline-size;
}

.scheduler-demo [data-part='clock-change'] {
  color: var(--ghost-status-warning-fg, CanvasText);
  font-size: 0.75rem;
  padding-inline-start: var(--scheduler-demo-gutter);
}

/*
 * The dashed line is drawn above event blocks, so a change inside an event
 * (a backup across the repeated 1:00 AM) stays visible; the span itself
 * stays unstacked, so its text never covers an event's title or controls.
 */
.scheduler-demo [data-part='clock-change']::before {
  border-top: 2px dashed var(--ghost-status-warning-border, CanvasText);
  content: '';
  inset-block-start: 0;
  inset-inline: 0;
  pointer-events: none;
  position: absolute;
  z-index: 1;
}

.scheduler-demo [data-part='day-start'] {
  border-top: 2px solid var(--ghost-border-default, CanvasText);
  font-size: 0.75rem;
  font-weight: 600;
  padding-inline-start: var(--scheduler-demo-gutter);
}

.scheduler-demo [data-part='selected-interval'] {
  background: var(--ghost-surface-accent-subtle-bg, Highlight);
  block-size: calc(
    var(--ghost-scheduler-length) * var(--ghost-scheduler-hour-size) / 60
  );
  inset-inline-start: var(--scheduler-demo-gutter);
  opacity: 0.4;
}

.scheduler-demo [data-part='now'] {
  border-top: 2px solid var(--ghost-status-danger-border, Mark);
  inset-inline-start: var(--scheduler-demo-gutter);
}

.scheduler-demo [data-part='row'][data-event-id] {
  block-size: calc(
    var(--ghost-scheduler-length) * var(--ghost-scheduler-hour-size) / 60
  );
  box-sizing: border-box;
  container-type: size;
  inline-size: calc(
    (100% - var(--scheduler-demo-gutter) - 0.5rem) /
      var(--ghost-scheduler-lanes)
  );
  inset-inline-start: calc(
    var(--scheduler-demo-gutter) +
      (100% - var(--scheduler-demo-gutter) - 0.5rem) *
      var(--ghost-scheduler-lane) / var(--ghost-scheduler-lanes)
  );
  padding: 1px;
  position: absolute;
  top: calc(
    var(--ghost-scheduler-offset) * var(--ghost-scheduler-hour-size) / 60
  );
}

.scheduler-demo [data-part='row']:focus-visible {
  outline: none;
}

.scheduler-demo [data-part='row']:focus-visible > [data-part='event'] {
  outline: 2px solid var(--ghost-border-focus, Highlight);
  outline-offset: 1px;
}

.scheduler-demo [data-part='event'] {
  position: relative;
  background: var(--ghost-surface-accent-subtle-bg, Canvas);
  border: 1px solid var(--ghost-border-default, CanvasText);
  border-inline-start-width: 4px;
  border-radius: var(--ghost-radius-sm, 0.25rem);
  box-sizing: border-box;
  block-size: 100%;
  display: flex;
  flex-wrap: wrap;
  font-size: 0.8125rem;
  gap: 0 0.5rem;
  padding: 0.125rem 0.375rem;
}

.scheduler-demo
  [data-part='row']:not(
    :focus-within,
    [data-pending],
    [data-reschedule-error],
    [data-state='previewing']
  )
  > [data-part='event'] {
  /* A block shorter than its title clips it; the details panel needs no clip. */
  overflow: hidden;
}

.scheduler-demo [data-part='row'] [data-part='title'] {
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.scheduler-demo [data-pending] > [data-part='event'] {
  border-style: dashed;
}

/*
 * Direct dragging: an editable event's body is the drag target, and while
 * it is dragged it is drawn at the proposed times, above its neighbors.
 */
.scheduler-demo [data-part='row'][data-editable]:not([data-pending]) {
  cursor: grab;
}

.scheduler-demo [data-part='row'][data-state='previewing'] {
  cursor: grabbing;
}

.scheduler-demo
  [data-part='row'][data-state='previewing']
  > [data-part='event'] {
  box-shadow: var(--ghost-elevation-2-shadow, none);
}

.scheduler-demo [data-part='event-details'] {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.5rem;
}

.scheduler-demo__title {
  font-weight: 600;
}

.scheduler-demo__meta,
.scheduler-demo [data-part='overlaps'] {
  color: var(--ghost-text-muted, GrayText);
}

.scheduler-demo [data-part='event-status'] {
  font-style: italic;
}

.scheduler-demo [data-reschedule-error] [data-part='event-status'] {
  color: var(--ghost-status-danger-fg, CanvasText);
  font-style: normal;
}

.scheduler-demo [data-part='reschedule-button'],
.scheduler-demo [data-part='select-button'] {
  background: var(--ghost-action-neutral-bg, ButtonFace);
  border: 1px solid var(--ghost-action-neutral-border, ButtonText);
  border-radius: var(--ghost-action-radius, 0.25rem);
  color: var(--ghost-action-neutral-fg, ButtonText);
  cursor: pointer;
  font: inherit;
  font-size: 0.75rem;
  min-block-size: 24px;
  min-inline-size: 24px;
  padding-inline: 0.5rem;
}

.scheduler-demo [data-part='reschedule-button']:focus-visible,
.scheduler-demo [data-part='select-button']:focus-visible {
  outline: 2px solid var(--ghost-border-focus, Highlight);
  outline-offset: 2px;
}

/*
 * Short events (spec S16): the Time and Overlaps cells move to a details
 * panel below the block, shown while the row has focus, is dragged, is
 * pending, or shows a rejection. Otherwise they stay readable but visually hidden.
 */
@container (max-height: 3rem) {
  .scheduler-demo [data-part='event-details'] {
    block-size: 1px;
    clip-path: inset(50%);
    inline-size: 1px;
    overflow: hidden;
    position: absolute;
    white-space: nowrap;
  }

  .scheduler-demo [data-part='row']:focus-within [data-part='event-details'],
  .scheduler-demo [data-state='previewing'] [data-part='event-details'],
  .scheduler-demo [data-pending] [data-part='event-details'],
  .scheduler-demo [data-reschedule-error] [data-part='event-details'] {
    background: var(--ghost-elevation-2-bg, Canvas);
    block-size: auto;
    border: 1px solid var(--ghost-border-default, CanvasText);
    border-radius: var(--ghost-radius-sm, 0.25rem);
    box-shadow: var(--ghost-elevation-2-shadow, none);
    clip-path: none;
    inline-size: max-content;
    inset-block-start: 100%;
    inset-inline-start: 0;
    max-inline-size: 18rem;
    padding: 0.375rem;
    white-space: normal;
  }
}

/*
 * Short titles: a block under 3rem drops its block padding and gives the
 * title a fixed 1rem line, so one line fits whole from 1.25rem up and the
 * title ellipsizes rather than wrapping. A block shorter than that line (a
 * 15-minute event at 48px an hour) hides the title visually instead of
 * cutting its glyphs at the border; the row header still names the row, and
 * focus shows the title as a label above the block, beside the details panel
 * below it. A minimum block height would misstate the duration (spec S16).
 */
@container (max-height: 3rem) {
  .scheduler-demo [data-part='event'] {
    padding-block: 0;
  }

  .scheduler-demo [data-part='row'] [data-part='title'] {
    line-height: 1rem;
  }
}

@container (height < 1.25rem) {
  .scheduler-demo [data-part='row'] [data-part='title'] {
    block-size: 1px;
    clip-path: inset(50%);
    inline-size: 1px;
    position: absolute;
  }

  .scheduler-demo [data-part='row']:focus-within [data-part='title'] {
    background: var(--ghost-elevation-2-bg, Canvas);
    block-size: auto;
    border: 1px solid var(--ghost-border-default, CanvasText);
    border-radius: var(--ghost-radius-sm, 0.25rem);
    box-shadow: var(--ghost-elevation-2-shadow, none);
    clip-path: none;
    inline-size: max-content;
    inset-block-end: 100%;
    inset-inline-start: 0;
    max-inline-size: 18rem;
    padding: 0.125rem 0.375rem;
  }
}

.scheduler-demo [data-pending],
.scheduler-demo [data-reschedule-error] {
  z-index: 1;
}

.scheduler-demo [data-part='row']:focus-within {
  z-index: 2;
}

.scheduler-demo [data-part='row'][data-state='previewing'] {
  z-index: 3;
}

.scheduler-demo [data-part='empty'] {
  color: var(--ghost-text-muted, GrayText);
  padding: 1rem;
  padding-inline-start: var(--scheduler-demo-gutter);
  position: absolute;
  top: 0;
}

.scheduler-demo [data-part='agenda'] {
  background: var(--ghost-surface-default-bg, Canvas);
  border: 1px solid var(--ghost-border-muted, GrayText);
  border-radius: var(--ghost-radius-md, 0.5rem);
  display: grid;
  gap: 0.75rem;
  max-block-size: 24rem;
  overflow-y: auto;
  padding: 0.75rem;
}

.scheduler-demo [data-part='day-heading'] {
  font-size: 0.9375rem;
  margin: 0 0 0.25rem;
}

.scheduler-demo [data-part='day-events'] {
  display: grid;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.scheduler-demo [data-part='item'] {
  align-items: center;
  border-inline-start: 4px solid var(--ghost-border-default, CanvasText);
  display: grid;
  gap: 0.125rem 0.5rem;
  grid-template-columns: minmax(0, 1fr) auto;
  padding-inline-start: 0.5rem;
}

.scheduler-demo [data-part='item'] > :not(button) {
  grid-column: 1;
}

.scheduler-demo [data-part='item'] > button {
  grid-column: 2;
  grid-row: 1 / span 2;
}

.scheduler-demo [data-part='item'] [data-part='title'] {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.5rem;
}

.scheduler-demo [data-part='item'] [data-part='time'],
.scheduler-demo [data-part='empty-day'] {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.8125rem;
}

/* The editor's secondary button; headless buttons carry no variant. */
[data-scheduler-part='editor'] form {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
}

[data-scheduler-part='cancel'] {
  background-color: var(--ghost-action-neutral-bg);
  background-image: none;
  border-color: var(--ghost-action-neutral-border);
  color: var(--ghost-action-neutral-fg);
}

[data-scheduler-part='date-field'] .ghost-field__control,
[data-scheduler-part='date-field'] > :has(> input) {
  display: flex;
  gap: 0.25rem;
}

[data-scheduler-part='reschedule-error'] {
  border-color: var(--ghost-status-danger-border);
  color: var(--ghost-status-danger-fg);
}
</style>
