import {
  CalendarDate,
  CalendarDateTime,
  Time,
  fromAbsolute,
  toCalendarDate,
  toCalendarDateTime,
  toTimeZone,
  toZoned,
  type ZonedDateTime,
} from '@internationalized/date'

import type {
  SchedulerClockChange,
  SchedulerEvent,
  SchedulerEventId,
  SchedulerFormat,
  SchedulerInterval,
  SchedulerMessages,
  SchedulerOutcome,
  SchedulerOverlapPredicate,
  SchedulerSkippedTime,
} from './ghost-scheduler'

/*
 * Framework-neutral GhostScheduler model (docs/components/scheduler-spec.md,
 * "Time model", "Consumer data"). Everything here is a pure function of its
 * inputs: no `new Date()`, no reading of the runtime's local zone, and no
 * measurement, so server and client compute identical layout and text.
 *
 * Instants are handled as epoch milliseconds internally and converted to the
 * display zone with `@internationalized/date`, which reads zone rules through
 * `Intl` with an explicit zone. The runtime's own `TZ` never enters.
 */

const MINUTE = 60_000
const HOUR = 60 * MINUTE
// Written out: bundlers keep a computed module constant that nothing uses.
const DAY = 86_400_000

/** Epoch milliseconds of an instant, independent of the value's zone. */
export function instantMs(value: ZonedDateTime): number {
  return value.toDate().getTime()
}

/** Whether `Intl` accepts the zone ID. */
export function isValidTimeZone(timeZone: string): boolean {
  if (timeZone.length === 0) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return true
  } catch {
    return false
  }
}

/**
 * The zone actually shown. An unknown zone falls back to `UTC`, and the
 * visible label then names `UTC`, so it never misdescribes the times shown.
 */
export function resolveTimeZone(timeZone: string): string {
  return isValidTimeZone(timeZone) ? timeZone : 'UTC'
}

/** The instant in the display zone, for layout and text. */
export function inZone(value: ZonedDateTime, timeZone: string): ZonedDateTime {
  return value.timeZone === timeZone ? value : toTimeZone(value, timeZone)
}

function zonedAt(ms: number, timeZone: string): ZonedDateTime {
  return fromAbsolute(ms, timeZone)
}

// ---- Offsets and clock changes --------------------------------------------------

/** "UTC-5", "UTC+5:30", "UTC". Formatted here, not by `Intl` (spec SSR rules). */
export function formatOffset(offset: number): string {
  if (offset === 0) return 'UTC'
  const sign = offset < 0 ? '-' : '+'
  const totalMinutes = Math.round(Math.abs(offset) / MINUTE)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return minutes === 0
    ? `UTC${sign}${String(hours)}`
    : `UTC${sign}${String(hours)}:${String(minutes).padStart(2, '0')}`
}

function offsetAt(ms: number, timeZone: string): number {
  return zonedAt(ms, timeZone).offset
}

/*
 * Offsets are sampled once per elapsed hour; a difference between two
 * samples is narrowed to the first millisecond with the new offset. Real
 * zones never change offset twice within an hour, so hourly sampling finds
 * every change while keeping a 31-day range to about 750 conversions.
 */
const SAMPLE_STEP = HOUR

/** Clock changes with `start < at < end`, in instant order. */
export function findClockChanges(
  startMs: number,
  endMs: number,
  timeZone: string,
): SchedulerClockChange[] {
  const changes: SchedulerClockChange[] = []
  if (!(endMs > startMs)) return changes
  let previousMs = startMs
  let previousOffset = offsetAt(startMs, timeZone)
  while (previousMs < endMs) {
    const nextMs = Math.min(previousMs + SAMPLE_STEP, endMs)
    const nextOffset = offsetAt(nextMs, timeZone)
    if (nextOffset !== previousOffset) {
      // Binary search for the first instant with the new offset.
      let low = previousMs
      let high = nextMs
      while (high - low > 1) {
        const middle = Math.floor((low + high) / 2)
        if (offsetAt(middle, timeZone) === previousOffset) low = middle
        else high = middle
      }
      if (high < endMs) {
        changes.push(describeChange(high, previousOffset, nextOffset, timeZone))
      }
    }
    previousMs = nextMs
    previousOffset = nextOffset
  }
  return changes
}

