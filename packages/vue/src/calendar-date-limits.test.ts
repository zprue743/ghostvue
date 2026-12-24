import { CalendarDate, getDayOfWeek } from '@internationalized/date'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'

import {
  chunkWeekRows,
  getMonthGridDates,
  normalizeVisibleMonth,
} from './calendar-date-math'
import { formatCalendarDateLabel, formatMonthYearLabel } from './calendar-intl'
import GhostCalendar from './GhostCalendar.vue'
import GhostCalendarGrid from './GhostCalendarGrid.vue'
import GhostCalendarHeading from './GhostCalendarHeading.vue'
import GhostCalendarNextButton from './GhostCalendarNextButton.vue'
import GhostCalendarPrevButton from './GhostCalendarPrevButton.vue'
import GhostDatePicker from './GhostDatePicker.vue'
import GhostDatePickerContent from './GhostDatePickerContent.vue'
import GhostDatePickerInput from './GhostDatePickerInput.vue'
import GhostDatePickerTrigger from './GhostDatePickerTrigger.vue'
import { useGhostCalendar } from './use-ghost-calendar'

/*
 * `@internationalized/date` has no day after 9999-12-31: adding one returns
 * the same date. A loop that waits for a later date never ends, and a test
 * timeout cannot interrupt synchronous code, so every test here fails fast
 * once that happens more often than any single interaction needs.
 */
const MAX_STALLED_ADVANCES = 45

const FIRST = new CalendarDate(1, 1, 1)
const LAST = new CalendarDate(9999, 12, 31)

const attached: { unmount: () => void }[] = []

beforeEach(() => {
  // The original runs with the spied instance through `Reflect.apply` below.
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const add = CalendarDate.prototype.add
  let stalled = 0
  vi.spyOn(CalendarDate.prototype, 'add').mockImplementation(function (
    this: CalendarDate,
    duration,
  ) {
    const next = Reflect.apply(add, this, [duration])
    if (duration.days === 1 && next.compare(this) === 0) {
      stalled += 1
      if (stalled > MAX_STALLED_ADVANCES) {
        throw new Error(`Calendar loop stalled at ${this.toString()}`)
      }
    }
    return next
  })
})

