/**
 * Time zone text and small checks of GhostScheduler and GhostDateTimePicker.
 * Both read a repeated or skipped time with `classifyTypedTime` of
 * `@ghostvue/core/scheduler`. Not exported from the barrel.
 */
import {
  type CalendarDate,
  fromAbsolute,
  toCalendarDateTime,
  toZoned,
  type ZonedDateTime,
} from '@internationalized/date'

export const MINUTE = 60_000
const DAY = 1440 * MINUTE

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

/**
 * Whether the wall reading of the instant occurs twice that date, and which one
 * it is. The Scheduler asks this for every time it writes, and each offset costs
 * an `Intl` call, so it starts with the two that rule out nearly every instant:
 * a reading occurs twice only where clocks go back within a day of it.
 */
export function repeatedOccurrence(
  value: ZonedDateTime,
): 'first' | 'second' | undefined {
  const { offset, timeZone } = value
  const ms = instantMs(value)
  const before = offsetAt(ms - DAY, timeZone)
  const after = offsetAt(ms + DAY, timeZone)
  if (before <= after) return undefined
  // Where the same reading would be with the other offset, if the zone has it.
  const first = offset === before
  const other = first ? after : before
  if (offsetAt(ms + offset - other, timeZone) !== other) return undefined
  return first ? 'first' : 'second'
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
  const start = toZoned(toCalendarDateTime(date), timeZone, 'earlier')
  const end = toZoned(
    toCalendarDateTime(date.add({ days: 1 })),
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