/** Wall reading of an instant under a fixed offset. */
function readingAt(ms: number, offset: number): CalendarDateTime {
  const wall = new Date(ms + offset)
  return new CalendarDateTime(
    wall.getUTCFullYear(),
    wall.getUTCMonth() + 1,
    wall.getUTCDate(),
    wall.getUTCHours(),
    wall.getUTCMinutes(),
    wall.getUTCSeconds(),
    wall.getUTCMilliseconds(),
  )
}

function timeOf(value: CalendarDateTime): Time {
  return new Time(value.hour, value.minute, value.second, value.millisecond)
}

function dateOf(value: CalendarDateTime): CalendarDate {
  return new CalendarDate(value.year, value.month, value.day)
}

function describeChange(
  atMs: number,
  offsetBefore: number,
  offsetAfter: number,
  timeZone: string,
): SchedulerClockChange {
  const before = readingAt(atMs, offsetBefore)
  const after = readingAt(atMs, offsetAfter)
  return {
    at: zonedAt(atMs, timeZone),
    date: dateOf(after),
    dateBefore: dateOf(before),
    offsetBefore,
    offsetAfter,
    localBefore: timeOf(before),
    localAfter: timeOf(after),
    direction: offsetAfter > offsetBefore ? 'forward' : 'back',
  }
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

/** Whether the wall reading of the instant occurs twice that date, and which one it is. */
export function repeatedOccurrence(
  value: ZonedDateTime,
): 'first' | 'second' | undefined {
  const wall = toCalendarDateTime(value)
  const earlier = toZoned(wall, value.timeZone, 'earlier')
  const later = toZoned(wall, value.timeZone, 'later')
  if (earlier.compare(later) === 0) return undefined
  return value.compare(earlier) === 0 ? 'first' : 'second'
}

/** The first instant of a local date in the zone (after a skipped midnight, the change). */
export function startOfLocalDay(date: CalendarDate, timeZone: string): number {
  const midnight = new CalendarDateTime(date.year, date.month, date.day)
  const earlier = toZoned(midnight, timeZone, 'earlier')
  const later = toZoned(midnight, timeZone, 'later')
  if (earlier.compare(later) === 0) return instantMs(earlier)
  // Repeated midnight: the date starts at the first reading. Skipped
  // midnight: 'earlier' reads on the previous date, so the date starts at
  // the first instant after the gap.
  return toCalendarDateTime(earlier).compare(midnight) === 0
    ? instantMs(earlier)
    : instantMs(later)
}

/** Whether a local date has at least one instant in the zone. */
export function localDateOccurs(date: CalendarDate, timeZone: string): boolean {
  const start = zonedAt(startOfLocalDay(date, timeZone), timeZone)
  return toCalendarDate(start).compare(date) === 0
}

// ---- Typed times ----------------------------------------------------------------

/** A typed date and time classified in the display zone (spec "Typed times"). */
export type SchedulerTypedTime =
  | { readonly kind: 'unique'; readonly instant: ZonedDateTime }
  | {
      readonly kind: 'repeated'
      readonly first: ZonedDateTime
      readonly second: ZonedDateTime
    }
  | { readonly kind: 'skipped'; readonly gap: SchedulerSkippedTime }

/**
 * Converts with `'earlier'` and `'later'`, never `'compatible'`, which would
 * silently pick an instant. A skipped reading's gap comes from the forward
 * clock change that contains it, never from the shifted readings of the two
 * conversions.
 */
export function classifyTypedTime(
  date: CalendarDate,
  time: Time,
  timeZone: string,
): SchedulerTypedTime {
  const wall = new CalendarDateTime(
    date.year,
    date.month,
    date.day,
    time.hour,
    time.minute,
    time.second,
    time.millisecond,
  )
  const earlier = toZoned(wall, timeZone, 'earlier')
  const later = toZoned(wall, timeZone, 'later')
  if (earlier.compare(later) === 0) return { kind: 'unique', instant: earlier }
  if (
    toCalendarDateTime(earlier).compare(wall) === 0 &&
    toCalendarDateTime(later).compare(wall) === 0
  ) {
    return { kind: 'repeated', first: earlier, second: later }
  }
  // The change lies between the two conversions; widen by a day each side
  // so a gap that starts on the previous date or ends on the next is found.
  const changes = findClockChanges(
    instantMs(earlier) - DAY,
    instantMs(later) + DAY,
    timeZone,
  )
  for (const change of changes) {
    if (change.direction !== 'forward') continue
    const gapStart = toDateTime(change.dateBefore, change.localBefore)
    const gapEnd = toDateTime(change.date, change.localAfter)
    if (wall.compare(gapStart) >= 0 && wall.compare(gapEnd) < 0) {
      return {
        kind: 'skipped',
        gap: { date, typed: time, gapStart, gapEnd },
      }
    }
  }
  // Unreachable for real zone data; treat the reading as its earlier instant
  // read back, which keeps the editor from proposing a time it cannot name.
  /* v8 ignore next 2 */
  return {
    kind: 'skipped',
    gap: {
      date,
      typed: time,
      gapStart: toCalendarDateTime(earlier),
      gapEnd: toCalendarDateTime(later),
    },
  }
}

function toDateTime(date: CalendarDate, time: Time): CalendarDateTime {
  return new CalendarDateTime(
    date.year,
    date.month,
    date.day,
    time.hour,
    time.minute,
    time.second,
    time.millisecond,
  )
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
  selectedInterval: (interval, format) =>
    `Selected time: ${format.interval(interval)}.`,
  shadedIntervals: 'Shaded times',
  shadedInterval: (interval, format) =>
    `${interval.label}, ${format.interval(interval)}`,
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
    const startDate = dateOf(gap.gapStart)
    const endDate = dateOf(gap.gapEnd)
    const start = format.wallTime(timeOf(gap.gapStart))
    const end = format.wallTime(timeOf(gap.gapEnd))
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
  moved: (event, overlaps, format) => {
    const base = `${event.title} moved to ${format.interval(event)}.`
    return overlaps.length === 0
      ? base
      : `${base} Overlaps ${joinTitles(overlaps)}.`
  },
  movedOutOfView: (title) => `${title} moved. It is no longer shown.`,
  resized: (event, overlaps, format) => {
    const base = `${event.title} is now ${format.interval(event)}, ${format.duration(event)}.`
    return overlaps.length === 0
      ? base
      : `${base} Overlaps ${joinTitles(overlaps)}.`
  },
  requestFailed: (event) => `${event.title} was not changed. Try again.`,
  noLongerShown: (title) => `${title} is no longer shown.`,
  moveCanceled: 'Move canceled.',
  resizeCanceled: 'Resize canceled.',
  noLongerEditable: (title) => `${title} can no longer be rescheduled.`,
  changedElsewhere: (event, format) =>
    `${event.title} changed to ${format.interval(event)}.`,
  reviewDraft: 'Review your changes and save again.',
}

/*
 * The default hints name the 24-hour form first in a 24-hour locale, matching
 * the prefill `defaultFormatTime` writes there. They stay plain strings so the
 * `SchedulerMessages` types do not change; the default set is picked from the
 * locale instead. Built on first use, not at module scope: a top-level object
 * spread counts as a side effect, so bundlers would keep these messages, and
 * everything they import, in apps that never render a scheduler.
 */
let twentyFourHourDefaults: SchedulerMessages | undefined

/** The English defaults for `locale`'s hour cycle. */
export function defaultSchedulerMessagesFor(locale: string): SchedulerMessages {
  if (!usesTwentyFourHourClock(locale)) return defaultSchedulerMessages
  twentyFourHourDefaults ??= {
    ...defaultSchedulerMessages,
    timeHint: 'For example, 09:30 or 21:30.',
    timeUnreadable: 'Enter a time like 09:30 or 21:30.',
  }
  return twentyFourHourDefaults
}

export function resolveSchedulerMessages(
  overrides: Partial<SchedulerMessages> | undefined,
  locale = 'en-US',
): SchedulerMessages {
  const defaults = defaultSchedulerMessagesFor(locale)
  if (!overrides) return defaults
  const resolved: Record<string, unknown> = { ...defaults }
  // An explicit `undefined` keeps the default.
  for (const [key, value] of Object.entries(overrides) as [string, unknown][]) {
    if (value !== undefined) resolved[key] = value
  }
  return resolved as unknown as SchedulerMessages
}

/*
 * Some ICU versions separate the clock and the day period with U+202F
 * (narrow no-break space) and others with a plain space. Normalizing keeps
 * server and browser text identical when their ICU data differ, so hydration
 * does not depend on the ICU build.
 */
function normalizeSpaces(text: string): string {
  return text.replace(/\u202F/g, ' ')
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
   * Agenda time text under the heading of local date `day` (spec "Agenda
   * days"). The heading already names that date, so the start carries a date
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
      if (zoneLabel !== undefined) return zoneLabel
      let name: string | undefined
      try {
        // The generic name at the range start ("Central Time"), read once.
        const at = range ? range.start.toDate() : new Date(0)
        name = new Intl.DateTimeFormat(locale, {
          timeZone,
          timeZoneName: 'longGeneric',
        })
          .formatToParts(at)
          .find((part) => part.type === 'timeZoneName')?.value
      } catch {
        name = undefined
      }
      zoneLabel = name && name.length > 0 ? name : timeZone
      return zoneLabel
    },
  }
  return {
    format,
    dayInterval: (interval, day) =>
      intervalText(interval, (startDate) => startDate.compare(day) !== 0),
  }
}

