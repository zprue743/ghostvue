import {
  startOfLocalDay,
  type SchedulerClockChange,
  type SchedulerEvent,
  type SchedulerEventId,
  type SchedulerInterval,
  type SchedulerLayout,
  type SchedulerOutcome,
  type SchedulerOverlapPredicate,
  type SchedulerResourceId,
} from '@ghostvue/core/scheduler'
import {
  type CalendarDate,
  CalendarDateTime,
  Time,
  toCalendarDate,
  toTime,
  toTimeZone,
  type ZonedDateTime,
} from '@internationalized/date'

import type {
  SchedulerFormat,
  SchedulerMessages,
  SchedulerResource,
  SchedulerView,
} from './ghost-scheduler'
import {
  formatOffset,
  instantMs,
  MINUTE,
  normalizeSpaces,
  offsetAt,
  readZoneName,
  repeatedOccurrence,
  zonedAt,
} from './clock-changes'

export {
  formatOffset,
  instantMs,
  isValidTimeZone,
  repeatedOccurrence,
  resolveTimeZone,
} from './clock-changes'

/*
 * Framework-neutral GhostScheduler model (docs/components/scheduler-spec.md,
 * "Time model"): text, axis marks, dragging, recovery and selection. Layout,
 * overlaps, typed times and requests are in `@ghostvue/core/scheduler`.
 * Everything here is a pure function of its inputs: no `new Date()`, no reading
 * of the runtime's local zone, and no measurement, so server and client compute
 * identical text.
 *
 * Instants are handled as epoch milliseconds internally and converted to the
 * display zone with `@internationalized/date`, which reads zone rules through
 * `Intl` with an explicit zone. The runtime's own `TZ` never enters.
 */

/** The instant in the display zone, for layout and text. */
export function inZone(value: ZonedDateTime, timeZone: string): ZonedDateTime {
  return value.timeZone === timeZone ? value : toTimeZone(value, timeZone)
}

/** A stretch of the range with one offset, `[startMs, endMs)`. */
interface OffsetSegment {
  readonly startMs: number
  readonly endMs: number
  readonly offset: number
}

function offsetSegments(
  startMs: number,
  endMs: number,
  changes: readonly SchedulerClockChange[],
  timeZone: string,
): OffsetSegment[] {
  const segments: OffsetSegment[] = []
  let segmentStart = startMs
  let offset = offsetAt(startMs, timeZone)
  for (const change of changes) {
    const at = instantMs(change.at)
    segments.push({ startMs: segmentStart, endMs: at, offset })
    segmentStart = at
    offset = change.offsetAfter
  }
  segments.push({ startMs: segmentStart, endMs, offset })
  return segments
}

/**
 * Instants in `[startMs, endMs)` whose wall clock reads a whole multiple of
 * `stepMinutes` with zero seconds. Within a stretch of one offset the
 * readings are arithmetic, so no per-minute conversion is needed; a repeated
 * hour yields both readings and a skipped hour yields none (spec "Time
 * model", "Snapping").
 */
export function wallClockInstants(
  startMs: number,
  endMs: number,
  stepMinutes: number,
  changes: readonly SchedulerClockChange[],
  timeZone: string,
): number[] {
  const step = stepMinutes * MINUTE
  const result: number[] = []
  for (const segment of offsetSegments(startMs, endMs, changes, timeZone)) {
    // Readings that are multiples of `step` in local wall time.
    const firstLocal = Math.ceil((segment.startMs + segment.offset) / step)
    for (
      let local = firstLocal * step;
      local - segment.offset < segment.endMs;
      local += step
    ) {
      result.push(local - segment.offset)
    }
  }
  return result
}

// ---- Default time text parser ----------------------------------------------------

const TWENTY_FOUR_HOUR = /^(\d{1,2}):(\d{2})$/
const TWELVE_HOUR = /^(\d{1,2})(?::(\d{2}))?\s*([ap])m$/i

/**
 * Default English Start time parser (spec S6): `H:mm` and `HH:mm` (24-hour),
 * `h:mm AM`/`PM` and `h AM`/`PM` with optional space and either case, and
 * surrounding whitespace. Anything else, including seconds and out-of-range
 * values, is `undefined`.
 */
export function defaultParseTime(text: string): Time | undefined {
  const value = text.trim()
  const twentyFour = TWENTY_FOUR_HOUR.exec(value)
  if (twentyFour) {
    const hour = Number(twentyFour[1])
    const minute = Number(twentyFour[2])
    if (hour > 23 || minute > 59) return undefined
    return new Time(hour, minute)
  }
  const twelve = TWELVE_HOUR.exec(value)
  if (twelve) {
    const hour = Number(twelve[1])
    const minute = twelve[2] === undefined ? 0 : Number(twelve[2])
    if (hour < 1 || hour > 12 || minute > 59) return undefined
    const pm = twelve[3]?.toLowerCase() === 'p'
    return new Time((hour % 12) + (pm ? 12 : 0), minute)
  }
  return undefined
}

