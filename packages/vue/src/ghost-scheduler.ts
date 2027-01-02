import type {
  SchedulerClockChange,
  SchedulerEvent,
  SchedulerEventId,
  SchedulerInterval,
  SchedulerOutcome,
  SchedulerOverlapPredicate,
  SchedulerRequest,
  SchedulerResourceId,
  SchedulerSkippedTime,
} from '@ghostvue/core/scheduler'
import type { CalendarDate, Time, ZonedDateTime } from '@internationalized/date'
import type { ComputedRef, Ref } from 'vue'

import type { ChartFeature } from './chart-features'
import type { GhostPortalTarget } from './ghost-portal'

/*
 * Public GhostScheduler contracts (docs/components/scheduler-spec.md, "Types
 * (exact contracts)"). Every time is a `ZonedDateTime` instant compared with
 * `compare()`, never by its fields, and shown in one app-selected display
 * zone. Typed times are `Time` values. The records, requests and clock changes
 * live in `@ghostvue/core/scheduler`, so a server can use them.
 */
export type {
  SchedulerClockChange,
  SchedulerEvent,
  SchedulerEventId,
  SchedulerInterval,
  SchedulerOutcome,
  SchedulerOverlapPredicate,
  SchedulerRequest,
  SchedulerResourceId,
  SchedulerSkippedTime,
} from '@ghostvue/core/scheduler'

/** A room, person or machine that an event belongs to. */
export interface SchedulerResource {
  /** Unique among the resources. */
  readonly id: SchedulerResourceId
  /** Plain text, such as "Room A". */
  readonly title: string
  /**
   * The group that it is in: the ID of another resource. Read only with
   * `useGhostSchedulerRows`.
   */
  readonly parentId?: SchedulerResourceId | null
  /**
   * `false` for a heading such as "Rooms". Nothing can be put there.
   * @default true
   */
  readonly acceptsEvents?: boolean
}

/** The type of `selectedInterval`. */
export interface SchedulerSelectedInterval extends SchedulerInterval {
  /**
   * With `resources`, only this resource's column shows it. Without it, every
   * column does. An ID that is not in `resources` leaves the interval out.
   */
  readonly resourceId?: SchedulerResourceId
}

