---
schemaVersion: 1.0.0
component: GhostScheduler
components:
  - GhostScheduler
  - GhostSchedulerRoot
  - GhostSchedulerTimeline
  - GhostSchedulerDays
  - GhostSchedulerAgenda
  - GhostSchedulerRows
  - GhostSchedulerEditor
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-06, accepting each of the decisions S1–S16 as written, after independent reviews whose recommended changes were all applied; recorded in PR #804: https://github.com/zprue743/ghostvue/pull/804. Design approval only; not merge approval of any implementation. No implementation release is assigned by this approval. On 2026-12-27 zprue743 approved the 0.10.0 additions with S23–S29 as written; recorded in PR #1323: https://github.com/zprue743/ghostvue/pull/1323. Design approval only; not merge approval of any implementation. On 2026-12-30 zprue743 approved the amendment for shaded times in the agenda, as written in PR #1437: https://github.com/zprue743/ghostvue/pull/1437. Design approval only; not merge approval of any implementation. On 2027-01-01 zprue743 approved the 0.12.0 additions with S34–S40, as written in PR #1483: https://github.com/zprue743/ghostvue/pull/1483. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-scheduler.manifest.json
  - packages/vue/manifests/ghost-scheduler-root.manifest.json
  - packages/vue/manifests/ghost-scheduler-timeline.manifest.json
  - packages/vue/manifests/ghost-scheduler-days.manifest.json
  - packages/vue/manifests/ghost-scheduler-agenda.manifest.json
  - packages/vue/manifests/ghost-scheduler-rows.manifest.json
  - packages/vue/manifests/ghost-scheduler-editor.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# GhostScheduler specification

