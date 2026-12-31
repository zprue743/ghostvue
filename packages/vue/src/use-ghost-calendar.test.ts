import {
  CalendarDate,
  CalendarDateTime,
  startOfWeek,
  type DateValue,
} from '@internationalized/date'
import { mount } from '@vue/test-utils'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'
import { defineComponent, nextTick, ref, shallowRef } from 'vue'

import {
  isCalendarRangeValue,
  type GhostCalendarSelectionMode,
  type GhostCalendarValue,
  type UseGhostCalendarReturn,
} from './ghost-calendar'
import { useGhostCalendar } from './use-ghost-calendar'

describe('useGhostCalendar keyboard focus', () => {
  it('moves to week start with focusWeekBoundary', () => {
    const anchor = new CalendarDate(2024, 6, 15)
    expect(startOfWeek(anchor, 'en-US').toString()).toBe('2024-06-09')
    const api = useGhostCalendar({
      defaultValue: new CalendarDate(2024, 6, 15),
      defaultVisibleMonth: new CalendarDate(2024, 6, 1),
      today: new CalendarDate(2024, 6, 10),
    })

    api.focusWeekBoundary(false)
    expect(api.focusedDate.value.toString()).toBe('2024-06-09')

    api.setFocusedDate(new CalendarDate(2024, 6, 15), { announce: false })
    api.focusWeekBoundary(true)
    expect(api.focusedDate.value.toString()).toBe('2024-06-15')
  })

  it.each([
    ['PageDown', 'focusNextMonth', false, '2024-07-20'],
    ['PageUp', 'focusNextMonth', true, '2024-05-10'],
    ['Shift+PageDown', 'focusNextYear', false, '2024-07-20'],
    ['Shift+PageUp', 'focusNextYear', true, '2024-05-10'],
  ] as const)('%s clamps to minValue / maxValue', (_key, move, back, bound) => {
    const api = useGhostCalendar({
      defaultValue: back
        ? new CalendarDate(2024, 6, 5)
        : new CalendarDate(2024, 6, 25),
      minValue: new CalendarDate(2024, 5, 10),
      maxValue: new CalendarDate(2024, 7, 20),
    })

    api[move](back)
    expect(api.focusedDate.value.toString()).toBe(bound)
    expect(api.visibleMonth.value.month).toBe(back ? 5 : 7)

    // Already at the bound: a second press stays there.
    api[move](back)
    expect(api.focusedDate.value.toString()).toBe(bound)
  })
})

describe('useGhostCalendar tab stop', () => {
  const tabStops = (api: ReturnType<typeof useGhostCalendar>) =>
    api.gridDates.value
      .filter((date) => api.isDateFocused(date))
      .map((date) => date.toString())

  it('falls back to the same day number, clamped to the month length', () => {
    const api = useGhostCalendar({
      defaultValue: new CalendarDate(2024, 1, 31),
    })
    expect(tabStops(api)).toEqual(['2024-01-31'])

    api.goToNextMonth()
    expect(tabStops(api)).toEqual(['2024-02-29'])

    // The focused date is remembered, not replaced by the fallback.
    api.goToPreviousMonth()
    expect(tabStops(api)).toEqual(['2024-01-31'])
  })

  it('ignores a focused date that is only adjacent-month padding', () => {
    // June 30 also renders in the July grid. Focusing it there would switch
    // the month back, so July needs a stop of its own.
    const api = useGhostCalendar({
      defaultValue: new CalendarDate(2024, 6, 30),
    })
    api.goToNextMonth()
    expect(api.gridDates.value.map(String)).toContain('2024-06-30')
    expect(tabStops(api)).toEqual(['2024-07-30'])

    // The same holds for a date the keys moved to before the month changed.
    api.goToPreviousMonth()
    api.focusNextDay()
    expect(tabStops(api)).toEqual(['2024-07-01'])
    api.goToPreviousMonth()
    expect(api.gridDates.value.map(String)).toContain('2024-07-01')
    expect(tabStops(api)).toEqual(['2024-06-01'])
  })

  it('uses the nearest in-bounds date, or none when the month has none', () => {
    const minValue = shallowRef(new CalendarDate(2024, 5, 10))
    const api = useGhostCalendar({
      defaultVisibleMonth: JUNE_2024,
      today: new CalendarDate(2024, 6, 25),
      minValue,
      maxValue: new CalendarDate(2024, 7, 20),
    })
    api.goToNextMonth()
    expect(tabStops(api)).toEqual(['2024-07-20'])
    api.goToNextMonth()
    expect(tabStops(api)).toEqual([])

    // A bound that moves past the focused date moves the stop too.
    api.goToPreviousMonth()
    api.goToPreviousMonth()
    minValue.value = new CalendarDate(2024, 6, 27)
    expect(tabStops(api)).toEqual(['2024-06-27'])
  })

  it('moves from the fallback date when keys follow a month change', () => {
    const api = useGhostCalendar({
      defaultValue: new CalendarDate(2024, 6, 15),
    })
    api.goToNextMonth()
    api.focusNextDay()
    expect(api.focusedDate.value.toString()).toBe('2024-07-16')
  })

  it('keeps an outside-month date focused when the parent refuses its month', () => {
    const api = useGhostCalendar({
      defaultValue: new CalendarDate(2024, 1, 31),
      visibleMonth: new CalendarDate(2024, 1, 1),
    })
    api.focusNextDay()
    expect(api.visibleMonth.value.month).toBe(1)
    expect(tabStops(api)).toEqual(['2024-02-01'])
  })
})