/** A time span with a meaning, such as "Closed". Display only. */
export interface SchedulerShadedInterval extends SchedulerInterval {
  /** Plain text. What the shading means. */
  readonly label: string
  /**
   * With `resources`, only this resource's column shows it. Without it, every
   * column does. An ID that is not in `resources` leaves the interval out.
   */
  readonly resourceId?: SchedulerResourceId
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

/** Where a span was drawn. */
export interface SchedulerCreateContext {
  /** Set when it was drawn in a resource column or in a row. */
  readonly resourceId?: SchedulerResourceId
}

/**
 * Attributes for an event's root element: the timeline row, the agenda item,
 * and the cell in `rows`. Only `class` and `data-*` names are accepted, and the
 * scheduler's own `data-*` names are protected: a protected name is dropped,
 * with a warning in development.
 */
export interface SchedulerEventAttrs {
  readonly class?:
    string | readonly string[] | Readonly<Record<string, boolean>> | undefined
  readonly [name: `data-${string}`]:
    string | number | boolean | null | undefined
}

/**
 * Which view renders. App-owned; the scheduler never changes it. `timeline` is
 * one column of elapsed time, `days` has a column for each local date, `agenda`
 * lists the events of each date, and `rows` has a row for each resource, with
 * time from left to right. `rows` needs `useGhostSchedulerRows` in `features`.
 */
export type SchedulerView = 'timeline' | 'days' | 'agenda' | 'rows'

/** Selection behavior when `selectedEvents` is bound. */
export type SchedulerSelectionMode = 'single' | 'multiple'

/** Supported wall-clock snapping steps for dragging, in minutes. */
export type SchedulerSnapMinutes = 1 | 5 | 10 | 15 | 30 | 60

/** Level of the agenda's day headings. */
export type SchedulerHeadingLevel = 2 | 3 | 4 | 5 | 6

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

/** Props of the `event` slot in every view. */
export interface SchedulerEventSlotProps<
  TEvent extends SchedulerEvent = SchedulerEvent,
> {
  /** The app's event record, unchanged. */
  readonly event: TEvent
  /** The view that renders the event. */
  readonly view: SchedulerView
  /** Proposed times while this event is being dragged. */
  readonly preview: SchedulerInterval | undefined
  /**
   * The event's resource, or the proposed one while this event is dragged.
   * `undefined` without `resources`.
   */
  readonly resource: SchedulerResource | undefined
  /**
   * Titles of the other shown events that overlap the shown times, as
   * `countsAsOverlap` decides.
   */
  readonly overlaps: readonly string[]
  /** Whether the event is selected; `undefined` when events cannot be selected. */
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

/** Props of the `allDayEvent` slot. */
export interface SchedulerAllDayEventSlotProps {
  /** The app's record, unchanged. */
  readonly event: SchedulerAllDayEvent
}

/** Props of the `emptyDay` slot. */
export interface SchedulerEmptyDaySlotProps {
  /** The agenda day's local date in the display zone. */
  readonly date: CalendarDate
}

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
  /**
   * Event time text in the Time cell and agenda. "9:00 AM to 10:00 AM, 1 hour".
   * Day columns call it twice: for the text that is seen, and for the one with
   * every date that assistive technology gets.
   */
  eventTime: (interval: string, duration: string) => string
  /** Current-time sentence in the zone description, when `now` is in the range. "Now 10:33 AM." */
  currentTime: (now: ZonedDateTime, format: SchedulerFormat) => string
  /** Visible zone label. "Times in Central Time (America/Chicago)." */
  timeZoneLabel: (format: SchedulerFormat, timeZone: string) => string
  /** Timeline column header. "Event" */
  columnEvent: string
  /** Timeline column header. "Time" */
  columnTime: string
  /** Timeline column header and label of the editor's field. "Resource" */
  columnResource: string
  /** Timeline column header. "Overlaps" */
  columnOverlaps: string
  /** "Overlaps Design review", "Overlaps Standup and Design review", "" */
  overlaps: (titles: readonly string[]) => string
  /**
   * Clock-change marker on the timeline and in the zone description.
   * "Clocks go forward 1 hour at 2:00 AM on Sunday, March 14 (UTC-6 to UTC-5)."
   * "Clocks go back 1 hour at 2:00 AM on Sunday, November 7 (UTC-5 to UTC-6)."
   */
  clockChange: (change: SchedulerClockChange, format: SchedulerFormat) => string
  /**
   * "Selected time: 9:00 AM to 10:00 AM.", and with the resource of its
   * `resourceId`, "Selected time: Room B, 9:00 AM to 10:00 AM."
   */
  selectedInterval: (
    interval: SchedulerSelectedInterval,
    format: SchedulerFormat,
    resource?: SchedulerResource,
  ) => string
  /**
   * Name of the list of shaded intervals, of which the agenda has one for each
   * day. "Shaded times"
   */
  shadedIntervals: string
  /**
   * One entry of that list: the label, the resource of its `resourceId`, and
   * `SchedulerFormat.interval`. "Closed, Room B, Tuesday, June 8 at 6:00 PM to
   * Wednesday, June 9 at 12:00 AM". The agenda calls it for each day, with a
   * `format` whose `interval` leaves out the date of that day's heading.
   */
  shadedInterval: (
    interval: SchedulerShadedInterval,
    format: SchedulerFormat,
    resource?: SchedulerResource,
  ) => string
  /**
   * Heading of a day column. Visual only, because each row's time text has its
   * date. "Tue, Jun 8"
   */
  dayHeading: (date: CalendarDate, format: SchedulerFormat) => string
  /** Name of the list of all-day events. "All-day events" */
  allDayEvents: string
  /**
   * The dates of one. "Tuesday, June 8 to Thursday, June 10", or only the date
   * when it is a single one.
   */
  allDayDates: (event: SchedulerAllDayEvent, format: SchedulerFormat) => string
  /** Agenda day with no events. "No appointments" */
  emptyDay: string
  /** Visible text of the Reschedule button. "Reschedule" */
  rescheduleButton: string
  /** Visually hidden text after it, so the name is "Reschedule Workshop". */
  rescheduleButtonContext: (event: SchedulerEvent) => string
  /**
   * Selection toggle accessible name (`aria-label`) in every view. "Select
   * Workshop". Start it with the `selectButtonLabel` text so the visible
   * label stays part of the name (WCAG 2.5.3 Label in Name).
   */
  selectButton: (event: SchedulerEvent) => string
  /** Selection toggle visible text. "Select" */
  selectButtonLabel: string
  /** Editor title. "Reschedule Workshop" */
  editorTitle: (event: SchedulerEvent) => string
  /** Editor description. "Currently Tuesday, June 8, 9:00 AM to 10:00 AM. 1 hour." */
  editorCurrent: (event: SchedulerEvent, format: SchedulerFormat) => string
  /** Field label. "Date" */
  fieldDate: string
  /** Field label. "Start time" */
  fieldTime: string
  /** Field label. "Which 1:30 AM?" */
  fieldOccurrence: (typed: Time, format: SchedulerFormat) => string
  /**
   * Time field hint. "For example, 9:30 AM or 21:30." with a 12-hour
   * `locale`, "For example, 09:30 or 21:30." with a 24-hour one.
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
  /** Button. "Save" */
  save: string
  /** Button. "Cancel" */
  cancel: string
  /** Button shown instead of Cancel while a request is outstanding. "Close" */
  close: string
  /** Name of the Date field's calendar button. "Choose date" */
  datePickerTrigger: string
  /** Name of the Date field's calendar dialog. "Choose date" */
  datePickerDialog: string
  /** Name of the calendar dialog's Close control. "Close date picker" */
  datePickerClose: string
  /** Name and visible text of the previous-month button. "Previous month" */
  calendarPrevious: string
  /** Name and visible text of the next-month button. "Next month" */
  calendarNext: string
  /** Name of the calendar's navigation group. "Calendar navigation" */
  calendarNavigation: string
  /** "YYYY-MM-DD" */
  dateFormatHint: string
  /** Field error for an empty Date field. "Enter a date." */
  dateRequired: string
  /** "Enter a date like 2027-06-08." Incomplete or unreadable date text. */
  dateUnreadable: string
  /** "Confirm the date, or choose one from the calendar." Typed date not yet committed. */
  dateUnconfirmed: string
  /** Field error for an empty Start time field. "Enter a start time." */
  timeRequired: string
  /** Label of the Duration field, shown when `resizable` allows the event. "Duration in minutes" */
  fieldDuration: string
  /**
   * Duration field error for an edited value that is missing, unreadable,
   * 0 or more than 44,640 (31 days). "Enter a whole number of minutes from 1
   * to 44640, such as 90."
   */
  durationUnreadable: string
  /**
   * "Enter a time like 9:30 AM or 21:30." with a 12-hour `locale`, "Enter a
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
  /**
   * Acceptance of a request that kept the start or the end, and changed the
   * length.
   * "Workshop is now 9:00 AM to 10:30 AM, 1 hour 30 minutes. Overlaps Standup."
   */
  resized: (
    event: SchedulerEvent,
    overlaps: readonly string[],
    format: SchedulerFormat,
  ) => string
  /**
   * Acceptance after which the event has another resource. "Workshop moved to
   * Room B, 9:00 AM to 10:00 AM. Overlaps Standup."
   */
  reassigned: (
    event: SchedulerEvent,
    resource: SchedulerResource,
    overlaps: readonly string[],
    format: SchedulerFormat,
  ) => string
  /** A `requestReschedule` that threw or whose promise rejected. "Workshop was not changed. Try again." */
  requestFailed: (event: SchedulerEvent) => string
  /** The event is no longer shown. "Workshop is no longer shown." */
  noLongerShown: (title: string) => string
  /** Appended when a move or draft is discarded. "Move canceled." */
  moveCanceled: string
  /** Used in place of `moveCanceled` for a drag of an edge. "Resize canceled." */
  resizeCanceled: string
  /** "Workshop can no longer be rescheduled." */
  noLongerEditable: (title: string) => string
  /**
   * The event's times changed by another cause. "Workshop changed to 10:00 AM
   * to 11:00 AM." The scheduler appends `moveCanceled` (or `resizeCanceled`)
   * during a drag, and `reviewDraft` in an open editor with an edited field.
   */
  changedElsewhere: (event: SchedulerEvent, format: SchedulerFormat) => string
  /**
   * Used in place of `changedElsewhere` when another cause changed the event's
   * resource. "Workshop changed to Room B, 9:00 AM to 10:00 AM."
   */
  reassignedElsewhere: (
    event: SchedulerEvent,
    resource: SchedulerResource,
    format: SchedulerFormat,
  ) => string
  /** "Review your changes and save again." */
  reviewDraft: string
}

/** A change of an event. What is left out stays as it is. */
export interface SchedulerChange {
  /** Without `end`, the event moves and keeps its length. */
  readonly start?: ZonedDateTime
  readonly end?: ZonedDateTime
  readonly resourceId?: SchedulerResourceId
}

/**
 * Methods available from a template ref to {@link GhostScheduler} and
 * {@link GhostSchedulerRoot}.
 */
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
   * the top: its position in the timeline, or its day in the agenda. In `rows`
   * it is at the inline start. Focus does not move. `false` when the instant is outside `range`, or while an
   * event is dragged. `true` otherwise, also when there is nothing to scroll.
   */
  scrollToTime: (instant: ZonedDateTime) => boolean
  /** Sends a polite message through the scheduler's status element. */
  announce: (message: string) => void
  /**
   * Calls `requestReschedule` for a change that does not come from a drag or
   * the editor, by the same rules, and announces the outcome. Resolves with the
   * outcome. `{ status: 'canceled' }`, and nothing is called, when the event is
   * not shown, not editable or has an outstanding request, when `resizable` or
   * `reassignable` does not allow the change, or when it changes nothing.
   */
  request: (
    id: SchedulerEventId,
    change: SchedulerChange,
  ) => Promise<SchedulerOutcome>
}