> [!IMPORTANT]
> **Status:** Approved. The maintainer approved this specification on
> 2026-12-06, accepting each of the decisions in
> [Decisions for review](#scheduler-decisions) as written; see
> [Approval](#approval). The
> [implementation gate](#scheduler-implementation-gate) records the order of
> the dependent implementation work. Approval does not assign an
> implementation release.

> **Amendment (approved 2026-12-23, implemented):** the
> Reschedule editor shows a non-blocking note under its fields when the draft
> starts outside `range`, and Save still sends the request. One message
> member is added. See the
> [Out-of-range draft note amendment](#scheduler-out-of-range-note-amendment).

> **Amendment (approved 2026-12-23, implemented):** two
> optional props. `countsAsOverlap` says whether two events whose times
> intersect count as overlapping, and drives the lanes and every overlap
> text and announcement. `eventAttrs` adds a `class` and `data-*` attributes
> from the event to its row or agenda item. It narrows two non-goals. See the
> [Overlap predicate and event attributes amendment](#scheduler-overlap-amendment).

> **Amendment (approved 2026-12-25, implemented):** a drag follows scrolling
> of the page and of scrolling ancestors, so the event stays under the pointer.
> See [Dragging](#scheduler-dragging).

> **Additions (approved 2026-12-25, implemented):** changing an event's
> length, shaded times, scrolling to a time, an uncontrolled selection and
> drawing a span for a new event. See
> [0.9.0 additions](#scheduler-additions).

> **Additions (approved 2026-12-27 for 0.10.0):** an outcome for a request that the user
> gave up, day columns, resource columns, all-day events and an example of a month. All
> are implemented; the manual screen reader checks are not done yet. See
> [0.10.0 additions](#scheduler-additions-0-10).

> **Amendment (approved 2026-12-30 for 0.11.0, implemented):** in day columns an event shows its
> time without the date that its column names. Assistive technology still gets the
> date. The manual screen reader checks are not done yet. See [Shorter times in day columns](#scheduler-days-time).

> **Amendment (approved 2026-12-30 for 0.12.0, implemented):** the agenda lists shaded times under their day. The
> manual screen reader check is not done yet. See
> [Shaded times under their day in the agenda](#scheduler-agenda-shaded).

> **Additions (approved 2027-01-01 for 0.12.0, not built yet):** a view with a row for each person or room, groups, zoom,
> a reason for places where an event may not go, parts for own layouts, and a new look for every view. See
> [0.12.0 additions](#scheduler-additions-0-12).

## Purpose and user problems

A planner needs to see when appointments happen, which ones overlap, and what
a reschedule would do, including on days when the clocks change. They must be
able to move an appointment with a keyboard, a pointer, touch, or a screen
reader, on a wide screen or a phone. `GhostScheduler` is a headless Vue
scheduler that renders **timed appointments supplied by the application** in
a **timeline** or a compact **agenda**, and lets the planner **request** a
reschedule.

The scheduler never books anything. It reads app-owned events, collects a new
start time through the **Reschedule** action or a drag on the timeline, and
asks the application to make the change. The application owns availability
policy, overlap rules, acceptance, persistence and the authoritative times,
and answers each request with an outcome: accepted or rejected with a reason.

Every time the scheduler handles is an **instant** (a point on the global
timeline), shown in **one app-selected time zone** that is labeled on screen.
The timeline gives each **elapsed hour** the same space, so a day with a
clock change is 23 or 25 hours tall, a repeated hour appears twice with its
UTC offsets, and a skipped hour does not appear at all. Moving an appointment
keeps its elapsed duration.

The first delivery covers:

- A **timeline** on an elapsed-time axis with visible, described overlaps,
  labeled clock changes, and an app-supplied selected interval.
- A compact **agenda**, grouped by local date, that works at narrow widths and
  with a screen reader's normal reading order.
- An accessible **Reschedule** action in both views, with precise date and
  time entry, a required choice when a typed time occurs twice, and an
  explanation when a typed time does not exist.
- **Direct dragging** on the timeline with pointer and touch, wall-clock
  snapping, edge auto-scroll inside the timeline, and the same request as
  the Reschedule action.

The [worked fixtures](#scheduler-fixtures) and [traces](#scheduler-traces)
show request payloads, positions, announcements and focus for moves across
both clock changes, an overlap that one application accepts and another
rejects, typed ambiguous and nonexistent times, changes during a move,
removal, selection, and a comparison with a date-only Gantt move.

## Non-goals

The [0.12.0 additions](#scheduler-additions-0-12) narrow this list: resource rows, virtualization and the shared time axis.

- **Booking policy.** No availability search, suggested free slots, rules
  about working hours, conflict prevention, capacity, or resource and room
  management. [`shadedIntervals`](#scheduler-additions-shaded) shows closed
  hours and allows everything there.
  Overlaps are displayed and described, never judged: by default every pair of
  shown events whose times intersect overlaps, and an application can narrow
  which pairs count with `countsAsOverlap`, for example to events on the same
  resource (see the
  [Overlap predicate and event attributes amendment](#scheduler-overlap-amendment)).
  The scheduler never blocks, rejects or styles an overlap as a conflict. The
  application accepts or rejects each request.
- **Creating, deleting, or copying events.** The first delivery moved whole
  events and preserved their elapsed duration. The
  [`resizable` addition](#scheduler-additions-resize) now changes the length
  of an allowed event with an end edge and a Duration field; a start edge and
  an end time field are not offered (S17, S18). The
  [`startCreate` addition](#scheduler-additions-create) reports a span drawn on
  the timeline; the application still creates the event (S20, S21). Deleting
  and copying stay with the application.
- **New range-selection gestures.** The selected interval is app-supplied and
  display-only. A span can be drawn with a pointer for a new event
  ([`startCreate`](#scheduler-additions-create)); selecting one with the
  keyboard on the axis is not offered.
- **Recurrence.** A recurring series, its exceptions, and "this or all
  occurrences" questions belong to the application. Each occurrence the
  application supplies is an ordinary event with its own ID.
- **All-day and date-only events.** Every event has a start and end instant.
  Date-only work belongs to `GhostGantt` or to application UI outside the
  scheduler ([timed versus date-only moves](#scheduler-gantt-comparison)).
- **Multiple simultaneous time zones.** One display zone at a time. A second
  axis or per-event zone columns are later work.
- **Resource rows or columns, a month grid, or week columns.** The timeline is
  one continuous column for the visible range. The scheduler has no resource
  key, resource headings or per-resource layout. An application that shows
  several resources on one timeline marks each event with `eventAttrs`, limits
  overlaps to one resource with `countsAsOverlap`, and places and colors the
  resources with its own CSS (see the
  [Overlap predicate and event attributes amendment](#scheduler-overlap-amendment)).
- **Virtualization.** Every event in the range is mounted
  ([Performance](#performance)).
- **A shared time-axis module with Gantt.** Each host keeps its own
  arithmetic ([S2](#scheduler-decisions)).
- **A themed `GhostScheduler` component in `@ghostvue/themes`.** This is the
  headless contract and no themed wrapper is planned. An opt-in recipe
  stylesheet for the headless scheduler is approved separately; see the
  [themed recipe amendment](#scheduler-themed-recipe-amendment).
- **Undo and optimistic display.** The application may update its records
  optimistically and restore them on rejection; the scheduler renders
  whatever `events` contains.

## Public API

### Exports

| Export                                           | Package         | Role                                                                 |
| ------------------------------------------------ | --------------- | -------------------------------------------------------------------- |
| `GhostScheduler`                                 | `@ghostvue/vue` | Headless component that renders the timeline, agenda and the editor. |
| `SchedulerEvent`, `SchedulerRequest`, `…`        | `@ghostvue/vue` | Public types listed in [Types](#scheduler-types).                    |
| `parseZonedDateTime`, `toZoned`, `ZonedDateTime` | `@ghostvue/vue` | Re-exported from `@internationalized/date` for building event times. |

The composable behind the component stays internal in the first delivery
([S12](#scheduler-decisions)). Instants are `ZonedDateTime` values and typed
times are `Time` values from `@internationalized/date`, which
`@ghostvue/vue` already depends on for `GhostCalendar` and `GhostDatePicker`.
`@ghostvue/vue` re-exports `parseZonedDateTime`, `toZoned` and the
`ZonedDateTime`, `CalendarDateTime` and `Time` types, so apps build instants
from the same copy of the library that the scheduler compares them with.

### Types (exact contracts) {#scheduler-types}

```ts
import type {
  CalendarDate,
  CalendarDateTime,
  Time,
  ZonedDateTime,
} from '@ghostvue/vue'

/** Stable event identity. Never an array index or DOM position. */
export type SchedulerEventId = string

/**
 * A start and an end instant. `end` is exclusive and must be after `start`.
 * The values may carry any time zone; the scheduler compares them as
 * instants and converts them to the display zone only for layout and text.
 */
export interface SchedulerInterval {
  readonly start: ZonedDateTime
  readonly end: ZonedDateTime
}

/**
 * The fields the scheduler reads from an event. Application records extend
 * this type; the scheduler passes the whole record to slots unchanged.
 */
export interface SchedulerEvent extends SchedulerInterval {
  /** Unique, stable ID. Identity for focus, selection, gestures and outcomes. */
  readonly id: SchedulerEventId
  /** Plain text. Event name, row name and announcement subject. */
  readonly title: string
  /** Whether Reschedule and dragging are offered. @default false */
  readonly editable?: boolean
}

/**
 * The single request made for a confirmed, changed move. Both intervals are
 * expressed in the display time zone at the moment of the request, so each
 * `ZonedDateTime` names one instant and its offset unambiguously.
 * `proposed` always has the same elapsed duration as `original`, unless
 * `resizable` allows this event to change it.
 */
export interface SchedulerRequest {
  readonly eventId: SchedulerEventId
  /** The event's authoritative times when the request was made. */
  readonly original: SchedulerInterval
  readonly proposed: SchedulerInterval
}

/** The application's answer to one request. */
export type SchedulerOutcome =
  | { readonly status: 'accepted' }
  | {
      readonly status: 'rejected'
      /** Complete, localized sentence. Shown visibly and announced. */
      readonly message: string
    }
  /** The user gave up in a dialog of the application. Nothing is announced. */
  | { readonly status: 'canceled' }

/**
 * Whether two shown events whose times intersect count as overlapping.
 * Called only for pairs whose intervals intersect; return `false` to say
 * that the pair does not overlap, for example because the events belong to
 * different resources. Must be pure, synchronous and symmetric, and should
 * decide from fields other than the times.
 *
 * Timeline lanes follow the same answers. Two events that share time and do
 * not count as overlapping can get the same lane, so the timeline draws one
 * over the other until application CSS, keyed by `eventAttrs`, places them
 * apart.
 */
export type SchedulerOverlapPredicate<
  TEvent extends SchedulerEvent = SchedulerEvent,
> = (a: TEvent, b: TEvent) => boolean

/**
 * Attributes for an event's root element: the timeline row and the agenda
 * item. Only `class` and `data-*` names are accepted, and the scheduler's
 * own `data-*` names are protected: a protected name is dropped, with a
 * warning in development.
 */
export interface SchedulerEventAttrs {
  readonly class?:
    string | readonly string[] | Readonly<Record<string, boolean>> | undefined
  readonly [name: `data-${string}`]:
    string | number | boolean | null | undefined
}

export type SchedulerView = 'timeline' | 'days' | 'agenda'

/** The kind of local time a typed date and time produce in the display zone. */
export type SchedulerLocalTimeKind = 'unique' | 'repeated' | 'skipped'

/**
 * Formatting helpers passed to message functions, bound to `locale` and
 * `timeZone`. Clock and date text comes from `Intl.DateTimeFormat`; every
 * word the helpers add (joiners, "first"/"second", duration units) comes from
 * the `SchedulerMessages` members named below, so overriding those members
 * changes every helper's output.
 */
export interface SchedulerFormat {
  /**
   * "9:30 AM": the `Intl` clock reading of an instant, with no suffix. A
   * 24-hour `locale` pads the hour: "09:30".
   */
  clock: (instant: ZonedDateTime) => string
  /**
   * `clock`, plus `messages.repeatedTime` for a repeated local time:
   * "1:30 AM (UTC-5, first)".
   */
  time: (instant: ZonedDateTime) => string
  /** "1:30 AM": a bare wall time, for typed and clock-change values. */
  wallTime: (time: Time) => string
  /** "Tuesday, June 8" */
  date: (instant: ZonedDateTime) => string
  /** "Sunday, March 14": a bare calendar date. */
  calendarDate: (date: CalendarDate) => string
  /**
   * `messages.timeRange` of the two ends: "9:00 AM to 10:00 AM". Prefixed
   * with the date when the visible range spans more than one local date, and
   * with the end date when it differs from the start date. When the start
   * and end have different UTC offsets, both ends use `messages.offsetTime`:
   * "1:30 AM (UTC-6) to 4:00 AM (UTC-5)".
   */
  interval: (interval: SchedulerInterval) => string
  /** `messages.duration`: "1 hour 30 minutes" */
  duration: (interval: SchedulerInterval) => string
  /** "UTC-5", "UTC+5:30", "UTC" */
  offset: (instant: ZonedDateTime) => string
  /** The same text for an offset in milliseconds. */
  offsetMs: (offset: number) => string
  /** "Central Time" (`Intl` long generic name), falling back to the zone ID. */
  zoneName: () => string
}

export interface SchedulerEventSlotProps<
  TEvent extends SchedulerEvent = SchedulerEvent,
> {
  readonly event: TEvent
  readonly view: SchedulerView
  /** Proposed times while this event is being dragged. */
  readonly preview: SchedulerInterval | undefined
  /**
   * Titles of the other shown events that overlap the shown times, as
   * `countsAsOverlap` decides.
   */
  readonly overlaps: readonly string[]
  readonly selected: boolean | undefined
  /** `true` while a request for this event is outstanding. */
  readonly pending: boolean
  /**
   * The reason from a rejection that the editor did not show: one that
   * arrived after the editor closed, or one that closed a pending editor
   * because the event is no longer editable.
   */
  readonly rescheduleError: string | undefined
}
```

Texts that the scheduler shows and announces:

```ts
/**
 * Localizable text. Every member has an English default, shown here. This is
 * the only label override path: every string the scheduler renders or
 * announces itself comes from one of these members, and the slots cover app
 * content.
 */
export interface SchedulerMessages {
  /** Joins two times or date-times. "9:00 AM to 10:00 AM" */
  timeRange: (start: string, end: string) => string
  /** A repeated local time. "1:30 AM (UTC-5, first)", "1:30 AM (UTC-6, second)" */
  repeatedTime: (
    clock: string,
    offset: string,
    which: 'first' | 'second',
  ) => string
  /** A time shown with its offset because its interval spans a change. "4:00 AM (UTC-5)" */
  offsetTime: (clock: string, offset: string) => string
  /** "1 hour 30 minutes", "45 minutes", "2 hours" */
  duration: (hours: number, minutes: number) => string
  /** Event time text in the Time cell and agenda. "9:00 AM to 10:00 AM, 1 hour" */
  eventTime: (interval: string, duration: string) => string
  /** Current-time sentence in the zone description, when `now` is in the range. "Now 10:33 AM." */
  currentTime: (now: ZonedDateTime, format: SchedulerFormat) => string
  /** Visible zone label. "Times in Central Time (America/Chicago)." */
  timeZoneLabel: (format: SchedulerFormat, timeZone: string) => string
  /** Timeline column headers. "Event", "Time", "Overlaps" */
  columnEvent: string
  columnTime: string
  columnOverlaps: string
  /** "Overlaps Design review", "Overlaps Standup and Design review", "" */
  overlaps: (titles: readonly string[]) => string
  /**
   * Clock-change marker on the timeline and in the zone description.
   * "Clocks go forward 1 hour at 2:00 AM on Sunday, March 14 (UTC-6 to UTC-5)."
   * "Clocks go back 1 hour at 2:00 AM on Sunday, November 7 (UTC-5 to UTC-6)."
   */
  clockChange: (change: SchedulerClockChange, format: SchedulerFormat) => string
  /** "Selected time: 9:00 AM to 10:00 AM" */
  selectedInterval: (
    interval: SchedulerInterval,
    format: SchedulerFormat,
  ) => string
  /** Agenda day with no events. "No appointments" */
  emptyDay: string
  /** Visible text of the Reschedule button. "Reschedule" */
  rescheduleButton: string
  /** Visually hidden text after it, so the name is "Reschedule Workshop". */
  rescheduleButtonContext: (event: SchedulerEvent) => string
  /**
   * Selection toggle accessible name (`aria-label`) in both views.
   * "Select Workshop". Starts with `selectButtonLabel`.
   */
  selectButton: (event: SchedulerEvent) => string
  /** Selection toggle visible text. "Select" */
  selectButtonLabel: string
  /** Editor title. "Reschedule Workshop" */
  editorTitle: (event: SchedulerEvent) => string
  /** Editor description. "Currently Tuesday, June 8, 9:00 AM to 10:00 AM. 1 hour." */
  editorCurrent: (event: SchedulerEvent, format: SchedulerFormat) => string
  /** Field labels. "Date", "Start time", "Which 1:30 AM?" */
  fieldDate: string
  fieldTime: string
  fieldOccurrence: (typed: Time, format: SchedulerFormat) => string
  /**
   * Time field hint. "For example, 9:30 AM or 21:30." with a 12-hour
   * `locale`; "For example, 09:30 or 21:30." with a 24-hour one.
   */
  timeHint: string
  /** Occurrence options. "First 1:30 AM (UTC-5)", "Second 1:30 AM (UTC-6)" */
  occurrence: (
    instant: ZonedDateTime,
    which: 'first' | 'second',
    format: SchedulerFormat,
  ) => string
  /**
   * Live end preview under the fields. "Ends 10:00 AM. 1 hour." When the
   * proposed start and end have different UTC offsets, both ends carry offsets:
   * "Starts 1:30 AM (UTC-6), ends 4:00 AM (UTC-5). 1 hour 30 minutes."
   */
  endsAt: (proposed: SchedulerInterval, format: SchedulerFormat) => string
  /** Overlap note for the draft. "Overlaps Design review." Never blocks. */
  draftOverlaps: (titles: readonly string[]) => string
  /**
   * Note under the fields while the draft starts outside `range`. Never
   * blocks. "Starts Wednesday, June 9 at 10:15 PM, outside the times shown."
   */
  draftOutsideRange: (
    proposed: SchedulerInterval,
    format: SchedulerFormat,
  ) => string
  /** Buttons. "Save", "Cancel", and "Close" while a request is outstanding. */
  save: string
  cancel: string
  close: string
  /**
   * Names passed to the Date field's date picker parts. "Choose date",
   * "Choose date", "Close date picker", "Previous month", "Next month",
   * "Calendar navigation"
   */
  datePickerTrigger: string
  datePickerDialog: string
  datePickerClose: string
  calendarPrevious: string
  calendarNext: string
  calendarNavigation: string
  /** "YYYY-MM-DD" */
  dateFormatHint: string
  /** Field errors. */
  dateRequired: string
  /** "Enter a date like 2027-06-08." Incomplete or unreadable date text. */
  dateUnreadable: string
  /** "Confirm the date, or choose one from the calendar." Typed date not yet committed. */
  dateUnconfirmed: string
  timeRequired: string
  /**
   * "Enter a time like 9:30 AM or 21:30." with a 12-hour `locale`; "Enter a
   * time like 09:30 or 21:30." with a 24-hour one.
   */
  timeUnreadable: string
  /** "Choose which 1:30 AM." */
  occurrenceRequired: (typed: Time, format: SchedulerFormat) => string
  /**
   * "2:30 AM does not occur on Sunday, March 14 in Central Time. Clocks go
   * forward from 2:00 AM to 3:00 AM. Choose a time before 2:00 AM or from
   * 3:00 AM."
   */
  skippedTime: (gap: SchedulerSkippedTime, format: SchedulerFormat) => string
  /** Visible pending text on the event and in the editor. "Rescheduling…" */
  pending: string
  /** Acceptance. "Workshop moved to 11:00 AM to 12:00 PM. Overlaps Design review." */
  moved: (
    event: SchedulerEvent,
    overlaps: readonly string[],
    format: SchedulerFormat,
  ) => string
  /** Acceptance when the event is not shown. "Workshop moved. It is no longer shown." */
  movedOutOfView: (title: string) => string
  /** A `requestReschedule` that threw or whose promise rejected. "Workshop was not moved. Try again." */
  requestFailed: (event: SchedulerEvent) => string
  /** The event is no longer shown. "Workshop is no longer shown." */
  noLongerShown: (title: string) => string
  /** Appended when a move or draft is discarded. "Move canceled." */
  moveCanceled: string
  /** "Workshop can no longer be rescheduled." */
  noLongerEditable: (title: string) => string
  /**
   * The event's times changed by another cause. "Workshop changed to 10:00 AM
   * to 11:00 AM." The scheduler appends `moveCanceled` during a drag, and
   * `reviewDraft` in an open editor.
   */
  changedElsewhere: (event: SchedulerEvent, format: SchedulerFormat) => string
  /** "Review the new start and save again." */
  reviewDraft: string
}
```

Clock changes and the exposed methods:

```ts
/** A clock change inside the visible range, in the display zone. */
export interface SchedulerClockChange {
  /** The first instant with the new offset. */
  readonly at: ZonedDateTime
  /** The local date of `at` under the new offset. */
  readonly date: CalendarDate
  /**
   * The local date of `localBefore`, which differs from `date` when the
   * change happens at midnight: in `America/Santiago` on 2027-04-03 the
   * clock goes from 12:00 AM on April 4 back to 11:00 PM on April 3.
   */
  readonly dateBefore: CalendarDate
  /** Offsets in milliseconds, as `ZonedDateTime.offset`. */
  readonly offsetBefore: number
  readonly offsetAfter: number
  /**
   * The wall reading of `at` under the old offset and under the new one:
   * 2:00 AM and 3:00 AM for the Chicago spring change, 2:00 AM and 1:00 AM
   * for the fall change. These are the times the clock-change text names.
   */
  readonly localBefore: Time
  readonly localAfter: Time
  readonly direction: 'forward' | 'back'
}

/** A typed local date and time that falls in a forward clock change. */
export interface SchedulerSkippedTime {
  readonly date: CalendarDate
  readonly typed: Time
  /**
   * The gap's bounds with their dates, from the clock change whose gap
   * contains the typed date and time (`dateBefore` + `localBefore`, `date` +
   * `localAfter`): readings from `gapStart` up to, not including, `gapEnd`
   * do not occur. 2027-03-14 2:00 AM to 3:00 AM in Chicago; 2:00 AM to
   * 2:30 AM in `Australia/Lord_Howe`; 2011-12-30 12:00 AM to 2011-12-31
   * 12:00 AM in `Pacific/Apia`, where the whole date was skipped.
   */
  readonly gapStart: CalendarDateTime
  readonly gapEnd: CalendarDateTime
}

export interface SchedulerExposed {
  /**
   * Moves focus to the event's focus target in the current view and scrolls
   * it into view, whether or not the event is editable. `false` when the
   * event is not shown, the editor is open (focus stays in the dialog), or
   * a drag is active.
   */
  focusEvent: (id: SchedulerEventId) => boolean
  /**
   * Opens Reschedule for the event, as its button does. `false` when the
   * event is not shown, not editable, `requestReschedule` is not bound, the
   * editor is already open, or a drag is active.
   */
  openReschedule: (id: SchedulerEventId) => boolean
  /**
   * Scrolls the scheduler, and nothing around it, so that the instant is at
   * the top. See "Small additions".
   */
  scrollToTime: (instant: ZonedDateTime) => boolean
  /** Sends a polite message through the scheduler's status element. */
  announce: (message: string) => void
}
```

`ZonedDateTime` values are compared as instants (`compare()`), never by
their fields, so an event supplied in UTC and the same event supplied in
`America/Chicago` are equal. The scheduler never mutates a supplied value.

### Props and configuration

`GhostScheduler` is generic over the event record:
`<script setup lang="ts" generic="TEvent extends SchedulerEvent">`.

| Prop                | Type                                                                               | Default      | Contract                                                                                                                                                             |
| ------------------- | ---------------------------------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `events`            | `readonly TEvent[]`                                                                | required     | Never sorted, filtered, cloned or mutated. Display order is derived ([Consumer data](#consumer-data)).                                                               |
| `timeZone`          | `string`                                                                           | required     | IANA zone ID used for every layout and text. Never read from the viewer's environment.                                                                               |
| `range`             | `SchedulerInterval`                                                                | required     | Visible instants, `end` exclusive. Required so server and client markup agree; never derived from the current time.                                                  |
| `view`              | `SchedulerView`                                                                    | `'timeline'` | Which view renders. App-owned; the scheduler never changes it ([S1](#scheduler-decisions)).                                                                          |
| `countsAsOverlap`   | `SchedulerOverlapPredicate<TEvent>`                                                | `undefined`  | Narrows which intersecting pairs overlap. Without it, every intersecting pair overlaps. See [Overlaps under the predicate](#scheduler-overlap-relation).             |
| `eventAttrs`        | `(event: TEvent) => SchedulerEventAttrs \| undefined`                              | `undefined`  | A `class` and `data-*` attributes for each shown event's root element. See [Event attributes](#scheduler-overlap-attrs).                                             |
| `requestReschedule` | `(request: SchedulerRequest) => SchedulerOutcome \| PromiseLike<SchedulerOutcome>` | `undefined`  | Makes editable events reschedulable. Without it no event offers Reschedule or dragging. See [Requests](#scheduler-requests).                                         |
| `selectedEvents`    | `readonly SchedulerEventId[]`                                                      | `undefined`  | Controlled event selection (`v-model:selectedEvents`). Without it and without [`defaultSelectedEvents`](#scheduler-additions-small), events have no selection state. |
| `selectionMode`     | `'single' \| 'multiple'`                                                           | `'single'`   | Used only when `selectedEvents` is bound or `defaultSelectedEvents` is supplied.                                                                                     |
| `selectedInterval`  | `SchedulerInterval`                                                                | `undefined`  | App-supplied selected time span. Display only; the scheduler never changes it.                                                                                       |
| `snapMinutes`       | `1 \| 5 \| 10 \| 15 \| 30 \| 60`                                                   | `15`         | Wall-clock snapping for dragging ([Snapping](#scheduler-snapping)).                                                                                                  |
| `now`               | `ZonedDateTime`                                                                    | `undefined`  | Optional current-time marker. Never computed by the scheduler.                                                                                                       |
| `locale`            | `string`                                                                           | `'en-US'`    | `Intl` locale for text. Explicit so server and client format identically.                                                                                            |
| `parseTime`         | `(text: string) => Time \| undefined`                                              | English      | Parses the editor's Start time text ([Typed times](#scheduler-typed-times)).                                                                                         |
| `formatTime`        | `(time: Time) => string`                                                           | English      | Writes a time into the Start time field. Supply it with `parseTime`; `parseTime(formatTime(t))` must equal `t` for whole minutes.                                    |
| `headingLevel`      | `2 \| 3 \| 4 \| 5 \| 6`                                                            | `3`          | Level of the agenda's day headings.                                                                                                                                  |
| `portalTo`          | `GhostPortalTarget`                                                                | `'body'`     | Teleport target for the editor and its pickers, so they can render inside a theme scope.                                                                             |
| `messages`          | `Partial<SchedulerMessages>`                                                       | English      | Overrides for labels, descriptions and announcements.                                                                                                                |

- **Accessible name.** `aria-label` and `aria-labelledby` are fallthrough
  attributes applied to the current view's scroll surface: the timeline
  `grid` or the agenda `region` (`inheritAttrs: false`). `class` and `style`
  go to the root. Development builds warn once when neither name attribute
  is present. The element named by `aria-labelledby` is the **schedule
  heading** used by [focus recovery](#scheduler-focus).
- **Validation in development.** The scheduler warns once per duplicate event
  ID (the first occurrence wins), per event whose `end` is not after `start`
  (not rendered), when `range.end` is not after `range.start` (no timeline or
  agenda days are rendered; the `empty` slot shows), when `timeZone` is not a
  zone `Intl` accepts (the scheduler uses `UTC`, and the visible label says
  so, so the label never misdescribes the times shown), and when an event has
  `editable: true` but `requestReschedule` is not bound. It also warns when
  only one of `parseTime` and `formatTime` is supplied, and when `locale`
  is not an English locale and neither is supplied, because the Start time
  field then reads and writes English times.
- Callbacks are read when they are called, so replacing a callback prop
  takes effect on the next call.

### v-model contracts

- **No view model.** `view` is a plain prop. The scheduler renders no view
  switch and never changes the view; the application decides when the
  agenda is used, for example below a container width
  ([S1](#scheduler-decisions)).
- **`v-model:selectedEvents`.** Emits the full next array on an explicit
  selection action: `Space` on a focused timeline row, or a Select toggle
  in either view. Both actions follow the same rule:
  - `multiple` mode: the bound array with only the acted-on ID added (at the
    end) or removed. Every other ID, including IDs of hidden, out-of-range or
    absent events, is kept in its order.
  - `single` mode: `[id]` when the event is not selected, and `[]` when it is
    the selected event, so the agenda toggle and `Space` both toggle.

  Arrow keys never change selection. The scheduler never prunes an ID because
  its event is hidden, outside `range`, or absent: absence is not evidence of
  deletion. After the application confirms a deletion, it removes that ID
  from `selectedEvents` itself.

- There is **no** v-model for times. `events` is app state that the
  scheduler asks to change and never writes.

### Requests {#scheduler-requests}

- **When it is called.** `requestReschedule` is called **at most once** per
  completed move: Save in the editor, or release after an activated drag.
  It is called only when the proposed start or, with
  [`resizable`](#scheduler-additions-resize), the proposed end differs, as an
  instant, from the event's authoritative one at that moment. An unchanged result closes the
  editor or ends the drag and calls nothing. Cancel, `Escape`, interruption,
  removal, an external time change during a drag, and any invalid draft
  never call it.
- **Payload.** `original` is the event's authoritative interval and
  `proposed` the new one, both converted to the display zone with
  `toTimeZone`. `proposed.end` is `proposed.start` plus the authoritative
  elapsed duration in milliseconds, or plus the new length when `resizable`
  allows the event to change it. The editor and dragging produce
  deep-equal payloads for the same proposed start ([S3](#scheduler-decisions)).
  There is no `source` field.
- **Outcome.** `requestReschedule` returns a `SchedulerOutcome` or a promise
  of one. A synchronous return is handled like an immediately settled
  promise. A synchronous throw, a rejected promise, or a value that is not a
  valid outcome is treated as
  `{ status: 'rejected', message: messages.requestFailed(event) }`, and
  development builds log the error ([S4](#scheduler-decisions)).
- **Acceptance means the records are updated.** The application applies the
  change to its records **before or in the same tick as** returning or
  resolving `{ status: 'accepted' }`. After an acceptance the scheduler waits
  for the next DOM update, reads the event's times from the current
  `events`, and announces those, even if the application stored times other
  than the ones proposed. An application that refetches after saving
  resolves only after the refetched records are applied. Development builds
  warn when an accepted event's start and end are unchanged after that DOM
  update.
- **Rejection means the records are restored.** An application that updated
  its records optimistically restores them **before or in the same tick
  as** returning or resolving `{ status: 'rejected' }`.
- **`canceled` is "never mind".** The user gave up in a dialog that the
  application opened during the request. It follows the rules of a rejection,
  without a reason to show or announce
  ([details](#scheduler-additions-0-10-series)).
- **Changes while a request is outstanding.** Time changes to an event whose
  own request is outstanding, such as an optimistic update, are rendered but
  never announced as `changedElsewhere`, and never reset or refresh a pending
  editor. If such a change takes the event out of the shown set (for
  example an optimistic move outside `range`), a pending editor stays open
  in its pending state, showing the requested start, and nothing is
  announced; the outcome decides what follows ([S15](#scheduler-decisions)).
  Only the outcome is announced.
- **One outstanding request per event.** While a request for an event is
  outstanding, its Reschedule action reopens the editor in its pending state
  and the event cannot be dragged. Requests for different events are
  independent and may settle in any order.
- **No announcement on request.** Only outcomes are announced. The event and
  the editor show `messages.pending` while the request is outstanding.

### Events, callbacks, slots, and exposed methods

The scheduler emits only `update:selectedEvents`. `requestReschedule`,
`parseTime` and `formatTime` are its callbacks.

**Slots.**

- `event` (`SchedulerEventSlotProps<TEvent>`): event content in both views.
  Default: `event.title`. In the timeline it is the visible content of the
  event block and must not contain focusable content, because the row is the
  focus unit. In the agenda it may contain the application's own links and
  buttons; the scheduler renders the Reschedule and Select buttons after it.
- `emptyDay` (`{ date: CalendarDate }`): content of an agenda day with no
  events. Default: `messages.emptyDay`.
- `empty`: content when the range is invalid or no events intersect it.

Slot names are camelCase, as the
[component manifest schema](https://github.com/zprue743/ghostvue/blob/master/packages/core/manifest.schema.json)
requires; the matching `data-part` hooks stay kebab-case.

**Exposed methods** (`SchedulerExposed`): `focusEvent`, `openReschedule`,
`scrollToTime` and `announce`, as typed above. `openReschedule` follows the same rules as
pressing the event's Reschedule button. `announce` lets an application
describe changes it made by its own policy, such as moving a follow-up
appointment, without a second live region.

## State model

The scheduler has one editor, so one event at a time can be in the editor.
At most one drag is active. Any number of events can have an outstanding
request in the background.

- **Idle.** No editor is open and no drag is active.
- **Editing.** The editor is open for one event ID with no outstanding
  request. It holds a draft: a date, the Start time text, and an occurrence
  choice when the typed time is repeated. The draft is **untouched** until
  the planner edits any field; an untouched draft stands for the
  authoritative start instant exactly, including seconds
  ([Typed times](#scheduler-typed-times)).
- **Pending (open).** The editor is open for an event with an outstanding
  request. The fields are disabled and show the requested start. The
  secondary button reads **Close**.
- **Dragging.** A pointer or touch gesture is pending activation or active
  on one event ID. An active drag holds the preview interval.
- **Outstanding (closed).** A request for an event is outstanding and its
  editor is closed. The event shows `messages.pending` and `data-pending`.

| From                 | Trigger                                                                  | To       | Calls `requestReschedule` | Focus                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------ | -------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Idle                 | Reschedule, `Enter` / `F2` on a timeline row, or `openReschedule`        | Editing  | no                        | Date field                                                                                                                        |
| Idle                 | The same on an event with an outstanding request                         | Pending  | no                        | Close button                                                                                                                      |
| Editing              | Save with a valid, changed start                                         | Pending  | once                      | Stays on Save, which becomes busy                                                                                                 |
| Editing              | Save with the authoritative start                                        | Idle     | no                        | The event's [focus target](#scheduler-focus)                                                                                      |
| Editing              | Save with an incomplete or invalid draft                                 | Editing  | no                        | First field with an error                                                                                                         |
| Editing              | Cancel, `Escape`                                                         | Idle     | no                        | The event's focus target                                                                                                          |
| Editing              | The event's times change by another cause, untouched draft               | Editing  | no                        | Unchanged; draft rewritten to the new start; `changedElsewhere`                                                                   |
| Editing              | The event's times change by another cause, edited draft                  | Editing  | no                        | Unchanged; draft kept; `changedElsewhere` + `reviewDraft`                                                                         |
| Editing              | The event is no longer shown                                             | Idle     | no                        | [Recovery](#scheduler-focus); `noLongerShown` + `moveCanceled`                                                                    |
| Editing              | The event becomes not editable, or `requestReschedule` is unbound        | Idle     | no                        | The event's focus target; `noLongerEditable`                                                                                      |
| Pending              | Accepted, event shown                                                    | Idle     | —                         | The event's focus target at its new position; `moved`                                                                             |
| Pending              | Accepted, event not shown                                                | Idle     | —                         | [Recovery](#scheduler-focus); `movedOutOfView`                                                                                    |
| Pending              | Rejected, event not shown                                                | Idle     | —                         | [Recovery](#scheduler-focus); the reason + `noLongerShown`                                                                        |
| Pending              | Rejected, event shown                                                    | Editing  | —                         | Unchanged; reason shown and announced; draft kept                                                                                 |
| Pending              | Close, `Escape`                                                          | Idle     | —                         | The event's focus target; or, if it is not shown, [recovery](#scheduler-focus) and `noLongerShown`; the request stays outstanding |
| Pending              | The event is no longer shown                                             | Pending  | —                         | Stays in the editor; nothing announced; resolved by the outcome ([S15](#scheduler-decisions))                                     |
| Pending, Outstanding | The event becomes not editable, or `requestReschedule` is unbound        | Same     | —                         | Rendered, not announced; the outcome decides (next rows)                                                                          |
| Pending              | Outcome for an event that is shown but no longer editable                | Idle     | —                         | The event's focus target; `moved`, or the reason, also shown on the event (`rescheduleError`)                                     |
| Editing, Pending     | The view changes                                                         | Same     | no                        | Editor stays open with its draft; on close, the focus target in the current view                                                  |
| Idle                 | Primary press on an editable, non-pending timeline event                 | Dragging | no                        | Unchanged until activation                                                                                                        |
| Dragging             | Reschedule, `Enter`, or `openReschedule` on any event                    | Dragging | no                        | Unchanged; the editor does not open while a drag is active                                                                        |
| Dragging             | Movement past 4 px (pointer) or a 500 ms hold (touch)                    | Dragging | no                        | The event's row (activated)                                                                                                       |
| Dragging             | Touch movement before hold activation                                    | Idle     | no                        | Unchanged; the timeline or page scrolls normally                                                                                  |
| Dragging             | Release with a changed preview                                           | Idle     | once                      | The row                                                                                                                           |
| Dragging             | Release with an unchanged preview, or before activation                  | Idle     | no                        | The row on a click; otherwise unchanged                                                                                           |
| Dragging             | `Escape`, `pointercancel`, lost capture, blur, hidden page, second touch | Idle     | no                        | The row if it held focus; nothing announced                                                                                       |
| Dragging             | The event's times change by another cause                                | Idle     | no                        | The row; `changedElsewhere` + `moveCanceled`                                                                                      |
| Dragging             | The event is no longer shown                                             | Idle     | no                        | [Recovery](#scheduler-focus) if it held focus; `noLongerShown` + `moveCanceled`                                                   |
| Dragging             | The event becomes not editable                                           | Idle     | no                        | The row; `noLongerEditable`                                                                                                       |
| Dragging             | The view changes to agenda, or unmount                                   | Idle     | no                        | [View change](#scheduler-focus); nothing announced                                                                                |
| Outstanding          | Accepted                                                                 | —        | —                         | Never moved; `moved`, or `movedOutOfView`                                                                                         |
| Outstanding          | Rejected                                                                 | —        | —                         | Never moved; reason announced and shown on the event; retry offered only while the event is editable                              |
| Any                  | Title change, insertion, reorder, other events' times change             | Same     | no                        | Same event by ID                                                                                                                  |
| Any                  | `countsAsOverlap` replaced, or its answers change                        | Same     | no                        | Same event by ID; lanes and overlap text update; nothing announced                                                                |
| Any                  | `timeZone` changes                                                       | Same     | no                        | Same event by ID ([Display zone](#scheduler-display-zone))                                                                        |
| Any                  | Unmount                                                                  | —        | no                        | Outstanding outcomes are ignored                                                                                                  |

"Shown" means the event is in `events`, valid, and intersects `range`. The
scheduler cannot tell deletion from filtering or a move outside the range, so
its wording is neutral.

### Time model {#scheduler-time-model}

- **Instants, one display zone.** Event times, `range`, `selectedInterval`
  and `now` are instants. For layout and text the scheduler converts each to
  `timeZone` with `toTimeZone`. Comparisons use `compare()`, which compares
  instants.
- **Hour cycle.** Clock text follows the hour cycle `Intl` resolves for
  `locale`, including a `-u-hc-` extension. A 24-hour clock (`h23` or
  `h24`) pads the hour to two digits in every clock the scheduler writes
  (axis labels, event and agenda times, clock-change and skipped-time text,
  the editor and announcements): `en-GB` reads "00:00" and "09:30". A
  12-hour clock does not pad: "9:30 AM". The
  default `formatTime` prefill and the default `timeHint` and
  `timeUnreadable` follow the same cycle ("09:30"; "For example, 09:30 or
  21:30."). (Amended 2026-12-22: clocks previously used `Intl`'s unpadded
  `numeric` hour in every locale, so `en-GB` read "0:00", and the prefill
  and hints were always 12-hour English.)
- **Elapsed axis.** A timeline position is the elapsed minutes from
  `range.start`, multiplied by the hour size divided by 60. Every elapsed
  hour therefore has the same height, a 23-hour day is shorter than a
  25-hour day, and two instants an hour apart are an hour apart on screen
  even when their local clock readings are equal.
- **Hour labels and lines** sit at the instants in `range` whose wall clock
  in the display zone reads a whole hour, the same rule as snap targets.
  They are an hour apart except across a change of other than one hour (after
  `Australia/Lord_Howe`'s 30-minute change, the next whole hour is 30
  elapsed minutes later), and a range that starts off the hour (a UTC
  midnight shown in `Asia/Kathmandu` starts at 5:45 AM) has its first label
  at the next whole hour.
- **Duration.** An event's duration is `end` minus `start` in milliseconds.
  A move preserves it exactly: `proposed.end = proposed.start.add({ milliseconds })`,
  which `@internationalized/date` applies as elapsed time. In
  `America/Chicago` on Sunday, March 14, 2027, a 90-minute event moved to
  1:30 AM (UTC-6) ends at 4:00 AM (UTC-5).
- **Repeated local times.** A local time is **repeated** when the same wall
  clock reading occurs twice on that date in the display zone, as 1:00 to
  1:59 AM do in `America/Chicago` on Sunday, November 7, 2027. Wherever the
  scheduler writes a repeated time, in the axis, event text, the editor and
  announcements, it adds the offset and which occurrence it is:
  "1:30 AM (UTC-5, first)" and "1:30 AM (UTC-6, second)".
- **Intervals across a clock change.** When an interval's start and end
  have different UTC offsets (including an interval that ends exactly at a
  change, such as 12:30 AM to 2:00 AM (UTC-6), which reads 3:00 AM
  (UTC-5)), its text gives both ends their offsets, so its clock span and its
  duration agree for a listener: "1:30 AM (UTC-6) to 4:00 AM (UTC-5), 1 hour
  30 minutes". This applies to the Time cell, the agenda, the editor's end
  preview, the drag preview and announcements.
- **Skipped local times.** A local time is **skipped** when it does not
  occur on that date, as 2:00 to 2:59 AM do on Sunday, March 14, 2027. No
  instant has a skipped reading, so no axis position, snap target or drop
  target shows one.
- **Clock changes** inside `range` are found from offset differences between
  consecutive instants and exposed as `SchedulerClockChange` values, with
  `localBefore` and `localAfter` read from the change instant under the old
  and new offsets, each with its own date (`dateBefore`, `date`). The
  default `clockChange` text names the date of the reading it uses, so a
  change at midnight is never described on the wrong day: "Clocks go back 1
  hour at 12:00 AM on Sunday, April 4 (UTC-3 to UTC-4)." for
  `America/Santiago` in 2027. Each is
  drawn as a labeled marker on the axis at its instant and listed in the
  zone description ([Semantics](#scheduler-semantics)).
- **Detecting the kind of a typed time.** For a typed date and wall time,
  the scheduler converts with `toZoned(…, 'earlier')` and
  `toZoned(…, 'later')`. If both give the same instant, the time is unique.
  If they differ and both read back as the typed wall time, it is repeated,
  and those two instants are the two occurrences. Otherwise it is skipped,
  and the gap is the forward clock change whose skipped readings contain
  the typed date and time: its bounds are `dateBefore` + `localBefore` and
  `date` + `localAfter`, never the readings of those two conversions (which
  are shifted by the gap's length: 1:30 AM and 3:30 AM for a typed 2:30 AM
  in Chicago). The change is looked up in the display zone around the typed
  date, not only inside `range`, and may start on the previous date or end
  on the next one. When the bounds fall on different dates, as for a wholly
  skipped date (`Pacific/Apia`, 2011-12-30), `skippedTime` names both dates:
  "Friday, December 30 does not occur in Samoa Time. Clocks went forward
  from 12:00 AM on December 30 to 12:00 AM on December 31."
  `toZoned` with `'compatible'` is never used, because it would silently
  pick an instant.

### Display zone {#scheduler-display-zone}

- `timeZone` names the only zone the scheduler shows. A visible label,
  `messages.timeZoneLabel` ("Times in Central Time (America/Chicago)."), is
  rendered above the active view and is part of both views' descriptions and
  the editor's description.
- Changing `timeZone` changes text and the local-date grouping of the
  agenda. It never changes an instant: every event keeps its times, and in
  the timeline every event keeps its vertical position, because positions
  are elapsed time from `range.start`. Axis labels, clock-change markers and
  snap targets are recomputed. The scheduler does not announce the change;
  the application's own control already did.
- **During a drag**, the drag continues. The preview start stays the same
  instant, and its text and snap targets follow the new zone.
- **In an open editor**, an untouched draft is rewritten to the
  authoritative start in the new zone and stays untouched. An edited, valid
  draft keeps its instant and its fields are rewritten in the new zone
  (the date and time text change, and an occurrence choice is set to match
  the instant if the new reading is repeated). An incomplete or invalid
  draft keeps its typed text and is checked again in the new zone at the
  next Save.

### Snapping {#scheduler-snapping}

- **Snap targets** are the instants inside `range` whose wall clock in the
  display zone reads a whole multiple of `snapMinutes` with zero seconds.
  In a repeated hour both readings are targets; in a skipped hour there are
  none. Targets follow the zone, so 15-minute snapping in a zone with a
  `+5:45` offset still lands on :00, :15, :30 and :45.
- **Preview start.** During a drag the raw start is the authoritative start
  plus the pointer's elapsed delta: vertical pointer movement, plus timeline
  scroll since activation, minus how far the timeline itself has moved on
  screen since activation, divided by the hour size measured at activation.
  The timeline moves on screen when the page or a scrolling ancestor scrolls.
  The candidates are the snap targets **plus the authoritative start**, so
  an event that starts off the grid (for example 9:07) and is dragged back
  to where it started is unchanged. Candidates outside the clamp bounds
  below are dropped first. The preview start is the remaining candidate
  nearest to the raw start; a tie goes to the earlier one. The preview end
  is the preview start plus the duration, and is not snapped, so a snapped
  preview never ends outside the range. A 50-minute event dragged to the
  bottom of a range ending at midnight previews 11:00 PM (the latest
  in-bounds :00/:15/:30/:45 target), not 11:10 or 11:15 PM.
- **Consequence across a clock change.** Dragging an event down by exactly
  one day's height moves it 24 elapsed hours. Across a forward change,
  10:00 AM on Saturday becomes 11:00 AM on Sunday. To keep the same clock
  reading on another date, the planner changes the Date field in the editor,
  which keeps the typed time ([trace](#scheduler-gantt-comparison)).
- **Range clamping.** A drag never changes duration to fit the range. With
  authoritative start `s` and end `e`, the elapsed offset is clamped to
  `[min(0, range.start − s), max(0, range.end − e)]`, so an event inside the
  range moves until it reaches a boundary, and a clipped event can move back
  towards the range but not further out. When both bounds are 0 (an event
  longer than the range, or clipped at both ends), the event has no drag
  target. The editor has no range restriction. The application extends
  `range` when it wants other times reachable by dragging. The approved
  [Out-of-range draft note amendment](#scheduler-out-of-range-note-amendment)
  adds a note, not a restriction, when an editor draft starts outside the
  range; clamping is unchanged.

### Typed times {#scheduler-typed-times}

- The editor's Start time field is text. The scheduler calls
  `parseTime(text)` on Save, and **classifies the draft** when Start time
  loses focus with text in it and when the Date field commits a date: it
  parses the time, works out whether the reading is unique, repeated or
  skipped, and updates the occurrence field, the end preview and the
  overlap note. A skipped reading shows `skippedTime` on Start time at that
  moment (its field error is announced once, as every field error is), so
  the planner learns about the gap before Save. An unreadable time and a
  missing date or time are reported only on Save. Typing does not classify,
  so nothing changes while the planner is mid-entry.
- **Enter** in Start time, or in the Date field's text input when its
  calendar is closed, commits that field and then acts as Save. In the
  occurrence group, `Enter` also acts as Save; arrow keys choose an
  occurrence, as in `GhostRadioGroup`. The default English
  parser accepts `H:mm` and `HH:mm` (24-hour), `h:mm AM`/`PM` and `h AM`/`PM`
  with optional space and either case, and surrounding whitespace. It
  returns `undefined` for anything else, including seconds and out-of-range
  values ([S6](#scheduler-decisions)).
- The editor opens with the event's authoritative start's local date in the
  Date field and its wall time written by `formatTime` (default English
  `h:mm AM`, or `HH:mm` when `locale` uses a 24-hour clock, without an
  offset suffix) in Start time. Because `formatTime`
  and `parseTime` are supplied together, or both default to English, the
  prefill always parses.
- **Untouched draft.** Until the planner edits a field, Save treats the
  draft as the authoritative instant itself, without parsing: it closes the
  editor and calls nothing, even for a start with seconds (9:00:30) or for a
  repeated reading. Once the date or time is edited, the parsed time is used
  with seconds and milliseconds set to zero.
- **Unique.** The typed date and time name one instant.
- **Repeated.** The **occurrence** field appears below Start time: a
  `GhostRadioGroup` labeled `messages.fieldOccurrence` ("Which 1:30 AM?")
  with two options in time order, "First 1:30 AM (UTC-5)" and "Second 1:30
  AM (UTC-6)". Neither is selected, except that when the draft's date and
  time equal the authoritative start's reading, the option for the
  authoritative instant is selected, because the planner has not changed it.
  Save with no choice shows `occurrenceRequired` ("Choose which 1:30 AM.")
  on the field and focuses it. Changing the date or time to a different
  reading clears the choice; changing it to a unique time removes the field.
- **Skipped.** The typed text is kept as typed. The Start time field shows
  `skippedTime` as its error: "2:30 AM does not occur on Sunday, March 14 in
  Central Time. Clocks go forward from 2:00 AM to 3:00 AM. Choose a time
  before 2:00 AM or from 3:00 AM." Save does nothing else and focuses the
  field. The planner edits the time or the date; nothing is adjusted
  automatically.
- **End preview.** While the draft names one instant, the editor shows
  `endsAt` ("Ends 10:00 AM. 1 hour.", or "Starts 1:30 AM (UTC-6), ends
  4:00 AM (UTC-5). 1 hour 30 minutes." across a clock change) and, when the
  proposed interval overlaps other shown events, `draftOverlaps`
  ("Overlaps Design review."). Both are part of the Save button's
  description. The overlap note is information and never blocks Save
  ([S13](#scheduler-decisions)). The approved
  [Out-of-range draft note amendment](#scheduler-out-of-range-note-amendment)
  adds a third such note when the draft starts outside `range`.

### Editor {#scheduler-editor}

- The editor is a modal `GhostDialog` titled `messages.editorTitle(event)`
  ("Reschedule Workshop") and described by `editorCurrent` and the zone
  label. Its fields are `GhostField`s: **Date** (`GhostDatePicker`, single
  date, the scheduler's `locale`), **Start time** (`GhostInput`, text, with
  `timeHint` as its description), and the conditional occurrence
  `GhostRadioGroup`. The scheduler composes the date picker's parts itself
  inside `GhostDatePickerCalendar`'s default slot, and passes
  `datePickerTrigger`, `datePickerDialog`, `datePickerClose`,
  `calendarPrevious`, `calendarNext`, `calendarNavigation` and
  `dateFormatHint` as their labels (the parts already accept `aria-label`
  and the picker's label props). The previous and next buttons render
  `calendarPrevious` and `calendarNext` as their visible slot content too,
  replacing the parts' default "Previous" and "Next" text, so each button's
  visible text matches its name and no date picker text is left in
  English.
  Its `validationMessage` maps every picker error code to a scheduler
  message: a missing date to `dateRequired`, `uncommitted` to
  `dateUnconfirmed`, and every other code to `dateUnreadable`.
- Validation happens on Save, in field order: date present, date committed
  and readable,
  time present, time readable, time not skipped, occurrence chosen when
  repeated. The first failing field receives focus. Nothing else blocks
  Save. An untouched draft skips validation.
- **External change while editing** ([S14](#scheduler-decisions)). When the
  event's authoritative times change by another cause, the description
  updates and:
  - an **untouched** draft is rewritten to the new start and stays
    untouched, and the scheduler announces `changedElsewhere` ("Workshop
    changed to 10:00 AM to 11:00 AM."). A Save without edits then calls
    nothing, so it can never revert the other change;
  - an **edited** draft is kept, and the scheduler announces
    `changedElsewhere` and `reviewDraft` ("… Review the new start and save
    again."). The end preview uses the new duration.

  Focus does not move. A title change or reorder changes nothing in the
  draft. Changes while the event's own request is outstanding are not
  external changes ([Requests](#scheduler-requests)).

- **Pending.** Save with a valid, changed start calls `requestReschedule`,
  disables the fields, keeps their values visible, and sets Save to its
  loading state with `messages.pending`. The secondary button reads
  **Close**.
- **Rejection while open.** The editor returns to Editing. The reason
  appears in a `GhostInlineAlert` above the buttons, referenced by Save's
  description, and is announced once. Focus does not move. The planner can
  change the start and Save again, which clears the alert and makes a new
  request, or Cancel.
- **Rejection after the editor closed.** The reason is announced and shown
  on the event as text (`rescheduleError` in the `event` slot,
  `data-reschedule-error` on the event). It is part of the event's
  description and stays until the next request for that event or until the
  event is no longer shown. Reopening the editor shows it in the alert.
  Focus never moves. A rejection that closes a pending editor because the
  event is no longer editable (state table) is shown on the event the same
  way, so a sighted planner sees why the dialog closed.
- **Acceptance while open.** After the next DOM update the editor closes,
  focus goes to the event's focus target at its new position, scrolled into
  view (`nearest`), and the scheduler announces `moved` ("Workshop moved to
  11:00 AM to 12:00 PM. Overlaps Design review."). If the event is no
  longer shown, recovery applies and `movedOutOfView` is announced.
- **Acceptance after the editor closed** announces `moved` or
  `movedOutOfView`. Focus never moves, apart from
  [focus continuity](#scheduler-focus).

### Dragging {#scheduler-dragging}

- **Targets.** Only the timeline offers dragging. An editable, non-pending,
  shown event with a valid drag range has one target: its whole body. With
  [`resizable`](#scheduler-additions-resize) an allowed event whose end is
  inside `range` also has an end edge, a second target that changes only the
  end (S18). Horizontal movement is
  ignored; lanes are presentation.
- **Pointer (mouse, pen).** A primary-button press becomes active after 4 CSS
  pixels of vertical movement. Less movement is a click, which focuses the
  row. On activation the scheduler captures the pointer.
- **Touch.** Press and hold anywhere on the event body for 500 ms with less
  than 8 CSS pixels of movement to activate. Movement of 8 pixels or more
  before activation abandons the hold, and the browser scrolls normally.
  Event bodies use `touch-action: pan-x pan-y`, so scrolling is never
  blocked before activation; after activation a non-passive `touchmove`
  listener prevents page and timeline scrolling until release. A long press
  does not open the browser's callout or context menu on an editable event
  ([S11](#scheduler-decisions)).
- **Preview.** While active, the event renders at the preview interval with
  `data-state="previewing"`. Its Time cell shows the proposed times visibly,
  with offsets for repeated times, and its Overlaps cell shows the overlaps
  at the preview interval, so overlap feedback appears before release.
  Lanes of other events do not change during a drag. Nothing outside the
  scheduler changes.
- **Edge auto-scroll.** While a drag is active and the pointer is within 32
  CSS pixels of the visible timeline's top or bottom edge, the scheduler
  scrolls its own timeline on animation frames, faster closer to the edge.
  The preview updates as new times come into view. Scrolling stops when the
  pointer leaves the edge zone, on release, and on cancellation. At the
  timeline's scroll limit it stops; it never scrolls the page or an ancestor
  and never hands off to page scrolling.
- **Scrolling by other means.** When a wheel, a trackpad or the application
  scrolls the timeline, the page or a scrolling ancestor during a drag, the
  preview updates without pointer movement, and release uses the scroll
  positions at that moment. The edge zone is measured from where the timeline is
  on screen now, not at activation, and a page scroll alone does not start
  auto-scroll. As in the [board](/specs/board#board-drag-auto-scroll), the
  scheduler follows page and ancestor scrolling itself; the shared pointer drag
  session does not change. Touch does not change either: a finger cannot scroll
  the page after activation.
- **Release.** If the preview start differs from the authoritative start,
  the scheduler removes the preview and calls `requestReschedule` once. The
  event shows its authoritative times with `messages.pending` until the
  outcome; the scheduler never shows a proposal as if it were booked.
- **Cancellation and interruption.** `Escape`, `pointercancel`, lost pointer
  capture, window blur, the page becoming hidden, a second touch point, a
  change to the agenda view, or unmount discards the preview, stops
  auto-scroll, releases listeners, and calls nothing. `Escape` is
  default-prevented only while a drag is active, so an enclosing dialog
  stays open.
- **Source data changes mid-drag.** On every `events` update the active
  event is looked up by ID:
  - Its start or end instant changed: cancel, announce `changedElsewhere`
    and `moveCanceled` ("Workshop changed to 10:00 AM to 11:00 AM. Move
    canceled."), and show the new times. The later release calls nothing.
  - Only its title, array position, or other events changed: the drag
    continues on the same ID, and a changed release calls once.
  - It is no longer shown: cancel, announce `noLongerShown` and
    `moveCanceled`, and recover focus if its row held focus.
  - It became not editable, or `requestReschedule` was unbound: cancel and
    announce `noLongerEditable`.
- **Rejected drop.** The event already shows its authoritative times. The
  reason is announced and shown on the event as for a rejection after the
  editor closed. While the event is still editable, the row keeps its
  Reschedule action and drag target, so the planner can retry either way; if
  the application made it read-only meanwhile, the reason is shown without
  them. If focus has left the row, it stays where
  the planner put it.

### Loading, empty, disabled, read-only, and error states

- **Read-only** is per event (`editable`, default `false`) or for the whole
  scheduler (`requestReschedule` not bound). A read-only event has no
  Reschedule button, no `Enter` action and no drag target. There is no
  scheduler-wide `disabled` prop.
- **Pending** is per event, as above.
- **Empty.** In the timeline, with no shown events, the grid is the single
  Tab stop, named by its label, and shows the `empty` slot over the axis. In
  the agenda, every local date in the range has its heading and, when it has
  no events, the `emptyDay` slot. An invalid range renders the `empty` slot
  in both views.
- **Error** is a rejected outcome. The scheduler has no other error state.
- There is no loading state; the application renders its own.

### Async behavior

The scheduler's only async work is waiting for outcomes. Each outstanding
request is keyed by event ID. An outcome for an event that is no longer shown
is still announced: the reason for a rejection, `movedOutOfView` for an
acceptance. Outcomes that settle in the same tick are combined into one
status message in the order they settled. Outcomes after unmount are ignored.
Fresh `events` can arrive at any time, including while a request is
outstanding; the scheduler renders them immediately and does not treat them
as an outcome. Ordering of concurrent saves belongs to the application, as in
the [DataGrid async guidance](/specs/data-grid#async-behavior).

## Consumer data

- **Ordinary records with stable IDs.** `events` is read by reference. The
  scheduler never clones, sorts, deep-watches or mutates it, or any
  `ZonedDateTime` inside it. The whole record is passed to the `event` slot.
- **Display order** is derived: by start instant, then end instant, then
  `events` array order. The timeline's rows, the agenda's items within a
  day, and keyboard order all use it.
- **Agenda days.** Every local date in the display zone that the range
  touches gets a day. An event is listed once, under the local date of its
  start, or of `range.start` when it starts before the range. Its time text
  leaves out the date its heading names, even in a multi-day range: the
  start carries a date only when it is on another date (an event that
  starts before the range), and the end only when its date differs from
  the start's. (Amended 2026-12-22: agenda times previously repeated the
  heading date on both ends in a multi-day range, as the timeline's do.)
- **Overlaps.** Two shown events overlap when each starts before the other
  ends (`end` is exclusive, so back-to-back events do not overlap). Overlap
  text names the other events in display order. Overlaps are computed from the
  shown times; supplied overlaps are never rejected or styled as conflicts by
  the scheduler. An optional `countsAsOverlap` predicate narrows which
  intersecting pairs count; see [Overlaps under the
  predicate](#scheduler-overlap-relation).
- **Lanes.** Overlapping events in the timeline are placed side by side.
  Within each group of transitively overlapping events, each event in display
  order takes the lowest free lane; the group's lane count is its maximum
  concurrency. The assignment is deterministic for the same input, so server
  and client agree. With `countsAsOverlap`, lanes follow the predicate's
  relation; see [Lanes](#scheduler-overlap-lanes).
- **Change detection** uses Vue reactivity: a new array or a reactive change
  to a read field. Times are compared as instants, so a new event object
  with the same instants, or the same instants in another zone, is not a
  time change.
- **Identity** is the event ID. An application that mints new IDs on save
  loses outstanding requests, focus continuity, selection and gesture
  continuity for that event. Each occurrence of a recurring series needs its
  own stable ID.

## Accessibility contract

### Semantics and relationships {#scheduler-semantics}

- **Zone and range text.** A visible element (`data-part="time-zone"`)
  carries `timeZoneLabel`, followed by a `clockChange` sentence for each
  clock change in the range, the `selectedInterval` sentence when one is
  supplied, and the `currentTime` sentence ("Now 10:33 AM.") when `now` is
  inside the range. Both views reference it with `aria-describedby`.
- **Timeline.** One element with `role="grid"`, named by the fallthrough
  `aria-label` or `aria-labelledby`, is the vertical scroll surface. It
  contains a visually hidden header row (`columnheader` **Event**, **Time**,
  **Overlaps**) and one `row` per shown event in display order, with
  `aria-rowindex`, and `aria-selected` only when `selectedEvents` is bound or
  `defaultSelectedEvents` is supplied. The grid has
  `aria-multiselectable="true"` in the same case when `selectionMode` is
  `multiple`.
  Each row has a `rowheader` (the `event` slot content), a `gridcell` Time
  ("9:00 AM to 10:00 AM, 1 hour", with offsets for repeated times, and the
  pending text or rejection reason when present), and a `gridcell` Overlaps
  ("Overlaps Standup", or empty). Rows are positioned along the axis by CSS;
  DOM order is display order. The Time cell has `aria-readonly="true"` on
  read-only rows.
- **Short events stay operable** ([S16](#scheduler-decisions)). The Time and
  Overlaps cells and the Reschedule button sit in the event block when it is
  tall enough. Otherwise they are in an **event details** panel
  (`data-part="event-details"`) attached to the block, drawn above
  neighboring events and kept inside the timeline. The panel is visible
  whenever the row has focus, is being dragged, is pending, or shows a
  rejection reason; a click or tap on a short event focuses its row, which
  shows the panel. So every editable event, whatever its height, has a
  visible Reschedule button of at least 24×24 CSS pixels once focused, and
  its pending text, rejection reason and drag preview times are visible
  while they apply, except while covered by the focused row's panel
  ([Panel stacking](#scheduler-semantics)). When the panel is hidden, its
  cells stay in the accessibility tree, visually hidden.
- **Panel stacking.** The focused or dragged row's panel is always drawn on
  top. A persistent panel (pending or rejection) of another event never
  covers the focused row's Reschedule button: it is drawn beneath, and is
  shown again on top when its own row is focused. Each row's pending text
  and rejection reason are also part of its row description, so the
  information stays available while a panel is covered.
- **Axis.** Hour labels, day separators, clock-change markers, the selected
  interval band, and the `now` marker are `aria-hidden`; every fact they
  show is also in text (event Time cells and the zone description).
- **Reschedule button (timeline).** An editable row's Time cell (in the
  block or its details panel) contains a
  native `<button type="button">` with visible `rescheduleButton` text and
  visually hidden `rescheduleButtonContext`, named "Reschedule Workshop",
  with `tabindex="-1"`. Pointer and virtual-cursor users can activate it;
  keyboard users press `Enter` or `F2` on the row.
- **Select toggle (timeline).** When `selectedEvents` is bound or
  `defaultSelectedEvents` is supplied, the Time
  cell (in the block or its details panel) also contains a native toggle
  button with `aria-pressed` and `tabindex="-1"`. It shows the short
  `selectButtonLabel` text ("Select") so it fits a narrow block, and takes
  its name from `selectButton` ("Select Workshop") through `aria-label`.
  The name starts with the visible text (WCAG 2.5.3 Label in Name);
  overrides keep that order. (Amended 2026-12-22: the toggle previously
  showed the full name.) It applies the same selection rule as `Space`, so
  pointer, touch and virtual-cursor users can select in the timeline as in
  the agenda. A click on the event body only focuses the row.
- **Agenda.** One element with `role="region"`, named by the fallthrough
  name, and `tabindex="0"`, is the scroll surface. Each local date is a
  `<section>` labeled by its heading (`h3` by default, `headingLevel`), with
  `tabindex="-1"` for focus recovery only. Its events are a `<ul>` of
  `<li>` elements, each containing the `event` slot content, the time text,
  overlaps text, the pending text or rejection reason, then a native
  **Reschedule** button (named "Reschedule Workshop") when editable, and a
  native **Select** toggle button with `aria-pressed` (visible "Select",
  named "Select Workshop", as in the timeline) when `selectedEvents` is
  bound. Each `<li>` has
  `tabindex="-1"` for programmatic focus only.
- **Editor.** A modal `GhostDialog` with the fields above. The rejection
  alert and the end and overlap preview are `GhostInlineAlert`s or text with
  `announce="off"`; the scheduler's status element announces rejections, so
  nothing is read twice. The rejection alert carries `data-tone="danger"`,
  the inline alert's danger tone, so a themed page shows it as an error. Field errors come from `GhostFieldError`, which
  announces itself, and the status element never repeats them.
- **Status elements.** A visually hidden polite status element in the root,
  and a second inside the editor. While the editor is open, announcements
  go through the editor's element, because a modal dialog hides content
  outside it from some screen readers.

### Keyboard interaction {#scheduler-keyboard}

**Timeline.** The grid is one page Tab stop with a roving `tabindex` on rows
([S9](#scheduler-decisions)).

| Key                     | Behavior                                                                                                                                                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ArrowDown` / `ArrowUp` | Next / previous row in display order. No wrap.                                                                                                                                                                               |
| `Home` / `End`          | First / last row. `Ctrl+Home` / `Ctrl+End` do the same.                                                                                                                                                                      |
| `PageDown` / `PageUp`   | The first row whose start is at least one visible timeline height of elapsed time later / earlier, else last / first.                                                                                                        |
| `Enter` / `F2`          | Editable row: open Reschedule. Otherwise nothing.                                                                                                                                                                            |
| `Space`                 | When `selectedEvents` is bound or `defaultSelectedEvents` is supplied: toggle the row, as the [selection rule](#v-model-contracts) defines for both modes (in `single` mode, `[]` on the selected event). Otherwise nothing. |
| `Escape`                | Active drag: cancel. Otherwise not handled, so an enclosing dialog may close.                                                                                                                                                |
| `Tab` / `Shift+Tab`     | Leave the grid. Not default-prevented.                                                                                                                                                                                       |

`ArrowLeft` and `ArrowRight` are not handled; lanes are not a navigation
dimension. Printable characters are not handled.

**Agenda.** No keys of its own. Every focusable element is in the normal Tab
order: the region, then for each day in order, each event's own focusable
slot content, its Reschedule button, and its Select toggle. Buttons respond
to `Enter` and `Space`.

**Editor.** `Tab` moves within the dialog. `Escape` is Cancel while editing
and Close while pending; an open date picker closes first. Field keys are
those of `GhostDatePicker`, `GhostInput` and `GhostRadioGroup`.

### Focus behavior {#scheduler-focus}

- **Focus target.** An event's focus target is its row in the timeline. In
  the agenda it is the event's Reschedule button, else its Select toggle,
  else its `<li>`.
- **Entry.** The first Tab into the timeline focuses the first row; later
  entries return to the remembered row. Focusing a row scrolls it into view
  (`nearest`) unless a drag is active.
- **Editor.** Opening moves focus to the Date field, or to Close when
  pending. Cancel, `Escape`, Close, an unchanged Save, acceptance, and the
  event becoming not editable return focus to the event's focus target,
  found by ID wherever it now is.
- **Rejection** never moves focus.
- **Focus continuity by ID.** If a reorder or a time change moves or
  recreates the focused event's element, focus is put back on that event's
  focus target, and it is scrolled into view (`nearest`). In the agenda,
  focus inside slot content returns to the same element if it is still
  connected, else to the event's focus target.
- **View change.** If focus is inside the scheduler on an event when the
  view changes, focus moves to that event's focus target in the new view.
  An open editor stays open with its draft or pending state; when it closes,
  focus goes to the event's focus target in the view current at that time.
  If focus is on the agenda region or a day heading, it moves to the
  timeline grid, and from the timeline to the agenda region. Otherwise focus
  does not move.
- **Recovery after removal.** If an event that is no longer shown owned
  focus, or its editor did, the scheduler cancels any interaction, announces
  `noLongerShown` (with `moveCanceled` when a draft or drag was discarded),
  and focuses, in order:
  - Timeline: the next row after the removed row's former position, else
    the previous row, else the empty grid, which is named by the schedule
    heading.
  - Agenda: the next event in the same day, else the previous event in that
    day, else that day's heading section. When the day itself is no longer
    in the range, the agenda region.

  Recovery runs once per update, against the order before the update.

  The exceptions are events with their own outstanding request
  ([S15](#scheduler-decisions)):
  - **Editor open (Pending).** Focus is in the editor, which stays open in
    its pending state and announces nothing when the event leaves the shown
    set. Like an acceptance, any outcome is judged against the shown set
    **after the next DOM update following its settlement**, so a restore
    applied before or in the same tick as a rejection is already visible:
    an acceptance of an event not shown closes the editor, recovers focus
    and announces `movedOutOfView`; a rejection of an event not shown closes
    it, recovers focus and announces the reason followed by `noLongerShown`;
    an outcome for an event that is shown again (for example an optimistic
    move restored on rejection) behaves as for any shown event, so the
    planner hears the reason alone and keeps the draft. Close before the
    outcome recovers focus and announces `noLongerShown`.
  - **Deferred recovery position.** Recovery at the outcome or at Close uses
    the event's position in the display order remembered when it left the
    shown set, and picks the next row (or agenda item in that day) after
    that position among those still shown, else the previous, else the
    empty grid or the day heading.
  - **Editor closed (Outstanding), focus on the event.** Recovery and
    `noLongerShown` happen at once, as for any removal. The later outcome
    announces the reason alone, `moved`, or `movedOutOfView`, by whether the
    event is shown after the next DOM update following settlement.

- **Focus elsewhere.** When focus is outside the scheduler, removal, reorder,
  acceptance and rejection only update the remembered row; the scheduler
  never moves focus.
- **Drag activation** focuses the event's row, because a pointer
  interaction on an event is a deliberate move into the timeline.

### Assistive technology expectations

| Event                                                                                                                       | Announcement (polite unless noted)                                                              |
| --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Acceptance, event shown                                                                                                     | `moved`: "Workshop moved to 11:00 AM to 12:00 PM. Overlaps Design review."                      |
| Acceptance, event not shown                                                                                                 | `movedOutOfView`: "Workshop moved. It is no longer shown."                                      |
| Rejection, at any time                                                                                                      | The reason, once.                                                                               |
| Times changed by another cause during a drag                                                                                | `changedElsewhere` + `moveCanceled`: "Workshop changed to 10:00 AM to 11:00 AM. Move canceled." |
| Times changed by another cause while editing                                                                                | `changedElsewhere`, plus `reviewDraft` when the draft was edited.                               |
| Times changed while the event's own request is pending                                                                      | none                                                                                            |
| Event no longer shown during a drag or edit                                                                                 | `noLongerShown` + `moveCanceled`.                                                               |
| Event no longer shown while focused, idle                                                                                   | `noLongerShown`.                                                                                |
| Event not shown when its own outcome settles, editor open                                                                   | `movedOutOfView`, or the reason + `noLongerShown`.                                              |
| Event shown again when its own outcome settles                                                                              | `moved`, or the reason alone.                                                                   |
| Event became read-only during a drag or edit                                                                                | `noLongerEditable`.                                                                             |
| Save with an invalid field                                                                                                  | Assertive, by the field error.                                                                  |
| Typed time classified as skipped (blur or date commit)                                                                      | Assertive, by the Start time field error: `skippedTime`.                                        |
| Typed time classified as repeated (blur or date commit)                                                                     | None of its own; the occurrence field appears with its label, and Save explains if needed.      |
| Draft start classified outside the range (Start time blur, date commit, or the occurrence choice that first shows the note) | `draftOutsideRange`, polite, through the editor's status element.                               |
| Request made, Cancel, Close, `Escape`, drag interruption                                                                    | none, except Close or `Escape` on a pending editor whose event is not shown: `noLongerShown`    |
| `announce(message)`                                                                                                         | The message.                                                                                    |

Focus on a timeline row reads its title, times, overlaps, selected state,
and any pending text or rejection reason. The zone label and clock changes
are read as the grid's or region's description on entry.

## Rendering and customization

- `GhostScheduler` renders the structure; the `event`, `emptyDay` and
  `empty` slots provide content. Internal wrapper nesting is not public API.
- **Styling hooks.** `data-part` values on the scheduler's own elements:
  `root`, `time-zone`, `timeline`, `axis`, `hour`, `day-start`,
  `clock-change`, `selected-interval`, `now`, `row`, `event`, `title`,
  `time`, `overlaps`, `event-details`, `reschedule-button`,
  `event-status`, `agenda`, `day`, `day-heading`, `day-events`, `item`,
  `select-button`, `empty-day`, `empty`, `status`, `shaded-interval`,
  `shaded-list`. State attributes:
  `data-event-id`, `data-editable`, `data-selected`, `data-pending`,
  `data-reschedule-error`, `data-state="previewing"`, `data-overlapping`, `data-clipped-start`,
  `data-clipped-end`, `data-repeated` (an hour label or time inside a
  repeated hour), `data-direction` on `clock-change`, and `data-view` on the
  root.
- **Hooks on reused components.** `GhostDialogContent`, `GhostField`,
  `GhostInlineAlert` and `GhostButton` render their own `data-part`, so the
  scheduler marks their roots with `data-scheduler-part`: `editor`,
  `date-field`, `time-field`, `occurrence-field`, `ends-at`,
  `draft-overlaps`, `draft-outside-range`, `reschedule-error`, `save` and
  `cancel`.
- **Geometry variables.** `--ghost-scheduler-hour-size` sets the scale. Each
  event sets `--ghost-scheduler-offset` and `--ghost-scheduler-length` in
  elapsed minutes from `range.start` (clipped to the range), and
  `--ghost-scheduler-lane` and `--ghost-scheduler-lanes`, the lane count of
  the event's overlap group. Hour labels and
  markers set `--ghost-scheduler-offset` too. The timeline sets
  `--ghost-scheduler-range-minutes` to the range's length in elapsed minutes.
  Markup contains no measured pixels.
- **Narrow layouts.** The agenda is the narrow workflow. The timeline
  scrolls vertically inside the named grid and never makes the page scroll
  horizontally. The Reschedule button keeps a minimum 24×24 CSS pixel
  target.
- Behavioral inline styles set by the component (`touch-action`,
  `user-select`, callout suppression on editable events) are not theming
  hooks.

## Environment behavior

### SSR and hydration

- Server markup is deterministic for `events`, `timeZone`, `range`, `view`,
  `selectedEvents`, `selectedInterval`, `now`, `locale` and
  `messages`. No `new Date()`, no reading of the runtime's local zone, no
  measurement and no random IDs; IDs use the library's SSR-stable ID
  helper. Lanes and overlap text are computed in render.
- Text uses `Intl.DateTimeFormat` with explicit `locale` and `timeZone`, and
  offsets are formatted by the scheduler from `ZonedDateTime.offset`, not by
  `Intl`. Server and browser must share the time-zone rules for the dates
  shown; when a zone's rules differ between the server's and the browser's
  time-zone data, hydration can mismatch. The guide documents this.
- The first timeline row (or the empty grid) has `tabindex="0"`.
- No editor, preview or announcement renders on the server. The status
  elements render empty, and rejection reasons are never server-rendered
  because outcomes are client-side.

### Mobile and touch

- The agenda is the compact view for narrow screens: one column, headings
  per day, native buttons, and no gestures. The application chooses it; the
  guide shows a container-width switch.
- Press-and-hold activation, swipe-to-scroll and edge auto-scroll are
  specified in [Dragging](#scheduler-dragging). The Reschedule button and
  editor are the touch equivalent for precise entry and for users who cannot
  hold or drag.
- The gesture listeners a pending press needs are registered at the press
  and the rest on activation, and all are removed on every exit path. None
  is registered on the server.
- The editor follows `GhostDialog` mobile behavior. The Start time field
  uses `inputmode="text"` and `autocomplete="off"`, because the default
  parser accepts AM and PM.

## Performance

- **Representative scale.** The performance fixture has 600 events over a
  7-day range in `America/Chicago` that includes the November clock change,
  with clusters of up to 6 overlapping events. The first delivery supports
  ranges of up to 31 local days and about 1,000 shown events; larger
  schedules need a virtualization design.
- **Complexity.** Sorting, overlap groups, lanes, clock changes and agenda
  grouping are O(n log n) per `events`, `range` or `timeZone` change, never
  per frame. Overlap text is built per event from its group. DOM per event is
  constant; hour labels and lines are one element per whole-hour wall-clock
  instant in the range ([Time model](#scheduler-time-model)), and the axis
  background carries finer lines.
- **Drag cost.** A preview frame updates one event's position, its Time and
  Overlaps text. Snap targets are computed for the preview neighborhood, not
  for the whole range. Pointer moves are coalesced per animation frame.
- **Measurement.** The hour size is read once at drag activation, and the
  timeline's scroll offset and position on screen once per frame during a
  drag. No resize or scroll listeners exist outside a drag.
- **Verification.** A Vitest benchmark covers layout at the representative
  scale, and a browser test asserts that a drag on the fixture calls
  `requestReschedule` once and leaves the page scroll unchanged.

## Composition

- Reuses `@internationalized/date` (`ZonedDateTime`, `toTimeZone`, `toZoned`,
  `Time`) and the internal `Intl` helpers used by `GhostCalendar`.
- Uses `GhostDialog`, `GhostField`, `GhostDatePicker`, `GhostInput`,
  `GhostRadioGroup`, `GhostInlineAlert` and `GhostButton` for the editor,
  and `GhostVisuallyHidden` for status elements and hidden header cells. No
  existing component changes. A `GhostTimeField` is not added
  ([S6](#scheduler-decisions)).
- Follows the [Board](/specs/board) outcome contract: a callback that returns
  an outcome, one outstanding request per item, an editor that stays open
  while pending and can be closed, late rejections shown on the item, and
  focus continuity by ID.
- Follows the [Gantt](/specs/gantt) gesture contract: row-only focus in a
  grid, 4 px pointer threshold, 500 ms and 8 px touch hold, confined edge
  auto-scroll, range clamping that never changes duration, cancellation on
  an external change, and continuation on a title change or reorder.
- **Shared planning-view behavior.** The behavior scenarios in the
  [test plan](#test-plan) (completion, cancellation, rejection, external
  change and removal mid-operation, edge scroll, touch hold, focus
  recovery, selection during editing) use the same structure as Board's and
  Gantt's, so each host can be checked against the same cases. Each host
  keeps its own payload and unit: Scheduler snaps to wall-clock targets on an
  elapsed axis, Gantt to calendar days.
- **Shared pointer drag session.** Listeners, the touch hold, pointer
  capture and edge auto-scroll come from the private
  [shared pointer drag session](/plans/pointer-drag-session), which
  `GhostGantt` uses too, with the timeline grid as its container on the
  vertical axis. The scheduler keeps hour-size and zone measurement,
  snapping, clamping, focus, previews, record checks and announcements.

## Timed versus date-only moves {#scheduler-gantt-comparison}

The same planner intent, "one day later", is different arithmetic in the two
hosts. These cases use `America/Chicago`, where clocks go forward at 2:00 AM
on Sunday, March 14, 2027.

| Case                                           | Input                                                            | Arithmetic                                | Result                                                                    |
| ---------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------- |
| Gantt milestone, drag one day right            | `CalendarDate` 2027-03-12 (Friday)                               | `date.add({ days: 1 })`                   | 2027-03-13 (Saturday). No zone, no clock change.                          |
| Gantt milestone, app business calendar         | The same request                                                 | App policy, after the request             | The app accepts and supplies 2027-03-15 (Monday); the chart announces it. |
| Scheduler event, drag down one day's height    | 10:00 AM (UTC-6) Saturday, 60 minutes                            | `start + 24 h` elapsed, snap              | 11:00 AM (UTC-5) Sunday to 12:00 PM.                                      |
| Scheduler event, editor date changed to Sunday | The same event; Date set to March 14, Start time "10:00 AM" kept | `toZoned(2027-03-14T10:00, zone)`, unique | 10:00 AM (UTC-5) Sunday to 11:00 AM; 23 elapsed hours later.              |

- Gantt's request carries `CalendarDate`s, its axis is calendar days, and a
  day is one column whatever its length. Scheduler's request carries
  instants, its axis is elapsed time, and a day is 23, 24 or 25 hours tall.
- A business calendar is application policy in both hosts: Gantt's app
  answers a date request with its own dates, and a Scheduler app answers a
  timed request by accepting with other times or rejecting with a reason.
- **What both hosts compute.** Pixel delta to unit offset (days or minutes),
  scroll delta during auto-scroll, clamping to the visible range without
  changing length, and the touch hold and pointer threshold.
- **What differs.** The unit (uniform days versus elapsed minutes snapped to
  non-uniform wall-clock targets), the value type (`CalendarDate` versus
  `ZonedDateTime`), direction (horizontal with RTL versus vertical), and
  text (inclusive day spans versus times with offsets).
- **Evidence that would justify a common private calculation later.** Both
  implementations contain a function with the same inputs (pixel delta,
  scroll delta, unit size, clamp bounds in units) and the same output (a
  clamped integer unit offset before host snapping), both pass the shared
  scenarios with that function, and replacing either copy with the other
  changes no test. Until then each host keeps its own code.

## Worked fixtures {#scheduler-fixtures}

All fixtures use `locale="en-US"`, `timeZone="America/Chicago"`, an
`--ghost-scheduler-hour-size` of 48 px, `snapMinutes` 15, an app-owned details
panel before the scheduler in page order, and `selectedEvents` bound in
`single` mode. Times below are in the display zone.

**Day fixture.** Range Tuesday, June 8, 2027 12:00 AM to Wednesday, June 9
12:00 AM (UTC-5).

| ID         | Title         | Times                | Editable | Supplied as               |
| ---------- | ------------- | -------------------- | -------- | ------------------------- |
| `workshop` | Workshop      | 9:00 AM to 10:00 AM  | yes      | `America/Chicago`         |
| `standup`  | Standup       | 9:30 AM to 9:45 AM   | yes      | `America/Chicago`         |
| `review`   | Design review | 11:00 AM to 11:30 AM | yes      | `America/Chicago`         |
| `lunch`    | Lunch         | 12:00 PM to 1:00 PM  | no       | `America/Chicago`         |
| `call`     | Planning call | 2:00 PM to 2:45 PM   | yes      | `UTC` (2027-06-08T19:00Z) |

Workshop and Standup overlap and occupy lanes 0 and 1 of a two-lane group.

**Spring fixture.** Range Sunday, March 14, 2027 12:00 AM (UTC-6) to Monday,
March 15 12:00 AM (UTC-5): 23 elapsed hours, 1,104 px. The axis shows
12:00 AM and 1:00 AM, a clock-change marker at elapsed minute 120 ("Clocks go
forward 1 hour at 2:00 AM on Sunday, March 14 (UTC-6 to UTC-5)."), then
3:00 AM. Event `deploy`, Night deploy, 12:00 AM to 1:30 AM (UTC-6), 90
minutes, editable.

**Fall fixture.** Range Sunday, November 7, 2027 12:00 AM (UTC-5) to Monday,
November 8 12:00 AM (UTC-6): 25 elapsed hours, 1,200 px. The axis shows
12:00 AM, 1:00 AM (UTC-5, first), a clock-change marker at elapsed minute 120
("Clocks go back 1 hour at 2:00 AM on Sunday, November 7 (UTC-5 to UTC-6)."),
1:00 AM (UTC-6, second), then 2:00 AM. Event `backup`, Backup, 12:30 AM to
1:30 AM (UTC-5, first), 60 minutes, editable.

## Traces {#scheduler-traces}

### Spring forward: a 90-minute move by drag and by editor

| Step                     | Elapsed offset (min) | Top (px) | Start            | End             |
| ------------------------ | -------------------- | -------- | ---------------- | --------------- |
| Authoritative            | 0                    | 0        | 12:00 AM (UTC-6) | 1:30 AM (UTC-6) |
| Drag down 72 px, snapped | 90                   | 72       | 1:30 AM (UTC-6)  | 4:00 AM (UTC-5) |

1. The planner drags Night deploy down 72 px. The preview Time cell reads
   "1:30 AM (UTC-6) to 4:00 AM (UTC-5), 1 hour 30 minutes"; the block spans
   the clock-change marker. No snap target exists between 1:45 AM and 3:00
   AM, because 2:00 to 2:59 AM are skipped.
2. Release calls `requestReschedule` once:
   `{ eventId: 'deploy', original: { start: 2027-03-14T00:00-06:00[America/Chicago], end: 2027-03-14T01:30-06:00[America/Chicago] }, proposed: { start: 2027-03-14T01:30-06:00[America/Chicago], end: 2027-03-14T04:00-05:00[America/Chicago] } }`.
3. In the editor instead: Date March 14, Start time "1:30 AM". The end
   preview reads "Starts 1:30 AM (UTC-6), ends 4:00 AM (UTC-5). 1 hour 30
   minutes." Save makes the same request. Typing "2:30 AM" instead keeps
   the text and shows the `skippedTime` error ("… Clocks go forward from
   2:00 AM to 3:00 AM. Choose a time before 2:00 AM or from 3:00 AM.");
   Save calls nothing and focuses Start time. "1:45 AM" is accepted.
4. The application accepts and stores the proposal. The scheduler announces
   "Night deploy moved to 1:30 AM (UTC-6) to 4:00 AM (UTC-5)."

### Fall back: two moves one hour apart

| Step          | Elapsed offset (min) | Top (px) | Start                   | End                     |
| ------------- | -------------------- | -------- | ----------------------- | ----------------------- |
| Authoritative | 30                   | 24       | 12:30 AM (UTC-5)        | 1:30 AM (UTC-5, first)  |
| Drop A        | 90                   | 72       | 1:30 AM (UTC-5, first)  | 1:30 AM (UTC-6, second) |
| Drop B        | 150                  | 120      | 1:30 AM (UTC-6, second) | 2:30 AM (UTC-6)         |

1. Dropping Backup at A proposes start `2027-11-07T01:30-05:00[America/Chicago]`;
   dropping at B proposes `2027-11-07T01:30-06:00[America/Chicago]`. The
   two starts are one hour apart, and each position names one instant.
2. In the editor, Date November 7 and Start time "1:30 AM" show "Which 1:30
   AM?" with "First 1:30 AM (UTC-5)" and "Second 1:30 AM (UTC-6)", neither
   selected. Save shows "Choose which 1:30 AM." and focuses the group.
   Choosing Second and saving makes the same request as drop B.
3. Reopening the editor on an event whose authoritative start is the second
   1:30 AM shows Second already selected; Save without changes closes and
   calls nothing.

### Overlap accepted by one application, rejected by another

Day fixture. The planner focuses Workshop, presses `Enter`, sets Start time
to "11:00 AM". The editor shows "Ends 12:00 PM. 1 hour." and "Overlaps Design
review." Save calls
`{ eventId: 'workshop', original: { start: 09:00-05:00, end: 10:00-05:00 }, proposed: { start: 11:00-05:00, end: 12:00-05:00 } }`
(all on 2027-06-08 in `America/Chicago`). The editor is pending.

- **Team calendar (overlaps allowed).** The application stores 11:00 to
  12:00 and resolves `{ status: 'accepted' }`. The editor closes, focus is
  on Workshop's row after Standup and Design review in display order, and
  the scheduler announces "Workshop moved to 11:00 AM to 12:00 PM. Overlaps
  Design review." Workshop and Design review now share a two-lane group;
  Standup has the full width.
- **Room booking (one meeting per room).** The application resolves
  `{ status: 'rejected', message: 'Room 4 is booked from 11:00 AM to 11:30 AM for Design review.' }`.
  The editor stays open with its draft, shows the reason above the buttons,
  and announces it. Workshop still shows 9:00 to 10:00 AM. The planner
  changes Start time to "1:00 PM" and saves; that request is accepted.
- **Same rejection after a drag.** The planner drags Workshop to 11:00 AM.
  The preview Overlaps cell reads "Overlaps Design review". On release the
  request is made, and Workshop shows 9:00 AM with "Rescheduling…". The
  planner moves focus to the details panel. The rejection arrives: Workshop
  shows 9:00 to 10:00 AM and the reason as visible text, the reason is
  announced, and focus stays in the details panel. Reschedule and another
  drag are available.

### Selection and editing

1. Workshop is selected (`selectedEvents: ['workshop']`). `ArrowDown` moves
   focus to Standup; selection is unchanged.
2. The application supplies `selectedInterval` 9:00 to 10:00 AM in a
   separate run. The zone description reads "Selected time: 9:00 AM to
   10:00 AM."
3. With focus on Workshop, the planner proposes 11:00 to 12:00 and cancels:
   nothing is called, Workshop shows 9:00 to 10:00, and the selection (event
   or interval) is unchanged.
4. The planner proposes again and the application rejects: the booked times
   and the selection persist, the reason is announced, and focus is not
   reclaimed if the planner left.
5. The planner proposes again and the application accepts. Run twice: with
   `selectedEvents: ['workshop']`, the selection follows the Workshop ID, so
   the row at 11:00 is selected; with `selectedInterval` 9:00 to 10:00 AM,
   the band stays at 9:00 to 10:00, which now contains only Standup.
6. The planner presses `Space` on Design review in `single` mode: the
   scheduler emits `['review']`. Accepting, canceling or rejecting a move
   never changes `selectedEvents` itself.

### Changes during a move

- **Times change mid-drag.** While the planner drags Workshop, another
  person moves it to 10:00 to 11:00 AM. The drag cancels, "Workshop changed
  to 10:00 AM to 11:00 AM. Move canceled." is announced, the block shows
  10:00 AM, and the later release calls nothing.
- **Title change or reorder mid-drag.** The application renames Workshop to
  "Team workshop", or inserts an event before it in `events`. The drag
  continues on `workshop`, and a changed release calls once.
- **Times change while editing, edited draft.** With the editor open and
  Start time "11:00 AM" typed, Workshop changes to 10:00 to 11:30 AM. The
  draft keeps "11:00 AM", the end preview becomes "Ends 12:30 PM. 1 hour 30
  minutes.", and "Workshop changed to 10:00 AM to 11:30 AM. Review the new
  start and save again." is announced.
- **Times change while editing, untouched draft.** The planner opens
  Reschedule on Workshop (June 8, "9:00 AM") and has typed nothing when
  another person moves Workshop to 10:00 to 11:00 AM. The fields become
  June 8, "10:00 AM", "Workshop changed to 10:00 AM to 11:00 AM." is
  announced, and Save without edits closes the editor and calls nothing,
  so the other person's move is not reverted.
- **Optimistic update, then rejection.** The application moves Workshop to
  11:00 in its records when the request is made, then restores 9:00 in the
  same tick as resolving the rejection. The editor shows the reason; no
  `changedElsewhere` is announced for either change.
- **Optimistic move out of the range, then rejection.** The range is June 8.
  The planner sets Date to June 9 and saves; the application moves Workshop
  to June 9 in its records, so it leaves the shown set. The editor stays
  open and pending, focus stays in it, and nothing is announced. The
  application restores June 8 and rejects in the same tick: Workshop is
  shown again, the editor returns to its draft (June 9), and only the reason
  is announced, never `noLongerShown`. If the application had accepted
  instead, the editor would close, focus would recover, and "Workshop moved.
  It is no longer shown." would be announced.
- **Removal while focused.** Standup's row has focus; the application
  removes Standup. "Standup is no longer shown." is announced and focus goes
  to Design review (the next row). In the agenda the same case focuses
  Design review's Reschedule button, the next event that day; if Standup was
  the day's only event, the day heading section.
- **Removal mid-drag.** The dragged event is removed: the drag cancels,
  "Workshop is no longer shown. Move canceled." is announced, focus
  recovers as above, and release calls nothing.
- **Edge scroll.** Dragging Workshop near the timeline's bottom edge scrolls
  the timeline down and extends the preview; the page does not scroll.
  Leaving the edge zone, releasing, or `Escape` stops it.
- **Touch.** A swipe that starts on Workshop and moves 8 px before 500 ms
  scrolls the timeline and calls nothing. A 500 ms hold activates the drag.

## Test plan

The fixtures above are the shared mounted fixtures for Vue and browser
tests. Browser tests press every documented key and assert real focus with
`toBeFocused()` and ARIA state.

**Framework-neutral unit tests (internal model).**

- Elapsed offsets and lengths for events in the day, spring and fall
  fixtures, and for clipped and out-of-range events.
- Clock-change detection for forward and back changes, a zone with a
  30-minute change (`Australia/Lord_Howe`), a `+5:45` zone without changes
  (`Asia/Kathmandu`), and a range with no change; `localBefore`,
  `localAfter`, `dateBefore` and `date` for each, including a change at
  midnight (`America/Santiago`, 2027-04-03 to 04-04), whose default text
  names April 4 for 12:00 AM.
- Typed-time kind detection: unique, repeated with both occurrences, and
  skipped with gap bounds from the clock change: 2:00 to 3:00 AM for a typed
  2:30 AM in `America/Chicago` on 2027-03-14, and 2:00 to 2:30 AM for a
  typed 2:15 AM on `Australia/Lord_Howe`'s forward day; a wholly skipped
  date (`Pacific/Apia`, 2011-12-30) with bounds on two dates; never the
  shifted `'earlier'`/`'later'` readings.
- Hour label instants: one per whole-hour wall-clock reading, including
  after `Australia/Lord_Howe`'s 30-minute change and for a range starting
  at 5:45 AM in `Asia/Kathmandu`.
- The default `parseTime` accepted and rejected forms; `parseTime(formatTime(t))`
  round-trips for every whole minute of a day, for the defaults.
- Snap targets in repeated and skipped hours and at `+5:45`; nearest-candidate
  selection with ties; an off-grid start (9:07) dragged back to its origin
  is unchanged; clamping before snapping (a 50-minute event at the end of a
  range ending at midnight previews 11:00 PM); range clamping for inside,
  clipped and longer-than-range events; duration preserved at every offset.
- Interval text with offsets on both ends whenever the start and end
  offsets differ, including an interval that ends exactly at the change
  (Night deploy dragged one step to 12:30 AM reads "12:30 AM (UTC-6) to
  3:00 AM (UTC-5), 1 hour 30 minutes"), and none when they are equal.
- `SchedulerFormat` output follows overridden `timeRange`, `repeatedTime`,
  `offsetTime` and `duration` members.
- Display order, overlap groups, lane assignment, overlap text, and agenda
  day grouping when `timeZone` changes.
- Every case runs under `TZ=America/Los_Angeles`, `TZ=Pacific/Kiritimati`
  and `TZ=Pacific/Pago_Pago`, and results are identical.

**Vue component tests.**

- Rendering of each fixture in both views: rows, cells, time text with
  offsets for repeated times, overlaps, lanes, zone label, clock-change
  sentences, the selected interval, `data-*` hooks, and the Planning call
  supplied in UTC shown at 2:00 PM.
- `requestReschedule` is called once for changed moves and never for
  unchanged, canceled, interrupted, removed, externally changed or invalid
  ones; editor and drag payloads for the same start are deep-equal.
- Outcomes: synchronous and promised acceptance and rejection, a throw and a
  rejected promise (`requestFailed`), an invalid outcome value, outcomes for
  different events settling out of order and in one tick (one combined
  message), an outcome after unmount (ignored), and fresh `events` while
  pending (not treated as an outcome).
- Editor: validation order, including an unreadable date with
  `dateUnreadable`; repeated time with no default choice and with the
  authoritative occurrence preselected; skipped time keeps the typed text;
  end and overlap previews; pending state with Close; rejection keeps the
  draft and focus; acceptance closes and focuses the event; external change
  rewrites an untouched draft (a following Save calls nothing) and keeps an
  edited one; removal and becoming read-only close it; a `timeZone` change
  rewrites an untouched or valid draft and keeps an invalid one; a view
  change keeps the editor open and closing returns focus in the new view.
- Untouched Save calls nothing for a start with seconds (9:00:30) and for a
  start at the second 1:30 AM; editing only the date keeps the time and
  zeroes seconds.
- With French `messages` for the date picker members, the editor's picker
  dialog, close, previous, next and navigation names and the previous and
  next buttons' visible text are all French.
- With `locale="fr-FR"` and every `messages` member overridden in French, on
  the fall fixture, no English word appears in either view (Time cells,
  agenda time text, hour labels, overlaps, zone description), in the editor
  (occurrence options, end preview), in the drag preview, or in any
  announcement.
- Selection from the timeline's Select toggle follows the same rule as
  `Space`; the grid has `aria-multiselectable="true"` only in `multiple`
  mode with `selectedEvents` bound.
- Draft classification: typing "2:30 AM" changes nothing until Start time
  blurs, then `skippedTime` appears; a valid "2:30 AM" on June 8 becomes
  skipped when Date commits March 14; "1:30 AM" on November 7 shows the
  occurrence field on blur; `Enter` in Start time commits and saves.
- `now` inside the range adds the `currentTime` sentence to the zone
  description; outside the range it adds nothing.
- An event set to `editable: false`, and `requestReschedule` unbound, while
  its request is pending: nothing is announced; at the outcome the editor
  closes to the event's focus target with `moved`, or with the reason
  announced and shown on the event (`data-reschedule-error`). A late
  rejection of a read-only event shows the reason without Reschedule or a
  drag target. The same changes mid-drag cancel with `noLongerEditable`.
- A `timeZone` switch in the timeline: every event's offset variables stay
  equal while text, hour labels and markers change; a request made after
  the switch is expressed in the new zone; a drag in progress continues.
- `focusEvent` succeeds for a shown event, editable or read-only (Lunch in
  the day fixture), and returns `false` for a hidden event, an open editor,
  and an active drag. `openReschedule` succeeds for a shown, editable event
  and returns `false` for a hidden event, a read-only event, an unbound
  `requestReschedule`, an open editor, and an active drag. `announce`
  speaks through the root status element, or the editor's while it is open.
- An outcome for another event while the editor is open is announced
  through the editor's status element.
- Deferred recovery: Workshop leaves the shown set while its editor is
  pending, the next row is then removed, and the outcome arrives; focus goes
  to the next row still shown after Workshop's remembered position.
- Agenda: an event crossing midnight, and one starting before `range`, are
  each listed once under the right day; `headingLevel` sets the day
  headings; `portalTo` places the editor.
- A `locale="fi-FI"` scheduler without `parseTime` warns in development, and
  its prefilled English time still parses; with paired `parseTime` and
  `formatTime`, a date-only change saves without a time error.
- Optimistic update then rejection, both orders of restore and resolve within
  one tick: the reason is announced and `changedElsewhere` is not. An
  acceptance with unchanged records warns in development.
- Optimistic move out of `range` while the editor is pending: the editor
  stays open and focused with nothing announced; a rejection with a restore,
  in both orders of restore and resolve within one tick, announces the
  reason alone and keeps the draft; an acceptance closes the
  editor, recovers focus and announces `movedOutOfView`; a rejection with
  the event still not shown announces the reason and `noLongerShown`; Close
  before the outcome recovers focus and announces `noLongerShown`. With the
  editor closed and focus on the row, removal recovers and announces at
  once, and the later rejection announces the reason alone.
- `openReschedule` returns `false` during an active drag.
- Late rejection on the event: visible, described, cleared by the next
  request or by removal, and shown again on reopening.
- Every `messages` member overrides its rendered or announced text.
- Selection by ID across reschedule, range changes, removal and
  app-confirmed deletion; the selected interval never changes. In
  `multiple` mode with `['workshop', 'call']` bound and `call` filtered
  out, `Space` on Design review emits `['workshop', 'call', 'review']`. In
  `single` mode, `Space` and the agenda toggle on the selected event both
  emit `[]`.
- Focus recovery order in both views, the view-change focus rules, and no
  focus move when focus was outside.
- Development warnings for missing name, duplicate IDs, inverted events and
  range, an unknown zone, `editable` without `requestReschedule`, and
  unpaired `parseTime` or `formatTime`.

**Browser tests (Playwright).**

- Every key in the timeline table with `toBeFocused()`; Tab order in the
  agenda; editor keys.
- Pointer move with snapping, one request on release; a click without
  movement focuses only.
- Spring and fall traces end to end: drop positions, previewed text and the
  request payloads, including drops A and B one hour apart.
- Touch: a swipe before activation scrolls and calls nothing; a hold moves;
  a second touch cancels.
- Cancellation by lost pointer capture, window blur and a hidden page: no
  request, listeners released, auto-scroll stopped.
- `Escape` during a drag inside an enclosing `GhostDialog` cancels the drag
  and leaves the dialog open.
- Edge auto-scroll: timeline scroll and preview advance while the page
  scroll stays fixed; scrolling stops on edge exit, release and `Escape`.
- A timeline with no fixed height, dragged while a wheel scrolls the page, and
  one inside a scrolling ancestor: with the pointer still, the event stays
  under it, and release requests the time under the pointer. After a page
  scroll, the next pointer move starts edge auto-scroll of a timeline with a
  fixed height at its edges' new position.
- External time change, title change, reorder and removal during a drag,
  each followed by release, asserting the request count, visible times,
  announcement and focus.
- Rejected drop: authoritative times, the visible and announced reason,
  Reschedule and a second drag available, and a late rejection leaving
  focus outside.
- Short events: on Standup (15 minutes, 12 px), a click shows the details
  panel with a visible Reschedule button at least 24×24 px that opens the
  editor; the drag preview times, the pending text and a rejected drop's
  reason are visible. With Standup showing a rejection panel, a click on an
  adjacent 15-minute event at 9:45 focuses its row, and that row's panel
  and Reschedule button are on top and clickable.
- At a 320 px wide viewport in the agenda, the page does not scroll
  horizontally and each Reschedule button is at least 24×24 px. Opening the
  editor from the agenda there keeps the page from scrolling horizontally,
  and the Date, Start time and occurrence fields and Save are operable by
  keyboard and touch.
- Axe with each view, the editor open and closed, the occurrence field
  shown, and a rejection shown.

**Accessibility and AT.** Screen-reader checks (NVDA with Firefox, VoiceOver
with Safari, VoiceOver on iOS for the agenda) of row and item reading, the
zone description, repeated-time text, the editor, and announcements before
the manifest becomes `stable`.

**Type tests.** `GhostScheduler` infers `TEvent` from `events` into the
`event` slot; `SchedulerOutcome` narrows by `status`; `requestReschedule`
accepts a synchronous or promised outcome; `events`, `timeZone` and `range`
are required; `snapMinutes` rejects unsupported values; the exposed
instance is typed as `SchedulerExposed`; `messages` accepts
`Partial<SchedulerMessages>`; `v-model:selectedEvents` infers
`readonly SchedulerEventId[]`.

**SSR tests.** Server markup for each fixture is identical across `TZ`
values and matches the hydrated client; no editor, preview or announcement
renders on the server; hydration does not move focus.

## Documentation plan

- Canonical spec at `docs/components/scheduler-spec.md` and a public guide at
  `docs/components/scheduler.md` with generated API tables.
- Executable examples under `examples/scheduler/`: a read-only day with
  overlaps and a selected interval; a team calendar that accepts overlapping
  moves and a room booking that rejects them; and a clock-change week in
  `America/Chicago` with a display-zone switch.
- Guide sections: instants and the display zone, the elapsed axis and clock
  changes, repeated and skipped typed times, wiring a request to a save and
  answering it, why the scheduler proposes and the app books, overlaps and
  lanes, selection ownership, choosing the agenda for narrow containers, and
  time-zone data and hydration.
- A playground section exercising both views, dragging, external updates
  during a drag, and zone changes.

## Compatibility and release impact

- New additive exports in `@ghostvue/vue`, released as `experimental` with a
  minor Changeset when implemented. This specification changes no existing
  component.
- **Room for later work.** End-time editing can be
  added as new request kinds; `SchedulerView` is a union so a further view
  can be added. Adding a union member is a type-level change for exhaustive
  consumer `switch` statements; such additions ship with a Changeset noting
  it.
- **Package boundary.** All code lives in `@ghostvue/vue`; no new package and
  no new runtime dependency.

## Implementation gate {#scheduler-implementation-gate}

Implementation proceeds in two dependent pieces of work, both waiting for
this specification to be merged on `master` with `specStatus: approved`,
`approval.evidence`, and no blocking `unresolvedQuestions`:

1. **Timeline, agenda and Reschedule.** Rendering, the time model, overlaps,
   lanes, the display zone, selection, the Reschedule editor, the
   `requestReschedule` contract and outcomes, focus behavior, and their
   tests, guide, examples, playground, manifest and Changeset.
2. **Direct dragging.** Pointer and touch gestures, snapping, auto-scroll,
   mid-drag changes and the browser evidence in the test plan. It waits for
   the first piece because that piece owns the request contract.

The dependent work is tracked outside the public issue queue, so this change
adds no `implementationGates` entry to `.github/release-scope.json`; this
section is the gate record.

## Open architectural questions

**Resolved 2026-12-06.** The maintainer approved each decision below as
written in [PR #804](https://github.com/zprue743/ghostvue/pull/804). The
alternatives stay listed as the record of what was considered.

### Decisions for review {#scheduler-decisions}

1. **S1: One `GhostScheduler` with two app-chosen views.** `view` is a plain
   prop that selects timeline or agenda; the scheduler never switches by
   itself and has no view model, so server markup is deterministic.
   Alternative: separate `GhostTimeline` and `GhostAgenda` components
   sharing a composable, which doubles the editor and outcome wiring.
2. **S2: A vertical, continuous, elapsed-time axis.** One column for the
   whole range, equal height per elapsed hour, clock changes as markers.
   Alternative: a horizontal axis like Gantt, or one column per local day,
   which gives days of unequal height side by side and splits events that
   cross midnight.
3. **S3: `ZonedDateTime` instants and one display zone.** Events may carry
   any zone; requests are expressed in the display zone. Alternative:
   epoch milliseconds or ISO strings, which lose the offset a reader needs,
   or `Temporal`, which `@ghostvue/vue` does not yet use.
4. **S4: Outcome through a `requestReschedule` callback**, as Board B2.
   Alternative: an event plus an app-controlled errors prop, as in Gantt,
   which cannot keep the editor pending or tell an acceptance from an
   unrelated update.
5. **S5: Whole-event moves only.** _Replaced by S17 to S20 in the
   [0.9.0 additions](#scheduler-additions-decisions), which are built._
   Duration is preserved; no resize, end-time editing or creation in the
   first delivery. Alternative: include resizing,
   which needs a second request kind and edge targets on short events.
6. **S6: Start time as a text field with a replaceable parser.** The default
   parser reads English 12- and 24-hour forms; `parseTime` and `formatTime`
   are supplied together for other locales, so the prefill always parses,
   and an untouched draft is never parsed.
   Alternative: build a segmented `GhostTimeField` first, which is a new
   component with its own spec.
7. **S7: A repeated typed time needs an explicit occurrence,** with no
   default except the event's own unchanged instant. Alternative: default
   to the first occurrence, which silently picks an instant.
8. **S8: Wall-clock snapping on the elapsed axis,** `snapMinutes` 15 by
   default. A drag across a clock change keeps its elapsed delta; keeping
   the clock reading on another date is an editor action. Alternative:
   elapsed snapping from `range.start`, which lands on :45 or :15 in
   half-hour and quarter-hour offset zones.
9. **S9: The timeline is a `grid` with row-only focus,** as Gantt D1, and
   the agenda uses headings, lists and native Tab order, as Board B4.
   Alternative: one pattern for both views, which either gives the agenda a
   composite widget it does not need or gives the timeline a Tab stop per
   event.
10. **S10: The editor stays open while pending and on rejection,** and can
    be closed, as Board B3. Late outcomes never move focus.
11. **S11: Pointer threshold 4 px; touch hold 500 ms with 8 px slop,** as
    Gantt D7, fixed in the first delivery.
12. **S12: Internal composable.** Only `GhostScheduler` and its types are
    exported; a `useGhostScheduler` escape hatch waits for a demonstrated
    need.
13. **S13: Built-in overlap notes, no app notice callback.** The editor and
    the drag preview describe overlaps with shown events; they never block.
    Alternative: a `describeReschedule` callback like Board's `describeMove`
    for app-specific warnings, which can be added later without a break.
14. **S14: An external change refreshes an untouched draft and keeps an
    edited one.** An untouched draft follows the new authoritative start, so
    Save without edits never reverts someone else's change; an edited draft
    is kept with a notice to review it. This differs from Gantt D3, which
    always resets the draft. Alternative: always reset, as Gantt does, which
    discards a typed time the planner may still want.
15. **S15: A pending editor waits for the outcome when its event leaves the
    shown set.** Focus stays in the editor, so nothing moves silently; the
    outcome, judged by whether the event is shown when it settles, announces
    the removal (`movedOutOfView`, or the reason and `noLongerShown`) and
    recovers focus, or, when an optimistic change was restored, returns to
    the draft with the reason alone. With the editor closed, removal of the
    focused event is announced and recovered at once, as the maintainer
    decision requires. Alternative: close the pending editor at removal and
    announce `noLongerShown`, which tells the planner an event is gone when
    an optimistic update is about to be restored, and loses the draft.
16. **S16: Short events show their controls in a details panel.** When an
    event block is too short for its Time cell and Reschedule button, they
    appear in a panel attached to the block while the row is focused,
    dragged, pending, or showing a rejection reason. Alternative: a minimum
    block height, which misstates duration and covers the next event.

## Approval {#approval}

Approved by @zprue743 on 2026-12-06 in
[PR #804](https://github.com/zprue743/ghostvue/pull/804), at the revision that
PR merges, after independent reviews whose recommended changes were all
applied. Decisions S1–S16 take the option described in
[Open architectural questions](#open-architectural-questions). This is design
approval of the public API only. It releases the
[implementation gate](#scheduler-implementation-gate) and is not merge
approval of any implementation.

## Themed recipe stylesheet amendment (approved) {#scheduler-themed-recipe-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-16.** The amendment text merged in
> [PR #878](https://github.com/zprue743/ghostvue/pull/878) is accepted as written, including the
> [Prerequisites](#scheduler-recipe-prerequisites) P1 and P2. Approval
> narrowed the [non-goal](#non-goals) as stated below and added the `empty`
> part and `--ghost-scheduler-range-minutes` to the
> [styling hooks](#rendering-and-customization). This is design approval
> only: it assigns no implementation release and is not merge approval of any
> implementation.
>
> This amendment adds an opt-in recipe
> stylesheet in `@ghostvue/themes` for the headless scheduler, following the
> opt-in recipes approved for the other headless composites (see the
> [Gantt](/specs/gantt#gantt-themed-recipe-amendment),
> [board](/specs/board#board-themed-recipe-amendment) and
> [query builder](/specs/query-builder#query-builder-themed-recipe-amendment)
> amendments). The [non-goal](#non-goals) now reads: "A themed `GhostScheduler` component in `@ghostvue/themes`.
> No themed wrapper is planned; an opt-in recipe stylesheet for the headless
> scheduler is approved separately." The recipe adds one documented input
> custom property and needs two small `@ghostvue/vue` changes first
> ([Prerequisites](#scheduler-recipe-prerequisites)); nothing else in the
> approved public API above changes.

Like the Gantt chart before its recipe, the scheduler is not usable on a
themed page without consumer CSS. Every timeline position comes from a
stylesheet that multiplies the [geometry variables](#rendering-and-customization)
by an hour size. Without one, event rows stack in DOM order with no hour
labels, and a drag cancels because `--ghost-scheduler-hour-size` does not
resolve. The guide says that `@ghostvue/themes` has no scheduler recipe.
All three examples (`scheduler/team-calendar`, `read-only-day` and
`clock-change-week`) carry the same unscoped "scheduler-demo" block of about
400 lines (about 1.8 kB minified gzip). The block has already drifted from
the theme:

- Two of the tokens the block reads, `--ghost-surface-default-bg` and
  `--ghost-surface-accent-subtle-bg`, are not defined by any palette, so the
  timeline background, the event fill and the selected interval fall back to
  `Canvas` and `Highlight` in every palette and mode.
- It has no `forced-colors` rules and no print rules. In print, the timeline
  keeps `max-block-size` and `overflow-y: auto`, so it is cut off after the
  first screenful of hours.
- The Reschedule and Select buttons are native buttons without a recipe
  class, so the block restyles them by hand, and it restyles the editor's
  Cancel button because the scheduler renders it without a tone.

A docs-only styled example would keep this block, already the longest
consumer stylesheet in the examples, in every themed app. Leaving the
component headless with only the [advanced styling](/components/scheduler#advanced-styling)
snippet leaves out the short-event panel ([S16](#scheduler-decisions)), the
lane stacking order and the clock-change markers, which are the parts most
often wrong.

### Prerequisites {#scheduler-recipe-prerequisites}

Two `@ghostvue/vue` changes, each its own pull request before the recipe
build:

1. **P1: Recipe classes on built-in controls.** This follows the
   built-in-controls change that gave the Gantt, board and query builder
   controls their standalone recipe classes
   ([PR #823](https://github.com/zprue743/ghostvue/pull/823)). The
   `reschedule-button` and `select-button` parts carry `ghost-button` with
   `data-tone="neutral"` and `data-size="sm"`. The editor's Cancel
   `GhostButton` gets `data-tone="neutral"`. No control sets
   `data-themed`, so unthemed pages change only by the added class and
   attributes. The editor's other parts already carry their recipe classes
   (`ghost-dialog-overlay`, `ghost-dialog-content`, `ghost-field`,
   `ghost-input`, `ghost-date-picker-input`, `ghost-radio-group`,
   `ghost-inline-alert` and `ghost-button`).
2. **P2: Page keys measure the hour size like drags.** `PageUp` and
   `PageDown` read `--ghost-scheduler-hour-size` with `parseFloat` on the
   raw computed value, while a drag measures it with a probe element. An
   unregistered custom property computes to its specified text, so a value
   such as `3rem` or a `calc()` of tokens pages by the wrong distance:
   `3rem` reads as 3 pixels, and a `calc()` falls back to 48 pixels. The
   guide documents the variable "in any CSS unit".
   P2 makes the page keys use the same probe, keeping 48 pixels when the
   variable does not resolve. This is a bug fix with no API change, and the
   recipe's density defaults depend on it.

(Updated 2026-12-21: P1 and P2 have landed, so the recipe build is no longer
blocked on `@ghostvue/vue`.)

### Contract {#scheduler-recipe-contract}

- **File.** Source `packages/themes/src/ghost-scheduler.css`, published as
  `@ghostvue/themes/recipes/scheduler.css`. It is opt-in: it is not
  concatenated into `default.css` and the all-in `@ghostvue/themes` import
  does not load it, so apps that already style the scheduler see no change
  until they import it. It needs a palette and `base.css`, as every recipe
  does.
- **Opt-in build path.** The file is added to the existing opt-in list
  (`themesOptInCssRecipes` in `packages/vue/registry/primitives.registry.json`),
  which keeps it out of `default.css` and out of the every-recipe check in
  `themes-css-imports.test.ts`.
- **API.** No component, export, prop, slot, part or attribute is added. The
  recipe styles only the documented
  [styling hooks, state attributes and `data-scheduler-part` hooks](#rendering-and-customization).
  It adds one documented input custom property,
  `--ghost-scheduler-gutter` (the inline size of the hour-label column,
  default `6.5rem`). The recipe reads it with a fallback and never declares
  it, so a value an app sets on the root or any ancestor wins. The recipe
  also uses two hooks the [styling hooks](#rendering-and-customization) list
  above leaves out but the manifest documents: the `empty` part and
  `--ghost-scheduler-range-minutes`, which the timeline sets. Approval added
  both to that list.
- **Scope.** As in the other recipes, every selector on the scheduler itself
  starts at a theme scope (`.ghost-theme` or `.ghost-themed-scope`) followed
  by the root marker `[data-ghost-scheduler]`, which the root already renders
  and the manifest documents. Outside a theme scope the recipe does nothing.
  The editor portals out of the root, so its rules start at the theme scope
  followed by `[data-scheduler-part='editor']`. They apply when the theme
  host is on `<html>` or `<body>`, or when `portalTo` names an element inside
  a theme scope.
- **Cascade.** Every rule sits in the `ghostvue-theme` layer and every
  complete selector is wrapped in `:where()`, as in the other recipes, so any
  consumer rule wins and an app's existing scheduler CSS keeps working when
  it adds the import, except an hour size set on an ancestor above the root
  (see **Hour size** below).
- **Tokens.** Colors read semantic tokens only, so color modes and every
  `defineTheme` palette apply without mode branches. Sizes read `space.*`,
  `radius.*`, `type.*` and `control.size.*`, so `data-ghost-density` changes
  the hour size, the event padding and the agenda spacing. Logical properties
  make `dir="rtl"` mirror: the hour-label gutter stays at the inline start
  of the timeline (its right edge in RTL), and lanes run from the inline
  start after it.
- **Hour size.** Unlike the Gantt geometry variables, the recipe declares
  `--ghost-scheduler-hour-size` on the root, because a drag cancels when the
  variable does not resolve. The value is a density default computed from a
  density-dependent size token: 48 pixels at `comfortable`, matching the
  component's default for page keys, smaller at `compact` and larger at
  `spacious`. Because it is a `calc()` of a token, page keys read it correctly
  only after [P2](#scheduler-recipe-prerequisites). The declaration has zero
  specificity, so a consumer rule on the root or the timeline wins. A value an
  app sets on an ancestor above the root no longer applies once the recipe is
  imported; the guide says so. Registering the property with `@property` would
  keep ancestor values, but its initial value must be a fixed length and could
  not follow density.
- **Timeline layout.** The recipe implements the layout the examples carry
  today. The timeline is the vertical scroll region, with a token border and
  a maximum block size an app can override. The axis is
  `range-minutes × hour-size / 60` tall. Hour labels sit in the gutter, with
  hour lines across the event column. Rows are absolutely positioned from
  `--ghost-scheduler-offset`, `--ghost-scheduler-length`,
  `--ghost-scheduler-lane` and `--ghost-scheduler-lanes`. The timeline is
  an inline-size container so hour lines span it. The page never scrolls
  horizontally.
- **Short events** ([S16](#scheduler-decisions)). With a container query on
  each row, a block shorter than about two text lines visually hides
  `event-details` but keeps it readable. It shows the details as a panel
  attached to the block while the row has focus, is previewing, is pending
  or shows a rejection. A block too short for one title line hides the title
  visually and shows it as a label above the block while the row has
  focus. No event is given a minimum block size, which would misstate its
  duration.
- **Stacking.** Pending and rejected rows sit above their neighbors, a row
  with focus above those, and the previewing row on top. Clock-change lines
  are drawn above event blocks without a stacking context on the marker
  text, so a change inside an event stays visible and never covers an
  event's title or buttons.
- **Every state is visible**, and none relies on color alone:
  - `:focus-visible` on a row draws the token focus ring around its
    `event` block.
  - `data-selected` gives the block a thicker border. The pressed
    `select-button` gets the button recipe's selected state layer, a color
    change, so the block's border is the cue that does not rely on color.
  - `data-pending` gives the block a dashed border and italic
    `event-status`.
  - `data-reschedule-error` shows `event-status` in the danger text color.
  - `data-state="previewing"` lifts the block with an elevation shadow,
    with a thicker border under forced colors.
  - `data-clipped-start` and `data-clipped-end` square and dash the clipped
    edge, as the Gantt recipe does for clipped bars.
  - `data-overlapping` gets no extra treatment: lanes and the Overlaps text
    already show it.
  - `data-repeated` hour labels are italic, so the second pass through an
    hour reads as a repeat beside its offset text.
  - `clock-change` markers in both `data-direction` values, `day-start`,
    `now` and `selected-interval` are each distinct: dashed
    warning-colored lines for clock changes, a solid strong line with a
    heading weight for day starts, a thicker line in the primary border
    color for now, and a tinted band with a border for the selected
    interval. The now line avoids the danger color, which would suggest a
    problem.
- **Agenda.** The agenda is a bordered scroll region with day headings,
  a gap between days and event items with an inline-start rule. Buttons sit
  at the inline end of each item. Times, overlaps and `empty-day` text are
  muted.
- **Built-in controls.** After [P1](#scheduler-recipe-prerequisites), the
  Reschedule and Select buttons and every editor control are themed by
  their own recipe classes, so `scheduler.css` restyles no button, input,
  field or dialog. It adds only what the scheduler owns. The editor form
  gets a token gap, and the recipe lays out the Date row (the date input
  and its picker trigger on one line) through
  `[data-scheduler-part='date-field']`, because no field-control class
  wraps them. `reschedule-error` gets the danger tone and
  `draft-overlaps` the info tone, set through the inline alert recipe's
  input custom properties (`--ghost-inline-alert-background`,
  `--ghost-inline-alert-border-color` and `--ghost-inline-alert-foreground`),
  as the board recipe does for its notices, so import order does not matter.
  (Updated 2026-12-24, additive: `scheduler.css` paints each event's
  Reschedule and Select as neutral outline buttons, with a transparent fill,
  the `action.neutral.border` border and `action.neutral.bg` text, set only
  through the button recipe's zero-specificity `--ghost-button-*` inputs, so
  per-event controls never outweigh the page's primary action while the
  editor's Save stays solid and a consumer rule still wins.)
  (Updated 2026-12-30, additive: the editor's Cancel, and Close in its place,
  has the same outline look.)
- **Targets.** Reschedule and Select buttons keep at least a 24×24 CSS pixel
  target and grow to 44×44 under `pointer: coarse`. In a block too short
  for them, the buttons are reached in the details panel, so the small
  button size never clips inside the block.
- **Forced colors.** Under `forced-colors: active`, event blocks, the
  selected interval, and the now, day-start and clock-change lines are drawn
  with borders in system colors. The selected interval, which is a tinted
  fill on screen, gets a border. Focus uses `Highlight`.
- **Print.** One `@media print` block. The timeline and agenda drop their
  maximum block size and scrolling, so every hour and day prints. Event
  fills use `print-color-adjust: exact`, and the Reschedule and Select
  buttons are hidden. The editor is already hidden by the
  [theme print defaults](../themes/default.md#print). Paged printing with
  repeated headings is out of scope. The guide recommends the agenda for
  printing long ranges, because it flows in normal layout; the build records
  whether each browser fragments the absolutely positioned timeline cleanly.
- **Motion.** The recipe does not animate. Drag previews follow the pointer
  without transitions.
  (Updated 2027-01-02: the recipe has the times for the
  [motion of 0.12.0](#scheduler-0-12-look). Drag previews still follow the pointer.)

### Evidence {#scheduler-recipe-evidence}

- Visual reference tests of the `scheduler/team-calendar` and
  `scheduler/clock-change-week` fixtures with the recipe at each density, in
  light and dark, at 1280 and 390 CSS pixels, in `dir="rtl"` and under forced
  colors. In view: a selected event, a pending event, a rejected move, a
  previewing drag, overlapping lanes, a focused short event with its details
  panel, a clipped event, both clock-change directions, the now marker, the
  selected interval, the agenda view and the open editor.
- Browser tests that a drag works with the recipe alone (the hour size
  resolves) and that `PageDown` moves by one visible timeline height at
  every density.
- A print-emulation test of a one-day and a seven-day range: every hour and
  event prints, fills print, and no button prints.
- An axe scan of the themed timeline, the agenda and the open editor, and a
  check in every flagship palette and mode of event text against its fill
  (4.5:1) and of the focus ring, event borders and the now, day-start and
  clock-change lines against the surface (3:1).
- A static test that every rule is in the `ghostvue-theme` layer with zero
  specificity and that `--ghost-scheduler-gutter` is read but never
  declared, and a test that a consumer rule with a single class selector
  overrides a recipe declaration, including the hour size.
- A bundle budget entry for `recipes/scheduler.css`, set by the `pnpm
size:write` rule (measured gzip plus 10%, rounded up to the next 100 bytes).
  The shared example block measures about 1.8 kB minified gzip; with theme
  scopes, forced-colors and print rules the recipe is expected to stay under
  3,500 bytes of minified gzip, close to the Gantt recipe; a larger measurement
  needs review against this amendment. A minor Changeset for `@ghostvue/themes`.
- Docs: the guide's introduction and [styling
  section](/components/scheduler#advanced-styling) lead with the import. The
  three examples drop their shared block and keep only their toolbar layout. The
  consumer CSS stays documented as the path for apps that do not use
  `@ghostvue/themes`. The [theme print defaults](../themes/default.md#print)
  stop calling the Gantt recipe "the one exception" with its own print rules,
  and name the scheduler recipe too.

## Out-of-range draft note amendment (approved) {#scheduler-out-of-range-note-amendment}

> [!IMPORTANT]
> **Approved 2026-12-23** on behalf of @zprue743 under the maintainer's
> standing delegation for reviewed specs, after an independent review whose
> recommended changes were all applied; the changes and this approval are
> recorded in [PR #951](https://github.com/zprue743/ghostvue/pull/951). The
> proposed answers to both [review
> questions](#scheduler-out-of-range-note-questions) are accepted.
> **Implemented**, with one correction found while building it: a click on
> Save or Cancel commits the field at the click, not at the press (see
> [Announcement](#scheduler-out-of-range-note-announcement)). When the Reschedule editor's draft starts outside the visible
> `range`, the editor shows a note under the fields and Save still sends the
> request. The note never blocks, clamps or corrects anything. It adds one
> member to the exported `SchedulerMessages` type and no prop, event, slot or
> exposed member, so the implementation carries a minor Changeset for
> `@ghostvue/vue`.

### Problem {#scheduler-out-of-range-note-problem}

The editor keeps the draft's date when only Start time changes, which is what
lets a planner keep a clock reading on another date
([Snapping](#scheduler-snapping)). On a range that crosses midnight, the same
rule produces a move nobody meant. Take an overnight timeline from 6:00 PM on
Tuesday, June 8, 2027 to 6:00 AM on Wednesday, June 9, with an event from
1:15 AM to 2:15 AM on June 9. The planner wants it at 10:15 PM the same night
and changes only Start time to 10:15 PM. The Date field still reads June 9,
so the draft is 10:15 PM on Wednesday, June 9: a day late, and more than 16
hours after the end of the timeline.

Nothing in the editor shows this. The end preview reads "Ends 11:15 PM. 1
hour.", which looks right, and the overlap note is empty here: outside the
range it can name only a shown event that is clipped at the range end and
still running at that time. A drag could not produce this start, because a
drag is clamped to the range ([Range clamping](#scheduler-snapping)), but the
editor has no range restriction. If the application accepts the request, the
event leaves the view and the scheduler announces `movedOutOfView` ("Batch run
moved. It is no longer shown."). That wording is neutral on purpose: the
scheduler cannot tell a move outside the range from filtering or deletion
([State model](#state-model)). So the planner first learns of the mistake
after it is saved, and not where it went.

### Decision {#scheduler-out-of-range-note-decision}

The direction is a non-blocking note:

- The editor shows a note under the fields while the draft would request a
  start outside `range`. The note names the draft's start date and time and
  says it is outside the times shown.
- Save is unchanged. A valid, changed draft is sent with the same payload as
  without the note, and the application's outcome decides what happens, as
  today.
- One new message member, `draftOutsideRange`. No new prop, event, slot,
  exposed member or `data-*` state attribute.

Alternatives not taken:

- **Block Save** for a start outside the range. This would make a legitimate
  move (to next week, or before the range on purpose) impossible from the
  editor, and decide availability for the application, which owns it.
- **Clamp the draft** to the range, as dragging does. This would change a
  typed value silently, which the editor never does
  ([Typed times](#scheduler-typed-times)).
- **A one-click correction**, such as an action that moves the draft to the
  same clock reading inside the range. It needs a rule for which date to pick
  (the nearest occurrence, or the reading's first date in the range), a new
  control and its own focus behavior, and the planner can already fix the
  date in the Date field. It can be added later without a break.

### Public API {#scheduler-out-of-range-note-api}

One member is added to `SchedulerMessages`, after `draftOverlaps`. The
`messages` prop keeps its `Partial<SchedulerMessages>` type, so an application
that overrides only some members needs no change.

```ts
export interface SchedulerMessages {
  // … every existing member, unchanged …
  /**
   * Note under the fields while the draft starts outside `range`. Never
   * blocks. "Starts Wednesday, June 9 at 10:15 PM, outside the times shown."
   */
  draftOutsideRange: (
    proposed: SchedulerInterval,
    format: SchedulerFormat,
  ) => string
}
```

- **Default English text.**
  `` `Starts ${format.date(proposed.start)} at ${format.time(proposed.start)}, outside the times shown.` ``
  It names the date because the date is usually what is wrong: in the
  overnight case the time is the one the planner typed. `format.time` adds the
  offset and occurrence to a repeated reading ("Starts Sunday, November 7 at
  1:30 AM (UTC-6, second), outside the times shown.") and follows the
  `locale`'s hour cycle, as every clock the scheduler writes does
  ([Time model](#scheduler-time-model)).
- **Arguments.** `proposed` is the interval Save would request, the same
  value the end preview receives, in the display zone. `format` is the
  scheduler's `SchedulerFormat`.
- **Wording.** The text states where the draft starts and nothing else. It
  does not say the event will be hidden, moved away or deleted, because the
  application may accept and extend `range`, accept other times, or reject.
  The neutral `movedOutOfView` and `noLongerShown` wording is unchanged.

### When the note appears {#scheduler-out-of-range-note-when}

"Outside the range" means the proposed start instant is before `range.start`
or at or after `range.end` (`end` is exclusive, as everywhere in the
scheduler). Instants are compared with `compare()`, never by their fields.
The end of the proposed interval is not considered: a clipped proposal (a
start before `range.start` with its end inside the range) shows the note even
though the event would stay shown, because its start is still outside the
times shown, as the decision requires.

- **Editing.** The note is shown when all of these hold:
  1. `range` is valid (`range.end` is after `range.start`);
  2. the draft names one instant, so the end preview is shown: a unique
     reading, or a repeated reading with an occurrence chosen;
  3. that instant differs from the event's authoritative start, so Save
     would send a request; and
  4. that instant is outside the range.
- **Pending (open).** The note is shown while the requested start (the
  `proposed.start` of the outstanding request, which the disabled fields
  show) is outside the current `range`. Condition 3 does not apply: an
  optimistic update can make the authoritative start equal to the requested
  one, and the note must not vanish mid-request. A request that changes only
  the [length](#scheduler-additions-resize) proposes no other start, so it
  shows no note.
- **Updated with the end preview.** The note is recomputed whenever the end
  preview's draft instant changes: when Start time loses focus with text in
  it, when the Date field commits a date, and when an occurrence is chosen.
  Typing does not update it, so nothing changes while the planner is
  mid-entry ([Typed times](#scheduler-typed-times)). It is also recomputed
  when `range`, `timeZone` or the event's authoritative times change, and
  when the editor returns from Pending to Editing after a rejection.
- **Clears** as soon as any condition stops holding: the planner changes the
  date or time to a start inside the range, or back to the authoritative
  start; the draft stops naming one instant (an emptied or skipped Start
  time, or a repeated reading without a choice); or the application changes
  `range` so it contains the start. It also goes when the editor closes.

Cases this pins down:

| Case (overnight range 6:00 PM June 8 to 6:00 AM June 9)                                              | Note                                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Editor opened on the 1:15 AM event, untouched                                                        | No                                                                                                                                                           |
| Start time changed to "10:15 PM", typed but not yet blurred                                          | No (not classified yet)                                                                                                                                      |
| Start time "10:15 PM" blurred; Date still June 9                                                     | Yes: "Starts Wednesday, June 9 at 10:15 PM, outside the times shown."                                                                                        |
| Then Date committed as June 8                                                                        | No                                                                                                                                                           |
| Start time "5:30 AM" on June 9 (the interval ends 6:30 AM, past `range.end`)                         | No: the start is inside, and the event stays shown, clipped at its end                                                                                       |
| Start time "6:00 AM" on June 9 (exactly `range.end`)                                                 | Yes                                                                                                                                                          |
| Start time "5:30 PM" on June 8 (ends 6:30 PM, inside the range)                                      | Yes, though the event stays shown, clipped at the range start; the overlap note also lists any shown event from 6:00 PM, and an acceptance announces `moved` |
| Start time "6:00 PM" on June 8 (exactly `range.start`)                                               | No                                                                                                                                                           |
| An event clipped at the range start (5:00 PM to 7:00 PM June 8), untouched or edited back to 5:00 PM | No: Save would send nothing                                                                                                                                  |
| The same clipped event edited to 4:00 PM June 8                                                      | Yes                                                                                                                                                          |
| Note shown, then the application changes `range` to include the draft's start                        | Clears, without an announcement                                                                                                                              |

### Rendering and relationships {#scheduler-out-of-range-note-rendering}

- **Element.** A `GhostInlineAlert` with `announce="off"`,
  `data-tone="warning"` and `data-scheduler-part="draft-outside-range"`,
  rendered after the end preview (`ends-at`) and the overlap note
  (`draft-overlaps`), and before the rejection alert (`reschedule-error`). So
  it sits directly under the fields with the other draft notes. The warning
  tone marks it as advice. It is never the danger tone, which the rejection
  alert uses, and color is not its only cue: the text says what it is.
- **Save's description.** Save's `aria-describedby` lists, in order, the end
  preview, the overlap note, this note and the rejection alert, each only
  while it is rendered. Focusing Save after a field reads the note with the
  end preview, before the planner sends the request.
- **Not a field error.** The note is not rendered by `GhostFieldError`, does
  not set `aria-invalid` or `invalid` on the Date or Start time field, is not
  added to their `aria-describedby`, and never receives focus. Save never
  moves focus to it. The fields are valid: the request is still one the
  planner may send.
- **Styling hooks.** `draft-outside-range` is added to the
  `data-scheduler-part` list in
  [Rendering and customization](#rendering-and-customization). No state
  attribute is added. The [themed recipe](#scheduler-themed-recipe-amendment)
  needs no change: the inline alert recipe already themes `data-tone="warning"`.

### Announcement {#scheduler-out-of-range-note-announcement}

- **When it appears after the planner commits a field.** If Start time
  losing focus or a Date commit makes the note appear, or changes its text,
  the scheduler sends the note's text once through the editor's polite status
  element, combined in order with any other message sent there in the same
  tick, as outcomes are ([Async behavior](#async-behavior)). This is a polite
  status message, not an alert, and not assertive like a field error,
  because nothing is wrong with the draft. The planner hears it as they
  leave the field, without having to find it. A date chosen in the calendar
  commits as the calendar closes. Its message is sent after the editor is
  interactive again (the calendar's modal layer keeps the editor inert
  while it is open), so the message is not lost with the calendar.
- **Occurrence choices.** A choice that makes the note appear is announced
  once, as above, because `Enter` in the occurrence group saves without
  focus reaching Save. After that, each arrow key in the group changes only
  the note's offset and "first" or "second". Announcing each would talk
  over the radio group's own reading, so those changes are silent and are
  read in Save's description.
- **Not announced** when the note clears, when it stays the same, when Save
  validates, when the editor opens, when it enters Pending (an `Enter`
  commit's own announcement, below, still stands), or when it appears,
  changes or clears because `range`, `timeZone` or the event's times changed.
  Those changes come from the application, which already knows; a change to
  the event's times is announced as `changedElsewhere` with `reviewDraft`
  ([Editor](#scheduler-editor)). Except when it has cleared, the note is
  still visible and in Save's description.
- **No stale status text.** When the note clears, or its text changes
  without an announcement, and the editor's status element still holds the
  note's earlier text, the scheduler empties the status element. Emptying it
  is not announced. A screen reader that reads through the dialog therefore
  never finds a note that no longer applies. Any other message in the status
  element is left alone.
- **`Enter` that commits and saves.** `Enter` in Start time or the Date field
  commits the field and then acts as Save in one keystroke, and the scheduler
  does not hold the request back. So on this path the note never comes
  before the request. If the commit makes the note appear, the note is
  rendered and sent to the status element as above while the request is
  already outstanding, and both stay while the editor is Pending. When the
  outcome settles in the same tick (a synchronous outcome, or a promise that
  is already resolved), the editor closes or returns to Editing before the
  browser paints: on an acceptance the planner neither sees nor hears the
  note, only the outcome, and on a rejection the note is shown with the
  reason and only the reason is announced. A click on Save straight from
  the field also sends the request without a pause; the click commits the
  field, so the note appears with the request. The press itself leaves focus
  in the field: a note that appeared at the press would move Save out from
  under the pointer, and the release would miss it. A press on Cancel does
  the same. An application that must not accept
  such a move unnoticed rejects it with a reason or extends `range`; the
  guide says so. An outcome announced later replaces the note in the status
  element. Which outcome message follows is unchanged: an accepted interval
  that no longer intersects the range gets `movedOutOfView` ("It is no
  longer shown."), and an accepted clipped interval (a start before
  `range.start` with its end inside the range) is still shown, so it gets
  `moved`.
- **Assistive technology table.** One row is added to
  [Assistive technology expectations](#assistive-technology-expectations):
  "Draft start classified outside the range (Start time blur, date commit, or the occurrence choice that first shows the note) |
  `draftOutsideRange`, polite, through the editor's status element."

### What does not change {#scheduler-out-of-range-note-unchanged}

- **Save and the request.** Validation order, the untouched-draft rule, the
  single call to `requestReschedule`, its payload, and the editor's states are
  unchanged. A start outside the range is not a validation error. An
  application that must refuse such moves rejects the request with a reason,
  as for any other policy.
- **Dragging.** [Range clamping](#scheduler-snapping) is unchanged, and the
  drag preview gets no note. A drag of an event inside the range cannot reach
  a start outside it. A clipped event keeps its clamp bounds, so a drag can
  leave its start before the range, as today, without a note.
- **Editor range restriction.** The editor still has none. The note informs
  and never clamps or adjusts the date or time.
- **Shown set and wording.** "Shown" keeps its meaning, and `movedOutOfView`,
  `noLongerShown` and `moveCanceled` keep their text and their triggers. The
  scheduler still cannot tell a move outside the range from deletion, and the
  note does not suggest otherwise.
- **Overlap note.** Unchanged. It is still computed from the whole proposed
  interval against the whole authoritative times of the shown events,
  including the part of a clipped event that lies outside the range. For an
  interval that does not intersect the range it is usually empty, and the
  out-of-range note is what tells the planner why. It is not always empty: a
  draft at 10:15 PM on June 9 overlaps a shown event that runs from 4:00 AM
  to 11:30 PM on June 9 (clipped at the range end), and then both notes are
  shown. For a clipped proposal (a start before `range.start` with its end
  inside the range) it can list shown events the interval overlaps, and the
  two notes are shown together, in the order given under
  [Rendering and relationships](#scheduler-out-of-range-note-rendering).

### Compatibility {#scheduler-out-of-range-note-compatibility}

- The `messages` prop is `Partial<SchedulerMessages>`, so passing messages is
  unaffected. An application that declares a complete `SchedulerMessages`
  object by type (for example a full translation typed
  `const fr: SchedulerMessages = { … }`) gets a type error until it adds
  `draftOutsideRange`. An application that overrides every member as a
  partial object gets the English default for the new note until it adds a
  translation. The component is `experimental`; the minor Changeset for
  `@ghostvue/vue` must name the new member and say both things.
- SSR and hydration are unaffected: the editor is never server-rendered.
  Touch, RTL and performance are unaffected: the note is one comparison per
  draft instant, and it is laid out by the existing editor form.
- This amendment is documentation only and needs no Changeset.

### Review questions {#scheduler-out-of-range-note-questions}

Resolved 2026-12-23: both proposed answers are accepted as written.

#### Announce the note, or only describe Save {#scheduler-out-of-range-note-question-announce}

The overlap note is never announced; it is only part of Save's description
([Typed times](#scheduler-typed-times)). The out-of-range note is announced
once when a field commit or an occurrence choice makes it appear.

- **Proposed answer: announce it, politely.** The mistake it reports is easy
  to miss and expensive to save, and Save's description is read only when
  focus lands on Save after the note appeared. A Date commit moves focus to
  the calendar button or keeps it in the field, `Shift+Tab` leaves Start
  time away from Save, and a screen reader can be set not to read
  descriptions, so on those paths a description alone is never heard. The
  announcement is polite and once per change, so it does not interrupt
  typing or repeat. It is not a warning before the request for a planner who
  saves with `Enter` in the field: there the request is sent in the same
  keystroke ([Announcement](#scheduler-out-of-range-note-announcement)), and
  the announcement is heard while the request is pending, or not at all when
  the outcome settles at once. Known cost: `Tab` from Start time lands on
  Save when no occurrence field is shown, so in that one path a screen
  reader reads the note twice, once in Save's description and once as the
  status message.
- **Alternative:** describe Save only, as for overlaps. Observable
  consequence: a screen reader user hears the note only when focus lands on
  Save after it appeared, and never after an `Enter` save, even while the
  request is pending.

#### Warning or info tone {#scheduler-out-of-range-note-question-tone}

- **Proposed answer: the warning tone.** The note reports a probable mistake
  in a draft that is still valid to send, which is what the warning tone is
  for; the overlap note keeps the info tone because overlaps are often
  intended.
- **Alternative:** the info tone, like the overlap note. Observable
  consequence: on a themed page the two notes look the same, and the one
  that usually means a typo does not stand out.

### Evidence {#scheduler-out-of-range-note-evidence}

The implementation PR adds:

- **Unit tests (internal model):** the outside-the-range check is true before
  `range.start` and at or after `range.end`, false at `range.start` and just
  before `range.end`, compares instants (the same start supplied in UTC and
  in the display zone gives the same answer), and is false for an invalid
  range; the default `draftOutsideRange` text for the overnight case, for a
  repeated reading with its offset and occurrence, and with `en-GB` ("Starts
  Wednesday 9 June at 22:15, outside the times shown." or `Intl`'s
  equivalent order).
- **Vue component tests** on a new overnight fixture (range 6:00 PM June 8 to
  6:00 AM June 9, 2027, `America/Chicago`; `batch`, Batch run, 1:15 AM to
  2:15 AM June 9, editable; `handover`, Handover, 5:30 AM to 6:00 AM June 9,
  not editable), covering every row of the
  [cases table](#scheduler-out-of-range-note-when) (the clipped-event rows
  add an editable 5:00 PM to 7:00 PM June 8 event in that test) and:
  - the note is absent while typing and appears on Start time blur, on a
    Date commit, and on an occurrence choice (1:30 AM on November 7, 2027, a
    repeated reading outside the range); it clears on a fix, on an edit
    back to the authoritative start, on an emptied or skipped time, and when
    `range` grows to include the start;
  - Save with the note shown calls `requestReschedule` once with the same
    payload as an identical draft on a scheduler whose range includes it;
  - a clipped proposal (Batch run to 5:30 PM June 8, with an event added at
    6:00 PM) shows the overlap note and this note together, in that order in
    Save's `aria-describedby`; its acceptance announces `moved`, not
    `movedOutOfView`;
  - a draft wholly outside the range (Batch run to 10:15 PM June 9), with an
    event added from 4:00 AM to 11:30 PM June 9, shows the overlap note for
    that event and this note together;
  - the note stays while Pending, including after an optimistic update makes
    the authoritative start equal to the requested one; after a rejection it
    is shown again for the kept draft;
  - `data-scheduler-part="draft-outside-range"` and `data-tone="warning"` on
    the alert; Save's `aria-describedby` order (end preview, overlap note,
    this note, rejection alert); no `aria-invalid` on either field, and the
    note's ID is not in either field's `aria-describedby`;
  - the editor's status element receives the note once when a Start time blur,
    a Date commit or an occurrence choice makes it appear, and again when a
    blur or Date commit changes its text; when the note clears, or a later
    occurrence choice changes its text, the status element is emptied if it
    still holds the earlier text and is left alone if it holds another
    message; nothing when it stays the same, or when a `range`, `timeZone` or
    event-time change shows, changes or clears it; with a pending outcome,
    `Enter` in Start time announces it and sends the request; with an outcome
    that settles in the same tick, `Enter` sends one request and only the
    outcome is announced (`movedOutOfView` on an acceptance; on a rejection
    the reason, with the note shown beside it);
  - choosing a day in the calendar that puts the start outside the range
    shows the note, and the status element receives it after the calendar
    has closed and the editor is no longer `inert`;
  - a `timeZone` change rewrites the note's text in the new zone and keeps it
    shown;
  - a `messages.draftOutsideRange` override replaces the text, and the
    existing `fr-FR` all-messages test overrides it, so no English word
    appears with the note shown.
- **Type test:** `draftOutsideRange` is a member of `SchedulerMessages` with
  the signature above, and `messages` still accepts an object without it.
- **Keyboard walkthrough (Playwright, `chromium-e2e`)** on the new
  `scheduler/overnight-shift` example, asserting real focus with
  `toBeFocused()`, the note's visibility and text, the editor's status
  element, and the request at each step:
  1. `Tab` enters the timeline on Batch run. `Enter` opens "Reschedule
     Batch run" with focus in the Date field (2027-06-09); no note.
  2. `Tab` past the date picker trigger to Start time, replace its text with
     `10:15 PM`, and press `Tab`. Focus is on Save. The note reads "Starts
     Wednesday, June 9 at 10:15 PM, outside the times shown.", it is in
     Save's `aria-describedby`, the editor's status element has the same
     text, and neither field has `aria-invalid`. No request yet.
  3. `Shift+Tab` back to the Date input, replace its text with `2027-06-08`,
     and press `Tab` to commit. The note is gone and the status element is
     empty. `Tab` to Save and press `Enter`: one request with
     `proposed.start` 10:15 PM on June 8. The example accepts; focus returns
     to Batch run's row at its new place, and `moved` is announced.
  4. `Enter` reopens Batch run (Date 2027-06-08). In Start time, replace the
     text with `5:00 PM` and press `Enter`. The same keystroke commits the
     time and sends one request for 5:00 PM on June 8; nothing blocks it.
     While the request is outstanding, the pending editor shows the note
     ("Starts Tuesday, June 8 at 5:00 PM, outside the times shown.") and its
     status element has the same text. The example then accepts, the editor
     closes, `movedOutOfView` ("Batch run moved. It is no longer shown.") is
     announced, and focus recovers to Handover's row.

  The test is added to the manifest's automated keyboard evidence for
  `Enter`, `Tab` and `Shift+Tab`, so `pnpm keyboard-evidence` covers it. The
  axe scan gains the editor with the note shown.

- **Screen reader notes.** The NVDA + Firefox and VoiceOver + Safari checks
  in the [test plan](#test-plan) add: leaving Start time with an
  out-of-range draft speaks the note as a polite status message, without
  interrupting the field or button being read (and, when focus lands on
  Save, also in Save's description, the known cost in the
  [first review question](#scheduler-out-of-range-note-question-announce));
  the fields are not announced as invalid; fixing the date is silent; and
  choosing an out-of-range date in the calendar speaks the note after focus
  returns to the calendar button. Recorded with the existing manual review
  before the manifest becomes `stable`; no new manual gate.
- **SSR:** no new test; the editor is never server-rendered.
- **Docs:** a new executable example `examples/scheduler/overnight-shift.vue`
  (the overnight fixture, accepting every move after a short delay, as the
  team calendar example does, and extending nothing), listed in the manifest's
  `examples`; a guide section after [Wire `requestReschedule` to a
  save](/components/scheduler#request-reschedule) that walks through the
  overnight case, shows the note, explains that Save still sends the request,
  and shows an application that rejects or extends `range` when it needs to;
  the guide's [Accessibility](/components/scheduler#accessibility) list gains
  the polite announcement. The manifest's `messages` description,
  `draft-outside-range` in its styling hooks, and the generated API tables are
  regenerated.

## Overlap predicate and event attributes amendment (approved) {#scheduler-overlap-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-23.** The amendment text merged in
> [PR #951](https://github.com/zprue743/ghostvue/pull/951), after an independent
> review, is accepted as written, including the proposed answers to the review
> questions. **Implemented.** The approval was design approval only: it
> assigned no implementation release and was not merge approval of any
> implementation.
>
> The amendment adds two optional hooks to the existing `GhostScheduler`. One
> is a predicate that says whether two events count as overlapping, and it
> drives both the lanes and the "Overlaps" text. The other marks an event's
> root element for styling from the event record. It adds two optional props
> and two exported types to `@ghostvue/vue`, and no event, slot, exposed
> member, message or `data-*` state attribute, so the implementation carries a
> minor Changeset. Approval narrowed two [non-goals](#non-goals) as stated
> below.

### Problem {#scheduler-overlap-problem}

An application that plans two resources on one timeline, such as two
telescopes, puts both resources' events in one `events` array. Every pair of
shown events whose times intersect then overlaps
([Consumer data](#consumer-data)), whatever resource it belongs to:

- **Lanes move.** Lanes are assigned per group of transitively overlapping
  events, so one resource's events change lane as the other resource's
  events come and go. In the [two-resource fixture](#scheduler-overlap-fixture)
  North deep field is in lane 0 and North calibration in lane 1, while South
  comet watch is in lane 1 and South survey in lane 0. No lane belongs to a
  resource.
- **Overlaps are misreported.** The Overlaps cell, the agenda's overlaps
  line, the editor's overlap note, the drag preview and the `moved`
  announcement name events on the other resource. North deep field's row
  reads "Overlaps South comet watch and North calibration", and for this
  application only North calibration is a conflict. A screen reader user
  hears cross-resource conflicts on rows and after moves.
- **Resources are awkward to tell apart.** Apart from `data-event-id`, the
  scheduler sets no attribute that comes from the record. Today an
  application can color or mark the event blocks by resource only by
  replacing the `event` slot content with its own marked element and
  selecting the positioned row from it with `:has()`, for example
  `[data-part='row']:has([data-resource='north'])`. That works, but it needs
  the slot replaced for every event and ties the row's styling to slot
  markup.

Resource rows are a recorded [non-goal](#non-goals), and the booking-policy
non-goal says overlaps are "displayed and described as supplied, never
judged". A full resource layout (a resource key and one column per
resource) is a new layout mode and is not part of this amendment.

### Decision {#scheduler-overlap-decision}

The maintainer chose two small hooks:

- **`countsAsOverlap`**, an optional predicate. The scheduler still decides
  whether two events' times intersect. The predicate can only say that an
  intersecting pair does **not** count. Its answer drives the lanes, the
  Overlaps text in both views, the editor's overlap note, the drag preview,
  `data-overlapping`, the `overlaps` slot prop and the `moved` announcement,
  all from one relation.
- **`eventAttrs`**, an optional function that returns a `class` and `data-*`
  attributes for an event. The scheduler renders them on the event's root
  element in each view. It never lets them replace an attribute the
  scheduler owns.

Alternatives not taken:

- **No change, one scheduler per resource.** Two schedulers give two grids,
  two Tab stops, two zone labels and two editors, and a planner cannot see
  both resources against one axis.
- **A grouping key** (`overlapGroup: (event) => string`) instead of a
  pairwise predicate. A key is cheaper, but it cannot say that a shared
  event, such as maintenance that closes both telescopes, overlaps events on
  both resources, or that a tentative hold overlaps nothing. The predicate
  covers what a key does: `(a, b) => a.resource === b.resource`.
- **Resource columns** (a `resource` key, one column and heading per
  resource). A new layout mode with its own keyboard model. Not taken.
- **Arbitrary attributes or inline style** on the event root. See
  [Event attributes](#scheduler-overlap-attrs) and the
  [second review question](#scheduler-overlap-question-attrs).

### Public API {#scheduler-overlap-api}

Two types are exported from `@ghostvue/vue` with the other scheduler types:

```ts
/**
 * Whether two shown events whose times intersect count as overlapping.
 * Called only for pairs whose intervals intersect; return `false` to say
 * that the pair does not overlap, for example because the events belong to
 * different resources. Must be pure, synchronous and symmetric, and should
 * decide from fields other than the times.
 *
 * Timeline lanes follow the same answers. Two events that share time and do
 * not count as overlapping can get the same lane, so the timeline draws one
 * over the other until application CSS, keyed by `eventAttrs`, places them
 * apart.
 */
export type SchedulerOverlapPredicate<
  TEvent extends SchedulerEvent = SchedulerEvent,
> = (a: TEvent, b: TEvent) => boolean

/**
 * Attributes for an event's root element: the timeline row and the agenda
 * item. Only `class` and `data-*` names are accepted, and the scheduler's
 * own `data-*` names are protected (see "Event attributes").
 */
export interface SchedulerEventAttrs {
  readonly class?:
    string | readonly string[] | Readonly<Record<string, boolean>> | undefined
  readonly [name: `data-${string}`]:
    string | number | boolean | null | undefined
}
```

Two props are added to [Props and configuration](#props-and-configuration):

| Prop              | Type                                                  | Default     | Contract                                                                                                                                                           |
| ----------------- | ----------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `countsAsOverlap` | `SchedulerOverlapPredicate<TEvent>`                   | `undefined` | Narrows which intersecting pairs overlap. Without it, every intersecting pair overlaps, as today. See [Overlaps under the predicate](#scheduler-overlap-relation). |
| `eventAttrs`      | `(event: TEvent) => SchedulerEventAttrs \| undefined` | `undefined` | Styling attributes for each shown event's root element. See [Event attributes](#scheduler-overlap-attrs).                                                          |

- Both are typed against the component's `TEvent`, so an application's own
  fields (`event.resource`) are typed in the callbacks without a cast, as
  in the `event` slot.
- The `overlaps` member of `SchedulerEventSlotProps` keeps its type. Its
  description becomes "Titles of the other shown events that overlap the
  shown times, as `countsAsOverlap` decides."
- `--ghost-scheduler-lanes` keeps its name. Its description becomes "the lane
  count of the event's overlap group", which is what it is today.

### Overlaps under the predicate {#scheduler-overlap-relation}

- **The relation.** Two shown events **overlap** when their intervals
  intersect (each starts before the other ends, `end` exclusive, compared as
  instants over their whole authoritative times, as today) **and**
  `countsAsOverlap` does not return `false` for them. Without the prop the
  second condition always holds, so the relation is exactly today's.
- **When it is called.** The predicate is called only after the scheduler
  has found that two intervals intersect, so it cannot make two events
  overlap that do not share time. For the layout it is called once per
  unordered pair of shown events whose intervals intersect, with the
  earlier event in display order first, and the answer is used for both
  events. So an asymmetric predicate cannot produce one-sided overlap text.
- **Drafts and drag previews.** For the editor's overlap note and the drag
  preview, the scheduler checks the proposed interval against each other
  shown event, and calls the predicate as `(moved, other)` for each one it
  intersects. `moved` is the event's own record, which still carries its
  authoritative times, not the proposed ones. This is why the predicate
  should decide from fields other than the times. `moved` can be the later
  event in display order, so with an asymmetric predicate the draft note can
  disagree with the rows; the scheduler does not check symmetry.
- **Answers.** Only `false` removes an overlap. Any other return value
  counts as overlapping, and development builds warn once. If the predicate
  throws, the pair counts as overlapping and development builds log the
  first error per layout. A failing predicate therefore reports too much,
  never too little.
- **Reactivity.** The predicate runs inside the layout computation, which
  today is recomputed when `events`, `range` or `timeZone` change. It is
  also recomputed when `countsAsOverlap` is replaced and when a reactive
  field the predicate reads changes, such as an event's `resource`. A new
  function on every parent render, such as an inline arrow function in the
  template, recomputes the layout on every render; the guide recommends
  defining the predicate once.
- **SSR.** The predicate runs on the server and the client and must return
  the same answers, so server and client lanes agree.

### Lanes {#scheduler-overlap-lanes}

- **Overlap groups.** An overlap group is a set of shown events connected
  through the overlap relation, directly or through other events. Without
  the predicate these are today's groups of transitively overlapping events.
- **Assignment.** Each group is laid out on its own. Its events are placed in
  display order, and each takes the lowest lane not held by an earlier event
  of the same group that it overlaps. The group's lane count is its highest
  lane plus one, and every event in the group gets that count as
  `--ghost-scheduler-lanes`. The assignment is deterministic for the same
  input and predicate answers, so server and client agree.
- **Without the predicate, nothing changes.** Events are sorted by start, so
  an earlier event in a lane that intersects a new event is always that
  lane's last occupant. "The lowest lane not held by an earlier overlapping
  event" is then today's "lowest free lane", and the highest lane plus one is
  today's maximum concurrency. The evidence includes a test that every
  existing fixture lays out identically with no predicate and with
  `() => true`.
- **With the predicate**, a group's lane count can exceed the largest number
  of its events that all overlap one another, because lanes are assigned
  greedily in display order and a predicate need not describe an interval
  relation. It never exceeds the largest number of the group's events that
  share an instant. For example, take A and B from 9:00 to 11:00 AM, C from
  9:00 AM to 12:00 PM and D from 10:00 AM to 1:00 PM, with a predicate under
  which only A and D, B and C, and C and D overlap. The lanes are 0, 0, 1
  and 2: three lanes, though no three of the events overlap one another.
  Lanes stay deterministic.
- **Events that share time but do not overlap** are not kept apart. They
  are in different groups, or in one group without overlapping each other,
  so both can get the same lane and the same horizontal space: in the
  fixture, South comet watch and North deep field are both in lane 0. The scheduler does not move them apart: that is
  the point of the predicate, and it is what keeps a resource's events from
  changing lane. The application places them apart with its own CSS, keyed
  by [`eventAttrs`](#scheduler-overlap-attrs). The
  [two-resource example](#scheduler-overlap-evidence) gives each resource
  half of the event column and lays out each resource's lanes inside its
  half from the public `--ghost-scheduler-lane` and
  `--ghost-scheduler-lanes` variables. The
  [first review question](#scheduler-overlap-question-lanes) records the
  tradeoff.
- **Stacking when events share space.** DOM order is display order, so
  without other rules the later event is drawn over the earlier one. The
  [themed recipe's stacking](#scheduler-recipe-contract) is unchanged and
  already draws a row with focus above every row that is not previewing, and
  the previewing row on top, so the focused row is never covered by another
  row (WCAG 2.4.11 Focus Not Obscured). Consumer CSS without the recipe must
  do the same; the guide says so.
- **Dragging.** Lanes of other events still do not change during a drag,
  and the dragged row keeps its lane. Horizontal movement is still ignored.

#### Two-resource fixture {#scheduler-overlap-fixture}

`America/Chicago`, range 8:00 AM to 2:00 PM on Tuesday, June 8, 2027. Each
event has `resource: 'north' | 'south'`, and every title names its resource.
All four are editable.

| ID   | Title             | Resource | Times                |
| ---- | ----------------- | -------- | -------------------- |
| `n1` | North deep field  | north    | 9:00 AM to 11:00 AM  |
| `s1` | South comet watch | south    | 9:30 AM to 10:30 AM  |
| `n2` | North calibration | north    | 10:30 AM to 11:30 AM |
| `s2` | South survey      | south    | 11:00 AM to 12:00 PM |

Display order is `n1`, `s1`, `n2`, `s2`. The intersecting pairs are
(`n1`, `s1`), (`n1`, `n2`) and (`n2`, `s2`); back-to-back pairs such as
`s1` and `n2` do not intersect.

| Event | Today: lane / lanes | Today: Overlaps                                    | `(a, b) => a.resource === b.resource`: lane / lanes | Overlaps                     |
| ----- | ------------------- | -------------------------------------------------- | --------------------------------------------------- | ---------------------------- |
| `n1`  | 0 / 2               | "Overlaps South comet watch and North calibration" | 0 / 2                                               | "Overlaps North calibration" |
| `s1`  | 1 / 2               | "Overlaps North deep field"                        | 0 / 1                                               | empty                        |
| `n2`  | 1 / 2               | "Overlaps North deep field and South survey"       | 1 / 2                                               | "Overlaps North deep field"  |
| `s2`  | 0 / 2               | "Overlaps North calibration"                       | 0 / 1                                               | empty                        |

With the predicate it is called three times, as `(n1, s1)`, `(n1, n2)` and
`(n2, s2)`. `n1` and `n2` form one group; `s1` and `s2` are each a group of
one. `data-overlapping` is set on `n1` and `n2` only.

### Keyboard order and focus {#scheduler-overlap-keyboard}

- **Order is unchanged.** Rows, agenda items and keyboard order still follow
  display order (start, end, then `events` order), which does not depend on
  lanes or on the predicate. `ArrowDown` from North deep field goes to South
  comet watch, then North calibration, then South survey, even when the
  application draws the resources in separate halves. The timeline is one
  chronological list, so a planner hears the schedule in time order across
  resources.
- `ArrowLeft` and `ArrowRight` are still not handled, and lanes are still
  not a navigation dimension. `Home`, `End`, `PageDown`, `PageUp`, `Enter`,
  `F2`, `Space` and `Escape` are unchanged. `aria-rowindex` is unchanged.
- **Focus.** A predicate change only changes lanes and text. Rows are keyed
  by event ID and are not recreated, so focus stays where it is. One row is
  added to the [state model](#state-model) table: "Any | `countsAsOverlap`
  replaced, or its answers change | Same | no | Same event by ID; lanes and
  overlap text update; nothing announced".

### Announcements and overlap text {#scheduler-overlap-announcements}

Every overlap the scheduler shows or speaks uses the relation above. No
message member is added and no message signature changes.

| Where                                                       | Under the predicate                                                                                   |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Timeline Overlaps cell (`overlaps`) and the row description | Names only events that count. Empty when none do.                                                     |
| Agenda overlaps line                                        | The same titles. The line is not rendered when none count, as today.                                  |
| `overlaps` slot prop, `data-overlapping`                    | The same titles; the attribute is set only when at least one counts.                                  |
| Drag preview Overlaps cell                                  | Events whose times intersect the preview interval and that count with `(moved, other)`.               |
| Editor overlap note (`draftOverlaps`)                       | The same rule for the draft's proposed interval. Not rendered when none count. Still never announced. |
| Acceptance (`moved`)                                        | Names the events that count at the accepted times, read after the DOM update, as today.               |

In the [fixture](#scheduler-overlap-fixture), moving South survey to 10:00 AM
intersects North deep field, South comet watch and North calibration; only
South comet watch counts. The preview cell and the draft note read "Overlaps
South comet watch", and an acceptance announces "South survey moved to
10:00 AM to 11:00 AM. Overlaps South comet watch."

- **Not announced:** a change of overlap text or lanes because the
  predicate, an event's fields or other events changed. These come from the
  application, as other external changes do, and the new text is in each
  row's description.
- Overlaps remain information. Under the predicate, the scheduler still
  never blocks, rejects or styles an overlap as a conflict; it only reports
  the pairs the application says count.

### Event attributes {#scheduler-overlap-attrs}

- **Where they go.** The result of `eventAttrs(event)` is rendered on the
  event's root element in the current view: the timeline row
  (`data-part="row"`, `role="row"`) and the agenda item
  (`data-part="item"`). Nothing is rendered on the event block, the details
  panel, the editor or the empty-state row. Application CSS reaches the
  block through the root, for example
  `[data-resource='north'] > [data-part='event']`.
- **What is accepted.** `class` and attribute names that start with `data-`.
  Values follow the scheduler's own flags: a string or number is rendered as
  text, `true` renders the attribute with an empty value, and `false`,
  `null` and `undefined` leave it out. The scheduler normalizes `false`
  itself, because Vue would otherwise render `data-x="false"`.
- **`class` is merged.** The scheduler renders no class on the row or the
  item today. The application's class is rendered with Vue's normal class
  handling, and if the scheduler adds a class there later both are kept.
- **Protected attributes.** These are never taken from `eventAttrs`. The
  scheduler drops them, keeps its own value, and development builds warn
  once per name per scheduler instance:
  - every name that is neither `class` nor `data-*`, including `id`,
    `role`, `tabindex`, `style`, `title`, `hidden`, `inert`, `draggable`,
    `lang`, `dir`, every `aria-*` attribute and every `on*` listener. They
    carry the grid semantics, the roving Tab stop, the `aria-labelledby`
    and `aria-describedby` IDs, the geometry variables, the behavioral
    inline styles and the drag listeners;
  - the scheduler's `data-*` names: `data-part`, `data-scheduler-part`,
    `data-event-id`, `data-editable`, `data-selected`, `data-pending`,
    `data-reschedule-error`, `data-overlapping`, `data-clipped-start`,
    `data-clipped-end`, `data-state`, `data-repeated`, `data-direction`,
    `data-view` and `data-day`, and every name that starts with
    `data-ghost-` (for example the root marker `data-ghost-scheduler`) or
    with `data-scheduler-`. Names are compared in ASCII lower case, as HTML
    stores them, so `data-Pending` is `data-pending`.
    They are the [styling hooks](#rendering-and-customization) that the
    recipe and consumer CSS read, so an event could otherwise look pending,
    selected or previewing when it is not;
  - any `data-*` name the scheduler adds in a later release. Such an
    addition is named in its Changeset, and the guide recommends an
    application-specific name such as `data-resource`.

  The type names only `class` and `data-*`, but TypeScript reports another
  name only where an object literal is checked against `SchedulerEventAttrs`
  directly: an annotated variable or an annotated return type. The usual
  inline callback, `(event) => ({ 'data-resource': event.resource, style: … })`,
  compiles without an error, because excess properties are not checked on a
  callback's inferred return type. Dropping the name at run time is
  therefore the guarantee for every caller, TypeScript or JavaScript, and
  the development warning is how a caller learns of it. The guide says so
  next to the `eventAttrs` example.

- **Style is not accepted.** The [public API standard](../standards/public-api.md#props-events-and-slots)
  rules out per-part style-object props, and inline style is where the
  scheduler puts the geometry variables and behavioral styles. Per-event
  colors go through application CSS keyed by a class or `data-*` value. An
  application with an open-ended set of colors maps them to a fixed set of
  classes or values.
- **When it is called.** During render, for each shown event in the current
  view, so a reactive field it reads updates the attributes. It must be pure
  and synchronous, and it runs on the server, so it must return the same
  value on the server and the client. If it throws, that event gets no
  attributes for that render, and development builds log the first error.
  A drag preview, a pending request or a rejection does not change what it
  receives: it gets the record as supplied.
- **Not a passthrough.** This is one data-driven hook on one element per
  event, not a `pt` object and not an attribute path to internal parts.
  Wrapper nesting inside the row stays private.

### Accessibility of resource marking {#scheduler-overlap-a11y}

- Classes and `data-*` attributes are not exposed to assistive technology.
  Whatever the marking shows, such as the resource, must also be in text:
  in the `title` or in the `event` slot content. Overlap text and
  announcements use titles, so the fixture's titles name their resource.
- Color must not be the only cue (WCAG 1.4.1), and event text against an
  application's fill needs 4.5:1 and block borders 3:1. This is the
  application's responsibility; the two-resource example shows one way: a
  resource label in the title, a fill and a border style per resource, and a
  visible legend.
- The scheduler adds no role, name or description for resources and no
  resource grouping in the accessibility tree. The grid stays one list of
  rows in time order ([Keyboard order and focus](#scheduler-overlap-keyboard)).

### Non-goals after the change {#scheduler-overlap-non-goals}

Two [non-goals](#non-goals) now read:

- "**Booking policy.** No availability search, suggested free slots, working
  hours, conflict prevention, capacity, or resource and room management.
  Overlaps are displayed and described, never judged: by default every pair
  of shown events whose times intersect overlaps, and an application can
  narrow which pairs count with `countsAsOverlap`, for example to events on
  the same resource. The scheduler never blocks, rejects or styles an
  overlap as a conflict. The application accepts or rejects each request."
- "**Resource rows or columns, a month grid, or week columns.** The timeline
  is one continuous column for the visible range. The scheduler has no
  resource key, resource headings or per-resource layout. An application
  that shows several resources on one timeline marks each event with
  `eventAttrs`, limits overlaps to one resource with `countsAsOverlap`, and
  places and colors the resources with its own CSS."

The other non-goals are unchanged.

### What does not change {#scheduler-overlap-unchanged}

- **Requests.** `requestReschedule`, its payload and outcomes are
  unchanged. The predicate does not reject a move and the scheduler still
  never prevents one.
- **Display order, keyboard, focus and recovery.** As above, they do not
  depend on lanes or the predicate.
- **Messages and state attributes.** No member, signature or state
  attribute is added. `data-overlapping` keeps its name and now follows the
  relation.
- **Geometry.** The variables keep their names and units. Lane values change
  only for applications that pass a predicate.
- **Themed recipe.** No change. It positions rows from the same variables.
  Application rules in unlayered CSS win over its zero-specificity rules.
- **Agenda.** No lanes; its order and markup are unchanged apart from the
  overlaps line and the event attributes.

### Compatibility {#scheduler-overlap-compatibility}

- Both props are optional, and both types are new. Without the props, markup,
  lanes, text and announcements are identical, which the evidence tests.
  The component is `experimental`; the minor Changeset for `@ghostvue/vue`
  names both props and both types.
- An application that already sets a `class` or `data-*` attribute on the
  scheduler keeps it on the root (fallthrough attributes are unchanged);
  `eventAttrs` is the only path to the event roots.
- SSR and hydration: both callbacks run on the server; the guide states that
  they must be deterministic. Touch and RTL are unaffected: lanes still run
  from the inline start.
- Performance: the predicate is called once per intersecting pair, the
  number of pairs that today's overlap text already visits, so layout stays
  O(n log n) plus the size of each overlap group. A drag preview and the
  editor's draft call it once for each shown event their interval
  intersects, each time the preview or the draft instant changes. `eventAttrs` is one call
  per shown event per render. The layout benchmark gains a predicate run on
  the performance fixture.
- This amendment is documentation only and needs no Changeset.

### Review questions {#scheduler-overlap-questions}

Resolved 2026-12-23: both proposed answers are accepted as written.

#### Lanes for events that share time but do not overlap {#scheduler-overlap-question-lanes}

- **Proposed answer: lanes follow the relation.** Events that share time but
  do not count as overlapping are laid out apart from each other's groups
  and can occupy the same space; the application places them apart with CSS
  keyed by `eventAttrs`. Observable consequence: each resource's events keep
  their lanes, and a true conflict on one resource splits only that
  resource's space. An application that passes a predicate without that CSS
  sees events drawn over one another, the focused row on top: a covered
  event can still be reached with the keyboard and by a screen reader, but
  not with a pointer or touch until the CSS places it apart. The guide and
  the predicate's TSDoc say so, and the example shows the CSS.
- **Alternative:** the predicate drives only the overlap text, and lanes stay
  time-based. Observable consequence: no event is ever drawn over another,
  but lanes still move between resources as in the
  [problem](#scheduler-overlap-problem), and an event is narrowed by events
  on another resource. This does not meet the "drives both lanes and the
  Overlaps text" direction, so it would need the maintainer to narrow it.

#### Only `class` and `data-*` on the event root {#scheduler-overlap-question-attrs}

- **Proposed answer: an allow-list of `class` and `data-*`**, minus the
  protected names. Observable consequence: an application can mark and
  color events by resource, and can neither break the grid semantics, the
  roving Tab stop or the geometry nor fake a scheduler state. Inline style
  is not accepted, so open-ended per-event colors need a fixed set of
  classes.
- **Alternative:** any attribute except a protected list, including
  `style`. Observable consequence: apps could set per-event custom
  properties directly, but the hook becomes a per-part passthrough that the
  public API standard rules out, and every attribute the scheduler adds
  later could collide with one an app already sets.

### Evidence {#scheduler-overlap-evidence}

The implementation PR adds:

- **Unit tests (internal model):**
  - every existing layout fixture (day, spring, fall, and the performance
    fixture) gives identical lanes, lane counts, groups and overlap titles
    with no predicate and with `() => true`;
  - the [two-resource fixture](#scheduler-overlap-fixture) with the
    resource predicate gives every value in its table; the predicate is
    called exactly three times with the arguments in display order, and
    never for back-to-back or non-intersecting pairs;
  - a shared event (maintenance, 10:00 to 10:15 AM, that the predicate
    says overlaps both resources) joins both resources into one group, and
    the lanes are deterministic;
  - the four-event case under [Lanes](#scheduler-overlap-lanes) gives lanes
    0, 0, 1 and 2 and a lane count of 3, the same on every run, and a
    randomized check finds no lane count above the largest number of a
    group's events that share an instant;
  - a throwing predicate counts as overlapping with one logged error per
    layout; a non-boolean answer counts as overlapping with one warning;
    only `false` removes an overlap;
  - the draft and preview overlap titles call the predicate as
    `(moved, other)` with the moved event's own record;
  - every case runs under the existing `TZ` matrix with identical results.
- **Vue component tests:**
  - the Overlaps cell, the row description, the agenda overlaps line, the
    `overlaps` slot prop, `data-overlapping`, and `--ghost-scheduler-lane`
    and `--ghost-scheduler-lanes` follow the predicate in both views;
  - the drag preview cell, the editor's overlap note and the `moved`
    announcement for South survey moved to 10:00 AM name only South comet
    watch;
  - replacing `countsAsOverlap`, and changing a reactive `resource` field,
    update lanes and text without moving focus or announcing;
  - `eventAttrs`: `class` (string, array and object) and `data-*` values are
    rendered on the timeline row and the agenda item, and not on the event
    block, the details panel, the editor or the empty row; `true` renders an
    empty value and `false`, `null` and `undefined` leave the attribute out;
    the attributes stay through a drag preview, a pending request and a
    rejection, and update when the record changes;
  - each protected group is dropped with one development warning per name
    and the scheduler's own value kept: `id`, `role`, `tabindex`, `style`,
    `title`, an `aria-*` name, an `on*` listener, each listed scheduler
    `data-*` name, and a `data-ghost-*` name;
  - a throwing `eventAttrs` leaves that event without attributes for that
    render and logs one error.
- **Type tests,** on `GhostScheduler` in a template: both callbacks infer the
  component's `TEvent`, so `event.resource` needs no cast, and an
  `eventAttrs` callback that returns `class` (string, array and object) and
  `data-resource` is accepted. An object literal annotated as
  `SchedulerEventAttrs` rejects `role`, `style` and `onClick`. The fixture
  also records that an inline callback returning `style` compiles, so the
  run-time drop stays the tested guarantee.
- **SSR:** server markup with both props on the two-resource fixture is
  identical across the `TZ` matrix and matches the hydrated client.
- **Keyboard walkthrough (Playwright, `chromium-e2e`)** on the new
  `scheduler/two-resources` example, asserting real focus with
  `toBeFocused()`: `Tab` enters the timeline on North deep field; `ArrowDown`
  visits South comet watch, North calibration and South survey in that order
  although they are drawn in two halves; `End`, `Home`, `PageDown` and
  `PageUp` follow display order; `ArrowLeft` and `ArrowRight` do nothing;
  `Enter` on South survey opens the editor, a Start time of `10:00 AM`
  shows "Overlaps South comet watch.", and Save sends one request; the
  example accepts, focus returns to South survey's row, and the status
  element reads the `moved` text above. A second case mounts the same
  fixture with the recipe and the predicate but without the example's
  placement CSS, so South comet watch is drawn over North deep field: with
  focus on each of the two rows in turn, the element at the center of the
  focused row's event block (`document.elementFromPoint`) is inside that
  row. The test is added to the
  manifest's automated keyboard evidence for the keys it presses, so
  `pnpm keyboard-evidence` covers it, and the axe scan gains the example in
  both views.
- **Screen reader notes.** The NVDA + Firefox and VoiceOver + Safari checks
  in the [test plan](#test-plan) add, on the two-resource example: each row
  reads its resource through its title, rows are read in time order across
  resources, Overlaps names only same-resource events, and the `moved`
  announcement names only South comet watch. Recorded with the existing
  manual review before the manifest becomes `stable`; no new manual
  gate.
- **Visual reference test** of the two-resource example with the recipe, in
  light and dark, at 1280 and 390 CSS pixels and in `dir="rtl"`, so the
  halves and the in-half lanes are pinned.
- **Docs:** a new executable example `examples/scheduler/two-resources.vue`
  with the fixture, the resource predicate, `eventAttrs` returning
  `data-resource`, CSS that gives each resource half of the event column
  and lays out its lanes inside it from the public lane variables (without
  the recipe's private custom properties), a fill and border style per
  resource with the contrast above, and a visible text legend. It is listed
  in the manifest's `examples`. The guide's
  [Overlaps and lanes](/components/scheduler#overlaps) section gains the
  predicate, its lane rule, the warning about events drawn over one
  another, and the example; [Advanced styling](/components/scheduler#advanced-styling)
  gains `eventAttrs` and the protected names; the agenda is recommended for
  narrow containers, where two halves are too narrow; and
  [Not in this release](/components/scheduler#not-yet) says resource columns
  are not provided. The manifest's prop descriptions and the generated API
  tables are regenerated.

## 0.9.0 additions (approved) {#scheduler-additions}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-25 and built.** The text merged in
> [PR #1110](https://github.com/zprue743/ghostvue/pull/1110), after an independent
> review, is accepted as written, with decisions S17 to S22. Where it differs from the
> [non-goals](#non-goals), types, props and decisions above, this section applies.
> The text above changes with the build of each addition. This is design approval
> only and not merge approval of any implementation. Without `resizable`,
> every reschedule keeps its duration.

A product audit compared the
scheduler with full calendar products. This section answers each gap. It adds what
people miss first on the timeline that exists, and leaves new layouts for later.

### Answers {#scheduler-additions-answers}

| Capability                                       | Answer                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Start with a selection, without a controlled ref | **Fix.** Add [`defaultSelectedEvents`](#scheduler-additions-small), which the [shared conventions](../standards/public-api.md#convention-models) list as a gap.                                                                                                                                      |
| Change an event's length                         | **Add** [`resizable`](#scheduler-additions-resize): an end edge to drag and a Duration field in the editor.                                                                                                                                                                                          |
| Create an event from the timeline                | **Add** [`startCreate`](#scheduler-additions-create): draw a time span, and the application opens its own form.                                                                                                                                                                                      |
| Business hours                                   | **Add** [`shadedIntervals`](#scheduler-additions-shaded), which also covers lunch, closures and holidays.                                                                                                                                                                                            |
| Scroll to a time                                 | **Add** the exposed [`scrollToTime`](#scheduler-additions-small).                                                                                                                                                                                                                                    |
| Time zone selection                              | **Already there.** `timeZone` is a prop that can change at any time, also with an open editor ([Display zone](#scheduler-display-zone)). The guide adds an example with a `GhostSelect`.                                                                                                             |
| Separate resources, resource conflicts           | **Already there** for lanes and overlap text, through [`countsAsOverlap` and `eventAttrs`](#scheduler-overlap-amendment) and the two-resource example.                                                                                                                                               |
| Narrow agenda                                    | **Already there.** `view="agenda"` lists the same events with the same actions. The `event` slot shows the resource.                                                                                                                                                                                 |
| Resource columns, moving between them            | **Not now.** It needs a resource key, headings, arrow keys to the side and a second field in each request. Until then a resource is a field in the application's own edit form.                                                                                                                      |
| Day and week columns                             | **Not now.** One column for each day is the alternative that [S2](#scheduler-decisions) did not take: days get unequal heights when clocks change, and an event over midnight is cut in two. It deserves its own proposal, together with resource columns, because both need the same column layout. |
| Month grid                                       | **Not now.** It is a second layout with its own keys and an overflow list, and shares little with the timeline. An overview can use the agenda, or a calendar in the application that sets `range`.                                                                                                  |
| All-day and multi-day banners                    | **Not now.** Such an event has dates and no instants, so it needs a second event type in every view and request. A timed event over several days already works. The application can list all-day items above the scheduler.                                                                          |
| Recurrence rules, editing a series               | **Not now.** The rules, their exceptions and "this one or all" are stored and checked by the application's server, which can supply the occurrences in `range`, each with its own ID. Expanding a rule could later be a function without Vue, outside the scheduler.                                 |

### API {#scheduler-additions-api}

```ts
/** A time span with a meaning, such as "Closed". Display only. */
export interface SchedulerShadedInterval extends SchedulerInterval {
  /** Plain text. What the shading means. */
  readonly label: string
}

export interface SchedulerMessages {
  // … existing members …
  /** Label of the Duration field. "Duration in minutes" */
  fieldDuration: string
  /** "Enter a whole number of minutes from 1 to 44640, such as 90." */
  durationUnreadable: string
  /** Accepted, after a request that kept the start. "Workshop is now 9:00 AM to 10:30 AM, 1 hour 30 minutes. Overlaps Standup." */
  resized: (
    event: SchedulerEvent,
    overlaps: readonly string[],
    format: SchedulerFormat,
  ) => string
  /** Used in place of `moveCanceled` for a drag of the end edge. "Resize canceled." */
  resizeCanceled: string
  /** Name of the list of shaded intervals. "Shaded times" */
  shadedIntervals: string
  /** One entry. The label and `SchedulerFormat.interval`. "Closed, Tuesday, June 8 at 6:00 PM to Wednesday, June 9 at 12:00 AM" */
  shadedInterval: (
    interval: SchedulerShadedInterval,
    format: SchedulerFormat,
  ) => string
}

export interface SchedulerExposed {
  // … existing members …
  /**
   * Scrolls the scheduler, and nothing around it, so that the instant is at the
   * top: its position in the timeline, or its day in the agenda. Focus does not
   * move. `false` when the instant is outside `range`, or while an event is dragged or
   * a span is drawn. `true` otherwise, also when there is nothing to scroll.
   */
  scrollToTime: (instant: ZonedDateTime) => boolean
}
```

| Prop                    | Type                                      | Default     | Contract                                                                                                                                     |
| ----------------------- | ----------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `resizable`             | `boolean \| ((event: TEvent) => boolean)` | `false`     | Which editable events can also change their length. Synchronous, without side effects.                                                       |
| `startCreate`           | `(interval: SchedulerInterval) => void`   | `undefined` | Makes the empty timeline a place to draw a time span. Called once for each span, in the display zone. The application takes over from there. |
| `shadedIntervals`       | `readonly SchedulerShadedInterval[]`      | `[]`        | Spans drawn behind the events and listed as text.                                                                                            |
| `defaultSelectedEvents` | `readonly SchedulerEventId[]`             | `undefined` | Turns selection on without `selectedEvents`, and sets the first selection.                                                                   |

`SchedulerRequest`, `SchedulerOutcome` and `requestReschedule` keep their types. With
its build, the comment "`proposed` always has the same elapsed duration as
`original`" gets "unless `resizable` allows this event to change it".

### Small additions {#scheduler-additions-small}

- **`defaultSelectedEvents`.** With `selectedEvents` bound it has no effect. With
  `defaultSelectedEvents`, also an empty array, the scheduler keeps the selection,
  shows the Select toggles and still emits `update:selectedEvents`. With neither, events
  have no selection state, as today.
- **`scrollToTime`.** A component that opens at 8 AM calls it in `onMounted`. It stops
  at the scroll limits. In the agenda it scrolls to the heading of the instant's local
  date. It adds no smooth scrolling; the application's CSS may. The remembered row does
  not change, so the next Tab into the timeline can scroll to that row.

### Changing the length {#scheduler-additions-resize}

`resizable` is off by default because an application written today may use only
`proposed.start` and would lose the new length without noticing.

**In the editor.** The keyboard path, and the exact one.

- A **Duration in minutes** field follows Start time and its occurrence choice. It is a
  `GhostInput` with `inputmode="numeric"` that accepts the digits 0 to 9 with spaces
  around them. It opens with the event's elapsed whole minutes.
- **A duration and not an end time,** because elapsed minutes always name one instant.
  An end time could occur twice or not at all when clocks change, and would
  need a date and a second occurrence question. The end stays visible in the
  existing [end preview](#scheduler-typed-times).
- **The start and the length are two separate drafts.** Each one that was not edited is the
  event's exact value, with its seconds, and follows an outside change. Each one that was
  edited is kept. So a planner who changes only the length never undoes a
  colleague's move. `reviewDraft` is announced when either was edited, as today.
- Leaving the field updates the end preview, the overlap note and the note about the
  range. `Enter` acts as Save. Save checks it last, and only when it was edited: a missing or unreadable value, 0, or more than 44,640 (31 days) shows `durationUnreadable` and focuses the field. So an event of 30 seconds or 40 days can still be moved.
- If `resizable` stops allowing the event while the editor is open, the field and any
  edit in it go away and the start is kept. If focus was in the field it moves to Start
  time.

**On the timeline.** A part `end-edge` at the end of the event block.

- It exists when the event could be [dragged](#scheduler-dragging), `resizable` allows
  it and its end is inside `range`. A press on it changes the end; a press
  elsewhere moves the event as today. There is no start edge: moving the event and then
  its end does the same, and two edges leave a short event no body to press.
- The threshold, touch hold, auto-scroll, page scroll, preview, cancellation and changes
  during the drag follow [Dragging](#scheduler-dragging). Where that section announces `moveCanceled`, this drag announces `resizeCanceled`. When `resizable` stops allowing the event, this drag is canceled and `resizeCanceled` is announced.
- **Snapping.** The raw end is the event's end plus the elapsed distance. The candidates
  are the [snap targets](#scheduler-snapping) after the start and not after
  `range.end`, plus the event's own end. The nearest wins, and the earlier in a tie. So
  the length can never be zero or negative.
- The preview shows the new times and length in the Time cell and the overlaps at that
  length. The start and the lane do not move.

**The request.** `requestReschedule` is called once when the start or the end differs.
The editor can change both in one request. After an acceptance the scheduler announces `resized` when the request kept the start, and `moved` otherwise. A rejection, a pending request and a late outcome work as for a move.

**Two default texts change,** because they name only a move or a start:
`requestFailed` becomes "Workshop was not changed. Try again." and `reviewDraft`
"Review your changes and save again." Applications that set their own are not affected.

**Short events.** The recipe hides the edge in a block shorter than 48 pixels, so that
the body can still be pressed. The edge is at least 8 pixels high, and
24 pixels with a coarse pointer. It may be below the 24-pixel target size, because the
Duration field does the same with a full-size control.

### Drawing a new event {#scheduler-additions-create}

The scheduler still creates nothing. It turns a gesture into two instants.

- **Where.** The timeline, on any place without an event. The agenda has no such
  place. An empty timeline works too.
- **Gesture.** A primary-button press and 4 pixels of vertical movement, or a 500 ms
  touch hold with the [slop](#scheduler-dragging) of today. A click or a tap does
  nothing, so nobody creates an event by missing one. While `startCreate` is bound,
  the timeline carries the same behavioral styles and `touchmove` listener as an
  editable event, and a swipe still scrolls.
- **The span** runs from the last snap target at or before the earlier point to the
  first one at or after the later point, inside `range`. For drawing, `range.start` and
  `range.end` are targets too. So there always is a span, and it is at least one step long
  unless it touches an end of a range that is not on a step. It can be drawn upwards. In a day with a clock change it is elapsed time, like
  everything on this axis.
- **Preview.** A part `draft-interval` on the axis with the times as text from
  `SchedulerFormat.interval`. It is `aria-hidden`, like the axis. Auto-scroll and page
  scrolling work as in a drag.
- **Release** removes the preview and calls `startCreate` with the span. The scheduler
  then has no memory of it, so a refused or abandoned form leaves nothing behind. To
  keep the span on screen while the form is open, the application passes it as
  `selectedInterval`.
- **Cancellation.** What cancels a drag, and also a change of `range` or `timeZone` and
  `startCreate` becoming `undefined`. No call and no announcement.
- **Focus** does not move: a mouse or pen press is default-prevented, as on an event. The
  application moves focus into its form and, after saving, calls `focusEvent` when the
  event is in `events`.
- **One gesture at a time.** Drawing is an active drag for everything else: the editor
  does not open, and `openReschedule`, `focusEvent` and `scrollToTime` answer as they do
  during a drag. While the editor is open or an event is dragged, nothing can be
  drawn.
- **Keyboard and screen readers.** Drawing is a shortcut for people who use a pointer.
  An application that binds `startCreate` **must** also have a control, such as a New
  appointment button, that opens the same form with fields for the date, start and
  length. It works in both views. The guide's example has one and states the rule.

### Shaded intervals {#scheduler-additions-shaded}

- **The application supplies instants,** as for `selectedInterval`, and not opening
  hours. So "8 AM to 6 PM" is worked out by the application for each day in its
  own zone, which need not be the display zone. The guide shows it for a week with a
  clock change.
- **In the timeline** each interval that meets `range` is a part `shaded-interval` on
  the axis, clipped, behind the events and with its label as text. The
  recipe draws a hatch, so it does not depend on color.
- **As text.** A list named `messages.shadedIntervals`, after the zone text and before
  the view, has one item for each of them in time order (part `shaded-list`). In the
  timeline it is visually hidden, because the bands show it. In the agenda it is
  visible, because nothing else does. It is not part of the grid's or region's
  description, which would read a week of opening hours on every entry.
- **No policy.** Events can be moved, resized and drawn there. The
  [non-goal](#non-goals) on booking policy stands, with "no working hours" read as no
  rules about them. A rejection is the application's.
- An interval whose end is not after its start is left out with a development warning.
  Shading never takes a press, so drawing works on it.

### Styling {#scheduler-additions-styling}

New parts: `end-edge`, `draft-interval`, `shaded-interval`, `shaded-list`. New
`data-scheduler-part`: `duration-field`. New attributes: `data-resizable` on the row
when it has an edge, and `data-gesture="resize"` beside `data-state="previewing"`
while its end is dragged. They join the
[protected names](#scheduler-overlap-attrs) and the Changeset names them. The recipe
styles each, in forced colors too.

### Traces {#scheduler-additions-traces}

These use the [fixtures](#scheduler-fixtures) with `resizable` and an hour size of 48
pixels.

1. **Longer by drag, spring.** Night deploy is 12:00 AM to 1:30 AM (UTC-6). Its end is
   dragged down by 48 pixels, one elapsed hour. The preview reads "12:00 AM (UTC-6) to
   3:30 AM (UTC-5), 2 hours 30 minutes". Release requests `proposed`
   2027-03-14T00:00-06:00 to 2027-03-14T03:30-05:00.
2. **The same in the editor.** Duration is changed from 90 to 150. The end preview reads
   "Starts 12:00 AM (UTC-6), ends 3:30 AM (UTC-5). 2 hours 30 minutes." and Save sends a
   deep-equal request.
3. **Fall.** Backup, 12:30 AM to 1:30 AM (UTC-5, first), gets a duration of 120. It ends
   at 1:30 AM (UTC-6, second), and no question is asked.
4. **Rejected.** Workshop is made longer, to 11:30 AM, and the application answers "The
   room is taken at 11:00 AM." Workshop shows 9:00 AM to 10:00 AM again, with the
   reason on it. Focus is on its row.
5. **Drawn.** With 15-minute snapping, the user presses at 3:05 PM and releases at
   3:50 PM. `startCreate` gets 3:00 PM to 4:00 PM. The application sets
   `selectedInterval`, opens its form with those times and moves focus there. The user
   cancels, the application clears `selectedInterval`, and nothing is left.

### Guardrails {#scheduler-additions-guardrails}

Each line is a test the build must bring.

| Invariant                                                                                        | A violation                                                                                                                     | Evidence                                                                                                               |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Without the new props, markup, requests and text do not change, except the two reworded defaults | A Duration field in every editor                                                                                                | Unit: the existing fixtures before and after                                                                           |
| Without `resizable`, no request changes a duration                                               | A press near the end of a block resizes it                                                                                      | Unit and browser: press at the last pixel of the block                                                                 |
| The edge and the Duration field send equal requests                                              | They differ by the hour the clocks skip                                                                                         | Browser: traces 1 and 2, and the fall change                                                                           |
| An unedited start or duration is exact and follows outside changes                               | A 90-second event becomes 1 minute long when it is moved, or a longer Workshop moves back to 9:00 AM after a colleague moved it | Unit: events with seconds, of 30 seconds and of 40 days; an outside change with each half edited                       |
| An end is always after its start and inside `range` when dragged                                 | Dragging the end above the start turns the event over                                                                           | Unit: snapping at the start, at `range.end` and off the grid                                                           |
| A drawn span lies inside `range` and is never empty                                              | A range from 9:02 to 9:10 with 15-minute steps has no span                                                                      | Unit: ranges off the step and shorter than one, and the last step before `range.end`                                   |
| Drawing calls once or not at all, and leaves nothing                                             | A band stays after `Escape`, or the editor opens under it                                                                       | Browser: mouse, touch, upwards, each cancellation, a swipe, a click, and `Enter` and each exposed method while drawing |
| A press on an event never draws, and one beside it never moves                                   | Both start                                                                                                                      | Browser: presses 1 pixel inside and outside a block, and on shading                                                    |
| Everything that can be drawn can be done by keyboard in the example                              | The example has no New appointment button                                                                                       | Browser: the example's form by keyboard in both views                                                                  |
| Shaded times are available as text in both views                                                 | Only a hatch says "Closed"                                                                                                      | Unit: list text and order; axe in both views                                                                           |
| `scrollToTime` scrolls only the scheduler                                                        | The page jumps                                                                                                                  | Browser: a scheduler below the fold, both views, an instant outside `range`, and during a drag                         |
| Selection exists only with one of the two props                                                  | Select buttons in every event                                                                                                   | Unit for the three cases                                                                                               |

Manual screen reader checks of the Duration field and the shaded list are planned.
None is recorded.

### Compatibility and size {#scheduler-additions-compatibility}

- All props are optional and no type changes for existing code. An application that
  implements `SchedulerExposed` itself, for example in a test double, needs the new
  method.
- An application that turns on `resizable` must save `proposed.end`. The guide says so
  first.
- **Size.** `GhostScheduler` measures 53.38 kB of its 54.00 kB budget today. These additions are estimated at 2.5 to 3.5
  kB gzip, and about 0.4 kB in the recipe. Each is its own change and is measured. The
  package total must go up by the same amount, because it has almost no room.
- **Build order.** `defaultSelectedEvents` and `scrollToTime`, then `shadedIntervals`,
  then `resizable`, then `startCreate`. The last two share the drag code and wait for the
  approved page scrolling amendment to [Dragging](#scheduler-dragging), so that it is
  written once.
- **The builds change these above.** The [non-goals](#non-goals) on changing duration and
  on new range-selection gestures are narrowed to what is left out here: deleting and
  copying, and selecting a span by keyboard on the axis. In
  [Requests](#scheduler-requests), a request is made when the start **or the end** differs,
  and `proposed.end` uses the new length. The Save rows of the
  [state model](#state-model) and [external changes](#scheduler-typed-times) follow the
  two separate drafts. [Dragging](#scheduler-dragging) names the end edge as a second
  target and releases with a changed start or end. S5 is replaced by S17 to S20. Each
  "only when `selectedEvents` is bound" gets "or `defaultSelectedEvents` is supplied".

### Decisions for review {#scheduler-additions-decisions}

1. **S17: A duration field, not an end time.** Alternative: an end date and time, which is
   what people say aloud, but it asks a second question about repeated and skipped times.
2. **S18: One edge.** Alternative: a start edge too, as in Gantt. It can be added later
   without a break.
3. **S19: Resizing uses `requestReschedule`, with an opt-in.** Alternative: a second callback
   with its own request and outcome, and then two answers to a change of start and
   length together.
4. **S20: Drawing ends in a callback prop without an outcome.** The event does not exist
   yet, so there is nothing to show as pending or rejected. It is a prop and not an event because
   supplying it turns drawing on, and with it the touch behavior of the timeline. An event would
   need a second, boolean prop. Alternative: a built-in form,
   which cannot know the application's fields.
5. **S21: The application must supply the keyboard path for creating.** Alternative: a
   focusable time cursor on the axis with its own keys, which changes the grid from rows to
   cells ([S9](#scheduler-decisions)).
6. **S22: Shading is a list of labeled intervals.** Alternative: opening hours for each
   weekday, which needs a rule for holidays, clock changes and a second zone.

## 0.10.0 additions (approved) {#scheduler-additions-0-10}

> [!IMPORTANT]
> **Approved 2026-12-27** by @zprue743 in
> [PR #1323](https://github.com/zprue743/ghostvue/pull/1323), with decisions S23 to S29.
> Each addition ships as its own change:
>
> - The [`canceled` outcome](#scheduler-additions-0-10-series) and the
>   [example](#scheduler-additions-0-10-examples) for weekly appointments are implemented in
>   [PR #1345](https://github.com/zprue743/ghostvue/pull/1345).
> - [Day columns](#scheduler-additions-0-10-days) are implemented in
>   [PR #1350](https://github.com/zprue743/ghostvue/pull/1350). Two custom
>   properties say where a column is: `--ghost-scheduler-column` on headings, rows,
>   continuations and markers, from 0, and `--ghost-scheduler-columns` on the head and the
>   grid. The grid keeps the part `timeline`. Times of a day outside `range` are hatched too.
> - [Resource columns](#scheduler-additions-0-10-resources) are implemented in
>   [PR #1350](https://github.com/zprue743/ghostvue/pull/1350). Details from the build:
>   the Resource cell and the agenda line are the part `resource`. In `days`, events of
>   different resources at one time are side by side, and neither the text nor
>   `data-overlapping` calls that an overlap. A selected or shaded interval whose
>   `resourceId` is not in `resources` is left out, in the text too.
> - [All-day events](#scheduler-additions-0-10-all-day) are implemented in
>   [PR #1350](https://github.com/zprue743/ghostvue/pull/1350). Details from the build:
>   a banner has its first column in `--ghost-scheduler-column` and how many it covers in
>   `--ghost-scheduler-column-span`. The parts `title` and `time` are inside an item in every
>   view.
> - The [month example](#scheduler-additions-0-10-examples), `scheduler/month-overview`, is
>   implemented in [PR #1350](https://github.com/zprue743/ghostvue/pull/1350).
>
> Where this section differs from the
> [non-goals](#non-goals), [S2](#scheduler-decisions), S9 or the
> [0.9.0 answers](#scheduler-additions-answers), this section applies.

People who plan a week or several rooms compare columns. This section adds columns for
days and for resources to the timeline that exists, and answers the other ideas that
0.9.0 left for later.

### Answers {#scheduler-additions-0-10-answers}

| Capability                          | Answer                                                                                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Day and week columns                | **Add** the view [`days`](#scheduler-additions-0-10-days).                                                                                                                      |
| Resource columns                    | **Add** [`resources`](#scheduler-additions-0-10-resources), and moving between them with `reassignable`.                                                                        |
| All-day and multi-day banners       | **Add** the read-only [`allDayEvents`](#scheduler-additions-0-10-all-day).                                                                                                      |
| "This one or all" for a series      | **Add** one outcome, [`canceled`](#scheduler-additions-0-10-series). The question itself is the application's dialog, shown in an example.                                      |
| Month grid                          | **An example is enough.** `GhostCalendar` with titles in its [`cell` slot](/specs/calendar) and the agenda of the chosen day below ([why](#scheduler-additions-0-10-examples)). |
| Recurrence rules                    | **An example is enough** for a weekly appointment. Full rules stay with the application's server ([why](#scheduler-additions-0-10-examples)).                                   |
| Days and resources at the same time | **Left out.** Five days with six rooms are 30 columns. The application shows one day with rooms, or a week with the room as text.                                               |
| Horizontal resource rows            | **Left out.** That is a second axis direction with its own drag, text and print rules.                                                                                          |
| Resource groups, shared events      | **Left out.** An event is in one resource. An application with a meeting in two rooms supplies two events and changes both when it accepts a request.                           |
| Dragging all-day events             | **Left out.** They have dates and no instants, so every request would need a second shape. The application's own form changes them.                                             |

### API {#scheduler-additions-0-10-api}

```ts
/** `days` is new. */
export type SchedulerView = 'timeline' | 'days' | 'agenda'

export type SchedulerResourceId = string

/** A room, person or machine. */
export interface SchedulerResource {
  readonly id: SchedulerResourceId
  /** Plain text, such as "Room A". */
  readonly title: string
}

/** An event with dates and no times. Display only. */
export interface SchedulerAllDayEvent {
  /** Unique among the all-day events. */
  readonly id: string
  readonly title: string
  /** Both dates are included. They do not depend on the time zone. */
  readonly start: CalendarDate
  readonly end: CalendarDate
}

export interface SchedulerRequest {
  // … existing members …
  /** Present when `resources` is supplied. Equal IDs mean that it does not change. */
  readonly resource?: {
    readonly original: SchedulerResourceId
    readonly proposed: SchedulerResourceId
  }
}

export type SchedulerOutcome =
  // … existing members …
  /** The user gave up in a dialog of the application. Nothing is announced. */
  { readonly status: 'canceled' }

/** Where a span was drawn. */
export interface SchedulerCreateContext {
  /** Set when it was drawn in a resource column. */
  readonly resourceId?: SchedulerResourceId
}

/** The type of `selectedInterval`. `SchedulerShadedInterval` gets the same member. */
export interface SchedulerSelectedInterval extends SchedulerInterval {
  /** Only this resource's column shows it. Without it, every column does. */
  readonly resourceId?: SchedulerResourceId
}

export interface SchedulerEventSlotProps {
  // … existing members …
  readonly resource: SchedulerResource | undefined
}

export interface SchedulerMessages {
  // … existing members …
  /** Heading of a day column. Visual only. "Tue, Jun 8" */
  dayHeading: (date: CalendarDate, format: SchedulerFormat) => string
  /** Timeline column header and label of the editor field. "Resource" */
  columnResource: string
  /** Accepted, with another resource. "Workshop moved to Room B, 9:00 AM to 10:00 AM. Overlaps Standup." */
  reassigned: (
    event: SchedulerEvent,
    resource: SchedulerResource,
    overlaps: readonly string[],
    format: SchedulerFormat,
  ) => string
  /** Another cause changed the resource. "Workshop changed to Room B, 9:00 AM to 10:00 AM." */
  reassignedElsewhere: (
    event: SchedulerEvent,
    resource: SchedulerResource,
    format: SchedulerFormat,
  ) => string
  /** Name of the list of all-day events. "All-day events" */
  allDayEvents: string
  /** Dates of one. "Tuesday, June 8 to Thursday, June 10" */
  allDayDates: (event: SchedulerAllDayEvent, format: SchedulerFormat) => string
}
```

`selectedInterval` and `shadedInterval` in `SchedulerMessages` get the resource as a third,
optional argument. Their defaults add it: "Closed, Room B, Tuesday, June 8 at 6:00 PM to …".

| Prop            | Type                                                  | Default     | Contract                                                                                                         |
| --------------- | ----------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------- |
| `resources`     | `readonly SchedulerResource[]`                        | `undefined` | The resources, in column order. Turns the resource into a column in `timeline` and into text in the other views. |
| `eventResource` | `(event: TEvent) => SchedulerResourceId \| undefined` | `undefined` | The resource of an event. Synchronous, without side effects. Required with `resources`.                          |
| `reassignable`  | `boolean \| ((event: TEvent) => boolean)`             | `false`     | Which editable events can also change their resource.                                                            |
| `allDayEvents`  | `readonly SchedulerAllDayEvent[]`                     | `[]`        | Events with dates and no times.                                                                                  |
| `startCreate`   | `(interval, context: SchedulerCreateContext) => void` | `undefined` | The existing prop with a second argument. A function that takes one still fits.                                  |

| Slot          | Props                             | Contract                                                                                         |
| ------------- | --------------------------------- | ------------------------------------------------------------------------------------------------ |
| `allDayEvent` | `{ event: SchedulerAllDayEvent }` | The title of an all-day event. Default: `event.title`. It may hold the application's own button. |

### Day columns {#scheduler-additions-0-10-days}

**User task.** A planner sees a work week side by side and moves an appointment from
Tuesday to Thursday at the same time of day.

- **One column for each local date** that `range` touches, in the display zone. The
  application chooses a day, a work week or a week by setting `range`. There is no
  setting for the first day of the week.
- **One shared time axis.** It holds every clock time that at least one shown day has, in
  order. So 9:00 AM is at one height in every column, and an hour has one height.
  This answers the objection in [S2](#scheduler-decisions):
  - In a day whose clocks skip an hour, that hour is empty and hatched, with the
    [clock-change marker](#scheduler-semantics) on it. When every shown day skips it,
    the axis leaves it out.
  - A repeated hour adds a second one to the axis. The other days have it hatched.
  - A part `missing-time` draws the hatch. It is `aria-hidden`.
- **An event's block** runs from its start to its end on that axis. One that crosses a
  hatched hour is drawn over it, so its block is taller than its duration. The text gives
  the true duration, with offsets, as today.
- **An event over midnight is still one row.** Its block is in the first column that
  shows it. Each later day has an `aria-hidden` part `continuation`. A click on it
  focuses the row, and a drag from it moves the whole event.
- **Lanes** are worked out for each column from what that column shows.
- **Headings.** `dayHeading` stands above each column (part `column-heading`), with
  `data-today` when the date is that of `now`. They are `aria-hidden`, because each row's
  time text has its date when `range` covers more than one day.
- **The markers of today** appear in their columns: `now` in one, and selected and
  shaded intervals in each day that they meet.
- **Width.** Columns share the width equally and are at least
  `--ghost-scheduler-column-min-size` wide, `8rem` in the recipe. Then the timeline
  scrolls sideways, the axis labels stay in view, and the page does not scroll. For a
  narrow screen the application uses the agenda, as today ([S1](#scheduler-decisions)).
- **Changing `view`** keeps the selection, the remembered row, an open editor and its
  draft. An active drag is canceled.

**Dragging.** Everything in [Dragging](#scheduler-dragging) stays, except:

- 4 pixels in any direction activate it, and auto-scroll works at all four edges.
- **The column gives the date, the height gives the clock time.** The raw start is the
  event's start moved by the number of columns between press and pointer, and by the
  height on the axis. So a move to another day keeps 9:00 AM also across a clock
  change. In the elapsed view it is still a move by elapsed hours.
- The candidates are the [snap targets](#scheduler-snapping) of that date inside the range
  limits of today, plus the event's own start. The nearest on the axis wins, and
  the earlier in a tie. So a drop on a hatched hour takes the closest time that exists.
- The elapsed duration never changes. A resized end follows the same two rules, so
  it can be dragged into the next day.
- **Drawing** stays in the column of the press and ends at the end of that day.

`scrollToTime` scrolls to the instant's height and to its column.

### Resource columns {#scheduler-additions-0-10-resources}

**User task.** A receptionist sees which room is free at 9:30 and moves the workshop there.

- **In `timeline`** each resource is a column over the same elapsed axis, with its title
  as heading. Order, minimum width and sideways scrolling are those of day columns.
- **In `days` and `agenda`** the resource is text. An event's resource is also in
  the `event` slot. An interval with a `resourceId` is not drawn in `days`, where a band
  would cover every room, but stays in the text and the list.
- **Overlap.** Events in different resources do not overlap, in every view. In one
  resource [`countsAsOverlap`](#scheduler-overlap-amendment) still decides.
- **Order.** In `timeline` the rows are ordered column by column, and by today's order
  in each. A screen reader user hears one room's day from start to end.
- **An event without a known resource** is not shown in any view, and development builds
  warn once. An application that has such events adds a resource named "Unassigned".
  `resources` without `eventResource` is ignored with a warning.

**Changing the resource.** Only for events that `reassignable` allows. It is off by default
because an application written today would lose the change without noticing, and because a
slightly slanted drag would change the room.

- **By drag** in `timeline`: the pointer's column, or the nearest one, gives the resource. 4 pixels in any
  direction activate it. Without `reassignable`, sideways movement is ignored as today.
- **In the editor,** in every view: a **Resource** field, a native `select`, after the
  duration. It is a third separate [draft](#scheduler-additions-resize): unedited it follows
  outside changes, edited it is kept. When `reassignable` stops allowing the event, the field
  goes away and focus in it moves to Start time.
- **One request.** `requestReschedule` is called once when the start, the end or the
  resource differs, and can change all three. After an acceptance `reassigned` is
  announced when the resource changed. An acceptance that leaves everything as it was
  still warns in development.
- **Outside changes.** Another resource counts as a change like other times. The
  scheduler then says `reassignedElsewhere` in place of `changedElsewhere`. When the
  chosen resource leaves `resources`, the field goes back to the event's own and
  `reviewDraft` is announced. A new title changes only text. During a drag, a resource
  that is added, removed or moved cancels the drag, as a change of `range` does.

### Keyboard and screen readers {#scheduler-additions-0-10-accessibility}

- **Keys.** The [keys](#scheduler-keyboard) stay. In a layout with more than one column,
  `ArrowRight` and `ArrowLeft` move to the next or previous column that has events, to
  the event whose start is nearest on the axis, the earlier in a tie. They swap in RTL and do not wrap. With
  one column they are not handled, as today.
- **`PageDown` and `PageUp`** measure height on the axis and stay in the column. At its
  end they go to its last or first event.
- **The grid** still has one row for each event, not a cell for each hour
  ([S9](#scheduler-decisions)). With `resources`, a **Resource** `columnheader` and
  `gridcell` follow Time, and the row's description has the resource. In the agenda it follows the time.
- **Every drag has an editor path:** another day is the Date field, another resource the
  Resource field.
- Headings, hatches and continuations are `aria-hidden`. The zone text names each clock
  change, as today.

### All-day events {#scheduler-additions-0-10-all-day}

**User task.** A planner sees that a conference takes Tuesday to Thursday before putting a
meeting there.

- **A list** named `messages.allDayEvents`, before the grid, has one item for each event that
  touches the range's dates, by start and then in array order. Each has the slot and its dates as text.
- **In `days`** each item is a banner over its columns, in as few lines as fit. The
  dates are visually hidden, because the place shows them. A banner that goes on outside
  the range has `data-clipped-start` or `data-clipped-end`.
- **In `timeline`** the list is above the time axis with its dates visible.
- **In the agenda** an item comes first on every date that it touches, and no separate list exists.
  A date with only an all-day event is not empty.
- **The head.** Column headings and banners are in one part `head` above the grid, because
  a list cannot be inside `role="grid"`. The head and the grid scroll sideways together,
  also when focus moves into a banner that is out of view.
- **They are not events of the grid.** No row, overlap, selection, drag or request.
  A timed event over several days stays in the grid.
- An event whose end is before its start is left out with a warning.

### Series and the `canceled` outcome {#scheduler-additions-0-10-series}

**User task.** Someone moves one Monday of a weekly meeting and is asked: only this one,
this and the following, or all?

The scheduler already waits for `requestReschedule`. So the application opens its own dialog
in it and saves what the user chose. The only thing missing is an answer for
"never mind": a rejection needs a reason, shows it as an error and announces it.

- After `canceled` with the editor open, the editor goes back to Editing with its draft.
  With it closed, the pending text goes away. Nothing is shown or announced. An
  application that changed its records early restores them first, as for a rejection.
- When the event is gone or no longer editable, the rules for a rejection apply, without a reason.
- Focus is the dialog's: it returns to Save in the editor, or to the event's row after a drag.
- The board does not get this outcome, because no request asks for it there.

### Answered with examples {#scheduler-additions-0-10-examples}

- **Month.** The calendar already has the grid keys, the first day of the week by locale,
  the days outside the month, and focus. Its `cell` slot shows two titles and "2 more".
  Choosing a day sets the scheduler's `range`, and the agenda below lists that day with
  Reschedule. The scheduler already contains the calendar for its date field, so an application that uses
  both downloads almost nothing more (25 bytes, measured). The example says the day's count in a status
  text. Titles in a cell also have to be in the cell's name, which the calendar's
  [`cellText`](/specs/calendar#calendar-cell-text) adds after the date. What it cannot do: events
  cannot be dragged between days. A month in the
  scheduler would be a second layout with its own keys, estimated at 3 to 4 kB for everyone.
- **Weekly appointments.** `start.add({ weeks: n })` keeps 9:00 AM when clocks change. The
  example makes the occurrences in `range`, each with its own ID. It names two
  traps: a monthly rule from January 31 gives February 28, and 2:30 AM on the
  day of a skipped hour becomes 3:30 AM. Rules with exceptions and end dates
  (RFC 5545) must give the same answer on the server, so a partial copy in a component
  library would be wrong without anyone noticing.

### Styling {#scheduler-additions-0-10-styling}

New parts: `head`, `column-heading`, `missing-time`, `continuation`, `all-day-list`, `all-day-event`.
New `data-scheduler-part`: `resource-field`. New attributes: `data-today`, `data-clipped-start` and
`data-clipped-end`. They join the [protected names](#scheduler-overlap-attrs), and the
Changeset names them. The recipe styles each, in forced colors too, and hatches missing time in
another direction than shaded time.

### Traces {#scheduler-additions-0-10-traces}

An hour is 48 pixels, the zone is `America/Chicago`, and snapping is 15 minutes.

1. **A week with a skipped hour.** `range` is March 8 to 14, 2027. The axis has 24 hours,
   1,152 pixels. Sunday, March 14 has 2:00 to 3:00 AM hatched. Release, Saturday 1:00 AM to
   4:00 AM, is dragged one column to the right at the same height. The preview reads "1:00
   AM (UTC-6) to 5:00 AM (UTC-5), 3 hours" with its date. Its block is four axis hours high. The
   request has those instants. In the editor, changing only the Date gives a deep-equal request.
2. **A week with a repeated hour.** `range` is November 1 to 7, 2027. The axis has 25
   hours, 1,200 pixels. The second 1:00 AM hour is hatched from Monday to Saturday, and 9:00 AM is
   at 480 pixels in every column.
3. **Another room.** Workshop, 9:00 to 10:00 AM, is in Room A, and Standup, 9:30 to 9:45 AM,
   in Room B. Neither overlaps. Workshop is dragged to Room B at the same height. The
   Overlaps cell shows Standup. Release requests equal `original` and `proposed` times
   and `resource: { original: 'a', proposed: 'b' }`. After the acceptance: "Workshop moved to Room B,
   9:00 AM to 10:00 AM. Overlaps Standup." Focus is on its row, in Room B.
4. **By keyboard.** `Enter` on Workshop, Room B in Resource, Save. The request is deep-equal.
5. **Never mind.** The user moves a weekly Standup and presses Save. The
   application's dialog asks which ones. `Escape` closes it, and the application answers
   `canceled`. The editor shows the new time, Save has focus, and nothing is announced.

### Guardrails {#scheduler-additions-0-10-guardrails}

Each line is a test the build must bring.

| Invariant                                                                | A violation                                           | Evidence                                                                                        |
| ------------------------------------------------------------------------ | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Without the new props, markup, requests and text do not change           | A head or a Resource column in every scheduler        | Unit: the existing fixtures before and after                                                    |
| A clock time has one height in all columns, and each day's times go down | 9:00 AM on Sunday is an hour higher                   | Unit: Chicago, Lord Howe (30 minutes) and Santiago (midnight), both changes, one day and a week |
| A sideways move keeps the clock time and the duration                    | 9:00 AM becomes 10:00 AM on Sunday                    | Browser: trace 1 by drag and by editor, and a drop on each hatched hour                         |
| An event over midnight is one row and one drag                           | Two rows, or a drag that moves half                   | Unit for rows; browser: press each piece, resize over midnight                                  |
| Without `reassignable` the resource never changes                        | A slanted drag moves the event to Room B              | Unit and browser                                                                                |
| The drag and the Resource field send equal requests                      | One leaves out `resource`                             | Browser: traces 3 and 4                                                                         |
| An unedited start, length or resource follows outside changes            | Changing the time undoes a colleague's change of room | Unit: each of the three edited alone, with an outside change of each                            |
| Every shown event can be reached by keyboard, and Left undoes no order   | A column without events stops the arrow key           | Browser: empty first, middle and last columns, LTR and RTL                                      |
| The head lines up with the columns                                       | Off by the width of a scrollbar                       | Browser: classic and overlay scrollbars, scrolled to the end, and focus on a banner out of view |
| A calendar date never moves with the zone                                | The conference starts on Monday in Honolulu           | Unit: three display zones                                                                       |
| `canceled` leaves no trace                                               | "Workshop was not moved."                             | Unit: open and closed editor, a drag, an early change, an event that has gone                   |
| The page never scrolls sideways                                          | Seven columns widen the page                          | Browser: 320 pixels wide, seven columns                                                         |
| Server and client render the same                                        | A hydration warning                                   | SSR: `days`, resources and all-day events                                                       |

Manual screen reader checks of rows in columns, the Resource field and the all-day list are
planned. None is recorded.

**Tried so far,** in throwaway code: the shared axis for all six clock changes named above in 2027, the two
traps of `add`, and in Chromium a dialog that opens in `requestReschedule` over the
editor and gives focus back to Save, and calendar cells with titles that keep the date as their name.
Not tried: the columns themselves.

### Compatibility and size {#scheduler-additions-0-10-compatibility}

- All props are optional. `SchedulerView` and `SchedulerOutcome` each get a member, so a `switch`
  that must cover every one no longer compiles. The Changeset says so.
- An application that sets `reassignable` must save `resource.proposed`. The guide says so first.
- **Size.** `GhostScheduler` measures 58.2 kB of its 58.4 kB budget. Estimates, compressed: day columns 3 to
  4 kB, resources 2 to 3 kB, all-day events about 1 kB and `canceled` about 0.1 kB, so 6 to 8 kB or 10 to 14%
  together, and about 0.6 kB in the recipe. Every scheduler carries it. A build that needs more stops and asks.
- **Build order.** `canceled` with the two examples and the month example, then day columns, then resources,
  then all-day events. Resources reuse the columns, and banners need them.

### Decisions for review {#scheduler-additions-0-10-decisions}

1. **S23: Day columns share one clock axis,** and `timeline` stays elapsed. Alternative: each day has its own elapsed
   height, and then 9:00 AM does not line up in a week with a clock change.
2. **S24: `days` is a view, and resources are not.** Resources divide the timeline when supplied. Alternative: a view
   for each combination.
3. **S25: The resource comes from a function.** Alternative: a `resourceId` field on the event. Applications often have
   a field with that name and another type, and a function can switch from rooms to people.
4. **S26: Changing the resource is off by default,** like `resizable`. Alternative: on when `resources` is
   supplied.
5. **S27: A native `select` for the resource.** Alternative: `GhostSelect`, as in the board, which adds 2.7 kB
   (measured) to every scheduler.
6. **S28: All-day events are a separate, read-only list.** Alternative: a second kind of event in `events`, which
   every callback, slot and request of existing code would have to tell apart.
7. **S29: Month and recurrence are examples.** Alternative: both in the library, at the cost named above.

## Shorter times in day columns (approved) {#scheduler-days-time}

> [!IMPORTANT]
> **Approved 2026-12-30** by @zprue743 in
> [PR #1417](https://github.com/zprue743/ghostvue/pull/1417), with decisions S30 to S32.
> Implemented in [PR #1423](https://github.com/zprue743/ghostvue/pull/1423); the manual
> screen reader checks are not done yet. Where this section differs from
> [Day columns](#scheduler-additions-0-10-days), their
> [first trace](#scheduler-additions-0-10-traces) or the preview in
> [Drawing a new event](#scheduler-additions-create), this section applies.

**User task.** A planner reads a week in which three events share a morning.

**Problem.** Under the heading "Mon 8 Feb" an event reads "Monday 8 February at 08:00 to
Monday 8 February at 17:00, 9 hours". In a lane 60 pixels wide that is about ten lines, and
in shorter events it pushes out the resource and the overlaps. An application cannot
shorten it, because `messages.eventTime` receives finished text and the `event` slot
replaces only the title. The [agenda](#consumer-data) already leaves out a date that its
heading names.

### Contract {#scheduler-days-time-contract}

This applies to `view="days"` when `range` covers more than one date. Everything else
stays as it is: a range of one date, the timeline, the agenda and the announcements.

- **The text that is seen follows the agenda's rule,** with the date of the column that
  holds the event's row. The start has a date only when it is on another date. The end has
  one only when its date differs from the start's. Offsets, the marks of repeated times and
  the duration stay.
- **The text for assistive technology does not change.** The Time cell also holds the
  full text of today, visually hidden, and the row's name uses it. The short text is
  `aria-hidden`, so no time is read twice. When both texts are equal, the cell holds the
  text once and shows it.
- **During a drag** both texts follow the preview, and the short one uses the column that the
  row is in at that moment. The heading of that column gives the date.
- **A span that is being drawn** (`draft-interval`) shows the short text of its column.
  It is `aria-hidden` already, so it needs no second text.
- **`messages.eventTime`** keeps its type. The scheduler calls it once for each text, so
  an override shapes both.

There is no new prop, message, slot prop or part.

| Event, in a range from Monday 8 to Friday 12 February 2027        | Shown                                                             | Read by assistive technology                                       |
| ----------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| Monday 08:00 to 17:00                                             | 08:00 to 17:00, 9 hours                                           | Monday 8 February at 08:00 to Monday 8 February at 17:00, 9 hours  |
| Monday 22:00 to Tuesday 06:00, in Monday's column                 | 22:00 to Tuesday 9 February at 06:00, 8 hours                     | Monday 8 February at 22:00 to Tuesday 9 February at 06:00, 8 hours |
| Monday 22:00 to midnight. The end is on Tuesday, as in the agenda | 22:00 to Tuesday 9 February at 00:00, 2 hours                     | Monday 8 February at 22:00 to Tuesday 9 February at 00:00, 2 hours |
| Sunday 22:00 to Monday 06:00, which starts before `range`         | Sunday 7 February at 22:00 to Monday 8 February at 06:00, 8 hours | The same text, once in the cell                                    |

On the day of a clock change, Release from the
[first trace](#scheduler-additions-0-10-traces) shows "1:00 AM (UTC-6) to 5:00 AM (UTC-5),
3 hours" in the column of Sunday, March 14, during the drag and after it.

### Guardrails {#scheduler-days-time-guardrails}

Each line is a test the build must bring.

| Invariant                                                  | A violation                                        | Evidence                                                                                        |
| ---------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| A date that the column names is not shown                  | "Monday 8 February at 08:00" under "Mon 8 Feb"     | Unit: the four rows of the table                                                                |
| A date that the column does not name is shown              | An event over midnight reads "22:00 to 06:00"      | Unit: the same rows                                                                             |
| The row's name and the text of the Time cell do not change | The row reads "Raku 09:00 to 12:00", without a day | Browser: the accessibility tree before and after, and axe                                       |
| The short text follows the drag                            | The date of the old column during a move           | Browser: a move to another day, a resize over midnight, and the first trace                     |
| Offsets and marks of repeated times stay                   | "1:30 AM" twice on November 7 without the offsets  | Unit: both clock changes                                                                        |
| Nothing else changes                                       | The timeline or a range of one date has two texts  | Unit: the existing fixtures of `timeline`, `agenda`, and `days` with one date, before and after |
| Server and client render the same                          | A hydration warning                                | SSR: `days` with an event of each row of the table                                              |

**Tried so far,** in throwaway code in Chromium: the texts above, the row names, which stay
the same, and a drag to the next day with its announcement. In a lane 60 pixels wide the
time of a nine-hour event takes four lines.

**Not tried:** the span being drawn, and any screen reader. The manual check that is planned includes exploring by
touch, because the hidden text has no visible place under the finger.

### Compatibility and size {#scheduler-days-time-compatibility}

- **Visible change.** Every multi-day `days` view gets shorter texts without a change in the
  application. The Changeset and the upgrade page say so.
- **Tests of an application** that compare the whole `textContent` of the Time cell now find
  both texts. The row's accessible name stays the same and is the better thing to test.
- **Size.** About 0.1 kB for `GhostScheduler`, measured in the throwaway code: 63,261 bytes
  of its limit of 63,500. The recipe does not change for this.

### Decisions for review {#scheduler-days-time-decisions}

1. **S30: The shorter text is the default, without an option.** Alternative: pass the start
   and the end to `messages.eventTime`. Then every application keeps the long text until it
   writes its own, and has to repeat the rules for offsets and midnight.
2. **S31: Assistive technology keeps the exact text of today.** Alternative: hide only the
   date and read "Monday 8 February, 08:00 to 17:00, 9 hours". It is shorter to hear, but it
   changes the name of every row and needs a new message to join the date and the time in
   each language.
3. **S32: A span being drawn follows the same rule.** Alternative: leave it. Then its text gets
   shorter only when the application has saved the new event.

## Shaded times under their day in the agenda (approved) {#scheduler-agenda-shaded}

> [!IMPORTANT]
> **Approved 2026-12-30 for 0.12.0** by @zprue743 in
> [PR #1437](https://github.com/zprue743/ghostvue/pull/1437), with decision S33.
> Implemented in [PR #1444](https://github.com/zprue743/ghostvue/pull/1444); the manual screen reader check is not done yet. Where this section
> differs from [Shaded intervals](#scheduler-additions-shaded), this section applies.

**User task.** A planner opens the agenda of a work week on a phone and wants to see the first appointment.

**Problem.** The agenda shows all shaded times in one list above the days. With 11 of them at 390 pixels the list
is 403 pixels high, and the first event starts 475 pixels from the top. Each line also has its full date
twice. An app that avoids this leaves the shaded times out of the agenda, and then nobody can read them there.

### Contract {#scheduler-agenda-shaded-contract}

This applies to `view="agenda"`. The timeline and the days view keep the hidden list above the view.

- **Place.** Each day that a shaded interval meets has its own list (part `shaded-list`), between the day's heading and
  its events. The list above the agenda is gone. The list is named `messages.shadedIntervals`, as today.
- **Which days.** Every local date in `range` that the interval meets. One that ends at midnight does not
  meet the next day. An interval over several days is in the list of each of them.
- **Order** in a day is by time, as in the list of today.
- **Text** follows the agenda's [rule for events](#consumer-data). The start has a date only when it is on
  another date than the heading. The end has one only when its date differs from the start's. Label, resource, offsets and marks of
  repeated times stay.
- **`messages.shadedInterval`** keeps its type. The agenda passes a `format` whose `interval` follows that rule, so an override
  that uses `format.interval` gets the short text as well.
- **A day without events** still says so, below its shaded times.

There is no new prop, message, slot or part.

| Interval, in a range from Monday 8 to Friday 12 February 2027 | Under Monday                                 | Under Tuesday                                                     |
| ------------------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------- |
| Monday 12:00 to 13:00                                         | Lunch, 12:00 to 13:00                        | Not there                                                         |
| Monday 18:00 to midnight                                      | Closed, 18:00 to Tuesday 9 February at 00:00 | Not there                                                         |
| Monday 18:00 to Tuesday 08:00                                 | Closed, 18:00 to Tuesday 9 February at 08:00 | Closed, Monday 8 February at 18:00 to Tuesday 9 February at 08:00 |

**Accessibility.** The list is ordinary text in reading order after the day's heading, so a screen reader user who moves by heading hears
the day's closed times before its events. It is not part of the agenda's description and is not a Tab stop, as today.

### Evidence {#scheduler-agenda-shaded-evidence}

| Must hold                                                                              | Would break it                              | Evidence                                                           |
| -------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------ |
| With 11 intervals at 390 pixels, the first day heading is directly below the zone text | The list is still above the days            | Browser: position of the heading, and a picture                    |
| Every interval that meets `range` is text in each view, with its resource              | One that starts before `range` is in no day | Unit: an interval before, over and after the range, with resources |
| The three rows of the table, in two locales and over both clock changes                | "Closed, 18:00 to 08:00" without a date     | Unit                                                               |
| An override of `messages.shadedInterval` still works                                   | It prints the long text                     | Unit                                                               |
| The timeline and the days view do not change                                           | The hidden list is gone there               | Existing tests and pictures                                        |
| Server and client render the same                                                      | A hydration warning                         | SSR: the agenda with the intervals of the table                    |

Not tried yet. Planned with VoiceOver on iOS, before `stable`: reading one day from its heading to its last event.

### Compatibility {#scheduler-agenda-shaded-compatibility}

Minor for `@ghostvue/vue` and `@ghostvue/themes`, without a change in the app. The part `shaded-list` can now be there more
than once in the agenda, and it is inside `day`. The Changeset and the upgrade page say so, for apps that style or test it.

### Decision for review {#scheduler-agenda-shaded-decision}

**S33: Under each day, without an option.** Alternative: one closed "Shaded times (11)" above the agenda. It saves the same room, but
a planner then has to open it and match each line with its day.

## 0.12.0 additions: a row for each person or room, and parts (approved) {#scheduler-additions-0-12}

> [!IMPORTANT]
> **Approved 2027-01-01 for 0.12.0** by @zprue743 in [PR #1483](https://github.com/zprue743/ghostvue/pull/1483), with decisions S34 to S40. Built so far: the [parts](#scheduler-0-12-parts) with `useGhostScheduler()`, `features`, `request`, the `resource` slot, the [rows](#scheduler-0-12-rows) with [changing events](#scheduler-0-12-gestures), [`checkReschedule`](#scheduler-0-12-check), the [recipes](#scheduler-0-12-styles), and the [look and motion](#scheduler-0-12-look). Where this section differs from the [non-goals](#non-goals), [S2, S9, S12, S16](#scheduler-decisions),
> [S18](#scheduler-additions-decisions) or the [0.10.0 answers](#scheduler-additions-0-10-answers), this section applies.
> Each part ships as its own change.

People who plan rooms or a team want each of them as a row and time from left to right. This section adds that view, with groups, zoom and very long lists, opens the
Scheduler up into parts like the [Gantt](/specs/gantt#gantt-0-12-parts), and gives every view the new look. Zoom, scrolling and motion are in
[one timeline for both](/plans/planning-timeline).

An application on 0.11.0 that turns nothing on keeps its views, requests, keys and texts.

### Answers {#scheduler-0-12-answers}

| Capability                                                                                                                   | Answer                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Rows for people or rooms, time from left to right                                                                            | **Add** the view [`rows`](#scheduler-0-12-rows), with `useGhostSchedulerRows` |
| Groups of rows                                                                                                               | **Add** [`parentId`](#scheduler-0-12-api) on a resource                       |
| Thousands of rows and events                                                                                                 | **Add**, in this view                                                         |
| Changing the start of an event with its edge                                                                                 | **Add**, in this view                                                         |
| Saying where an event may not go                                                                                             | **Add** [`checkReschedule`](#scheduler-0-12-check), in every view             |
| Own layout, own editor, only one view                                                                                        | **Add** [parts and `useGhostScheduler`](#scheduler-0-12-parts)                |
| Look and motion, titles on short events, lanes on a phone                                                                    | **Change** [every view](#scheduler-0-12-look)                                 |
| Repeat editor, travel and setup time, usage charts, hiding nights, moving several events at once, undo, menus, print of rows | **Later.** None of them needs a break                                         |

### API {#scheduler-0-12-api}

```ts
/** `rows` is new. It needs the feature below. */
export type SchedulerView = 'timeline' | 'days' | 'agenda' | 'rows'

export interface SchedulerResource {
  // … existing members …
  /** The group that it is in: the ID of another resource. Read only with the rows feature. */
  readonly parentId?: SchedulerResourceId | null
  /** `false` for a heading such as "Rooms". Nothing can be put there. @default true */
  readonly acceptsEvents?: boolean
}

export interface UseGhostSchedulerRowsOptions {
  /** Width of a day in pixels, `v-model` style. */
  zoom?: Ref<number>
  /** @default 960, which is 40 pixels for an hour */
  defaultZoom?: number
  /** The limits of every zoom. @default 24 and 2880 */
  minZoom?: number
  maxZoom?: number
  /** `false` leaves the wheel, two fingers and the `Alt` keys alone. @default true */
  zoomable?: MaybeRefOrGetter<boolean | undefined>
  /** Open groups, `v-model` style. */
  expanded?: Ref<readonly SchedulerResourceId[]>
  /** @default 'all' */
  defaultExpanded?: readonly SchedulerResourceId[] | 'all'
  /** Length of an event that is added with a key. @default 60 */
  createMinutes?: number
  /** What is in view: once for the first view in the page, then whenever scrolling or zoom has come to rest. */
  onVisibleChange?: (visible: {
    readonly interval: SchedulerInterval
    readonly resourceIds: readonly SchedulerResourceId[]
  }) => void
  messages?: MaybeRefOrGetter<Partial<GhostSchedulerRowsMessages> | undefined>
}

export interface UseGhostSchedulerRowsReturn extends SchedulerFeature {
  timeline: UseGhostTimelineReturn<ZonedDateTime>
  /** Rows that are not in a closed group, in order. */
  rows: ComputedRef<readonly SchedulerRow[]>
  /** Focuses the heading of a row. `false` when it is not shown. */
  focusResource: (id: SchedulerResourceId) => boolean
}

export interface SchedulerRow {
  readonly resource: SchedulerResource
  /** From 1. */
  readonly level: number
  /** `undefined` without children. */
  readonly expanded: boolean | undefined
  /** Lanes at the busiest moment, at this zoom. At least 1. */
  readonly lanes: number
  /** Its events in time order, each with its lane from 0. `timeline.xOf` gives the place in time. */
  readonly events: readonly {
    readonly id: SchedulerEventId
    readonly lane: number
  }[]
  /** In pixels. `null` until the page has been measured. */
  readonly top: number | null
  readonly height: number | null
}
```

| Prop              | Type                                                                | Default     | Contract                                                                                   |
| ----------------- | ------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------ |
| `features`        | `readonly SchedulerFeature[]`                                       | `[]`        | [Read once](/specs/gantt#gantt-0-12-features), as in the Gantt.                            |
| `checkReschedule` | `(request: SchedulerRequest, event: TEvent) => string \| undefined` | `undefined` | [Why an event may not go there](#scheduler-0-12-check). Synchronous, without side effects. |

| Slot       | Props                                                                            | Contract                                                                                                    |
| ---------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `resource` | `{ resource: SchedulerResource, level: number, expanded: boolean \| undefined }` | The heading of a row, or of a column in `timeline`. Default: `title`. It must render text, and no controls. |

```vue
<script setup lang="ts">
const rows = useGhostSchedulerRows({ onVisibleChange: loadEvents })

// `closedTimes` have a `resourceId`, so the row shows them shaded.
function whyNot({ proposed, resource }: SchedulerRequest, event: Booking) {
  const roomId = resource?.proposed ?? event.roomId
  const closed = closedTimes.find(
    (time) =>
      time.resourceId === roomId &&
      time.start.compare(proposed.end) < 0 &&
      time.end.compare(proposed.start) > 0,
  )
  return closed && `${closed.label}. Pick another time or room.`
}
</script>

<template>
  <GhostScheduler
    view="rows"
    aria-label="Rooms, week of August 9"
    :features="[rows]"
    :events="events"
    :resources="rooms"
    :event-resource="(event) => event.roomId"
    :range="range"
    :shaded-intervals="closedTimes"
    :check-reschedule="whyNot"
    time-zone="America/Chicago"
    resizable
    reassignable
    :request-reschedule="save"
  />
</template>
```

- **`view="rows"`** without the feature or without `resources` shows the agenda and logs a diagnostic. So no application gets an empty page.
- **`SchedulerFeature`** is opaque, like the Gantt's: only GhostVue's composables make one.
- **`GhostSchedulerRowsMessages`** has the texts that only this view needs: `openGroup`, `closeGroup`, `groupSummary`, `emptyRow` and `zoomed`. All others stay in `GhostSchedulerMessages`.
- **`focusEvent`** for an event in a closed group opens its groups first. `scrollToTime` brings the instant to the inline start.
- **Wrong combinations** never break the page, and say so with a development warning: of two views in one root only the first shows, and `GhostSchedulerRows` without its feature or without `resources` shows nothing but the zone text of the root.
- **Exposed on `GhostScheduler`,** besides the methods of today: `request(id, change)`, as in [`useGhostScheduler`](#scheduler-0-12-parts).
- **Everything else is the props of today:** `countsAsOverlap`, `eventAttrs`, `shadedIntervals`, `selectedInterval`, `allDayEvents`, `now`, `startCreate`, `resizable`, `reassignable`, selection, editor and messages.

### Rows {#scheduler-0-12-rows}

**User task.** A planner sees five rooms and ten people for a week, closes the rooms, zooms out to the month, and moves a class from one teacher to another.

- **One row for each resource** in the order of `resources`, with children below their parent. The heading stays at the inline start and the dates stay at the top. An event whose resource is not known is left out, [as today](#scheduler-additions-0-10-resources).
- **Overlapping events stack,** and the row grows. Here every pair that shares time gets its own lane, whatever `countsAsOverlap` says, so that nothing is hidden. The function still decides what the text calls an overlap.
- **Groups.** A parent has a row too, and can have events of its own. Closed, its row also shows a thin band wherever a hidden row has an event, and its heading says "12 events in 5 rows". A `parentId` that is missing or makes a circle counts as none, with a warning.
- **Headings only.** With `acceptsEvents: false` a resource is no choice in the editor, no drop place, and nothing can be drawn there, in every view. An event that the data puts there is still shown. In `timeline` it has a column only when it has an event in `range`.
- **Without the rows feature** `parentId` is not read, so the columns of `timeline` are those of today, also when records carry such a field already.
- **The axis is elapsed time** ([T3](/plans/planning-timeline#decisions)). Each hour has the same width, so Sunday, March 14, 2027 in Chicago is 23 hours wide. The [markers](#scheduler-semantics) of a clock change are the same as in `timeline`.
- **Whole days when zoomed out.** Under 160px for a day, an event is drawn over every day that it touches, not counting a day at whose midnight it ends, and lanes are counted by day. So a class of 90 minutes can be seen and moved in a month. Lanes are then `1.75rem` high, the order in a day is by time, and the bar shows title and start
  time. Row heights change at that point, and rows glide to them. The width of a day stops at 24px. An application that sets a lower `minZoom` gets bars there that are not drag targets, and uses the keys and the editor.
- **Long events.** One that goes beyond `range` is cut there and has `data-clipped-start` or `data-clipped-end`. Its title stays in view while the event is, and moves along inside the bar.
- **What fits in a bar:** title and start time on one line. What does not fit ends with an ellipsis, and a bar that is too narrow for one word has its title beside it when there is room before the next event.
- **One box for the rest.** Full times, overlaps and the buttons are in the [details panel](#scheduler-semantics), which here every event has. It opens with the focus, and also when a mouse rests on the bar. The pointer can go from the bar into the panel and press its buttons, and `Escape` hides it. There is no
  tooltip. During a drag the panel is closed.
- **Parts.** Each event is an `event-cell` with `event` as its direct child. What `eventAttrs` returns and all state attributes are on the cell, as they are on `row` and `item` today. So `[data-telescope='north'] > [data-part='event']` colors an event in the three grids. In the agenda the attribute is on `item`, which has no `event` in it, so there it is `[data-telescope='north'][data-part='item']`.
- **All-day events** are banners above the rows, as in `days`.
- **Long lists.** Only the rows and events near the visible ones are mounted, by the [shared contract](/plans/shared-row-virtualization#contract-rules). The focused and the dragged event stay mounted.
- **Row heights** are the number of lanes, from the data, times the height of a lane, from CSS. The server and the first client render place rows with `calc()` from the lane count, so they need no pixels. In the page, the composable reads the height of a lane and of a heading, and reads them again when they
  change: density, font size, zoom, and the switch to the narrow layout. The first visible row stays where it is. Events are never measured.
- **Under 40rem** the heading is a line of its own above its lanes, over the full width, and stays at the start while time scrolls below it.

#### Changing events {#scheduler-0-12-gestures}

All rules for [dragging](#scheduler-dragging), [length](#scheduler-additions-resize), [resources](#scheduler-additions-0-10-resources) and [drawing](#scheduler-additions-create) stay, and the requests are the same. Different here:

- **Sideways is time, up and down is the resource.** 4 pixels in any direction start a drag. Without `reassignable` the event stays in its row. Auto-scroll works at all four edges, also to rows that are not mounted yet. An `acceptsEvents: false` row takes nothing. Resting on a closed group for 600ms opens it.
- **Both ends have an edge.** The start edge changes the start and keeps the end. Bars under 32px wide have no edges, and the editor does it. Under 160px for a day, only events on more than one day have them, and an edge moves its end by whole days. An accepted request that changed one end is announced with `resized`.
- **Steps follow the zoom.** A step is `snapMinutes` where that is at least 4px wide. Otherwise it is the first of 10, 15, 30 and 60 minutes that is a multiple of `snapMinutes` and wide enough. So with 5 minutes and the default zoom, steps are 10 minutes. The preview always shows the
  exact times, and the editor can set any time at any zoom.
- **Whole days.** Under 160px for a day, an event moves by whole days and keeps its clock time and its elapsed length, and a new one is drawn in whole days. Where the clock skips that time, it starts at the first time after the gap. Where the time comes twice, it is the first of the two. The preview and the
  request have that time.
- **While dragging,** the place is marked in the row with the times as text, and the other events of that row make room.
- **Touch** is the hold of today. Two fingers zoom.

### Where an event may not go {#scheduler-0-12-check}

`checkReschedule` returns a sentence, such as "The studio is closed on Mondays.", or `undefined`. An empty string counts as `undefined`, with a development warning.

- **While dragging** it is called once for each new place. The place gets `data-refused` and shows the sentence. A release there calls nothing, puts the event back and announces the sentence.
- **In the editor** Save shows it like a rejection and requests nothing.
- **For what depends on the event, the time or the place.** A time that is closed for everybody is better also in `shadedIntervals`, which shows it before anyone drags.
- **It is a help and not a guard.** The application still decides in `requestReschedule`. Nothing is checked for events that are there already, and nothing while a new event is drawn: `startCreate` gets the span and the resource, and decides.

### Keyboard and screen readers {#scheduler-0-12-accessibility}

In `rows` the view is a `treegrid`, or a `grid` without groups, and one Tab stop. A row is a resource: first its heading (`rowheader`), then a `gridcell` for each event in time order. So people can walk through a person's day, and reach a person who has none.

| Key                                 | On a heading                                             | On an event                                                                                        |
| ----------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Arrow to the inline end             | Opens a closed group. Otherwise the first event          | Next event, in time order                                                                          |
| Arrow to the inline start           | Closes an open group. Otherwise the heading of its group | Previous event, or the heading                                                                     |
| Down, up                            | The heading of the next or previous row                  | In the next or previous row, the event that starts nearest in time. The heading when there is none |
| `Home`, `End`                       | Nothing, last event                                      | The heading, last event                                                                            |
| `Ctrl+Home`, `Ctrl+End`             | First and last row, in the same way as up and down       | The same                                                                                           |
| `PageDown`, `PageUp`                | As many rows as are in view                              | The same                                                                                           |
| `Enter`, `F2`                       | Opens or closes a group                                  | Opens Reschedule                                                                                   |
| `Space`                             | Nothing                                                  | Selects, as today                                                                                  |
| `Insert`, or `Ctrl`/`Cmd` + `Enter` | Calls `startCreate` at the middle of the view            | Calls `startCreate` at the end of the event                                                        |
| `Alt` + `+`, `-`, `0`               | Zooms in, out, or to the whole range                     | The same                                                                                           |

- **Up and down remember the time,** in a run of up and down that began on an event. Any other key, a click, or a start on a heading ends that, and then up and down go from heading to heading. Through three rows without events and on to a fourth, the focus comes out near where it started.
- **An event says** its title, times with the length, and overlaps. The pending text, the reason of a rejection, and the resource are its description. The time of a neighbor in another row is not read.
- **Rows and events that are not mounted** count: `aria-rowcount`, `aria-rowindex`, and `aria-colindex` with the event's place in its row.
- **Focus brings the event into view,** sideways by its start. An event that already fills the view does not scroll.
- **Every drag has a path by keyboard:** the editor has date, start, duration and resource, and `Insert` starts a new event in the row. The rule that an application with `startCreate` also has a [button for it](#scheduler-additions-create) stays.
- **Removal.** When the focused event is gone, the next event in its row has the focus, then the previous one, then the heading. When the row is gone or its group is closed, the heading of the group, then the [order of today](#scheduler-focus).
- **Changing `view`** keeps the focus on the event. Focus on a heading moves to the first event of that resource, and to the view itself when it has none.

### Parts {#scheduler-0-12-parts}

`GhostScheduler` is the ready-made arrangement, with the three views of today and the editor. An application that needs one view writes:

```vue
<GhostSchedulerRoot aria-label="Rooms" v-bind="data" :features="[rows]">
  <GhostSchedulerRows />
  <GhostSchedulerEditor />
</GhostSchedulerRoot>
```

- **Views:** `GhostSchedulerTimeline`, `GhostSchedulerDays`, `GhostSchedulerAgenda` and `GhostSchedulerRows`. One at a time is in the page. `view` belongs to `GhostScheduler` only.
- **An own view of rows** places headings with `rows.rows`, and events with `timeline.xOf` and the lane. It has no gestures of the scheduler, and sends what it does with `request`.
- **`GhostSchedulerRoot`** has all other props of `GhostScheduler`, its events and its exposed methods, and renders the zone text and the status. Slots `event`, `resource` and `empty` are on the views.
- **An own editor.** Leave out `GhostSchedulerEditor` and show a form while `editing` has an ID. `Enter`, Reschedule and `openReschedule` set it. Development builds warn when nothing reads `editing` and there is no editor.

```ts
/** In a child of `GhostSchedulerRoot`. */
export interface UseGhostSchedulerReturn<TEvent extends SchedulerEvent> {
  /** The events that are shown, in time order. */
  events: ComputedRef<readonly TEvent[]>
  /** The event whose editor should be open. */
  editing: Readonly<Ref<SchedulerEventId | null>>
  /** As the method of `GhostScheduler`. Sets `editing`. */
  openReschedule: (id: SchedulerEventId) => boolean
  /** Ends editing and gives the focus back to the event. */
  closeEditor: () => void
  isPending: (id: SchedulerEventId) => boolean
  /** The answer of `checkReschedule` for this change. */
  check: (id: SchedulerEventId, change: SchedulerChange) => string | undefined
  /** Calls `requestReschedule` with all rules of today, and announces the outcome. */
  request: (
    id: SchedulerEventId,
    change: SchedulerChange,
  ) => Promise<SchedulerOutcome>
  format: SchedulerFormat
  focusEvent: (id: SchedulerEventId) => boolean
  announce: (message: string) => void
}

/** What is left out stays as it is. */
export interface SchedulerChange {
  readonly start?: ZonedDateTime
  readonly end?: ZonedDateTime
  readonly resourceId?: SchedulerResourceId
}
```

A `start` without an `end` moves the event and keeps its length. `request` for an event that is gone, read-only or pending, or for a change that `resizable` or `reassignable` does not allow, gives `{ status: 'canceled' }` and calls nothing.

#### Two steps for later, gone through once {#scheduler-0-12-later}

To see that nothing here has to break:

- **One event for several people.** `eventResource` can then also return a list. The event has a cell in each of those rows, all cells show its state, and the focus is on one cell. `focusEvent(id)` goes to the first. `request.resource` already says which resource is replaced by which, and that stays true when one of two people
  hands over. `SchedulerChange` gets an optional field for the one that is replaced.
- **A day off for one person.** `allDayEvents` get an optional `resourceId`. Such an entry is then in the row, in a lane over its days, and no longer in the banner. An entry without it stays above all rows.

### Look and motion {#scheduler-0-12-look}

For every view, in the recipe:

- **Events** are soft bars with a strong edge at their start and text in the ink color. An application gives an event its color with `--ghost-scheduler-event-color`, and the tint, edge and text come from it with enough contrast in light and dark.
- **Flaws that go away.** A zone label such as "UTC-6 to UTC-5" no longer breaks at the hyphen. Text that does not fit ends with an ellipsis. Overlaps and Reschedule have space between them.
- **Short events show their title.** In `timeline` and `days`, an event of 15 minutes shows one line with its title as far as it fits. Times and buttons are in the details panel, as today.
- **Narrow lanes.** An event under 7rem wide is treated like a short one: title in the block, the rest in the panel. So a time never breaks into single characters on a phone.
- **Motion** as in the [shared text](/plans/planning-timeline#motion): events glide after a request, a rejection or new data, lanes make room, and another view or range cross-fades.

### Styles {#scheduler-0-12-styles}

| Path in `@ghostvue/themes/recipes/` | For                                                                         | Limit   |
| ----------------------------------- | --------------------------------------------------------------------------- | ------- |
| `scheduler.css`                     | `GhostScheduler` with the three views of today. The path of today (4,540 B) | 5,500 B |
| `scheduler-rows.css`                | `GhostSchedulerRows`, after `scheduler.css` or `scheduler-base.css`         | 2,100 B |
| `scheduler-base.css`                | For own layouts: events, details panel, editor, zone text                   | 3,200 B |
| `scheduler-timeline.css`            | `GhostSchedulerTimeline`, `GhostSchedulerDays`, all-day events              | 2,000 B |
| `scheduler-agenda.css`              | `GhostSchedulerAgenda`                                                      | 600 B   |

`scheduler.css` is the base with the timeline and the agenda. New parts: `resource-row`, `resource-heading`, `group-toggle`, `group-summary`, `start-edge`, `time-header`, `event-cell`, `drop-place`. New attribute: `data-refused`, on `drop-place` only, so no name that an application uses in `eventAttrs` is taken. New properties for the application:
`--ghost-scheduler-resource-size` (width of the headings, `12rem`), `--ghost-scheduler-row-lane-size` (height of a lane, `2.5rem`, and `1.75rem` with whole days) and `--ghost-scheduler-event-color`.

### Traces {#scheduler-0-12-traces}

The zone is `America/Chicago`, a day is 960 pixels wide, and `snapMinutes` is 15. `range` is Saturday, March 13 to Monday, March 15, 2027.

1. **A skipped hour.** The axis is 71 hours long, 2,840 pixels. 9:00 AM on Sunday is 32 hours after the start, at 1,280 pixels. Class, Saturday 9:00 to 10:30 AM, is dragged 960 pixels to the right. That is 24 elapsed hours, so the preview says Sunday, 10:00 to 11:30 AM.
2. **Zoomed out.** At 80 pixels for a day the same event is dragged 80 pixels to the right. It is drawn over all of Saturday, moves by one day and keeps its clock time: Sunday, 9:00 to 10:30 AM.
3. **Times that the clock skips or repeats.** At 80 pixels for a day, Night check, Saturday 2:30 to 3:00 AM, is dragged to Sunday, March 14. That time does not exist, so the preview and the request say 3:00 to 3:30 AM. In another range, Night shift, Saturday, November 6, 1:30 to 3:00 AM, is dragged to Sunday, November 7.
   It gets the first 1:30 AM, at UTC-5, and ends 90 minutes later, at 2:00 AM, UTC-6.
4. **Another person.** Class is dragged from Mei's row to Tom's, at the same time. The request has equal times and `resource: { original: 'mei', proposed: 'tom' }`. By keyboard, `Enter`, Tom in Resource and Save give a deep-equal request.
5. **Refused.** Tom is away on Monday, and `checkReschedule` returns "Tom is away on Monday." The drag to Monday in Tom's row shows that sentence. Release calls nothing, the event glides back, and the sentence is announced. In the editor the same change shows it above Save.
6. **Empty rows.** The focus is on Class in Mei's row, 9:00 AM. The next two rows have no events, and the fourth has one at 8:00 AM and one at 10:30 AM. Three times `ArrowDown` goes to two headings and then to the event at 8:00 AM, which starts nearest.

### Guardrails {#scheduler-0-12-guardrails}

Each line is a test that the build must bring.

| Part    | Must hold                                                                                                                              | Would break it                                          | Evidence                                                                                                              |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| All     | Without the new props, requests, keys and texts of the three views do not change                                                       | `ArrowRight` opens something in the timeline            | The tests of 0.11.0                                                                                                   |
| Parts   | `GhostScheduler` and the same arrangement from parts give the same markup                                                              | An injection that is not exported                       | Unit: both rendered, compared, for each view; an example with an own editor and one with a single view                |
| Parts   | A page with one view does not load the others                                                                                          | The agenda comes along with the rows                    | The sizes below, and an import check                                                                                  |
| Rows    | No event is drawn over another                                                                                                         | Two events that don't count as overlapping share a lane | Unit: 5,000 random rows, with and without `countsAsOverlap`                                                           |
| Rows    | Each hour has the same width, and no time is lost or doubled                                                                           | An event in the repeated hour is drawn an hour early    | Unit: both clock changes in Chicago, Lord Howe and Santiago; browser: traces 1 to 3                                   |
| All     | An application that only updates keeps its columns and its marks                                                                       | Records with a `parentId` lose a column                 | Unit: `parentId` without the feature; browser: the selector of the guide in all four views                            |
| Rows    | In a month, a class of 15 minutes can be seen, hit and moved                                                                           | A bar of 2px                                            | Browser: 24px, 32px and 159px for a day, with mouse and touch                                                         |
| Rows    | Rows have the right height at once, and after each change                                                                              | The server draws one lane for all                       | SSR and browser: first render, density, font size, 375px, and a zoom over the 160px line, with the first row in place |
| Gesture | Steps are at least 4px wide and never leave the grid of `snapMinutes`                                                                  | A jump to half hours                                    | Unit: 1, 5, 10, 15, 30 and 60 minutes at ten zoom levels                                                              |
| Rows    | 1,000 rows with 10,000 events scroll at 60 frames per second                                                                           | Every event is mounted                                  | Measured: no more than 1 in 20 frames over 17ms, and the number of mounted events                                     |
| Rows    | Headings and dates stay in line with rows and columns in a fast scroll                                                                 | A heading is a frame late                               | Browser: positions while scrolling, in three engines                                                                  |
| Gesture | A drag and the editor send equal requests                                                                                              | The start edge moves the end too                        | Browser: move, both edges, another row, each at three zoom levels, left to right and right to left                    |
| Gesture | A drag reaches a row that is not mounted, and `Escape` puts the event back                                                             | The dragged event is unmounted                          | Browser: 500 rows down with auto-scroll, with mouse and touch                                                         |
| Check   | A refused place never calls `requestReschedule`                                                                                        | The release is a few pixels off the preview             | Unit and browser: trace 5, in `timeline`, `days` and `rows`                                                           |
| Keys    | Every row and every shown event can be reached, and up and then down returns to the same event or one that starts at the same distance | A row without events stops the arrow key                | Browser: empty rows, closed groups, events that are not mounted; axe                                                  |
| Focus   | The focus is never lost                                                                                                                | It falls to the page when a group closes                | Browser: removal, closing, a change of `view`, `range` and `resources`                                                |
| Look    | Each flaw in the list is gone                                                                                                          | "UTC-" at the end of a line                             | Visual and boxes: 375px and 1280px, four palettes, light, dark, forced colors                                         |
| Look    | Text on an event has enough contrast for any color                                                                                     | Yellow with white text                                  | Unit: 200 colors in light and dark, at least 4.5:1                                                                    |
| Board   | Its drag does not change                                                                                                               | The shared drag session works only sideways             | The Board's drag tests                                                                                                |
| Server  | Server and client render the same                                                                                                      | Another number of rows                                  | SSR: `rows` with groups, and each part alone                                                                          |

Screen readers in the new grid, and real touch screens, are checked by hand. No check is recorded yet. Only a throwaway prototype of the look and the gestures has been tried, in Chromium. Nobody has tried the keys, the long lists or the phone layout yet.

### Size {#scheduler-0-12-size}

Limits, compressed. They are estimates until the split is built. A build that needs more stops and asks.

| Import                                                        | Limit   |
| ------------------------------------------------------------- | ------- |
| `GhostScheduler` (64 kB today)                                | 69 kB   |
| `useGhostSchedulerRows` and `GhostSchedulerRows`, in addition | +17 kB  |
| Root, rows and editor                                         | 76.5 kB |
| Root and agenda, without an editor                            | 32 kB   |

Root, rows and editor were 68 kB and the rows +16 kB before [changing events](#scheduler-0-12-gestures) was built. With it, that set contains the shared drag code, which pages with the timeline or day columns load already. The [look and motion](#scheduler-0-12-look) came after that, for 1.6 kB in every set.

### Compatibility {#scheduler-0-12-compatibility}

- **`SchedulerView` gets a member,** so a `switch` that must cover every one no longer compiles. More can come in a minor release, and the guide shows a default branch.
- **The look changes** for every application that uses the recipe. The fill and the edge of events change. Their text keeps the color of today, `--ghost-surface-fg`, so an application that sets its own background needs nothing new. Short and narrow events show less in the block and the rest in the panel. That gets a row on the upgrade page.
- **Everything else is added.** New parts and composables start as beta in 0.12.0 and become stable with the Scheduler.
- **Build order.** The parts first, then the rows, which also need the shared axis, then their gestures, then the look. `checkReschedule` comes with the gestures.

### Decisions for review {#scheduler-0-12-decisions}

1. **S34: Rows are a fourth view with a feature,** so that applications without them load nothing. Alternative: a component of its own, with a second set of the same props.
2. **S35: In this view a row is a resource,** and events are its cells. Alternative: a row for each event, as in the other views. With 1,000 people nobody could then find an empty one.
3. **S36: Every event gets its own lane here,** also when a pair does not count as overlapping. Alternative: the rule of the timeline, which can draw one event over the other.
4. **S37: Elapsed hours on the axis,** and whole days when zoomed out. Alternative: clock time on the axis, with a hatched hour twice a year, as in day columns.
5. **S38: `checkReschedule` gives a sentence and not only "no".** Alternative: a yes or no, and people have to guess why.
6. **S39: Narrow events behave like short ones.** Alternative: smaller text, which can't be read on a phone either.
7. **S40: Zoomed out, events fill whole days.** Alternative: their true width, which is 2px for a class in a month.