interface RangeValue {
  start: CalendarDate
  end: CalendarDate
}

function describeValue(value: GhostCalendarValue | null): string {
  if (value === null || value === undefined) {
    return 'empty'
  }
  if (isCalendarRangeValue(value)) {
    return `${value.start.toString()}..${value.end.toString()}`
  }
  return value.toString()
}

const JUNE_2024 = new CalendarDate(2024, 6, 1)

describe('useGhostCalendar select callback', () => {
  it('calls onSelect once per accepted activation, after the model proposal', () => {
    const log: string[] = []
    const api = useGhostCalendar({
      defaultVisibleMonth: JUNE_2024,
      onValueChange: (value) => log.push(`value:${describeValue(value)}`),
      onSelect: (date) => log.push(`select:${date.toString()}`),
    })

    api.selectDate(new CalendarDate(2024, 6, 3))
    api.selectDate(new CalendarDate(2024, 6, 9))

    expect(log).toEqual([
      'value:2024-06-03',
      'select:2024-06-03',
      'value:2024-06-09',
      'select:2024-06-09',
    ])
  })

  it('fires for repeated activation of the already selected single date', () => {
    const selected: string[] = []
    const day = new CalendarDate(2024, 6, 12)
    const api = useGhostCalendar({
      defaultValue: day,
      onSelect: (date) => selected.push(date.toString()),
    })

    api.selectDate(day)
    api.selectDate(new CalendarDate(2024, 6, 12))

    expect(selected).toEqual(['2024-06-12', '2024-06-12'])
    expect(describeValue(api.modelValue.value)).toBe('2024-06-12')
  })

  it('distinguishes a pending range start from a completed same-day range', () => {
    const log: string[] = []
    const api = useGhostCalendar({
      selectionMode: 'range',
      defaultVisibleMonth: JUNE_2024,
      onValueChange: (value) => log.push(`value:${describeValue(value)}`),
      onSelect: (date) => log.push(`select:${date.toString()}`),
    })

    const day = new CalendarDate(2024, 6, 14)
    api.selectDate(day)
    api.selectDate(day)

    // Both proposals have the same one-day shape; only the select count tells
    // the first activation apart from the second.
    expect(log).toEqual([
      'value:2024-06-14..2024-06-14',
      'select:2024-06-14',
      'value:2024-06-14..2024-06-14',
      'select:2024-06-14',
    ])
  })

  it('emits nothing for disabled, unavailable, or outside-month activations', () => {
    const onSelect = vi.fn()
    const onValueChange = vi.fn()
    const disabled = ref(false)
    const api = useGhostCalendar({
      defaultVisibleMonth: JUNE_2024,
      minValue: new CalendarDate(2024, 6, 5),
      maxValue: new CalendarDate(2024, 6, 25),
      // MaybeRefOrGetter: a bare function would be read as a getter.
      isDateDisabled: () => (date: CalendarDate) => date.day === 12,
      disabled,
      onSelect,
      onValueChange,
    })

    api.selectDate(new CalendarDate(2024, 6, 4))
    api.selectDate(new CalendarDate(2024, 6, 26))
    api.selectDate(new CalendarDate(2024, 6, 12))
    api.selectDate(new CalendarDate(2024, 7, 1))
    disabled.value = true
    api.selectDate(new CalendarDate(2024, 6, 15))

    expect(onSelect).not.toHaveBeenCalled()
    expect(onValueChange).not.toHaveBeenCalled()
    expect(api.modelValue.value).toBeUndefined()
  })

  it('keeps existing range transitions and proposals unchanged', () => {
    const proposals: string[] = []
    const api = useGhostCalendar({
      selectionMode: 'range',
      defaultVisibleMonth: JUNE_2024,
      onValueChange: (value) => proposals.push(describeValue(value)),
    })

    api.selectDate(new CalendarDate(2024, 6, 10))
    api.selectDate(new CalendarDate(2024, 6, 14))
    api.selectDate(new CalendarDate(2024, 6, 20))
    api.selectDate(new CalendarDate(2024, 6, 8))

    expect(proposals).toEqual([
      '2024-06-10..2024-06-10',
      '2024-06-10..2024-06-14',
      '2024-06-20..2024-06-20',
      '2024-06-08..2024-06-20',
    ])
  })
})