/**
 * Default English Start time text, without an offset suffix: `h:mm AM` on a
 * 12-hour clock, `HH:mm` on a 24-hour clock (spec S6 and the hour-cycle
 * amendment). Both forms are read back by `defaultParseTime`, so the prefill
 * always parses.
 */
export function defaultFormatTime(time: Time, twentyFourHour = false): string {
  const minute = String(time.minute).padStart(2, '0')
  if (twentyFourHour) return `${String(time.hour).padStart(2, '0')}:${minute}`
  const hour = time.hour % 12 === 0 ? 12 : time.hour % 12
  const suffix = time.hour < 12 ? 'AM' : 'PM'
  return `${String(hour)}:${minute} ${suffix}`
}

/**
 * Whether `locale` writes times on a 24-hour clock (`h23` or `h24`), read
 * from `Intl` so a `-u-hc-` extension in the tag is honored. The scheduler's
 * clock text, its default Start time text and its default time hints follow
 * this, so `en-GB` reads "09:30" everywhere and `en-US` "9:30 AM". An
 * unresolvable locale counts as a 12-hour clock, the English default.
 */
export function usesTwentyFourHourClock(locale: string): boolean {
  try {
    const resolved = new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      timeZone: 'UTC',
    }).resolvedOptions()
    if (resolved.hourCycle !== undefined) {
      return resolved.hourCycle === 'h23' || resolved.hourCycle === 'h24'
    }
    return resolved.hour12 === false
  } catch {
    return false
  }
}

/** Locales whose default English Start time text is expected. */
export function isEnglishLocale(locale: string): boolean {
  return /^en(?:-|$)/i.test(locale)
}

// ---- Messages and formatting ------------------------------------------------------

function joinTitles(titles: readonly string[]): string {
  if (titles.length <= 2) return titles.join(' and ')
  return `${titles.slice(0, -1).join(', ')}, and ${titles[titles.length - 1] ?? ''}`
}

function plural(count: number, one: string, many: string): string {
  return `${String(count)} ${count === 1 ? one : many}`
}

const withOverlaps = (sentence: string, titles: readonly string[]) =>
  titles.length === 0 ? sentence : `${sentence} Overlaps ${joinTitles(titles)}.`

/** "Room B, " ahead of a time. */
const inResource = (resource: SchedulerResource | undefined) =>
  resource ? `${resource.title}, ` : ''

/** "Tue, Jun 8" in the order of `locale`. */
function shortDate(date: CalendarDate, locale: string): string {
  return normalizeSpaces(
    new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(date.toDate('UTC')),
  )
}