// ---- Layout ----------------------------------------------------------------------------

/** One shown event with its derived layout (spec "Consumer data"). */
export interface SchedulerEntry<TEvent extends SchedulerEvent> {
  readonly event: TEvent
  readonly id: SchedulerEventId
  /** Index in `events`, for SSR-stable element IDs. */
  readonly ordinal: number
  /** Position in display order. */
  readonly index: number
  readonly startMs: number
  readonly endMs: number
  /** Elapsed minutes from `range.start`, clipped to the range. */
  readonly offset: number
  readonly length: number
  readonly clippedStart: boolean
  readonly clippedEnd: boolean
  readonly lane: number
  readonly lanes: number
  /** Titles of the other shown events that overlap, in display order. */
  readonly overlaps: readonly string[]
  /** Local date (display zone) the agenda lists the event under. */
  readonly day: CalendarDate
}

export interface SchedulerLayoutProblems {
  readonly duplicateIds: readonly SchedulerEventId[]
  readonly invertedIds: readonly SchedulerEventId[]
}

export interface SchedulerAgendaDay<TEvent extends SchedulerEvent> {
  readonly date: CalendarDate
  /** `YYYY-MM-DD`, a stable key. */
  readonly key: string
  readonly entries: readonly SchedulerEntry<TEvent>[]
}

