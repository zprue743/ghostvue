import type {
  CalendarDate,
  CalendarDateTime,
  Time,
  ZonedDateTime,
} from '@internationalized/date'

import type { GhostPortalTarget } from './ghost-portal'

/*
 * Public GhostScheduler contracts (docs/components/scheduler-spec.md, "Types
 * (exact contracts)"). Every time is a `ZonedDateTime` instant compared with
 * `compare()`, never by its fields, and shown in one app-selected display
 * zone. Typed times are `Time` values.
 */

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

/** A time span with a meaning, such as "Closed". Display only. */
export interface SchedulerShadedInterval extends SchedulerInterval {
  /** Plain text. What the shading means. */
  readonly label: string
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
 * The single request made for a confirmed, changed move or length. Both
 * intervals are expressed in the display time zone at the moment of the
 * request, so each `ZonedDateTime` names one instant and its offset
 * unambiguously. `proposed` always has the same elapsed duration as
 * `original`, unless `resizable` allows this event to change it.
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

/** Which view renders. App-owned; the scheduler never changes it. */
export type SchedulerView = 'timeline' | 'agenda'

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

/** Props of the `event` slot in both views. */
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
  /** Event time text in the Time cell and agenda. "9:00 AM to 10:00 AM, 1 hour" */
  eventTime: (interval: string, duration: string) => string
  /** Current-time sentence in the zone description, when `now` is in the range. "Now 10:33 AM." */
  currentTime: (now: ZonedDateTime, format: SchedulerFormat) => string
  /** Visible zone label. "Times in Central Time (America/Chicago)." */
  timeZoneLabel: (format: SchedulerFormat, timeZone: string) => string
  /** Timeline column header. "Event" */
  columnEvent: string
  /** Timeline column header. "Time" */
  columnTime: string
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
  /** "Selected time: 9:00 AM to 10:00 AM." */
  selectedInterval: (
    interval: SchedulerInterval,
    format: SchedulerFormat,
  ) => string
  /** Name of the list of shaded intervals. "Shaded times" */
  shadedIntervals: string
  /**
   * One entry of that list: the label and `SchedulerFormat.interval`.
   * "Closed, Tuesday, June 8 at 6:00 PM to Wednesday, June 9 at 12:00 AM"
   */
  shadedInterval: (
    interval: SchedulerShadedInterval,
    format: SchedulerFormat,
  ) => string
  /** Agenda day with no events. "No appointments" */
  emptyDay: string
  /** Visible text of the Reschedule button. "Reschedule" */
  rescheduleButton: string
  /** Visually hidden text after it, so the name is "Reschedule Workshop". */
  rescheduleButtonContext: (event: SchedulerEvent) => string
  /**
   * Selection toggle accessible name (`aria-label`) in both views. "Select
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
   * Acceptance of a request that kept the start and changed the length.
   * "Workshop is now 9:00 AM to 10:30 AM, 1 hour 30 minutes. Overlaps Standup."
   */
  resized: (
    event: SchedulerEvent,
    overlaps: readonly string[],
    format: SchedulerFormat,
  ) => string
  /** A `requestReschedule` that threw or whose promise rejected. "Workshop was not changed. Try again." */
  requestFailed: (event: SchedulerEvent) => string
  /** The event is no longer shown. "Workshop is no longer shown." */
  noLongerShown: (title: string) => string
  /** Appended when a move or draft is discarded. "Move canceled." */
  moveCanceled: string
  /** Used in place of `moveCanceled` for a drag of the end edge. "Resize canceled." */
  resizeCanceled: string
  /** "Workshop can no longer be rescheduled." */
  noLongerEditable: (title: string) => string
  /**
   * The event's times changed by another cause. "Workshop changed to 10:00 AM
   * to 11:00 AM." The scheduler appends `moveCanceled` (or `resizeCanceled`)
   * during a drag, and `reviewDraft` in an open editor with an edited field.
   */
  changedElsewhere: (event: SchedulerEvent, format: SchedulerFormat) => string
  /** "Review your changes and save again." */
  reviewDraft: string
}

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
  /** Offset before the change in milliseconds, as `ZonedDateTime.offset`. */
  readonly offsetBefore: number
  /** Offset after the change in milliseconds, as `ZonedDateTime.offset`. */
  readonly offsetAfter: number
  /**
   * The wall reading of `at` under the old offset: 2:00 AM for both Chicago
   * changes. The clock-change text names this time.
   */
  readonly localBefore: Time
  /**
   * The wall reading of `at` under the new offset: 3:00 AM for the Chicago
   * spring change, 1:00 AM for the fall change.
   */
  readonly localAfter: Time
  readonly direction: 'forward' | 'back'
}

