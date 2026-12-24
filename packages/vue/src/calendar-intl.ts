import type { CalendarDate } from '@internationalized/date'

import { CalendarDate as CalendarDateValue } from '@internationalized/date'

/** ECMA `weekInfo.firstDay` (1=Mon … 7=Sun) to Sunday-based 0–6. */
export function resolveLocaleWeekStart(locale: string): number {
  try {
    const localeValue = new Intl.Locale(locale) as Intl.Locale & {
      weekInfo?: { firstDay?: number }
    }
    const firstDay = localeValue.weekInfo?.firstDay
    if (firstDay !== undefined) {
      return firstDay === 7 ? 0 : firstDay
    }
  } catch {
    // Locales without weekInfo fall back to Sunday.
  }
  return 0
}

/** Weekday labels for the column header row (short, locale-aware). */
export function formatWeekdayLabels(
  locale: string,
  weekStartsOn: number | undefined,
): string[] {
  const startOffset = weekStartsOn ?? resolveLocaleWeekStart(locale)
  const anchor = new CalendarDateValue(2024, 1, 7 + startOffset)
  const labels: string[] = []
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short' })
  for (let index = 0; index < 7; index += 1) {
    const date = anchor.add({ days: index })
    const js = new Date(date.year, date.month - 1, date.day)
    labels.push(formatter.format(js))
  }
  return labels
}

/**
 * Format the calendar day itself, independent of the client time zone.
 * `new Date(year, …)` and `Date.UTC` read years 0–99 as 1900–1999, so the year
 * is set separately. A year below 100 is shown with its era: "January 1" alone
 * reads as a day of the month, and 1 BC pads the grid of January of year 1.
 */
function formatDay(
  date: CalendarDate,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): string {
  const isBc = date.era === 'BC'
  const day = new Date(0)
  // ISO years count 1 BC as year 0.
  day.setUTCFullYear(isBc ? 1 - date.year : date.year, date.month - 1, date.day)
  return new Intl.DateTimeFormat(locale, {
    ...options,
    ...(isBc || date.year < 100 ? { era: 'short' } : {}),
    timeZone: 'UTC',
  }).format(day)
}

export function formatMonthYearLabel(
  month: CalendarDate,
  locale: string,
): string {
  return formatDay(month.set({ day: 1 }), locale, {
    month: 'long',
    year: 'numeric',
  })
}

export function formatCalendarDateLabel(
  date: CalendarDate,
  locale: string,
): string {
  return formatDay(date, locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}