export interface SchedulerLayout<TEvent extends SchedulerEvent> {
  readonly validRange: boolean
  readonly startMs: number
  readonly endMs: number
  /** Elapsed minutes in the range. */
  readonly rangeMinutes: number
  /** Shown events in display order. */
  readonly entries: readonly SchedulerEntry<TEvent>[]
  readonly entryById: ReadonlyMap<SchedulerEventId, SchedulerEntry<TEvent>>
  readonly days: readonly SchedulerAgendaDay<TEvent>[]
  readonly clockChanges: readonly SchedulerClockChange[]
  readonly problems: SchedulerLayoutProblems
}

/** An answer of `countsAsOverlap` that a caller has to fix. */
export type SchedulerOverlapProblem =
  { readonly error: unknown } | { readonly answer: unknown }

const everyPair = () => true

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
  if (!predicate) return everyPair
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

/** Whether two intervals overlap; `end` is exclusive, so back-to-back events do not. */
export function intervalsOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && bStart < aEnd
}

/**
 * Display order, overlap groups, lanes, overlap text and agenda days, in
 * O(n log n) plus one step per pair of events that share time. Recomputed
 * only when `events`, `range`, `timeZone` or the overlap relation change.
 * `counts` is asked once per pair that shares time, the earlier event in
 * display order first.
 */