/**
 * What a composable such as `useGhostSchedulerRows` adds to a scheduler, for
 * its `features`. Only GhostVue's composables make one.
 */
export type SchedulerFeature = ChartFeature<'GhostScheduler'>

/**
 * Props for {@link GhostSchedulerRoot}: everything that {@link GhostScheduler}
 * takes but `view`, because the part that is placed in the root is the view.
 */
export interface GhostSchedulerRootProps<TEvent extends SchedulerEvent> {
  /**
   * App-owned events. Never sorted, filtered, cloned or mutated. Display
   * order is derived: by start instant, then end instant, then array order.
   */
  events: readonly TEvent[]
  /**
   * Events with dates and no times, such as a holiday or a conference. They
   * are banners over the day columns and the rows, a list above the timeline,
   * and in the agenda the first items of each of their dates. Display only: they have no
   * Reschedule, selection or overlaps. Sorted by start, then array order.
   * @default []
   */
  allDayEvents?: readonly SchedulerAllDayEvent[]
  /**
   * IANA zone ID used for every layout and text. Never read from the
   * viewer's environment. An ID that `Intl` does not accept shows `UTC`.
   */
  timeZone: string
  /**
   * Visible instants, `end` exclusive. Required so server and client markup
   * agree; never derived from the current time.
   */
  range: SchedulerInterval
  /**
   * The rooms, people or machines that events belong to, in the order of the
   * columns or rows. In `timeline` each one is a column over the same time
   * axis, in `rows` a row. In the other views it is text on the event. Events of different resources never
   * overlap. Needs `eventResource`; without it, `resources` is ignored.
   * @default undefined
   */
  resources?: readonly SchedulerResource[] | undefined
  /**
   * The resource of an event. Synchronous, without side effects. An event
   * whose resource is not in `resources` is not shown in any view, so an
   * application that has such events adds a resource such as "Unassigned".
   * @default undefined
   */
  eventResource?:
    ((event: TEvent) => SchedulerResourceId | undefined) | undefined
  /**
   * Which editable events can also change their resource: `true` for all of
   * them, or a function that answers for one record. Synchronous, without
   * side effects. An allowed event can be dragged into another resource's
   * column and has a Resource field in the editor, and its requests can change
   * `resource.proposed`, so an application that turns this on must save it as
   * well as `proposed.start`. No effect without `resources`.
   * @default false
   */
  reassignable?: boolean | ((event: TEvent) => boolean)
  /**
   * Narrows which events overlap. Called for each pair of shown events whose
   * times intersect; return `false` when the pair does not count, for example
   * because one of them is tentative. With `resources` it is called only for
   * events of one resource. Drives the timeline lanes and every overlap text
   * and announcement. In `rows`, events that share time never share a lane. Define it once: a new
   * function on every render recomputes the layout every time. Without it,
   * every intersecting pair overlaps.
   * @default undefined
   */
  countsAsOverlap?: SchedulerOverlapPredicate<TEvent> | undefined
  /**
   * Adds a `class` and `data-*` attributes to each shown event's root
   * element, the row, the agenda item or the cell in `rows`, and to the
   * `continuation` parts of a row in day columns, for application CSS. Called
   * during render, on the server too, so it must be pure. Any other name, and
   * the scheduler's own `data-*` names, are dropped.
   * @default undefined
   */
  eventAttrs?: ((event: TEvent) => SchedulerEventAttrs | undefined) | undefined
  /**
   * Makes editable events reschedulable. Called at most once per confirmed,
   * changed move, length or resource with the original and proposed intervals in
   * the display zone. Return or resolve `{ status: 'accepted' }` after applying the move
   * to `events`, `{ status: 'rejected', message }`, or
   * `{ status: 'canceled' }` when the user gave up in a dialog of the
   * application. Without it no event offers Reschedule. Read when called, so
   * a replaced callback takes effect on the next request.
   * @default undefined
   */
  requestReschedule?:
    | ((
        request: SchedulerRequest,
      ) => SchedulerOutcome | PromiseLike<SchedulerOutcome>)
    | undefined
  /**
   * Refuses a change before it is requested: return a sentence for people, such
   * as "Tom is away on Monday.", or `undefined` to allow it. Called once for
   * each new place of a dragged event, which shows the sentence, and on Save in
   * the editor. Synchronous, without side effects. It is not asked about
   * the events that are there, a new event, or `request`.
   * @default undefined
   */
  checkReschedule?:
    | ((request: SchedulerRequest, event: TEvent) => string | undefined)
    | undefined
  /**
   * Which editable events can also change their length: `true` for all of
   * them, or a function that answers for one record. Synchronous, without
   * side effects. An allowed event gets an end edge to drag on the timeline, an
   * edge at both ends in `rows`, and a Duration field in the editor. Its requests
   * can change `proposed.end`, so an application that turns this on must save
   * `proposed.end` as well as `proposed.start`.
   * @default false
   */
  resizable?: boolean | ((event: TEvent) => boolean)
  /**
   * Makes the empty timeline a place to draw a time span with a pointer.
   * Called once for each span, in the display zone, with the resource of the
   * column or row when it was drawn in one. The scheduler creates
   * nothing and keeps nothing: the application takes over from there, for
   * example by opening its own form. Drawing needs a pointer, so the
   * application must also have a control, such as a New appointment button,
   * that opens the same form. In `rows`, `Insert` and `Ctrl` or `Cmd` with
   * `Enter` also call it, with the resource of the row.
   * @default undefined
   */
  startCreate?:
    | ((interval: SchedulerInterval, context: SchedulerCreateContext) => void)
    | undefined
  /**
   * Controlled event selection (`v-model:selectedEvents`). Omit it for a
   * selection the scheduler keeps (`defaultSelectedEvents`), or for no
   * selection state at all. IDs of hidden or absent events are kept.
   * @default undefined
   */
  selectedEvents?: readonly SchedulerEventId[] | undefined
  /**
   * Turns selection on without `selectedEvents` and sets the first
   * selection. An empty array starts with none. Read once; no effect while
   * `selectedEvents` is bound.
   * @default undefined
   */
  defaultSelectedEvents?: readonly SchedulerEventId[] | undefined
  /**
   * Used only when `selectedEvents` is bound or `defaultSelectedEvents` is
   * supplied.
   * @default 'single'
   */
  selectionMode?: SchedulerSelectionMode
  /**
   * App-supplied selected time span. Display only; the scheduler never
   * changes it.
   * @default undefined
   */
  selectedInterval?: SchedulerSelectedInterval | undefined
  /**
   * App-supplied spans with a meaning, such as the hours an office is
   * closed, drawn behind the events and listed as text. Display only: events
   * can still be moved there. An interval that does not end after its start
   * is left out.
   * @default []
   */
  shadedIntervals?: readonly SchedulerShadedInterval[]
  /**
   * Wall-clock snapping step for dragging and drawing on the timeline. A drag
   * snaps to instants whose wall clock in `timeZone` reads a whole multiple
   * of this many minutes, plus the event's own start; a repeated hour has
   * both readings and a skipped hour has none.
   * @default 15
   */
  snapMinutes?: SchedulerSnapMinutes
  /**
   * Optional current-time marker. Never computed by the scheduler.
   * @default undefined
   */
  now?: ZonedDateTime | undefined
  /**
   * `Intl` locale for text. Explicit so server and client format identically.
   * When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.
   */
  locale?: string | undefined
  /**
   * Parses the editor's Start time text into a time, or `undefined` when it
   * cannot. Supply it together with `formatTime`. Defaults to an English
   * parser of `H:mm`, `HH:mm`, `h:mm AM` and `h AM`.
   * @default undefined
   */
  parseTime?: ((text: string) => Time | undefined) | undefined
  /**
   * Writes a time into the Start time field. Supply it with `parseTime`;
   * `parseTime(formatTime(t))` must equal `t` for whole minutes. Defaults to
   * English `h:mm AM`, or `HH:mm` when `locale` uses a 24-hour clock.
   * @default undefined
   */
  formatTime?: ((time: Time) => string) | undefined
  /**
   * Level of the agenda's day headings.
   * @default 3
   */
  headingLevel?: SchedulerHeadingLevel
  /**
   * Teleport target for the editor and its pickers, so they can render
   * inside a theme scope.
   * When not set, the nearest `GhostConfigProvider` decides, then `'body'`.
   */
  portalTo?: GhostPortalTarget | undefined
  /** Overrides for labels, descriptions and announcements. */
  messages?: Partial<SchedulerMessages> | undefined
  /**
   * What the application adds, each from a composable that it calls, such as
   * `useGhostSchedulerRows`. Read once.
   * @default []
   */
  features?: readonly SchedulerFeature[]
}