afterEach(() => {
  for (const wrapper of attached.splice(0)) {
    wrapper.unmount()
  }
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function inMonth(dates: CalendarDate[], month: CalendarDate): string[] {
  return dates
    .filter(
      (date) =>
        date.era === 'AD' &&
        date.year === month.year &&
        date.month === month.month,
    )
    .map(String)
}

function everyDayOf(prefix: string): string[] {
  return Array.from(
    { length: 31 },
    (_, index) => `${prefix}-${String(index + 1).padStart(2, '0')}`,
  )
}

describe('month grid at the supported date limits', () => {
  it.each([0, 1, 2, 3, 4, 5, 6])(
    'renders both limit months in full when weeks start on day %i',
    (weekStartsOn) => {
      for (const [month, prefix] of [
        [FIRST, '0001-01'],
        [LAST, '9999-12'],
      ] as const) {
        const dates = getMonthGridDates(month, 'en-US', weekStartsOn)
        expect(inMonth(dates, month)).toEqual(everyDayOf(prefix))
        expect(new Set(dates.map(String)).size).toBe(dates.length)
        // Every date sits in the column of its own weekday.
        for (const week of chunkWeekRows(dates)) {
          expect(
            week.map((date) => getDayOfWeek(date, 'en-US', 'sun')),
          ).toEqual(week.map((_, column) => (weekStartsOn + column) % 7))
        }
      }
    },
  )

  it('pads January 0001 with 1 BC and ends December 9999 on its last day', () => {
    // 0001-01-01 is a Monday and 9999-12-31 is a Friday.
    const january = getMonthGridDates(FIRST, 'en-US', 0)
    expect(january[0]?.era).toBe('BC')
    expect(january[0]?.toString()).toBe('0000-12-31')
    expect(january[1]?.toString()).toBe('0001-01-01')
    const lastWeek = chunkWeekRows(getMonthGridDates(LAST, 'en-US', 0)).at(-1)
    expect(lastWeek).toHaveLength(6)
    expect(lastWeek?.at(-1)?.toString()).toBe('9999-12-31')
  })

  it('keeps the visible month inside the supported range', () => {
    expect(
      normalizeVisibleMonth(new CalendarDate('BC', 1, 12, 31)).toString(),
    ).toBe('0001-01-01')
  })
})

describe('calendar labels at the supported date limits', () => {
  it('names the real year, including years below 100', () => {
    expect(formatMonthYearLabel(FIRST, 'en-US')).toBe('January 1 AD')
    expect(formatMonthYearLabel(new CalendarDate(99, 2, 1), 'en-US')).toBe(
      'February 99 AD',
    )
    // Later years keep the label they always had.
    expect(formatMonthYearLabel(new CalendarDate(100, 2, 1), 'en-US')).toBe(
      'February 100',
    )
    expect(formatMonthYearLabel(LAST, 'en-US')).toBe('December 9999')
    expect(formatCalendarDateLabel(FIRST, 'en-US')).toBe(
      'Monday, January 1, 1 AD',
    )
    expect(formatCalendarDateLabel(LAST, 'en-US')).toBe(
      'Friday, December 31, 9999',
    )
  })

  it('marks padding before year 1 with its era', () => {
    expect(
      formatCalendarDateLabel(new CalendarDate('BC', 1, 12, 31), 'en-US'),
    ).toBe('Sunday, December 31, 1 BC')
  })
})

describe('useGhostCalendar at the supported date limits', () => {
  it.each([
    ['ArrowLeft', 'focusNextDay', '0001-01-01'],
    ['ArrowUp', 'focusNextWeek', '0001-01-03'],
    ['PageUp', 'focusNextMonth', '0001-01-01'],
    ['Shift+PageUp', 'focusNextYear', '0001-01-01'],
  ] as const)('%s stops at 0001-01-01 and can return', (_key, move, stop) => {
    const start = move === 'focusNextWeek' ? new CalendarDate(1, 1, 3) : FIRST
    const onVisibleMonthChange = vi.fn()
    const api = useGhostCalendar({ defaultValue: start, onVisibleMonthChange })
    api[move](true)
    expect(api.focusedDate.value.toString()).toBe(stop)
    expect(api.focusedDate.value.era).toBe('AD')
    expect(onVisibleMonthChange).not.toHaveBeenCalled()

    api[move](false)
    expect(api.focusedDate.value.compare(start)).toBeGreaterThan(0)
  })

  it.each([
    ['ArrowRight', 'focusNextDay', '9999-12-31'],
    ['ArrowDown', 'focusNextWeek', '9999-12-28'],
    ['PageDown', 'focusNextMonth', '9999-12-31'],
    ['Shift+PageDown', 'focusNextYear', '9999-12-31'],
  ] as const)('%s stops at 9999-12-31 and can return', (_key, move, stop) => {
    const start =
      move === 'focusNextWeek' ? new CalendarDate(9999, 12, 28) : LAST
    const onVisibleMonthChange = vi.fn()
    const api = useGhostCalendar({ defaultValue: start, onVisibleMonthChange })
    api[move](false)
    expect(api.focusedDate.value.toString()).toBe(stop)
    expect(onVisibleMonthChange).not.toHaveBeenCalled()

    api[move](true)
    expect(api.focusedDate.value.compare(start)).toBeLessThan(0)
  })

  it('lands page moves that would pass a limit on the limit', () => {
    const low = useGhostCalendar({ defaultValue: new CalendarDate(1, 1, 15) })
    low.focusNextMonth(true)
    expect(low.focusedDate.value.toString()).toBe('0001-01-01')
    const high = useGhostCalendar({
      defaultValue: new CalendarDate(9999, 6, 15),
    })
    high.focusNextYear()
    expect(high.focusedDate.value.toString()).toBe('9999-12-31')
    expect(high.visibleMonth.value.toString()).toBe('9999-12-01')
  })

  it('keeps Home and End inside the supported range', () => {
    const low = useGhostCalendar({ defaultValue: new CalendarDate(1, 1, 3) })
    low.focusWeekBoundary()
    expect(low.focusedDate.value.toString()).toBe('0001-01-01')
    const high = useGhostCalendar({
      defaultValue: new CalendarDate(9999, 12, 28),
    })
    high.focusWeekBoundary(true)
    expect(high.focusedDate.value.toString()).toBe('9999-12-31')
  })

  it('never selects or focuses padding before 0001-01-01', () => {
    const onValueChange = vi.fn()
    const api = useGhostCalendar({ defaultVisibleMonth: FIRST, onValueChange })
    const padding = api.gridDates.value[0]
    if (!padding) {
      throw new Error('January 0001 rendered no dates')
    }
    expect(padding.era).toBe('BC')
    expect(api.isDateFocusDisabled(padding)).toBe(true)
    expect(api.isDateSelectionDisabled(padding)).toBe(true)
    api.selectDate(padding)
    expect(onValueChange).not.toHaveBeenCalled()
  })
})

describe('GhostCalendar navigation buttons at the supported date limits', () => {
  it.each([
    [FIRST, 'prev', 'next', 'January 1 AD', 'February 1 AD'],
    [LAST, 'next', 'prev', 'December 9999', 'November 9999'],
  ] as const)(
    'stops at %s and moves back into the range',
    async (month, outward, inward, limitLabel, inwardLabel) => {
      const onMonth = vi.fn()
      const wrapper = mount(GhostCalendar, {
        props: {
          defaultVisibleMonth: month,
          'onUpdate:visibleMonth': onMonth,
        },
        slots: {
          default: () => [
            h(GhostCalendarPrevButton),
            h(GhostCalendarHeading),
            h(GhostCalendarNextButton),
            h(GhostCalendarGrid),
          ],
        },
      })
      attached.push(wrapper)
      const heading = () => wrapper.find('[data-part="heading"]').text()

      await wrapper.find(`[data-part="${outward}"]`).trigger('click')
      expect(heading()).toBe(limitLabel)
      expect(onMonth).not.toHaveBeenCalled()

      await wrapper.find(`[data-part="${inward}"]`).trigger('click')
      expect(heading()).toBe(inwardLabel)
      await wrapper.find(`[data-part="${outward}"]`).trigger('click')
      expect(heading()).toBe(limitLabel)
    },
  )

  it('natively disables padding before 0001-01-01', () => {
    const wrapper = mount(GhostCalendar, {
      props: { defaultVisibleMonth: FIRST },
      slots: { default: () => h(GhostCalendarGrid) },
    })
    attached.push(wrapper)
    const padding = wrapper.find('[data-ghost-calendar-date="0000-12-31"]')
    expect(padding.attributes('disabled')).toBeDefined()
    expect(padding.attributes('data-outside-month')).toBe('')
    expect(wrapper.findAll('[tabindex="0"]')).toHaveLength(1)
  })
})

describe('GhostDatePicker at the supported date limits', () => {
  it.each([
    [FIRST, '0001-01-01', '0001-01-20'],
    [LAST, '9999-12-31', '9999-12-20'],
  ] as const)(
    'opens on %s and commits an in-range selection',
    async (value, iso, target) => {
      const onModel = vi.fn()
      const wrapper = mount(GhostDatePicker, {
        attachTo: document.body,
        props: { defaultValue: value, 'onUpdate:modelValue': onModel },
        slots: {
          default: () => [
            h(GhostDatePickerInput, { 'aria-label': 'Date' }),
            h(GhostDatePickerTrigger),
            h(GhostDatePickerContent),
          ],
        },
      })
      attached.push(wrapper)
      await wrapper.find('[data-part="trigger"]').trigger('click')
      await flushPromises()
      await nextTick()

      const day = (date: string) =>
        document.querySelector<HTMLElement>(
          `[role="dialog"] [data-ghost-calendar-date="${date}"]`,
        )
      await vi.waitFor(() => {
        expect(document.activeElement).toBe(day(iso))
      })
      expect(day(iso)?.getAttribute('aria-selected')).toBe('true')

      day(target)?.click()
      await flushPromises()
      expect(onModel).toHaveBeenCalledTimes(1)
      expect(String(onModel.mock.calls[0]?.[0])).toBe(target)
    },
  )
})
