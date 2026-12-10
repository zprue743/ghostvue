<script setup lang="ts">
import { parseZonedDateTime, type ZonedDateTime } from '@internationalized/date'

import { GhostScheduler, type SchedulerEvent } from '@ghostvue/vue'

/*
 * A read-only day on an elapsed-time axis. Without requestReschedule no
 * event offers Reschedule; the timeline is still one Tab stop whose rows
 * read their title, times and overlaps. Overlapping events sit side by side
 * in lanes, and the app-supplied selected interval is drawn as a band and
 * described with the zone label.
 */

const zone = 'America/Chicago'
const at = (time: string): ZonedDateTime =>
  parseZonedDateTime(`2027-06-08T${time}-05:00[${zone}]`)

const range = { start: at('08:00'), end: at('15:00') }

const events: readonly SchedulerEvent[] = [
  { id: 'workshop', title: 'Workshop', start: at('09:00'), end: at('10:00') },
  { id: 'standup', title: 'Standup', start: at('09:30'), end: at('09:45') },
  { id: 'interview', title: 'Interview', start: at('09:30'), end: at('10:30') },
  {
    id: 'review',
    title: 'Design review',
    start: at('11:00'),
    end: at('11:30'),
  },
  { id: 'lunch', title: 'Lunch', start: at('12:00'), end: at('13:00') },
  { id: 'call', title: 'Planning call', start: at('14:00'), end: at('14:45') },
]

// The app's selection: a free slot it is offering. Display only.
const selectedInterval = { start: at('10:30'), end: at('11:00') }
</script>

<template>
  <div class="read-only-day">
    <h2 id="read-only-day-heading" class="read-only-day__heading">
      Tuesday, June 8
    </h2>
    <GhostScheduler
      class="scheduler-demo"
      aria-labelledby="read-only-day-heading"
      :events="events"
      :time-zone="zone"
      :range="range"
      :selected-interval="selectedInterval"
    />
  </div>
</template>

<style>
.read-only-day {
  display: grid;
  gap: var(--ghost-space-gap-sm, 0.5rem);
  grid-template-columns: minmax(0, 1fr);
}

.read-only-day__heading {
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
</style>