/** English defaults for every message (spec "Types"). */
export const defaultSchedulerMessages: SchedulerMessages = {
  timeRange: (start, end) => `${start} to ${end}`,
  repeatedTime: (clock, offset, which) => `${clock} (${offset}, ${which})`,
  offsetTime: (clock, offset) => `${clock} (${offset})`,
  duration: (hours, minutes) => {
    if (hours === 0) return plural(minutes, 'minute', 'minutes')
    if (minutes === 0) return plural(hours, 'hour', 'hours')
    return `${plural(hours, 'hour', 'hours')} ${plural(minutes, 'minute', 'minutes')}`
  },
  eventTime: (interval, duration) => `${interval}, ${duration}`,
  currentTime: (now, format) => `Now ${format.time(now)}.`,
  // A full stop, because the clock-change and other zone sentences follow it.
  timeZoneLabel: (format, timeZone) =>
    `Times in ${format.zoneName()} (${timeZone}).`,
  columnEvent: 'Event',
  columnTime: 'Time',
  columnResource: 'Resource',
  columnOverlaps: 'Overlaps',
  overlaps: (titles) =>
    titles.length === 0 ? '' : `Overlaps ${joinTitles(titles)}`,
  clockChange: (change, format) => {
    const amount = Math.abs(change.offsetAfter - change.offsetBefore) / MINUTE
    const size = defaultSchedulerMessages.duration(
      Math.floor(amount / 60),
      amount % 60,
    )
    const direction = change.direction === 'forward' ? 'forward' : 'back'
    return `Clocks go ${direction} ${size} at ${format.wallTime(
      change.localBefore,
    )} on ${format.calendarDate(change.dateBefore)} (${format.offsetMs(
      change.offsetBefore,
    )} to ${format.offsetMs(change.offsetAfter)}).`
  },
  selectedInterval: (interval, format, resource) =>
    `Selected time: ${inResource(resource)}${format.interval(interval)}.`,
  shadedIntervals: 'Shaded times',
  shadedInterval: (interval, format, resource) =>
    `${interval.label}, ${inResource(resource)}${format.interval(interval)}`,
  dayHeading: (date) => shortDate(date, 'en-US'),
  allDayEvents: 'All-day events',
  allDayDates: ({ start, end }, format) =>
    [start, ...(end.compare(start) === 0 ? [] : [end])]
      .map((date) => format.calendarDate(date))
      .join(' to '),
  emptyDay: 'No appointments',
  rescheduleButton: 'Reschedule',
  rescheduleButtonContext: (event) => event.title,
  selectButton: (event) => `Select ${event.title}`,
  selectButtonLabel: 'Select',
  editorTitle: (event) => `Reschedule ${event.title}`,
  editorCurrent: (event, format) => {
    const interval = format.interval(event)
    const date = format.date(event.start)
    // In a multi-day range the interval already starts with its date.
    const text = interval.startsWith(date) ? interval : `${date}, ${interval}`
    return `Currently ${text}. ${format.duration(event)}.`
  },
  fieldDate: 'Date',
  fieldTime: 'Start time',
  fieldOccurrence: (typed, format) => `Which ${format.wallTime(typed)}?`,
  timeHint: 'For example, 9:30 AM or 21:30.',
  occurrence: (instant, which, format) =>
    `${which === 'first' ? 'First' : 'Second'} ${format.clock(
      instant,
    )} (${format.offset(instant)})`,
  endsAt: (proposed, format) => {
    const duration = format.duration(proposed)
    const sameDate = format.date(proposed.start) === format.date(proposed.end)
    const withOffset = (value: ZonedDateTime) =>
      repeatedOccurrence(value) === undefined
        ? `${format.clock(value)} (${format.offset(value)})`
        : format.time(value)
    const endDate = sameDate ? '' : ` on ${format.date(proposed.end)}`
    if (proposed.start.offset !== proposed.end.offset) {
      return `Starts ${withOffset(proposed.start)}, ends ${withOffset(
        proposed.end,
      )}${endDate}. ${duration}.`
    }
    return `Ends ${format.time(proposed.end)}${endDate}. ${duration}.`
  },
  draftOverlaps: (titles) => `Overlaps ${joinTitles(titles)}.`,
  draftOutsideRange: (proposed, format) =>
    `Starts ${format.date(proposed.start)} at ${format.time(
      proposed.start,
    )}, outside the times shown.`,
  save: 'Save',
  cancel: 'Cancel',
  close: 'Close',
  datePickerTrigger: 'Choose date',
  datePickerDialog: 'Choose date',
  datePickerClose: 'Close date picker',
  calendarPrevious: 'Previous month',
  calendarNext: 'Next month',
  calendarNavigation: 'Calendar navigation',
  dateFormatHint: 'YYYY-MM-DD',
  dateRequired: 'Enter a date.',
  dateUnreadable: 'Enter a date like 2027-06-08.',
  dateUnconfirmed: 'Confirm the date, or choose one from the calendar.',
  timeRequired: 'Enter a start time.',
  fieldDuration: 'Duration in minutes',
  durationUnreadable:
    'Enter a whole number of minutes from 1 to 44640, such as 90.',
  timeUnreadable: 'Enter a time like 9:30 AM or 21:30.',
  occurrenceRequired: (typed, format) =>
    `Choose which ${format.wallTime(typed)}.`,
  skippedTime: (gap, format) => {
    const startDate = toCalendarDate(gap.gapStart)
    const endDate = toCalendarDate(gap.gapEnd)
    const start = format.wallTime(toTime(gap.gapStart))
    const end = format.wallTime(toTime(gap.gapEnd))
    const zone = format.zoneName()
    if (startDate.compare(endDate) === 0) {
      return `${format.wallTime(gap.typed)} does not occur on ${format.calendarDate(
        gap.date,
      )} in ${zone}. Clocks go forward from ${start} to ${end}. Choose a time before ${start} or from ${end}.`
    }
    const from = `${start} on ${format.calendarDate(startDate)}`
    const to = `${end} on ${format.calendarDate(endDate)}`
    const dayStart = new CalendarDateTime(
      gap.date.year,
      gap.date.month,
      gap.date.day,
    )
    const wholeDate =
      gap.gapStart.compare(dayStart) <= 0 &&
      gap.gapEnd.compare(dayStart.add({ days: 1 })) >= 0
    const subject = wholeDate
      ? `${format.calendarDate(gap.date)} does not occur in ${zone}.`
      : `${format.wallTime(gap.typed)} does not occur on ${format.calendarDate(
          gap.date,
        )} in ${zone}.`
    return `${subject} Clocks go forward from ${from} to ${to}.${
      wholeDate
        ? ' Choose another date.'
        : ` Choose a time before ${from} or from ${to}.`
    }`
  },
  pending: 'Rescheduling…',
  moved: (event, overlaps, format) =>
    withOverlaps(
      `${event.title} moved to ${format.interval(event)}.`,
      overlaps,
    ),
  movedOutOfView: (title) => `${title} moved. It is no longer shown.`,
  resized: (event, overlaps, format) =>
    withOverlaps(
      `${event.title} is now ${format.interval(event)}, ${format.duration(event)}.`,
      overlaps,
    ),
  reassigned: (event, resource, overlaps, format) =>
    withOverlaps(
      `${event.title} moved to ${inResource(resource)}${format.interval(event)}.`,
      overlaps,
    ),
  requestFailed: (event) => `${event.title} was not changed. Try again.`,
  noLongerShown: (title) => `${title} is no longer shown.`,
  moveCanceled: 'Move canceled.',
  resizeCanceled: 'Resize canceled.',
  noLongerEditable: (title) => `${title} can no longer be rescheduled.`,
  changedElsewhere: (event, format) =>
    `${event.title} changed to ${format.interval(event)}.`,
  reassignedElsewhere: (event, resource, format) =>
    `${event.title} changed to ${inResource(resource)}${format.interval(event)}.`,
  reviewDraft: 'Review your changes and save again.',
}