/** Props for {@link GhostScheduler}. */
export interface GhostSchedulerProps<
  TEvent extends SchedulerEvent,
> extends GhostSchedulerRootProps<TEvent> {
  /**
   * Which view renders. App-owned; the scheduler never changes it. `rows`
   * needs `useGhostSchedulerRows` in `features`, and `resources`. Without them
   * the agenda is shown.
   * @default 'timeline'
   */
  view?: SchedulerView
}

/** Events emitted by {@link GhostScheduler} and {@link GhostSchedulerRoot}. */
export interface GhostSchedulerEmits {
  /**
   * Selected event IDs. Emits the full next array after `Space` on a
   * timeline row or a Select toggle, only when `selectedEvents` is bound or
   * `defaultSelectedEvents` is supplied.
   * IDs of hidden, out-of-range or absent events are kept, never pruned.
   */
  'update:selectedEvents': [selectedEvents: SchedulerEventId[]]
}

/** Props of the `resource` slot. */
export interface SchedulerResourceSlotProps {
  /** The app's record, unchanged. */
  readonly resource: SchedulerResource
  /** From 1. A column is always 1. */
  readonly level: number
  /** Whether a group is open; `undefined` without children, as for a column. */
  readonly expanded: boolean | undefined
}

/** Slots that every view has. */
interface SchedulerViewSlots<TEvent extends SchedulerEvent> {
  /**
   * Event content in every view. Bindings: `SchedulerEventSlotProps<TEvent>`
   * (`event`, `view`, `preview`, `resource`, `overlaps`, `selected`,
   * `pending`, `rescheduleError`). Default: `event.title`. In the timeline and
   * in `rows` it must not contain focusable content, because the event itself
   * has the focus; in the agenda it may hold the app's own links and buttons.
   */
  event?: (props: SchedulerEventSlotProps<TEvent>) => unknown
  /**
   * The title of an all-day event, in every view. Default: `event.title`. It
   * may hold the app's own links and buttons, except in `rows`, which shows it
   * in a banner and repeats it for assistive technology. The dates follow it.
   */
  allDayEvent?: (props: SchedulerAllDayEventSlotProps) => unknown
  /**
   * Content when the range is invalid or no events intersect it. In `rows`,
   * which also shows rows without events: when there is no row.
   */
  empty?: () => unknown
}