describe('useGhostCalendar controlled-empty modelValue', () => {
  it('treats null as controlled empty and ignores unapplied proposals', () => {
    const proposals: (GhostCalendarValue | null)[] = []
    const onSelect = vi.fn()
    const api = useGhostCalendar({
      modelValue: null,
      defaultValue: new CalendarDate(2024, 3, 9),
      defaultVisibleMonth: JUNE_2024,
      onValueChange: (value) => proposals.push(value),
      onSelect,
    })

    expect(api.modelValue.value).toBeUndefined()
    api.selectDate(new CalendarDate(2024, 6, 18))

    expect(proposals.map(describeValue)).toEqual(['2024-06-18'])
    expect(onSelect).toHaveBeenCalledOnce()
    expect(api.modelValue.value).toBeUndefined()
    expect(api.getCellState(new CalendarDate(2024, 6, 18))).toBe('none')
  })

  it('does not seed month or focus from defaultValue when controlled empty', () => {
    const api = useGhostCalendar({
      modelValue: null,
      defaultValue: new CalendarDate(2024, 3, 9),
      today: new CalendarDate(2024, 8, 20),
    })

    // Falls through to the deterministic January 2024 month and `today`
    // focus, exactly like an uncontrolled calendar without a default.
    expect(api.visibleMonth.value.toString()).toBe('2024-01-01')
    expect(api.focusedDate.value.toString()).toBe('2024-08-20')
  })

  it('keeps uncontrolled undefined seeding from defaultValue', () => {
    const api = useGhostCalendar({
      modelValue: undefined,
      defaultValue: new CalendarDate(2024, 3, 9),
      today: new CalendarDate(2024, 8, 20),
    })

    expect(describeValue(api.modelValue.value)).toBe('2024-03-09')
    expect(api.visibleMonth.value.toString()).toBe('2024-03-01')
  })

  it('clears a pending range back to empty when the parent sets null', () => {
    const model = shallowRef<RangeValue | null>(null)
    const proposals: string[] = []
    const api = useGhostCalendar({
      modelValue: model,
      selectionMode: 'range',
      defaultVisibleMonth: JUNE_2024,
      onValueChange: (value) => {
        proposals.push(describeValue(value))
        model.value =
          value && isCalendarRangeValue(value)
            ? {
                start: new CalendarDate(2024, 6, value.start.day),
                end: new CalendarDate(2024, 6, value.end.day),
              }
            : null
      },
    })

    api.selectDate(new CalendarDate(2024, 6, 10))
    expect(api.getCellState(new CalendarDate(2024, 6, 10))).toBe('selected')

    model.value = null
    expect(api.modelValue.value).toBeUndefined()
    expect(api.getCellState(new CalendarDate(2024, 6, 10))).toBe('none')

    // With the pending start cleared, the next activation starts a new range
    // instead of completing the discarded one.
    api.selectDate(new CalendarDate(2024, 6, 16))
    expect(proposals).toEqual([
      '2024-06-10..2024-06-10',
      '2024-06-16..2024-06-16',
    ])
  })

  it('does not propose a change when undefined is written over controlled null', () => {
    const onValueChange = vi.fn()
    const api = useGhostCalendar({ modelValue: null, onValueChange })

    api.modelValue.value = undefined

    expect(onValueChange).not.toHaveBeenCalled()
    expect(api.modelValue.value).toBeUndefined()
  })

  const clears = [
    ['null', null],
    ['undefined', undefined],
  ] as const
  const selections = [
    ['single', new CalendarDate(2024, 6, 4)],
    [
      'range',
      {
        start: new CalendarDate(2024, 6, 4),
        end: new CalendarDate(2024, 6, 8),
      },
    ],
  ] as const

  describe.each(selections)('clearing a %s selection', (mode, selected) => {
    it.each(clears)('reports null once for a %s write', (_name, empty) => {
      const onValueChange = vi.fn()
      const api = useGhostCalendar({
        selectionMode: mode,
        defaultValue: selected,
        onValueChange,
      })

      api.modelValue.value = empty

      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null)
      expect(api.modelValue.value).toBeUndefined()
      expect(api.getCellState(new CalendarDate(2024, 6, 4))).toBe('none')

      // Clearing what is already empty reports nothing, with either value.
      api.modelValue.value = null
      api.modelValue.value = undefined
      expect(onValueChange).toHaveBeenCalledOnce()
    })
  })

  it('reports nothing when a calendar that never had a date is cleared', () => {
    const onValueChange = vi.fn()
    const api = useGhostCalendar({ onValueChange })

    api.modelValue.value = null
    api.modelValue.value = undefined

    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('reports an empty list, not null, for several dates', () => {
    const onValueChange = vi.fn()
    const api = useGhostCalendar({
      selectionMode: 'multiple',
      defaultValue: [new CalendarDate(2024, 6, 4)],
      onValueChange,
    })

    api.selectDate(new CalendarDate(2024, 6, 4))

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith([])
  })
})

describe('useGhostCalendar cleared from code', () => {
  let warn: MockInstance<typeof console.warn>

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    warn.mockRestore()
  })

  /** An app that stores every report, as one with its own calendar does. */
  function mountApp(start: CalendarDate | null | undefined) {
    const stored = shallowRef<GhostCalendarValue | null>(start)
    let calendar: UseGhostCalendarReturn<'single'> | undefined
    const wrapper = mount(
      defineComponent({
        setup() {
          calendar = useGhostCalendar<'single'>({
            modelValue: stored,
            defaultValue: new CalendarDate(2024, 6, 4),
            onValueChange: (value) => {
              stored.value = value
            },
          })
          return () => null
        },
      }),
    )
    if (!calendar) throw new Error('Not mounted')
    return { stored, calendar, wrapper }
  }

  it.each([
    ['a date, cleared with null', new CalendarDate(2024, 6, 4), null],
    ['a date, cleared with undefined', new CalendarDate(2024, 6, 4), undefined],
    ['only a default, cleared with null', undefined, null],
    ['only a default, cleared with undefined', undefined, undefined],
  ])('stays controlled and empty: %s', async (_name, start, empty) => {
    const { stored, calendar, wrapper } = mountApp(start)

    calendar.modelValue.value = empty
    await nextTick()

    expect(stored.value).toBeNull()
    expect(calendar.modelValue.value).toBeUndefined()

    // Still the app's value: its next write shows, and so does the next pick.
    stored.value = new CalendarDate(2024, 6, 12)
    await nextTick()
    expect(describeValue(calendar.modelValue.value)).toBe('2024-06-12')
    calendar.selectDate(new CalendarDate(2024, 6, 18))
    await nextTick()
    expect(describeValue(stored.value)).toBe('2024-06-18')
    expect(warn).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  // A mode that is only known at runtime lets code write `null` for a list too.
  it.each([
    ['null', null],
    ['undefined', undefined],
  ])('clears several dates with %s as an empty list', async (_name, empty) => {
    const mode = shallowRef<GhostCalendarSelectionMode>('multiple')
    const stored = shallowRef<
      GhostCalendarValue | readonly DateValue[] | null
    >()
    const onValueChange = vi.fn((value: typeof stored.value) => {
      stored.value = value
    })
    let calendar: UseGhostCalendarReturn<GhostCalendarSelectionMode> | undefined
    const wrapper = mount(
      defineComponent({
        setup() {
          calendar = useGhostCalendar<GhostCalendarSelectionMode>({
            selectionMode: mode,
            modelValue: stored,
            defaultValue: [new CalendarDate(2024, 6, 4)],
            onValueChange,
          })
          return () => null
        },
      }),
    )
    if (!calendar) throw new Error('Not mounted')

    calendar.modelValue.value = empty
    await nextTick()
    calendar.modelValue.value = empty
    await nextTick()

    expect(onValueChange).toHaveBeenCalledExactlyOnceWith([])
    expect(calendar.modelValue.value).toEqual([])
    expect(warn).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})

describe('useGhostCalendar emitted dates', () => {
  it('emits both ends of a range without a time', () => {
    const start = new CalendarDateTime(2024, 6, 10, 9, 30)
    const supplied = { start, end: start }
    const onValueChange = vi.fn<(value: GhostCalendarValue | null) => void>()
    const api = useGhostCalendar({
      selectionMode: 'range',
      modelValue: supplied,
      onValueChange,
    })

    api.selectDate(new CalendarDate(2024, 6, 14))

    const value = onValueChange.mock.calls[0]?.[0]
    expect(value && isCalendarRangeValue(value)).toBe(true)
    if (value && isCalendarRangeValue(value)) {
      expect(value.start).toBeInstanceOf(CalendarDate)
      expect(value.end).toBeInstanceOf(CalendarDate)
      expect([value.start.toString(), value.end.toString()]).toEqual([
        '2024-06-10',
        '2024-06-14',
      ])
    }
    // The supplied value stays as it was.
    expect(supplied.start).toBe(start)
  })
})

describe('useGhostCalendar several dates', () => {
  const june = (day: number) => new CalendarDate(2024, 6, day)
  const keys = (dates: readonly { toString: () => string }[] | undefined) =>
    dates?.map((date) => date.toString())

  it('adds and removes dates in a new array, in date order', () => {
    const log: string[][] = []
    const api = useGhostCalendar({
      selectionMode: 'multiple',
      defaultVisibleMonth: JUNE_2024,
      onValueChange: (value) => log.push(keys(value) ?? []),
      onSelect: (date) => log.push([`select ${date.toString()}`]),
    })
    expect(api.modelValue.value).toEqual([])

    api.selectDate(june(20))
    api.selectDate(june(3))
    api.selectDate(june(20))
    api.selectDate(june(3))

    expect(log).toEqual([
      ['2024-06-20'],
      ['select 2024-06-20'],
      ['2024-06-03', '2024-06-20'],
      ['select 2024-06-03'],
      ['2024-06-03'],
      ['select 2024-06-20'],
      [],
      ['select 2024-06-03'],
    ])
  })

  it('leaves the supplied array alone and emits calendar dates once each', () => {
    const supplied = Object.freeze([
      june(20),
      new CalendarDateTime(2024, 6, 5, 9, 30),
      june(20),
    ])
    const onValueChange = vi.fn<(value: readonly CalendarDate[]) => void>()
    const api = useGhostCalendar({
      selectionMode: 'multiple',
      modelValue: supplied,
      onValueChange,
    })
    expect(api.getCellState(june(5))).toBe('selected')
    expect(api.getCellState(june(6))).toBe('none')

    api.selectDate(june(10))

    const value = onValueChange.mock.calls[0]?.[0]
    expect(keys(value)).toEqual(['2024-06-05', '2024-06-10', '2024-06-20'])
    expect(value?.every((date) => date instanceof CalendarDate)).toBe(true)
    expect(supplied).toHaveLength(3)
  })

  it('keeps a supplied unavailable date that cannot be toggled', () => {
    const onValueChange = vi.fn<(value: readonly CalendarDate[]) => void>()
    const api = useGhostCalendar({
      selectionMode: 'multiple',
      modelValue: [june(1), june(12)],
      minValue: june(5),
      isDateDisabled: () => (date: CalendarDate) => date.day === 12,
      onValueChange,
    })
    api.selectDate(june(1))
    api.selectDate(june(12))
    expect(onValueChange).not.toHaveBeenCalled()
    expect(api.getCellState(june(12))).toBe('selected')

    api.selectDate(june(14))
    expect(keys(onValueChange.mock.calls[0]?.[0])).toEqual([
      '2024-06-01',
      '2024-06-12',
      '2024-06-14',
    ])
  })

  it('reads a value of another shape as empty', () => {
    const range = { start: june(3), end: june(5) }
    for (const modelValue of [null, [], june(3), range]) {
      const api = useGhostCalendar({ selectionMode: 'multiple', modelValue })
      expect(api.modelValue.value).toEqual([])
      expect(api.getCellState(june(3))).toBe('none')
    }
    for (const selectionMode of ['single', 'range'] as const) {
      const api = useGhostCalendar({ selectionMode, modelValue: [june(3)] })
      expect(api.modelValue.value).toBeUndefined()
      expect(api.getCellState(june(3))).toBe('none')
    }
  })

  it('opens on the earliest date inside the bounds', () => {
    const open = (modelValue: CalendarDate[], maxValue?: CalendarDate) => {
      const api = useGhostCalendar({
        selectionMode: 'multiple',
        modelValue,
        minValue: june(10),
        maxValue,
        today: june(11),
      })
      return [
        api.visibleMonth.value.toString(),
        api.focusedDate.value.toString(),
      ]
    }
    const september = new CalendarDate(2024, 9, 4)
    const past = new CalendarDate(2024, 2, 1)
    expect(open([september, past, june(20)])).toEqual([
      '2024-06-01',
      '2024-06-20',
    ])
    expect(open([september, past])).toEqual(['2024-09-01', '2024-09-04'])
    // Without one, as for a calendar with nothing chosen.
    expect(open([past])).toEqual(open([]))
    expect(open([september], june(30))).toEqual(open([]))
  })
})