/**
 * The English defaults for `locale`. Day headings write their date in it, and
 * the time hints name the 24-hour form first in a 24-hour locale, matching
 * the prefill `defaultFormatTime` writes there. The hints stay plain strings,
 * so the default set is picked from the locale instead.
 */
export function defaultSchedulerMessagesFor(locale: string): SchedulerMessages {
  return {
    ...defaultSchedulerMessages,
    dayHeading: (date) => shortDate(date, locale),
    ...(usesTwentyFourHourClock(locale)
      ? {
          timeHint: 'For example, 09:30 or 21:30.',
          timeUnreadable: 'Enter a time like 09:30 or 21:30.',
        }
      : {}),
  }
}

export function resolveSchedulerMessages(
  overrides: Partial<SchedulerMessages> | undefined,
  locale = 'en-US',
): SchedulerMessages {
  return withOverrides(defaultSchedulerMessagesFor(locale), overrides)
}

/** An explicit `undefined` keeps the default. */
export function withOverrides<T extends object>(
  defaults: T,
  overrides: Partial<T> | undefined,
): T {
  const resolved = { ...defaults }
  for (const key in overrides) {
    const value = overrides[key]
    if (value !== undefined) resolved[key] = value
  }
  return resolved
}

export interface SchedulerFormatOptions {
  readonly locale: string
  readonly timeZone: string
  readonly messages: SchedulerMessages
  /** Date prefixes are added when this range spans more than one local date. */
  readonly range: SchedulerInterval | undefined
}

/** The `SchedulerFormat` helpers bound to `locale`, `timeZone` and `messages`. */
export function createSchedulerFormat(
  options: SchedulerFormatOptions,
): SchedulerFormat {
  return createSchedulerFormatters(options).format
}

/** The public helpers plus the scheduler's own agenda interval text. */
export interface SchedulerFormatters {
  readonly format: SchedulerFormat
  /**
   * Time text under the heading of local date `day`, in the agenda and in day
   * columns (spec "Agenda days"). The heading already names that date, so the start carries a date
   * only when it is on another one (an event that starts before `range`), and
   * the end only when its date differs from the start's. Kept off
   * `SchedulerFormat`, which message functions receive, so that public type
   * does not grow.
   */
  readonly dayInterval: (
    interval: SchedulerInterval,
    day: CalendarDate,
  ) => string
}