/** Slots of {@link GhostSchedulerTimeline}. */
export interface GhostSchedulerTimelineSlots<
  TEvent extends SchedulerEvent = SchedulerEvent,
> extends SchedulerViewSlots<TEvent> {
  /**
   * The heading of a row, or of a column when the timeline has one for each
   * resource. Default: `resource.title`. It must render text, and no controls.
   * A column's is hidden from assistive technology, which gets the title with
   * each event.
   */
  resource?: (props: SchedulerResourceSlotProps) => unknown
}

/** Slots of {@link GhostSchedulerDays}. */
export type GhostSchedulerDaysSlots<
  TEvent extends SchedulerEvent = SchedulerEvent,
> = SchedulerViewSlots<TEvent>

/** Slots of {@link GhostSchedulerAgenda}. */
export interface GhostSchedulerAgendaSlots<
  TEvent extends SchedulerEvent = SchedulerEvent,
> extends SchedulerViewSlots<TEvent> {
  /** Content of an agenda day with no events. Default: `messages.emptyDay`. */
  emptyDay?: (props: SchedulerEmptyDaySlotProps) => unknown
}

/** Slots of {@link GhostSchedulerRoot}. */
export interface GhostSchedulerRootSlots {
  /** The view, the editor, and anything else that belongs to the scheduler. */
  default?: () => unknown
}

