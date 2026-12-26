/**
 * Values, bounds and clock-change rules of GhostDateTimePicker. Not exported
 * from the barrel.
 */
import { classifyTypedTime, localDateOccurs } from '@ghostvue/core/scheduler'
import {
  type CalendarDate,
  CalendarDateTime,
  type Time,
  toCalendarDate,
  toCalendarDateTime,
  toTime,
  toTimeZone,
  ZonedDateTime,
} from '@internationalized/date'

import {
  hasClockChange,
  instantMs,
  isValidTimeZone,
  MINUTE,
} from './clock-changes'
import { toIsoDate } from './date-picker-value'
import type { SchedulerSkippedTime } from './ghost-scheduler'
import { toIsoTime } from './time-picker-value'

/** A value of either kind. An instance only ever holds one kind. */
export type DateTime = CalendarDateTime | ZonedDateTime

/** What a date and a time together stand for. */
export type Reading =
  | { readonly kind: 'moment'; readonly value: DateTime }
  /** A repeated time with both occurrences in range. */
  | {
      readonly kind: 'repeated'
      readonly occurrences: readonly [ZonedDateTime, ZonedDateTime]
    }
  | { readonly kind: 'skipped'; readonly gap: SchedulerSkippedTime }
  | { readonly kind: 'out-of-range' }

/** The date and time that the inputs show for a value. */
export interface LocalParts {
  readonly date: CalendarDate
  readonly time: Time
}

/** `Date`, strings and the other kind can arrive from untyped callers. */
export function isDateTime(value: unknown, isZoned: boolean): boolean {
  return isZoned
    ? value instanceof ZonedDateTime
    : value instanceof CalendarDateTime
}

/** Orders two values of one kind. Zoned values compare as instants. */
export function compareDateTimes(a: DateTime, b: DateTime): number {
  return a instanceof ZonedDateTime && b instanceof ZonedDateTime
    ? instantMs(a) - instantMs(b)
    : a.compare(b)
}

/** Whether two values differ in seconds at most, which no input shows. */
export function isSameMinute(a: DateTime, b: DateTime): boolean {
  return a instanceof ZonedDateTime && b instanceof ZonedDateTime
    ? Math.floor(instantMs(a) / MINUTE) === Math.floor(instantMs(b) / MINUTE)
    : a
        .set({ second: 0, millisecond: 0 })
        .compare(b.set({ second: 0, millisecond: 0 })) === 0
}

/** Changes exactly when the value becomes another one, not with its zone. */
export function dateTimeKey(value: unknown): unknown {
  if (value instanceof ZonedDateTime) return instantMs(value)
  return value instanceof CalendarDateTime ? value.toString() : value
}

/** What the hidden input submits. */
export function toSubmittedText(value: DateTime): string {
  return value instanceof ZonedDateTime
    ? value.toString()
    : `${toIsoDate(toCalendarDate(value))}T${toIsoTime(toTime(value))}`
}

/** The rules for a local time or for one zone, with the bounds. */
export class DateTimeRules {
  constructor(
    /** `undefined` for local values. */
    readonly timeZone: string | undefined,
    readonly min: DateTime | undefined,
    readonly max: DateTime | undefined,
  ) {}

  /** A value as the inputs show it, in the picker's zone. */
  split(value: DateTime): LocalParts {
    const local =
      value instanceof ZonedDateTime && this.timeZone !== undefined
        ? toCalendarDateTime(toTimeZone(value, this.timeZone))
        : value
    return { date: toCalendarDate(local), time: toTime(local) }
  }

  get minParts(): LocalParts | undefined {
    return this.min && this.split(this.min)
  }

  get maxParts(): LocalParts | undefined {
    return this.max && this.split(this.max)
  }

  includes(value: DateTime): boolean {
    return (
      (!this.min || compareDateTimes(value, this.min) >= 0) &&
      (!this.max || compareDateTimes(value, this.max) <= 0)
    )
  }

  /** `false` for a date that the zone skipped, such as 2011-12-30 in Apia. */
  occurs(date: CalendarDate): boolean {
    return this.timeZone === undefined || localDateOccurs(date, this.timeZone)
  }

  read(date: CalendarDate, time: Time): Reading {
    if (this.timeZone === undefined) return this.readLocal(date, time)
    const typed = classifyTypedTime(date, time, this.timeZone)
    if (typed.kind === 'skipped') return typed
    if (typed.kind === 'unique') {
      return this.includes(typed.instant)
        ? { kind: 'moment', value: typed.instant }
        : { kind: 'out-of-range' }
    }
    // With one occurrence out of range there is nothing to ask.
    const isFirstAllowed = this.includes(typed.first)
    const isSecondAllowed = this.includes(typed.second)
    if (isFirstAllowed && isSecondAllowed) {
      return { kind: 'repeated', occurrences: [typed.first, typed.second] }
    }
    if (isFirstAllowed) return { kind: 'moment', value: typed.first }
    if (isSecondAllowed) return { kind: 'moment', value: typed.second }
    return { kind: 'out-of-range' }
  }

  /** Tells for each time of a date whether it can be chosen from the list. */
  createTimeFilter(date: CalendarDate): (time: Time) => boolean {
    const { timeZone } = this
    if (timeZone !== undefined && hasClockChange(date, timeZone)) {
      return (time) =>
        ['moment', 'repeated'].includes(this.read(date, time).kind)
    }
    // Every time names one moment, so local times compare as the moments do.
    const { minParts, maxParts } = this
    return (time) =>
      (!minParts || compareParts({ date, time }, minParts) >= 0) &&
      (!maxParts || compareParts({ date, time }, maxParts) <= 0)
  }

  private readLocal(date: CalendarDate, time: Time): Reading {
    const value = new CalendarDateTime(
      date.year,
      date.month,
      date.day,
      time.hour,
      time.minute,
    )
    return this.includes(value)
      ? { kind: 'moment', value }
      : { kind: 'out-of-range' }
  }
}

function compareParts(a: LocalParts, b: LocalParts): number {
  return a.date.compare(b.date) || a.time.compare(b.time)
}

/** What an untyped caller or a changed prop got wrong, or `null`. */
export function findDateTimeProblem(options: {
  isZoned: boolean
  timeZone: string | undefined
  value: unknown
  min: unknown
  max: unknown
}): string | null {
  const { isZoned, timeZone, value, min, max } = options
  if (isZoned !== (timeZone !== undefined)) {
    return 'timeZone was added or removed after setup. Remount the picker with a new key'
  }
  if (timeZone !== undefined && !isValidTimeZone(timeZone)) {
    return `timeZone "${timeZone}" is not a known IANA time zone`
  }
  const kind = isZoned
    ? 'a ZonedDateTime, which timeZone needs'
    : 'a CalendarDateTime. Set timeZone to use a ZonedDateTime'
  for (const [name, bound] of [
    ['minValue', min],
    ['maxValue', max],
  ] as const) {
    if (bound !== undefined && !isDateTime(bound, isZoned)) {
      return `${name} is not ${kind}`
    }
  }
  if (value !== null && !isDateTime(value, isZoned)) {
    return `the value is not null or ${kind}`
  }
  if (min && max && compareDateTimes(min as DateTime, max as DateTime) > 0) {
    return 'minValue is after maxValue'
  }
  return null
}