export function createSchedulerFormatters(
  options: SchedulerFormatOptions,
): SchedulerFormatters {
  const { locale, timeZone, messages } = options
  /*
   * `hour: 'numeric'` drops the leading zero on every clock ("0:00" in
   * en-GB), while 24-hour clocks are read as "00:00" (spec "Hour cycle"). A
   * 12-hour clock keeps `numeric`: `2-digit` would print "09:30 AM".
   */
  const hour = usesTwentyFourHourClock(locale) ? '2-digit' : 'numeric'
  const clockFormat = new Intl.DateTimeFormat(locale, {
    hour,
    minute: '2-digit',
    timeZone,
  })
  const wallFormat = new Intl.DateTimeFormat(locale, {
    hour,
    minute: '2-digit',
    timeZone: 'UTC',
  })
  const dateFormat = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone,
  })
  const calendarFormat = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  const dateTimeFormat = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour,
    minute: '2-digit',
    timeZone,
  })

  const range = options.range
  const multiDay =
    range !== undefined &&
    instantMs(range.end) > instantMs(range.start) &&
    toCalendarDate(inZone(range.start, timeZone)).compare(
      toCalendarDate(zonedAt(instantMs(range.end) - 1, timeZone)),
    ) !== 0

  const clock = (instant: ZonedDateTime) =>
    normalizeSpaces(clockFormat.format(instant.toDate()))
  const offset = (instant: ZonedDateTime) =>
    formatOffset(inZone(instant, timeZone).offset)

  /** Clock text, with its date when asked, plus the offset suffix rules. */
  function stamp(
    instant: ZonedDateTime,
    withDate: boolean,
    withOffset: boolean,
  ): string {
    const local = inZone(instant, timeZone)
    const text = withDate
      ? normalizeSpaces(dateTimeFormat.format(local.toDate()))
      : clock(local)
    const which = repeatedOccurrence(local)
    if (which) return messages.repeatedTime(text, offset(local), which)
    return withOffset ? messages.offsetTime(text, offset(local)) : text
  }

  /** `timeRange` of both ends; `startDated` decides the start's date prefix. */
  function intervalText(
    interval: SchedulerInterval,
    startDated: (start: CalendarDate) => boolean,
  ): string {
    const start = inZone(interval.start, timeZone)
    const end = inZone(interval.end, timeZone)
    const startDate = toCalendarDate(start)
    const crossesDate = startDate.compare(toCalendarDate(end)) !== 0
    const withStartDate = startDated(startDate)
    const withOffset = start.offset !== end.offset
    return messages.timeRange(
      stamp(start, withStartDate, withOffset),
      stamp(end, withStartDate || crossesDate, withOffset),
    )
  }

  let zoneLabel: string | undefined
  const format: SchedulerFormat = {
    clock,
    time: (instant) => stamp(instant, false, false),
    wallTime: (time) =>
      normalizeSpaces(
        wallFormat.format(
          new Date(Date.UTC(2000, 0, 1, time.hour, time.minute, time.second)),
        ),
      ),
    date: (instant) => normalizeSpaces(dateFormat.format(instant.toDate())),
    calendarDate: (date) =>
      normalizeSpaces(calendarFormat.format(date.toDate('UTC'))),
    interval: (interval) => intervalText(interval, () => multiDay),
    duration: (interval) => {
      const minutes = Math.floor(
        (instantMs(interval.end) - instantMs(interval.start)) / MINUTE,
      )
      return messages.duration(Math.floor(minutes / 60), minutes % 60)
    },
    offset,
    offsetMs: formatOffset,
    zoneName: () => {
      // The generic name at the range start ("Central Time"), read once.
      zoneLabel ??= readZoneName(
        timeZone,
        locale,
        range ? range.start.toDate() : new Date(0),
      )
      return zoneLabel
    },
  }
  return {
    format,
    dayInterval: (interval, day) =>
      intervalText(interval, (startDate) => startDate.compare(day) !== 0),
  }
}

/** An answer of `countsAsOverlap` that a caller has to fix. */
export type SchedulerOverlapProblem =
  { readonly error: unknown } | { readonly answer: unknown }

/**
 * `countsAsOverlap` made safe to call (spec "Overlaps under the predicate"):
 * only `false` removes an overlap, so an unusable answer or an error reports
 * too much, never too little. Create one per layout: it reports every
 * unusable answer, and the first error only.
 */
export function overlapRelation<TEvent extends SchedulerEvent>(
  predicate: SchedulerOverlapPredicate<TEvent> | undefined,
  report?: (problem: SchedulerOverlapProblem) => void,
): SchedulerOverlapPredicate<TEvent> {
  if (!predicate) return () => true
  let threw = false
  return (a, b) => {
    try {
      const answer: unknown = predicate(a, b)
      if (answer === false) return false
      if (answer !== true) report?.({ answer })
    } catch (error) {
      if (!threw) report?.({ error })
      threw = true
    }
    return true
  }
}

/**
 * A layout whose rows go column by column, and by today's order in each (spec
 * "Resource columns").
 */