export function layoutSchedule<TEvent extends SchedulerEvent>(
  events: readonly TEvent[],
  range: SchedulerInterval,
  timeZone: string,
  counts: SchedulerOverlapPredicate<TEvent> = everyPair,
): SchedulerLayout<TEvent> {
  const startMs = instantMs(range.start)
  const endMs = instantMs(range.end)
  const validRange = endMs > startMs
  const seen = new Set<SchedulerEventId>()
  const duplicateIds: SchedulerEventId[] = []
  const invertedIds: SchedulerEventId[] = []
  const candidates: {
    event: TEvent
    ordinal: number
    startMs: number
    endMs: number
  }[] = []

  events.forEach((event, ordinal) => {
    if (seen.has(event.id)) {
      duplicateIds.push(event.id)
      return
    }
    seen.add(event.id)
    const eventStart = instantMs(event.start)
    const eventEnd = instantMs(event.end)
    if (!(eventEnd > eventStart)) {
      invertedIds.push(event.id)
      return
    }
    if (!validRange || !intervalsOverlap(eventStart, eventEnd, startMs, endMs))
      return
    candidates.push({ event, ordinal, startMs: eventStart, endMs: eventEnd })
  })

  candidates.sort(
    (a, b) =>
      a.startMs - b.startMs || a.endMs - b.endMs || a.ordinal - b.ordinal,
  )

  // An overlap group is every event connected through the relation. Each
  // event takes the lowest lane that no earlier event it overlaps holds, and
  // the group's lane count is its highest lane plus one. When every pair that
  // shares time overlaps, that is the group's maximum concurrency.
  const lanes: number[] = []
  const neighbors: number[][] = candidates.map(() => [])
  // An event is in the group of the event it points to; one that points to
  // itself names its group.
  const groups = candidates.map((_, index) => index)
  const groupOf = (index: number): number => {
    const next = groups[index] ?? index
    return next === index ? index : (groups[index] = groupOf(next))
  }
  candidates.forEach((candidate, index) => {
    // Only earlier events are neighbors yet; they all have their lanes.
    const held = new Set(neighbors[index]?.map((other) => lanes[other]))
    let lane = 0
    while (held.has(lane)) lane += 1
    lanes.push(lane)
    // Starts only increase, so the first event past this one's end is the last.
    for (let next = index + 1; next < candidates.length; next += 1) {
      const other = candidates[next]
      if (!other || other.startMs >= candidate.endMs) break
      if (!counts(candidate.event, other.event)) continue
      neighbors[index]?.push(next)
      neighbors[next]?.push(index)
      groups[groupOf(next)] = groupOf(index)
    }
  })
  const laneCounts = new Map<number, number>()
  lanes.forEach((lane, index) => {
    const group = groupOf(index)
    laneCounts.set(group, Math.max(laneCounts.get(group) ?? 1, lane + 1))
  })

  const entries: SchedulerEntry<TEvent>[] = candidates.map(
    (candidate, index) => {
      const shownStart = Math.max(candidate.startMs, startMs)
      const shownEnd = Math.min(candidate.endMs, endMs)
      return {
        event: candidate.event,
        id: candidate.event.id,
        ordinal: candidate.ordinal,
        index,
        startMs: candidate.startMs,
        endMs: candidate.endMs,
        offset: (shownStart - startMs) / MINUTE,
        length: (shownEnd - shownStart) / MINUTE,
        clippedStart: candidate.startMs < startMs,
        clippedEnd: candidate.endMs > endMs,
        lane: lanes[index] ?? 0,
        lanes: laneCounts.get(groupOf(index)) ?? 1,
        overlaps: (neighbors[index] ?? []).flatMap(
          (other) => candidates[other]?.event.title ?? [],
        ),
        day: toCalendarDate(zonedAt(shownStart, timeZone)),
      }
    },
  )

  const entryById = new Map<SchedulerEventId, SchedulerEntry<TEvent>>()
  for (const entry of entries) entryById.set(entry.id, entry)

  const days: SchedulerAgendaDay<TEvent>[] = []
  if (validRange) {
    const first = toCalendarDate(zonedAt(startMs, timeZone))
    const last = toCalendarDate(zonedAt(endMs - 1, timeZone))
    const byDay = new Map<string, SchedulerEntry<TEvent>[]>()
    for (const entry of entries) {
      const key = entry.day.toString()
      const list = byDay.get(key)
      if (list) list.push(entry)
      else byDay.set(key, [entry])
    }
    // Counted, not "until past the last date": adding a day to 9999-12-31
    // returns the same date, so waiting for a later one would never finish.
    const dayCount = last.compare(first) + 1
    for (let offset = 0; offset < dayCount; offset += 1) {
      const date = first.add({ days: offset })
      // A date skipped by a clock change (Pacific/Apia, 2011-12-30) has no
      // instant of its own: its first instant reads as the next date.
      if (!localDateOccurs(date, timeZone)) continue
      const key = date.toString()
      days.push({ date, key, entries: byDay.get(key) ?? [] })
    }
  }

  return {
    validRange,
    startMs,
    endMs,
    rangeMinutes: validRange ? (endMs - startMs) / MINUTE : 0,
    entries,
    entryById,
    days,
    clockChanges: validRange ? findClockChanges(startMs, endMs, timeZone) : [],
    problems: { duplicateIds, invertedIds },
  }
}

