/**
 * `@ghostvue/core/timeline`: dates and positions on the time axis that
 * `GhostGantt` and `GhostScheduler` share, without Vue.
 *
 * Every export is public and follows semantic versioning.
 */

import {
  fromAbsolute,
  getDayOfWeek,
  toCalendarDate,
  type CalendarDate,
  type ZonedDateTime,
} from '@internationalized/date'

import { startOfLocalDay } from './scheduler-model.js'

export type { CalendarDate, ZonedDateTime } from '@internationalized/date'

/** What one header cell stands for. */
export type TimelineUnit =
  'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year'

/**
 * One header cell or grid line. Positions are days from the start of the
 * range. The first and the last one are cut to the range, `start` too, so
 * `from` is always the position of `start`.
 */
export interface TimelineTick<TDate> {
  readonly unit: TimelineUnit
  readonly start: TDate
  readonly from: number
  readonly to: number
}

/** Turns dates into positions and back. Positions count from the inline start. */
export interface Timeline<TDate> {
  /** Length of the range in days. 0 when it ends before it starts. */
  readonly length: number
  /** Days from the start of the range. Outside the range it is below 0 or above `length`. */
  readonly positionOf: (date: TDate) => number
  /** The date at a position, also outside the range. */
  readonly dateAt: (position: number) => TDate
  /**
   * The ticks that touch `from` to `to`, and no others. `hours` is for the unit `hour`: ticks at
   * clock hours that it divides, such as 12, 3 and 6 AM for 3.
   */
  readonly ticks: (
    unit: TimelineUnit,
    from: number,
    to: number,
    hours?: 1 | 3 | 6,
  ) => readonly TimelineTick<TDate>[]
}

/** 0 is Sunday. */
type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

interface WeekOptions {
  /** 0 is Sunday. @default from `locale` */
  readonly firstDayOfWeek?: Weekday
  /** Decides where weeks start without `firstDayOfWeek`. @default 'en-US' */
  readonly locale?: string
}

export interface DateTimelineOptions extends WeekOptions {
  /** Both dates are included. */
  readonly start: CalendarDate
  readonly finish: CalendarDate
}

export interface ZonedTimelineOptions extends WeekOptions {
  readonly start: ZonedDateTime
  /** Not included. */
  readonly end: ZonedDateTime
  /** IANA zone of the days and clock hours, such as `America/Chicago`. */
  readonly timeZone: string
}

const HOUR = 3_600_000
const DAY = 24 * HOUR

/** The start of the calendar unit that holds `date`. */
function startOfUnit(
  unit: TimelineUnit,
  date: CalendarDate,
  { firstDayOfWeek, locale = 'en-US' }: WeekOptions,
): CalendarDate {
  switch (unit) {
    case 'week':
      return date.subtract({
        days:
          firstDayOfWeek === undefined
            ? getDayOfWeek(date, locale)
            : (getDayOfWeek(date, 'en-US') - firstDayOfWeek + 7) % 7,
      })
    case 'month':
      return date.set({ day: 1 })
    case 'quarter':
      return date.set({ day: 1, month: date.month - ((date.month - 1) % 3) })
    case 'year':
      return date.set({ day: 1, month: 1 })
    default:
      return date
  }
}

const UNIT_LENGTH = {
  day: { days: 1 },
  week: { days: 7 },
  month: { months: 1 },
  quarter: { months: 3 },
  year: { years: 1 },
}

/**
 * Starts of consecutive units, the first one from the unit that holds `date`.
 * Each start is worked out again, because adding to one is not enough in
 * calendars whose years differ in months.
 */
function* unitStarts(
  unit: Exclude<TimelineUnit, 'hour'>,
  date: CalendarDate,
  options: WeekOptions,
): Generator<CalendarDate, never> {
  let start = startOfUnit(unit, date, options)
  for (;;) {
    yield start
    start = startOfUnit(unit, start.add(UNIT_LENGTH[unit]), options)
  }
}

/**
 * Pairs up endless `starts` into the ticks that touch `from` to `to`. A date
 * that the zone skipped has no length and gets none.
 */