export function orderByColumn<TEvent extends SchedulerEvent>(
  layout: SchedulerLayout<TEvent>,
  columnOf: (event: TEvent) => number,
): SchedulerLayout<TEvent> {
  const entries = [...layout.entries]
    .sort((a, b) => columnOf(a.event) - columnOf(b.event) || a.index - b.index)
    .map((entry, index) => ({ ...entry, index }))
  return {
    ...layout,
    entries,
    entryById: new Map(entries.map((entry) => [entry.id, entry])),
  }
}

/**
 * Whether a proposed start is outside the visible range (spec "When the note
 * appears"): before it, or at or after its exclusive end. The proposed end
 * does not count, so a clipped proposal whose start is outside is outside.
 * `false` for an invalid range, which shows no times to be outside of.
 */
export function startsOutsideRange(
  layout: SchedulerLayout<SchedulerEvent>,
  startMs: number,
): boolean {
  return (
    layout.validRange && (startMs < layout.startMs || startMs >= layout.endMs)
  )
}

/** An aria-hidden axis mark at an instant (spec "Axis"). */
export interface SchedulerAxisMark {
  readonly key: string
  readonly ms: number
  /** Elapsed minutes from `range.start`. */
  readonly offset: number
  readonly instant: ZonedDateTime
}

/** Whole-hour wall-clock instants in the range, the hour labels and lines. */
export function hourMarks(
  layout: SchedulerLayout<SchedulerEvent>,
  timeZone: string,
): SchedulerAxisMark[] {
  if (!layout.validRange) return []
  return wallClockInstants(
    layout.startMs,
    layout.endMs,
    60,
    layout.clockChanges,
    timeZone,
  ).map((ms) => ({
    key: String(ms),
    ms,
    offset: (ms - layout.startMs) / MINUTE,
    instant: zonedAt(ms, timeZone),
  }))
}

/** The first instant of each local date after the range start. */
export function dayStartMarks(
  layout: SchedulerLayout<SchedulerEvent>,
  timeZone: string,
): (SchedulerAxisMark & { readonly date: CalendarDate })[] {
  const marks: (SchedulerAxisMark & { readonly date: CalendarDate })[] = []
  for (const day of layout.days.slice(1)) {
    const ms = startOfLocalDay(day.date, timeZone)
    if (ms <= layout.startMs || ms >= layout.endMs) continue
    marks.push({
      key: day.key,
      ms,
      offset: (ms - layout.startMs) / MINUTE,
      instant: zonedAt(ms, timeZone),
      date: day.date,
    })
  }
  return marks
}

/** Elapsed-minute offset and length of an interval clipped to the range, if it intersects. */
export function clipToRange(
  layout: SchedulerLayout<SchedulerEvent>,
  interval: SchedulerInterval,
): { offset: number; length: number } | undefined {
  if (!layout.validRange) return undefined
  const start = Math.max(instantMs(interval.start), layout.startMs)
  const end = Math.min(instantMs(interval.end), layout.endMs)
  if (!(end > start)) return undefined
  return {
    offset: (start - layout.startMs) / MINUTE,
    length: (end - start) / MINUTE,
  }
}

// ---- Dragging -------------------------------------------------------------------------------

/**
 * Elapsed-offset bounds of a drag in milliseconds (spec "Range clamping"):
 * `[min(0, range.start − s), max(0, range.end − e)]`, so an event inside the
 * range moves until it reaches a boundary and a clipped event can move back
 * towards the range but not further out. `undefined` when both bounds are 0
 * (an event longer than the range, or clipped at both ends) or the range is
 * invalid: the event then has no drag target.
 */
export function dragBounds(
  layout: SchedulerLayout<SchedulerEvent>,
  startMs: number,
  endMs: number,
): { readonly min: number; readonly max: number } | undefined {
  if (!layout.validRange) return undefined
  const min = Math.min(0, layout.startMs - startMs)
  const max = Math.max(0, layout.endMs - endMs)
  return min === 0 && max === 0 ? undefined : { min, max }
}

/*
 * Snap targets are looked up around the clamped raw start, not across the
 * whole range (spec "Performance", "Drag cost"). Consecutive targets are at
 * most one step of elapsed time apart, plus the length of a clock change
 * between them, so a margin of three hours always contains the nearest one.
 */
const SNAP_MARGIN = 10_800_000

/**
 * The preview start of a drag, in epoch milliseconds (spec "Snapping").
 * The raw start is the authoritative start plus `deltaMs`. Candidates are
 * the wall-clock snap targets inside the range and inside the clamp bounds,
 * plus the authoritative start itself, so an off-grid event dragged back to
 * where it started is unchanged. The nearest candidate wins; a tie goes to
 * the earlier one. Moving keeps the elapsed duration, so the preview end is
 * the returned start plus `endMs − startMs`. `undefined` when the event has
 * no drag target.
 */
