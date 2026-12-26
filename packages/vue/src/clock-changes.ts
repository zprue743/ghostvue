/**
 * Time zone rules of GhostScheduler and GhostDateTimePicker: offsets, clock
 * changes, and what a typed local time means. Shared so that both read a
 * repeated or skipped time the same way. Not exported from the barrel.
 */
import {
  CalendarDate,
  CalendarDateTime,
  Time,
  fromAbsolute,
  toCalendarDate,
  toCalendarDateTime,
  toZoned,
  type ZonedDateTime,
} from '@internationalized/date'

import type {
  SchedulerClockChange,
  SchedulerSkippedTime,
} from './ghost-scheduler'

export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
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

export function zonedAt(ms: number, timeZone: string): ZonedDateTime {
  return fromAbsolute(ms, timeZone)
}

// ---- Offsets and clock changes --------------------------------------------------

/** "UTC-5", "UTC+5:30", "UTC". Formatted here, not by `Intl`. */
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

export function offsetAt(ms: number, timeZone: string): number {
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

export function timeOf(value: CalendarDateTime): Time {
  return new Time(value.hour, value.minute, value.second, value.millisecond)
}

export function dateOf(value: CalendarDateTime): CalendarDate {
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

/** A typed date and time, classified in a zone. */
export type TypedTime =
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
): TypedTime {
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

/*
 * Some ICU versions separate the clock and the day period with U+202F
 * (narrow no-break space) and others with a plain space. Normalizing keeps
 * server and browser text identical when their ICU data differ, so hydration
 * does not depend on the ICU build.
 */
export function normalizeSpaces(text: string): string {
  return text.replace(/\u202F/g, ' ')
}

/**
 * Whether the zone's offset changes on a local date, at its midnights
 * included. On every other date a local time names exactly one instant.
 */
export function hasClockChange(date: CalendarDate, timeZone: string): boolean {
  const start = toZoned(toDateTime(date, new Time()), timeZone, 'earlier')
  const end = toZoned(
    toDateTime(date.add({ days: 1 }), new Time()),
    timeZone,
    'later',
  )
  return start.offset !== end.offset
}

/** "Central Time", or the zone ID when `Intl` has no name for it. */
export function readZoneName(
  timeZone: string,
  locale: string,
  at: Date,
): string {
  try {
    const name = new Intl.DateTimeFormat(locale, {
      timeZone,
      timeZoneName: 'longGeneric',
    })
      .formatToParts(at)
      .find((part) => part.type === 'timeZoneName')?.value
    return name ?? timeZone
  } catch {
    return timeZone
  }
}
