import { CalendarDate } from '@internationalized/date'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'

import GhostCalendar from './GhostCalendar.vue'
import GhostCalendarGrid from './GhostCalendarGrid.vue'
import GhostCalendarMonthSelect from './GhostCalendarMonthSelect.vue'
import GhostCalendarNextButton from './GhostCalendarNextButton.vue'
import GhostCalendarYearSelect from './GhostCalendarYearSelect.vue'

const d = (year: number, month: number, day = 1) =>
  new CalendarDate(year, month, day)

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  while (attached.length > 0) {
    attached.pop()?.unmount()
  }
})

const parts = (attrs: Record<string, unknown> = {}) => ({
  default: () => [
    h(GhostCalendarMonthSelect, attrs),
    h(GhostCalendarYearSelect, attrs),
    h(GhostCalendarNextButton),
    h(GhostCalendarGrid),
  ],
})

function mountCalendar(
  props: () => Record<string, unknown>,
  attrs?: Record<string, unknown>,
) {
  const wrapper = mount(
    defineComponent({
      setup: () => () => h(GhostCalendar, props(), parts(attrs)),
    }),
    { attachTo: document.body },
  )
  attached.push(wrapper)
  const select = (part: string) =>
    wrapper.get<HTMLSelectElement>(`[data-part="${part}-select"]`)
  return {
    wrapper,
    month: select('month'),
    year: select('year'),
    grid: () => wrapper.get('[data-part="grid"]').attributes('aria-label'),
    live: () => wrapper.get('[aria-live]').text(),
    tabStop: () =>
      wrapper
        .get('[data-ghost-calendar-date][tabindex="0"]')
        .attributes('data-ghost-calendar-date'),
    choose: async (part: 'month' | 'year', value: number) => {
      await select(part).setValue(String(value))
      await flushPromises()
    },
  }
}

const labels = (select: { element: HTMLSelectElement }) =>
  [...select.element.options].map((option) => option.text)

const enabled = (select: { element: HTMLSelectElement }) =>
  [...select.element.options]
    .filter((option) => !option.disabled)
    .map((option) => Number(option.value))