export function snapDragStart(
  layout: SchedulerLayout<SchedulerEvent>,
  startMs: number,
  endMs: number,
  deltaMs: number,
  snapMinutes: number,
  timeZone: string,
): number | undefined {
  const bounds = dragBounds(layout, startMs, endMs)
  if (!bounds) return undefined
  const lowest = startMs + bounds.min
  const highest = startMs + bounds.max
  const raw = startMs + deltaMs
  // Every candidate lies within the bounds, so the nearest to the raw start
  // is also the nearest to the raw start clamped to them.
  const clamped = Math.min(highest, Math.max(lowest, raw))
  const from = Math.max(lowest, layout.startMs, clamped - SNAP_MARGIN)
  const to = Math.min(highest, clamped + SNAP_MARGIN)
  let best = startMs
  let bestDistance = Math.abs(startMs - clamped)
  if (to >= from) {
    // `wallClockInstants` reads its changes in order from `from`; only the
    // ones inside the window belong to it.
    const changes = layout.clockChanges.filter((change) => {
      const at = instantMs(change.at)
      return at > from && at <= to
    })
    for (const target of wallClockInstants(
      from,
      to + 1,
      snapMinutes,
      changes,
      timeZone,
    )) {
      const distance = Math.abs(target - clamped)
      if (
        distance < bestDistance ||
        (distance === bestDistance && target < best)
      ) {
        best = target
        bestDistance = distance
      }
    }
  }
  return best
}

/**
 * The span drawn between two instants, in epoch milliseconds and in either
 * order (spec "Drawing a new event"): from the last snap target at or before
 * the earlier one to the first at or after the later one. The ends of the
 * range are targets too, so a span always exists and lies inside the range.
 * Two instants on the same target give the step after it, or before it at
 * `range.end`. `undefined` for an invalid range.
 */
export function drawnSpan(
  layout: SchedulerLayout<SchedulerEvent>,
  fromMs: number,
  toMs: number,
  snapMinutes: number,
  timeZone: string,
): { readonly startMs: number; readonly endMs: number } | undefined {
  if (!layout.validRange) return undefined
  const clamp = (value: number) =>
    Math.min(layout.endMs, Math.max(layout.startMs, value))
  // The targets around one instant, in order, with the ends of the range.
  const near = (value: number) => {
    const from = Math.max(layout.startMs, value - SNAP_MARGIN)
    const to = Math.min(layout.endMs, value + SNAP_MARGIN)
    const changes = layout.clockChanges.filter((change) => {
      const at = instantMs(change.at)
      return at > from && at < to
    })
    return [
      layout.startMs,
      ...wallClockInstants(from, to, snapMinutes, changes, timeZone),
      layout.endMs,
    ]
  }
  const earlier = clamp(Math.min(fromMs, toMs))
  const later = clamp(Math.max(fromMs, toMs))
  let startMs = layout.startMs
  for (const target of near(earlier)) {
    if (target <= earlier && target < layout.endMs) startMs = target
  }
  const endMs =
    near(later).find((target) => target >= later && target > startMs) ??
    layout.endMs
  return { startMs, endMs }
}

/**
 * Whether an event's end is inside the range, so its end edge can be dragged
 * (spec "Changing the length"): after `range.start` and not after
 * `range.end`.
 */
export function endInRange(
  layout: SchedulerLayout<SchedulerEvent>,
  endMs: number,
): boolean {
  return layout.validRange && endMs > layout.startMs && endMs <= layout.endMs
}

/**
 * The preview end of a drag of the end edge, in epoch milliseconds (spec
 * "Changing the length", "Snapping"). The raw end is the authoritative end
 * plus `deltaMs`. Candidates are the wall-clock snap targets after the start
 * and not after `range.end`, plus the authoritative end itself, so the length
 * can never become zero or negative. The nearest candidate wins; a tie goes
 * to the earlier one. `undefined` when the end is not inside the range.
 */
export function snapResizeEnd(
  layout: SchedulerLayout<SchedulerEvent>,
  startMs: number,
  endMs: number,
  deltaMs: number,
  snapMinutes: number,
  timeZone: string,
): number | undefined {
  if (!endInRange(layout, endMs)) return undefined
  // The earliest instant a target may have: after the start and, as for the
  // edge itself, after `range.start`, so a clipped event never ends where it
  // can no longer be seen.
  const lowest = Math.max(startMs, layout.startMs) + 1
  const highest = layout.endMs
  const raw = endMs + deltaMs
  // As for a move, every candidate lies within these bounds.
  const clamped = Math.min(highest, Math.max(lowest, raw))
  const from = Math.max(lowest, clamped - SNAP_MARGIN)
  const to = Math.min(highest, clamped + SNAP_MARGIN)
  let best = endMs
  let bestDistance = Math.abs(endMs - clamped)
  if (to >= from) {
    const changes = layout.clockChanges.filter((change) => {
      const at = instantMs(change.at)
      return at > from && at <= to
    })
    for (const target of wallClockInstants(
      from,
      to + 1,
      snapMinutes,
      changes,
      timeZone,
    )) {
      const distance = Math.abs(target - clamped)
      if (
        distance < bestDistance ||
        (distance === bestDistance && target < best)
      ) {
        best = target
        bestDistance = distance
      }
    }
  }
  return best
}

