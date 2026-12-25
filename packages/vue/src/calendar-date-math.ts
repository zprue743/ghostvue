import {
  CalendarDate as CalendarDateValue,
  endOfMonth,
  endOfWeek,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  type CalendarDate,
  type DateDuration,
  type DateValue,
  type DayOfWeek,
} from '@internationalized/date'

/*
 * `@internationalized/date` keys week starts by three-letter ids. Any other
 * string (for example `'sunday'`) is silently looked up as `undefined`, the
 * week offset becomes `NaN`, and `startOfWeek` returns the input date, so the
 * grid would start on the 1st instead of the locale's first weekday.
 */
const WEEK_START_NAMES = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
] as const satisfies readonly DayOfWeek[]

export type CalendarWeekStartName = (typeof WEEK_START_NAMES)[number]

/** Month shown when nothing else picks one; fixed so SSR output matches. */
export const FALLBACK_VISIBLE_MONTH = /* @__PURE__ */ new CalendarDateValue(
  2024,
  1,
  1,
)

/** Map 0–6 (Sunday-based) to `@internationalized/date` week-start ids. */
export function resolveWeekStartName(
  weekStartsOn: number | undefined,
): CalendarWeekStartName | undefined {
  if (weekStartsOn === undefined) {
    return undefined
  }
  const name = WEEK_START_NAMES[weekStartsOn]
  if (!name) {
    return 'sun'
  }
  return name
}

/**
 * Inclusive grid span for a month (typically 42 cells). The grid of January
 * 0001 can start with padding from 1 BC, which `isSupportedCalendarDate`
 * rejects. December 9999 ends on its last day, because no later date exists
 * to pad with, so its last week can be shorter than seven dates.
 */
export function getMonthGridDates(
  visibleMonth: CalendarDate,
  locale: string,
  weekStartsOn: number | undefined,
): CalendarDate[] {
  const monthStart = startOfMonth(visibleMonth)
  const monthEnd = endOfMonth(visibleMonth)
  const weekStart = resolveWeekStartName(weekStartsOn)
  let gridStart: CalendarDate
  let gridEnd: CalendarDate
  if (weekStart) {
    gridStart = toCalendarDate(startOfWeek(monthStart, locale, weekStart))
    gridEnd = toCalendarDate(endOfWeek(monthEnd, locale, weekStart))
  } else {
    gridStart = toCalendarDate(startOfWeek(monthStart, locale))
    gridEnd = toCalendarDate(endOfWeek(monthEnd, locale))
  }

  const dates: CalendarDate[] = []
  // Counted, not "until past the end": adding a day to 9999-12-31 returns the
  // same date, so a loop that waits for a later one would never finish.
  const dayCount = gridEnd.compare(gridStart) + 1
  for (let offset = 0; offset < dayCount; offset += 1) {
    dates.push(toCalendarDate(gridStart.add({ days: offset })))
  }
  return dates
}

export function chunkWeekRows(dates: CalendarDate[]): CalendarDate[][] {
  const rows: CalendarDate[][] = []
  for (let index = 0; index < dates.length; index += 7) {
    rows.push(dates.slice(index, index + 7))
  }
  return rows
}

export function addCalendarDuration(
  date: CalendarDate,
  duration: DateDuration,
): CalendarDate {
  return toCalendarDate(date.add(duration))
}

/**
 * Exact day step, or `undefined` when it would leave years 0001–9999. The
 * library shortens a step past 9999-12-31 to that date, so a week step near
 * the limit would otherwise land on a different weekday.
 */
export function addCalendarDays(
  date: CalendarDate,
  days: number,
): CalendarDate | undefined {
  const next = addCalendarDuration(date, { days })
  return isSupportedCalendarDate(next) && next.compare(date) === days
    ? next
    : undefined
}

/**
 * Normalize library date values to concrete `CalendarDate` instances. The BC
 * era is kept: without it, the day before 0001-01-01 reads as 0001-12-31.
 */
export function toCalendarDate(date: DateValue): CalendarDate {
  return date.era === 'BC'
    ? new CalendarDateValue('BC', date.year, date.month, date.day)
    : new CalendarDateValue(date.year, date.month, date.day)
}

/**
 * Whether a date is in the supported years 0001–9999. Only the lower limit
 * needs a check: `CalendarDate` cannot hold a year after 9999.
 */
export function isSupportedCalendarDate(date: CalendarDate): boolean {
  return date.era !== 'BC'
}

/** The date itself, or 0001-01-01 for a date before the supported years. */
export function clampToSupportedDates(date: CalendarDate): CalendarDate {
  return isSupportedCalendarDate(date) ? date : new CalendarDateValue(1, 1, 1)
}

export function compareCalendarDate(
  left: CalendarDate,
  right: CalendarDate,
): number {
  return left.compare(right)
}

export function isCalendarSameDay(
  left: CalendarDate | undefined,
  right: CalendarDate | undefined,
): boolean {
  if (!left || !right) {
    return false
  }
  return isSameDay(left, right)
}

export function isCalendarSameMonth(
  date: CalendarDate,
  month: CalendarDate,
): boolean {
  return isSameMonth(date, month)
}

/** First day of the date's month, kept inside the supported years. */
export function normalizeVisibleMonth(date: CalendarDate): CalendarDate {
  return clampToSupportedDates(toCalendarDate(startOfMonth(date)))
}
