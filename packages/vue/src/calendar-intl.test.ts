import { CalendarDate } from '@internationalized/date'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'

import { formatCalendarDateLabel, formatMonthYearLabel } from './calendar-intl'
import GhostCalendar from './GhostCalendar.vue'
import GhostCalendarGrid from './GhostCalendarGrid.vue'
import GhostCalendarHeading from './GhostCalendarHeading.vue'
import GhostDatePicker from './GhostDatePicker.vue'
import GhostDatePickerTrigger from './GhostDatePickerTrigger.vue'

const january15 = new CalendarDate(2026, 1, 15)

/** The expected label, built by `Intl` for the same day at midnight UTC. */
function intlLabel(
  locale: string,
  date: CalendarDate,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(date.year, date.month - 1, date.day)))
}

const monthOptions = { month: 'long', year: 'numeric' } as const
const dateOptions = {
  ...monthOptions,
  weekday: 'long',
  day: 'numeric',
} as const

describe('calendar labels in locales with another calendar', () => {
  it.each([
    'fa-IR',
    'en-u-ca-hebrew',
    'en-u-ca-islamic-umalqura',
    'en-u-ca-chinese',
  ])('names the Gregorian month and day in %s', (locale) => {
    const month = formatMonthYearLabel(january15, locale)
    const day = formatCalendarDateLabel(january15, locale)
    expect(month).toBe(
      intlLabel(locale, january15, { ...monthOptions, calendar: 'gregory' }),
    )
    expect(day).toBe(
      intlLabel(locale, january15, { ...dateOptions, calendar: 'gregory' }),
    )
    // The locale's own calendar would have named another month.
    expect(month).not.toBe(intlLabel(locale, january15, monthOptions))
  })

  it('spells out the Gregorian date for a Hebrew calendar locale', () => {
    expect(formatMonthYearLabel(january15, 'en-u-ca-hebrew')).toBe(
      'January 2026',
    )
    expect(formatCalendarDateLabel(january15, 'en-u-ca-hebrew')).toBe(
      'Thursday, January 15, 2026',
    )
  })

  it.each([
    ['th-TH', '2569'],
    ['en-u-ca-buddhist', '2569'],
    ['en-u-ca-roc', '115'],
    ['en-u-ca-japanese', '8'],
  ])('keeps the year of %s, whose months and days match', (locale, year) => {
    const label = formatMonthYearLabel(january15, locale)
    expect(label).toContain(year)
    expect(label).toBe(intlLabel(locale, january15, monthOptions))
    expect(formatCalendarDateLabel(january15, locale)).toBe(
      intlLabel(locale, january15, dateOptions),
    )
  })

  it('names the heading, cells and picker trigger after the days shown', () => {
    const locale = 'fa-IR'
    const gregorian = { calendar: 'gregory' } as const
    const calendar = mount(GhostCalendar, {
      props: { locale, defaultValue: january15 },
      slots: {
        default: () => [
          h(GhostCalendarHeading),
          h(GhostCalendarGrid, { 'aria-label': 'Month' }),
        ],
      },
    })
    expect(calendar.getComponent(GhostCalendarHeading).text()).toBe(
      intlLabel(locale, january15, { ...monthOptions, ...gregorian }),
    )
    for (const day of [1, 15, 31]) {
      const date = january15.set({ day })
      const cell = calendar.get(
        `[data-ghost-calendar-date="${date.toString()}"]`,
      )
      expect(cell.text()).toBe(String(day))
      expect(cell.attributes('aria-label')).toBe(
        intlLabel(locale, date, { ...dateOptions, ...gregorian }),
      )
    }
    calendar.unmount()

    const picker = mount(GhostDatePicker, {
      props: { locale, defaultValue: january15 },
      slots: { default: () => h(GhostDatePickerTrigger) },
    })
    expect(
      picker.getComponent(GhostDatePickerTrigger).attributes('aria-label'),
    ).toContain(intlLabel(locale, january15, { ...dateOptions, ...gregorian }))
    picker.unmount()
  })
})