// ---- Requests and outcomes ---------------------------------------------------------------

export function isSchedulerOutcome(value: unknown): value is SchedulerOutcome {
  if (typeof value !== 'object' || value === null) return false
  const status: unknown = Reflect.get(value, 'status')
  if (status === 'accepted' || status === 'canceled') return true
  return (
    status === 'rejected' && typeof Reflect.get(value, 'message') === 'string'
  )
}

/** The focus target to recover to after `id` left, against the order before the update. */
export type SchedulerRecovery =
  | { readonly kind: 'event'; readonly id: SchedulerEventId }
  | { readonly kind: 'day'; readonly key: string }
  /** The heading of a row, in a view that has them. */
  | { readonly kind: 'heading'; readonly id: SchedulerResourceId }
  | { readonly kind: 'surface' }

/**
 * Remembered position of an event in the display order (and its agenda day)
 * when it left the shown set, for recovery at a later moment.
 */
export interface SchedulerRememberedPosition {
  /** Shown IDs before the event's position, nearest last. */
  readonly before: readonly SchedulerEventId[]
  /** Shown IDs after it, nearest first. */
  readonly after: readonly SchedulerEventId[]
  readonly dayKey: string
  /** Same-day IDs before and after it. */
  readonly dayBefore: readonly SchedulerEventId[]
  readonly dayAfter: readonly SchedulerEventId[]
}

export function rememberPosition<TEvent extends SchedulerEvent>(
  layout: SchedulerLayout<TEvent>,
  id: SchedulerEventId,
): SchedulerRememberedPosition | undefined {
  const entry = layout.entryById.get(id)
  if (!entry) return undefined
  const ids = layout.entries.map((candidate) => candidate.id)
  const day = layout.days.find(
    (candidate) => candidate.key === entry.day.toString(),
  )
  const dayIds = day ? day.entries.map((candidate) => candidate.id) : []
  const dayIndex = dayIds.indexOf(id)
  return {
    before: ids.slice(0, entry.index),
    after: ids.slice(entry.index + 1),
    dayKey: entry.day.toString(),
    dayBefore: dayIds.slice(0, Math.max(0, dayIndex)),
    dayAfter: dayIds.slice(dayIndex + 1),
  }
}

/**
 * Recovery target (spec "Recovery after removal"). In the grid: the next row
 * after the remembered position still shown, else the previous, else the
 * empty grid. Agenda: the next event that day, else the previous, else the
 * day's section, or the region when the day left the range.
 */
export function recoveryTarget<TEvent extends SchedulerEvent>(
  position: SchedulerRememberedPosition,
  layout: SchedulerLayout<TEvent>,
  view: SchedulerView,
): SchedulerRecovery {
  const shown = (id: SchedulerEventId) => layout.entryById.has(id)
  if (view !== 'agenda') {
    const next = position.after.find(shown)
    if (next !== undefined) return { kind: 'event', id: next }
    const previous = [...position.before].reverse().find(shown)
    if (previous !== undefined) return { kind: 'event', id: previous }
    return { kind: 'surface' }
  }
  const day = layout.days.find((candidate) => candidate.key === position.dayKey)
  if (!day) return { kind: 'surface' }
  const inDay = (id: SchedulerEventId) =>
    day.entries.some((entry) => entry.id === id)
  const next = position.dayAfter.find(inDay)
  if (next !== undefined) return { kind: 'event', id: next }
  const previous = [...position.dayBefore].reverse().find(inDay)
  if (previous !== undefined) return { kind: 'event', id: previous }
  return { kind: 'day', key: day.key }
}

/** The next selection after an explicit selection action (spec "v-model contracts"). */
export function nextSelection(
  selected: readonly SchedulerEventId[],
  id: SchedulerEventId,
  mode: 'single' | 'multiple',
): SchedulerEventId[] {
  const has = selected.includes(id)
  if (mode === 'single') return has ? [] : [id]
  return has
    ? selected.filter((candidate) => candidate !== id)
    : [...selected, id]
}