function collectTicks<TStart, TDate>(
  unit: TimelineUnit,
  starts: Iterable<TStart>,
  positionOf: (start: TStart) => number,
  { length, dateAt }: Pick<Timeline<TDate>, 'length' | 'dateAt'>,
  from: number,
  to: number,
): TimelineTick<TDate>[] {
  const ticks: TimelineTick<TDate>[] = []
  let position: number | undefined
  for (const start of starts) {
    const next = Math.min(length, Math.max(0, positionOf(start)))
    if (position !== undefined && next > position && next > from) {
      ticks.push({ unit, start: dateAt(position), from: position, to: next })
    }
    if (next >= Math.min(to, length)) break
    position = next
  }
  return ticks
}

/** Whether `from` to `to` has a part of the range in it. */
const isInRange = (from: number, to: number, length: number) =>
  from < to && from < length && to > 0

/** Whole days, each of the same width. `hour` has no ticks. For a Gantt chart. */
export function createDateTimeline(
  options: DateTimelineOptions,
): Timeline<CalendarDate> {
  const { start, finish } = options
  const { calendar } = start
  const startDay = calendar.toJulianDay(start)

  const length = Math.max(0, finish.compare(start) + 1)
  const positionOf = (date: CalendarDate) => date.compare(start)
  // A pointer exactly on a grid line can come out a rounding error before it.
  const dateAt = (position: number) =>
    calendar.fromJulianDay(startDay + Math.floor(position + 1e-6))

  return {
    length,
    positionOf,
    dateAt,
    ticks: (unit, from, to) =>
      unit === 'hour' || !isInRange(from, to, length)
        ? []
        : collectTicks(
            unit,
            unitStarts(unit, dateAt(Math.max(0, from)), options),
            positionOf,
            { length, dateAt },
            from,
            to,
          ),
  }
}

/**
 * Elapsed time in one zone, so the day of a clock change is 23 or 25 hours
 * wide and no time is drawn twice or left out. For a Scheduler.
 */
export function createZonedTimeline(
  options: ZonedTimelineOptions,
): Timeline<ZonedDateTime> {
  const { timeZone } = options
  const startMs = options.start.toDate().getTime()

  const length = Math.max(0, (options.end.toDate().getTime() - startMs) / DAY)
  const toPosition = (ms: number) => (ms - startMs) / DAY
  const dateAt = (position: number) =>
    fromAbsolute(startMs + Math.round(position * DAY), timeZone)
  const startOfDay = (date: CalendarDate) => startOfLocalDay(date, timeZone)

  /** Instants at which the clock shows a whole hour that `hours` divides. */
  function* hourStarts(
    first: CalendarDate,
    hours: number,
  ): Generator<number, never> {
    const days = unitStarts('day', first, options)
    let at = startOfDay(days.next().value)
    for (;;) {
      const end = startOfDay(days.next().value)
      // A day always starts a cell, also where the clocks skip midnight.
      let shown = -1
      while (at < end) {
        const { hour, minute, second, millisecond } = fromAbsolute(at, timeZone)
        const past = (minute * 60 + second) * 1000 + millisecond
        // An hour that the clocks repeat is two cells, or a part of a longer one.
        if (
          shown < 0 ||
          (past === 0 && hour % hours === 0 && (hours === 1 || hour !== shown))
        ) {
          yield at
          shown = hour
        }
        at += HOUR - past
      }
      at = end
    }
  }

  return {
    length,
    positionOf: (date) => toPosition(date.toDate().getTime()),
    dateAt,
    ticks(unit, from, to, hours = 1) {
      if (!isInRange(from, to, length)) return []
      const first = toCalendarDate(dateAt(Math.max(0, from)))
      const timeline = { length, dateAt }
      return unit === 'hour'
        ? collectTicks(
            unit,
            hourStarts(first, hours),
            toPosition,
            timeline,
            from,
            to,
          )
        : collectTicks(
            unit,
            unitStarts(unit, first, options),
            (date) => toPosition(startOfDay(date)),
            timeline,
            from,
            to,
          )
    },
  }
}