/** A typed local date and time that falls in a forward clock change. */
export interface SchedulerSkippedTime {
  readonly date: CalendarDate
  readonly typed: Time
  /**
   * The gap's first reading with its date, from the clock change whose gap
   * contains the typed date and time (`dateBefore` + `localBefore`).
   * Readings from `gapStart` up to, not including, `gapEnd` do not occur:
   * 2027-03-14 2:00 AM to 3:00 AM in Chicago; 2:00 AM to 2:30 AM in
   * `Australia/Lord_Howe`; 2011-12-30 12:00 AM to 2011-12-31 12:00 AM in
   * `Pacific/Apia`, where the whole date was skipped.
   */
  readonly gapStart: CalendarDateTime
  /** The first reading after the gap (`date` + `localAfter`). */
  readonly gapEnd: CalendarDateTime
}

/** Methods available from a template ref to {@link GhostScheduler}. */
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
   * the top: its position in the timeline, or its day in the agenda. Focus
   * does not move. `false` when the instant is outside `range`, or while an
   * event is dragged. `true` otherwise, also when there is nothing to scroll.
   */
  scrollToTime: (instant: ZonedDateTime) => boolean
  /** Sends a polite message through the scheduler's status element. */
  announce: (message: string) => void
}

/** Props for {@link GhostScheduler}. */
export interface GhostSchedulerProps<TEvent extends SchedulerEvent> {
  /**
   * App-owned events. Never sorted, filtered, cloned or mutated. Display
   * order is derived: by start instant, then end instant, then array order.
   */
  events: readonly TEvent[]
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
   * Which view renders. App-owned; the scheduler never changes it.
   * @default 'timeline'
   */
  view?: SchedulerView
  /**
   * Narrows which events overlap. Called for each pair of shown events whose
   * times intersect; return `false` when the pair does not count, for example
   * because the events belong to different resources. Drives the timeline
   * lanes and every overlap text and announcement. Define it once: a new
   * function on every render recomputes the layout every time. Without it,
   * every intersecting pair overlaps.
   * @default undefined
   */
  countsAsOverlap?: SchedulerOverlapPredicate<TEvent> | undefined
  /**
   * Adds a `class` and `data-*` attributes to each shown event's root
   * element, the timeline row or the agenda item, for application CSS. Called
   * during render, on the server too, so it must be pure. Any other name, and
   * the scheduler's own `data-*` names, are dropped.
   * @default undefined
   */
  eventAttrs?: ((event: TEvent) => SchedulerEventAttrs | undefined) | undefined
  /**
   * Makes editable events reschedulable. Called at most once per confirmed,
   * changed move or length with the original and proposed intervals in the
   * display zone. Return or resolve `{ status: 'accepted' }` after applying the move
   * to `events`, or `{ status: 'rejected', message }`. Without it no event
   * offers Reschedule. Read when called, so a replaced callback takes effect
   * on the next request.
   * @default undefined
   */
  requestReschedule?:
    | ((
        request: SchedulerRequest,
      ) => SchedulerOutcome | PromiseLike<SchedulerOutcome>)
    | undefined
  /**
   * Which editable events can also change their length: `true` for all of
   * them, or a function that answers for one record. Synchronous, without
   * side effects. An allowed event gets an end edge to drag on the timeline
   * and a Duration field in the editor, and its requests can change
   * `proposed.end`, so an application that turns this on must save
   * `proposed.end` as well as `proposed.start`.
   * @default false
   */
  resizable?: boolean | ((event: TEvent) => boolean)
  /**
   * Makes the empty timeline a place to draw a time span with a pointer.
   * Called once for each span, in the display zone. The scheduler creates
   * nothing and keeps nothing: the application takes over from there, for
   * example by opening its own form. Drawing needs a pointer, so the
   * application must also have a control, such as a New appointment button,
   * that opens the same form.
   * @default undefined
   */
  startCreate?: ((interval: SchedulerInterval) => void) | undefined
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
  selectedInterval?: SchedulerInterval | undefined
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
}

/** Events emitted by {@link GhostScheduler}. */
export interface GhostSchedulerEmits {
  /**
   * Selected event IDs. Emits the full next array after `Space` on a
   * timeline row or a Select toggle, only when `selectedEvents` is bound or
   * `defaultSelectedEvents` is supplied.
   * IDs of hidden, out-of-range or absent events are kept, never pruned.
   */
  'update:selectedEvents': [selectedEvents: SchedulerEventId[]]
}

/** Slots of {@link GhostScheduler}. */
export interface GhostSchedulerSlots<TEvent extends SchedulerEvent> {
  /**
   * Event content in both views. Bindings: `SchedulerEventSlotProps<TEvent>`
   * (`event`, `view`, `preview`, `overlaps`, `selected`, `pending`,
   * `rescheduleError`). Default: `event.title`. In the timeline it must not
   * contain focusable content, because the row is the focus unit; in the
   * agenda it may hold the app's own links and buttons.
   */
  event?: (props: SchedulerEventSlotProps<TEvent>) => unknown
  /** Content of an agenda day with no events. Default: `messages.emptyDay`. */
  emptyDay?: (props: SchedulerEmptyDaySlotProps) => unknown
  /** Content when the range is invalid or no events intersect it. */
  empty?: () => unknown
}