/**
 * Titles of the other shown events that `moved` would overlap at a proposed
 * interval, in display order. The relation gets `moved` as supplied, with its
 * authoritative times (spec "Drafts and drag previews").
 */
export function overlapsWith<TEvent extends SchedulerEvent>(
  layout: SchedulerLayout<TEvent>,
  moved: TEvent,
  startMs: number,
  endMs: number,
  counts: SchedulerOverlapPredicate<TEvent> = everyPair,
): string[] {
  const titles: string[] = []
  for (const entry of layout.entries) {
    if (
      entry.id !== moved.id &&
      intervalsOverlap(startMs, endMs, entry.startMs, entry.endMs) &&
      counts(moved, entry.event)
    ) {
      titles.push(entry.event.title)
    }
  }
  return titles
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

/**
 * The request for a new start and, when `durationMs` is given, a new length:
 * both intervals in the display zone, `proposed.end` the new start plus the
 * elapsed duration in milliseconds (spec "Requests"). Without `durationMs`
 * the authoritative duration is kept, as for every move.
 */
export function buildRequest(
  event: SchedulerEvent,
  proposedStart: ZonedDateTime,
  timeZone: string,
  durationMs?: number,
): {
  eventId: SchedulerEventId
  original: SchedulerInterval
  proposed: SchedulerInterval
} {
  const duration = durationMs ?? instantMs(event.end) - instantMs(event.start)
  const start = inZone(proposedStart, timeZone)
  return {
    eventId: event.id,
    original: {
      start: inZone(event.start, timeZone),
      end: inZone(event.end, timeZone),
    },
    proposed: { start, end: start.add({ milliseconds: duration }) },
  }
}

export function isSchedulerOutcome(value: unknown): value is SchedulerOutcome {
  if (typeof value !== 'object' || value === null) return false
  const status: unknown = Reflect.get(value, 'status')
  if (status === 'accepted') return true
  return (
    status === 'rejected' && typeof Reflect.get(value, 'message') === 'string'
  )
}

/** The focus target to recover to after `id` left, against the order before the update. */
export type SchedulerRecovery =
  | { readonly kind: 'event'; readonly id: SchedulerEventId }
  | { readonly kind: 'day'; readonly key: string }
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
 * Recovery target (spec "Recovery after removal"). Timeline: the next row
 * after the remembered position still shown, else the previous, else the
 * empty grid. Agenda: the next event that day, else the previous, else the
 * day's section, or the region when the day left the range.
 */
export function recoveryTarget<TEvent extends SchedulerEvent>(
  position: SchedulerRememberedPosition,
  layout: SchedulerLayout<TEvent>,
  view: 'timeline' | 'agenda',
): SchedulerRecovery {
  const shown = (id: SchedulerEventId) => layout.entryById.has(id)
  if (view === 'timeline') {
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