/** Slots of {@link GhostScheduler}. */
export interface GhostSchedulerSlots<TEvent extends SchedulerEvent>
  extends
    GhostSchedulerTimelineSlots<TEvent>,
    GhostSchedulerAgendaSlots<TEvent> {}

/**
 * What `useGhostScheduler` gives to a component inside
 * {@link GhostSchedulerRoot}.
 */
export interface UseGhostSchedulerReturn<
  TEvent extends SchedulerEvent = SchedulerEvent,
> {
  /** The events that are shown, in time order. */
  readonly events: ComputedRef<readonly TEvent[]>
  /**
   * The event whose editor should be open. `Enter`, Reschedule and
   * `openReschedule` set it, and it goes back to `null` when the event leaves
   * or becomes read-only.
   */
  readonly editing: Readonly<Ref<SchedulerEventId | null>>
  /** As {@link SchedulerExposed.openReschedule}. Sets `editing`. */
  readonly openReschedule: (id: SchedulerEventId) => boolean
  /** Ends editing and gives the focus back to the event. */
  readonly closeEditor: () => void
  /** Whether a request for the event is outstanding. */
  readonly isPending: (id: SchedulerEventId) => boolean
  /** As {@link SchedulerExposed.request}. */
  readonly request: (
    id: SchedulerEventId,
    change: SchedulerChange,
  ) => Promise<SchedulerOutcome>
  /**
   * The answer of `checkReschedule` for a change, for your own editor. Also
   * `undefined` for a change that `request` would not ask for.
   */
  readonly check: (
    id: SchedulerEventId,
    change: SchedulerChange,
  ) => string | undefined
  /** The formatting helpers that message functions get. */
  readonly format: SchedulerFormat
  /** As {@link SchedulerExposed.focusEvent}. */
  readonly focusEvent: (id: SchedulerEventId) => boolean
  /** As {@link SchedulerExposed.announce}. */
  readonly announce: (message: string) => void
}