describe('GhostCalendar month and year selects', () => {
  it('list the months and a century each way, and show the visible month', () => {
    const { month, year } = mountCalendar(() => ({
      defaultVisibleMonth: d(2024, 6),
    }))
    expect(labels(month).slice(0, 3)).toEqual(['January', 'February', 'March'])
    expect(month.element.value).toBe('6')
    expect(labels(year)).toHaveLength(201)
    expect(labels(year)[0]).toBe('1924')
    expect(labels(year).at(-1)).toBe('2124')
    expect(year.element.value).toBe('2024')
    expect(month.attributes('aria-label')).toBe('Month')
    expect(year.attributes('aria-label')).toBe('Year')
  })

  it('count from today, and from a bound that today lies beyond', () => {
    const byToday = mountCalendar(() => ({
      defaultVisibleMonth: d(2024, 6),
      today: d(2030, 1),
    }))
    expect(labels(byToday.year)[0]).toBe('1930')

    // An archive that ends in 1918.
    const archive = mountCalendar(() => ({
      today: d(2026, 1),
      defaultVisibleMonth: d(1918, 1),
      maxValue: d(1918, 11, 11),
    }))
    expect(labels(archive.year)[0]).toBe('1818')
    expect(labels(archive.year).at(-1)).toBe('1918')
  })

  it('stay inside the years 0001 to 9999', () => {
    const early = mountCalendar(() => ({ defaultVisibleMonth: d(5, 3) }))
    expect(labels(early.year)[0]).toBe('1 AD')
    const late = mountCalendar(() => ({ defaultVisibleMonth: d(9990, 3) }))
    expect(labels(late.year).at(-1)).toBe('9999')
  })

  it('disable months without a date inside the bounds', async () => {
    const { month, choose } = mountCalendar(() => ({
      defaultVisibleMonth: d(2024, 5),
      minValue: d(2024, 3, 31),
      maxValue: d(2025, 2, 1),
    }))
    expect(enabled(month)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    await choose('year', 2025)
    expect(enabled(month)).toEqual([1, 2])
  })

  it('show the chosen month and select nothing', async () => {
    const onMonth = vi.fn<(month: CalendarDate) => void>()
    const onModel = vi.fn()
    const { choose, grid, live } = mountCalendar(() => ({
      defaultVisibleMonth: d(2024, 6),
      'onUpdate:visibleMonth': onMonth,
      'onUpdate:modelValue': onModel,
    }))
    await choose('month', 2)
    expect(grid()).toBe('February 2024')
    await choose('year', 1994)
    expect(grid()).toBe('February 1994')
    expect(onMonth.mock.calls.map(([month]) => month.toString())).toEqual([
      '2024-02-01',
      '1994-02-01',
    ])
    expect(onModel).not.toHaveBeenCalled()
    // The select has read its own value.
    expect(live()).toBe('')
  })

  it('land on the nearest open month and say so, every time', async () => {
    const { choose, grid, live, month } = mountCalendar(() => ({
      defaultVisibleMonth: d(2024, 11),
      maxValue: d(2025, 3, 10),
    }))
    await choose('year', 2025)
    expect(grid()).toBe('March 2025')
    expect(month.element.value).toBe('3')
    expect(live()).toBe('March 2025')

    await choose('year', 2024)
    expect(live()).toBe('')
    await choose('month', 11)
    await choose('year', 2025)
    expect(live()).toBe('March 2025')
  })

  it('keep the day number, limited to the month', async () => {
    const { choose, tabStop } = mountCalendar(() => ({
      defaultValue: d(2028, 2, 29),
    }))
    await choose('year', 2027)
    expect(tabStop()).toBe('2027-02-28')
    await choose('year', 2028)
    expect(tabStop()).toBe('2028-02-29')
  })

  it('go back to the visible month when a parent refuses the change', async () => {
    const { choose, year, month, live } = mountCalendar(() => ({
      visibleMonth: d(2026, 11),
      maxValue: d(2031, 3, 1),
    }))
    await choose('year', 2031)
    expect(year.element.value).toBe('2026')
    expect(live()).toBe('')
    await choose('month', 2)
    expect(month.element.value).toBe('11')
  })

  it('follow the buttons, also past the end of the list', async () => {
    const { wrapper, year, month } = mountCalendar(() => ({
      defaultVisibleMonth: d(2024, 12),
      maxValue: d(2024, 12, 31),
    }))
    await wrapper.get('[data-part="next"]').trigger('click')
    expect(year.element.value).toBe('2025')
    expect(month.element.value).toBe('1')
    expect(labels(year).at(-1)).toBe('2025')
  })

  it("use the locale's month names and count of years", async () => {
    const locale = shallowRef('de-DE')
    const { month, year } = mountCalendar(() => ({
      defaultVisibleMonth: d(2024, 3),
      locale: locale.value,
    }))
    expect(labels(month)[2]).toBe('März')
    locale.value = 'th-TH-u-nu-latn'
    await nextTick()
    expect(year.element.selectedOptions[0]?.text).toContain('2567')
    expect(year.element.value).toBe('2024')
  })

  it('pass native attributes through, but not the value', async () => {
    const onChange = vi.fn()
    const { month, choose } = mountCalendar(
      () => ({ defaultVisibleMonth: d(2024, 6) }),
      {
        id: 'jump',
        class: 'jump',
        'aria-label': 'Jump',
        value: '9',
        multiple: true,
        onChange,
      },
    )
    expect(month.attributes('id')).toBe('jump')
    expect(month.classes()).toEqual(['ghost-calendar-month-select', 'jump'])
    expect(month.attributes('aria-label')).toBe('Jump')
    expect(month.element.multiple).toBe(false)
    expect(month.element.value).toBe('6')
    await choose('month', 7)
    expect(onChange).toHaveBeenCalledOnce()
  })

  it('are disabled with the calendar', () => {
    const { month, year } = mountCalendar(() => ({ disabled: true }))
    expect(month.element.disabled).toBe(true)
    expect(year.element.disabled).toBe(true)
  })

  it('show the visible month in server markup', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(GhostCalendar, { defaultVisibleMonth: d(2024, 6) }, parts()),
      }),
    )
    const host = document.createElement('div')
    host.innerHTML = html
    const [month, year] = host.querySelectorAll('select')
    expect(month?.value).toBe('6')
    expect(year?.value).toBe('2024')
  })
})
