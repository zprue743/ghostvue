import {
  CalendarDate,
  CalendarDateTime,
  parseDateTime,
  parseZonedDateTime,
  type Time,
} from '@internationalized/date'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, shallowReactive, type VNode } from 'vue'

import { waitForFormResetDeferral } from './form-reset'
import type {
  GhostDateTimePickerSlotProps,
  GhostDateTimePickerValue,
} from './ghost-date-time-picker'
import type { StandardSchemaV1 } from './ghost-form'
import GhostDatePickerContent from './GhostDatePickerContent.vue'
import GhostDatePickerInput from './GhostDatePickerInput.vue'
import GhostDatePickerTrigger from './GhostDatePickerTrigger.vue'
import GhostDateTimePicker from './GhostDateTimePicker.vue'
import GhostDateTimePickerOccurrence from './GhostDateTimePickerOccurrence.vue'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldError from './GhostFieldError.vue'
import GhostForm from './GhostForm.vue'
import GhostTimePickerContent from './GhostTimePickerContent.vue'
import GhostTimePickerInput from './GhostTimePickerInput.vue'
import GhostTimePickerTrigger from './GhostTimePickerTrigger.vue'

const CHICAGO = 'America/Chicago'
const FALL = '2027-11-07'
const SPRING = '2027-03-14'
const FIRST = '2027-11-07T01:30:00-05:00[America/Chicago]'
const SECOND = '2027-11-07T01:30:00-06:00[America/Chicago]'
const MORNING = '2027-06-08T09:00:00-05:00[America/Chicago]'

const mounted: VueWrapper[] = []
afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function render(root: () => VNode) {
  const wrapper = mount(root, { attachTo: document.body })
  mounted.push(wrapper)
  return wrapper
}

const ALL_PARTS = () => [
  h(GhostDatePickerInput, { 'aria-label': 'Date' }),
  h(GhostDatePickerTrigger),
  h(GhostDatePickerContent),
  h(GhostTimePickerInput, { 'aria-label': 'Time' }),
  h(GhostTimePickerTrigger),
  h(GhostTimePickerContent),
  h(GhostDateTimePickerOccurrence),
]

function mountPicker(
  props: Record<string, unknown> = {},
  parts: (slot: GhostDateTimePickerSlotProps) => unknown = ALL_PARTS,
) {
  const onUpdate = vi.fn<(value: GhostDateTimePickerValue) => void>()
  let slot: GhostDateTimePickerSlotProps | undefined
  const state = shallowReactive({ props })
  render(() =>
    h('div', [
      h('form', [
        h(
          GhostDateTimePicker as never,
          { name: 'starts', 'onUpdate:modelValue': onUpdate, ...state.props },
          (slotProps: GhostDateTimePickerSlotProps) => {
            slot = slotProps
            return parts(slotProps)
          },
        ),
      ]),
      h('button', { id: 'outside' }, 'Outside'),
    ]),
  )
  const form = document.querySelector('form')
  const currentSlot = () => {
    if (!slot) throw new Error('The picker did not render')
    return slot
  }
  if (!form) throw new Error('The form did not render')
  return {
    onUpdate,
    form,
    slot: currentSlot,
    codes: () =>
      currentSlot().errors.map(({ code, part }) => `${part}:${code}`),
    emitted: () => onUpdate.mock.calls.map(([value]) => String(value)),
    entries: () => [...new FormData(form).entries()],
    setProps: (next: Record<string, unknown>) => {
      state.props = { ...state.props, ...next }
      return nextTick()
    },
  }
}

function query(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`Nothing matches ${selector}`)
  return element
}
const dateInput = () => query('.ghost-date-picker-input') as HTMLInputElement
const timeInput = () => query('.ghost-time-picker-input') as HTMLInputElement
const occurrence = () =>
  document.querySelector<HTMLElement>('.ghost-date-time-picker-occurrence')
const radio = (which: 'first' | 'second') =>
  query(`input[type="radio"][value="${which}"]`) as HTMLInputElement
const announcement = () => query('[data-part="announcement"]').textContent

async function type(input: HTMLInputElement, text: string) {
  input.focus()
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}

async function enter(date: string, time: string) {
  await type(dateInput(), date)
  await type(timeInput(), time)
}

async function leave() {
  query('#outside').focus()
  await nextTick()
}

async function press(input: HTMLInputElement, key: string) {
  input.focus()
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
  })
  input.dispatchEvent(event)
  await flushPromises()
  return event.defaultPrevented
}

async function choose(which: 'first' | 'second') {
  radio(which).click()
  await nextTick()
}

describe('GhostDateTimePicker commits', () => {
  it('gives one local value for one complete edit', async () => {
    const { emitted, entries } = mountPicker()
    await type(dateInput(), '2027-03-01')
    timeInput().focus()
    await nextTick()
    expect(emitted()).toEqual([])
    await type(timeInput(), '9:05 am')
    expect(emitted()).toEqual([])
    await leave()
    expect(emitted()).toEqual(['2027-03-01T09:05:00'])
    expect(entries()).toEqual([['starts', '2027-03-01T09:05']])
  })

  it('commits on Enter, and lets the next Enter submit', async () => {
    const { emitted } = mountPicker({ timeZone: CHICAGO })
    await enter('2027-06-08', '9 am')
    expect(await press(timeInput(), 'Enter')).toBe(true)
    expect(emitted()).toEqual([MORNING])
    expect(await press(timeInput(), 'Enter')).toBe(false)
    expect(await press(dateInput(), 'Enter')).toBe(false)
    expect(emitted()).toHaveLength(1)
  })

  it('reports a missing half on Enter, not between the halves', async () => {
    const { codes, emitted, slot } = mountPicker()
    await type(dateInput(), '2027-03-01')
    timeInput().focus()
    await nextTick()
    expect(codes()).toEqual([])
    expect(await press(dateInput(), 'Enter')).toBe(true)
    expect(codes()).toEqual(['time:incomplete'])
    expect(slot().errors[0]?.message).toBe('Enter a time.')
    await type(timeInput(), '9:00 AM')
    expect(codes()).toEqual([])
    await leave()
    expect(emitted()).toEqual(['2027-03-01T09:00:00'])
  })

  it('reports a missing date when focus leaves', async () => {
    const { codes, emitted } = mountPicker()
    await type(timeInput(), '9:00 AM')
    await leave()
    expect(codes()).toEqual(['date:incomplete'])
    expect(emitted()).toEqual([])
  })

  it('empties only when both halves are cleared', async () => {
    const { emitted, codes, entries } = mountPicker({
      defaultValue: parseDateTime('2027-03-01T09:00'),
    })
    await type(timeInput(), '')
    await leave()
    expect(codes()).toEqual(['time:incomplete'])
    expect(entries()).toEqual([['starts', '2027-03-01T09:00']])
    await type(dateInput(), '')
    await leave()
    expect(emitted()).toEqual(['null'])
    expect(codes()).toEqual([])
  })

  it('restores only the half where Escape was pressed', async () => {
    const { emitted } = mountPicker({
      defaultValue: parseDateTime('2027-03-01T09:00'),
    })
    await enter('2027-03-02', '10:00 AM')
    expect(await press(dateInput(), 'Escape')).toBe(true)
    expect(dateInput().value).toBe('2027-03-01')
    expect(await press(dateInput(), 'Escape')).toBe(false)
    await leave()
    expect(emitted()).toEqual(['2027-03-01T10:00:00'])
  })

  it('keeps seconds and the zone of an untouched value', async () => {
    const { emitted, entries } = mountPicker({
      timeZone: CHICAGO,
      defaultValue: parseZonedDateTime('2027-06-08T23:00:07+09:00[Asia/Tokyo]'),
    })
    expect([dateInput().value, timeInput().value]).toEqual([
      '2027-06-08',
      '9:00 AM',
    ])
    await enter('2027-06-08', '9:00 AM')
    await leave()
    expect(emitted()).toEqual([])
    expect(entries()).toEqual([
      ['starts', '2027-06-08T23:00:07+09:00[Asia/Tokyo]'],
    ])
    await type(timeInput(), '9:01 AM')
    await leave()
    expect(emitted()).toEqual(['2027-06-08T09:01:00-05:00[America/Chicago]'])
  })

  it('stays with the value of a parent that ignores the update', async () => {
    const { emitted } = mountPicker({ modelValue: null })
    await enter('2027-03-01', '9:00 AM')
    await leave()
    expect(emitted()).toHaveLength(1)
    expect([dateInput().value, timeInput().value]).toEqual(['', ''])
  })
})

describe('GhostDateTimePicker clock changes', () => {
  it('asks for one of two occurrences while typing', async () => {
    const { emitted, codes, entries, form } = mountPicker({ timeZone: CHICAGO })
    await enter(FALL, '1:30')
    expect(occurrence()).toBeNull()
    await type(timeInput(), '1:30 AM')
    expect(occurrence()?.querySelector('legend')?.textContent.trim()).toBe(
      'Which 1:30 AM?',
    )
    expect(occurrence()?.textContent).toContain('First 1:30 AM (UTC-5)')
    expect(occurrence()?.textContent).toContain('Second 1:30 AM (UTC-6)')
    expect(radio('first').checked || radio('second').checked).toBe(false)

    await leave()
    expect(codes()).toEqual(['time:occurrence'])
    expect(emitted()).toEqual([])
    expect(occurrence()?.getAttribute('aria-invalid')).toBe('true')
    const description = occurrence()?.getAttribute('aria-describedby') ?? ''
    expect(document.getElementById(description)?.textContent).toBe(
      'Choose which 1:30 AM.',
    )

    await choose('second')
    expect(codes()).toEqual([])
    await choose('first')
    expect(emitted()).toEqual([SECOND, FIRST])
    expect(entries()).toEqual([['starts', FIRST]])
    expect(radio('first').form).toBeNull()
    expect(form.checkValidity()).toBe(true)
  })

  it('has the occurrence of a loaded value chosen, and keeps it', async () => {
    const { emitted, entries } = mountPicker({
      timeZone: CHICAGO,
      defaultValue: parseZonedDateTime(SECOND),
    })
    expect(radio('second').checked).toBe(true)
    await enter(FALL, '1:30 AM')
    await leave()
    expect(emitted()).toEqual([])
    expect(entries()).toEqual([['starts', SECOND]])
    await type(timeInput(), '1:45 AM')
    expect(radio('second').checked).toBe(false)
  })

  it('hands focus to the time input when the choice goes away', async () => {
    const { setProps } = mountPicker({
      timeZone: CHICAGO,
      modelValue: parseZonedDateTime(SECOND),
    })
    await nextTick()
    radio('second').focus()
    await setProps({ modelValue: parseZonedDateTime(MORNING) })
    expect(occurrence()).toBeNull()
    expect(document.activeElement).toBe(timeInput())
  })

  it.each([
    [
      CHICAGO,
      SPRING,
      '2:30 AM',
      '2:30 AM does not occur on Sunday, March 14 in Central Time. Clocks go forward from 2:00 AM to 3:00 AM. Choose a time before 2:00 AM or from 3:00 AM.',
    ],
    [
      'Australia/Lord_Howe',
      '2027-10-03',
      '2:15 AM',
      '2:15 AM does not occur on Sunday, October 3 in Lord Howe Time. Clocks go forward from 2:00 AM to 2:30 AM. Choose a time before 2:00 AM or from 2:30 AM.',
    ],
    [
      'America/Santiago',
      '2027-09-05',
      '12:30 AM',
      '12:30 AM does not occur on Sunday, September 5 in Chile Time. Clocks go forward from 12:00 AM to 1:00 AM. Choose a time before 12:00 AM or from 1:00 AM.',
    ],
  ])('never shifts a skipped time in %s', async (zone, date, time, message) => {
    const { emitted, slot, form } = mountPicker({ timeZone: zone })
    await enter(date, time)
    expect(slot().errors).toEqual([])
    expect(form.checkValidity()).toBe(false)
    await leave()
    expect(slot().errors).toEqual([
      { code: 'skipped-time', part: 'time', message },
    ])
    expect(emitted()).toEqual([])
    expect(timeInput().value).toBe(time)
  })

  it('accepts every time without a zone', async () => {
    const { emitted } = mountPicker()
    await enter(SPRING, '2:30 AM')
    await leave()
    await enter(FALL, '1:30 AM')
    expect(occurrence()).toBeNull()
    await leave()
    expect(emitted()).toEqual(['2027-03-14T02:30:00', '2027-11-07T01:30:00'])
  })

  it('disables a date that the zone skipped', async () => {
    const { codes } = mountPicker({ timeZone: 'Pacific/Apia' })
    await enter('2011-12-30', '9:00 AM')
    await leave()
    expect(codes()).toEqual(['date:unavailable'])
  })

  it('keeps the instant and a draft when the zone changes', async () => {
    const { emitted, setProps } = mountPicker({
      timeZone: CHICAGO,
      defaultValue: parseZonedDateTime(MORNING),
    })
    await setProps({ timeZone: 'Asia/Tokyo' })
    expect([dateInput().value, timeInput().value]).toEqual([
      '2027-06-08',
      '11:00 PM',
    ])
    await type(timeInput(), '11:30 P')
    await setProps({ timeZone: 'Europe/Berlin' })
    expect([dateInput().value, timeInput().value]).toEqual([
      '2027-06-08',
      '11:30 P',
    ])
    expect(emitted()).toEqual([])
  })

  it('warns when nothing asks for the occurrence', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountPicker({ timeZone: CHICAGO }, () => ALL_PARTS().slice(0, -1))
    await enter(FALL, '1:30 AM')
    expect(warn.mock.calls.flat().join(' ')).toContain('GHOST176')
  })

  it('gives another control what it needs', async () => {
    const { slot, emitted } = mountPicker({ timeZone: CHICAGO })
    await enter(FALL, '1:30 AM')
    expect(slot().occurrences.map(String)).toEqual([FIRST, SECOND])
    const [, second] = slot().occurrences
    if (second) slot().chooseOccurrence(second)
    expect(emitted()).toEqual([SECOND])
  })
})

describe('GhostDateTimePicker announcement', () => {
  it('asks once typing pauses, and is silent when an error says it', async () => {
    vi.useFakeTimers()
    mountPicker({ timeZone: CHICAGO })
    await enter(FALL, '1:30 AM')
    expect(announcement()).toBe('')
    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(announcement()).toBe('Which 1:30 AM?')
    query('#outside').focus()
    await nextTick()
    expect(announcement()).toBe('')
  })

  it('leaves the question to the legend when focus is in the choice', async () => {
    vi.useFakeTimers()
    mountPicker({ timeZone: CHICAGO })
    await enter(FALL, '1:30 AM')
    radio('first').focus()
    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(announcement()).toBe('')
  })
})

describe('GhostDateTimePicker bounds', () => {
  const bounds = {
    minValue: parseDateTime('2027-03-01T09:00'),
    maxValue: parseDateTime('2027-03-03T17:00'),
  }

  it.each([
    ['2027-02-28', '10:00 AM', 'date', 'from 2027-03-01 to 2027-03-03'],
    ['2027-03-01', '8:59 AM', 'time', 'no earlier than 9:00 AM'],
    ['2027-03-03', '5:01 PM', 'time', 'no later than 5:00 PM'],
  ])('rejects %s %s on the %s', async (date, time, part, text) => {
    const { slot, emitted } = mountPicker(bounds)
    await enter(date, time)
    await leave()
    expect(slot().errors).toHaveLength(1)
    expect(slot().errors[0]).toMatchObject({ code: 'out-of-range', part })
    expect(slot().errors[0]?.message).toContain(text)
    expect(emitted()).toEqual([])
  })

  it('compares zoned bounds as instants', async () => {
    const { emitted } = mountPicker({
      timeZone: CHICAGO,
      minValue: parseZonedDateTime(SECOND),
    })
    await enter(FALL, '1:30 AM')
    // Only the second one is allowed, so there is nothing to ask.
    expect(occurrence()).toBeNull()
    await leave()
    expect(emitted()).toEqual([SECOND])
  })

  it('disables times of the chosen date in the list', async () => {
    const isTimeDisabled = vi.fn(
      (time: Time, date: CalendarDate) => date.day === 14 && time.hour === 4,
    )
    const { slot } = mountPicker({
      timeZone: CHICAGO,
      listStep: 60,
      isTimeDisabled,
      minValue: parseZonedDateTime(
        '2027-03-14T01:00:00-06:00[America/Chicago]',
      ),
    })
    const disabled = () =>
      [
        ...document.querySelectorAll('[role="option"][aria-disabled="true"]'),
      ].map((option) => option.textContent)
    slot().openList()
    await flushPromises()
    expect(disabled()).toEqual([])
    expect(isTimeDisabled).not.toHaveBeenCalled()
    await type(dateInput(), SPRING)
    timeInput().focus()
    await nextTick()
    slot().openList()
    await flushPromises()
    expect(disabled()).toEqual(['12:00 AM', '2:00 AM', '4:00 AM'])
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(24)
  })

  it.each([
    [{ timeZone: 'Nowhere/City' }, 'Nowhere/City'],
    [{ modelValue: parseZonedDateTime(MORNING) }, 'CalendarDateTime'],
    [
      { timeZone: CHICAGO, minValue: parseDateTime('2027-03-01T09:00') },
      'minValue',
    ],
    [
      { minValue: bounds.maxValue, maxValue: bounds.minValue },
      'minValue is after maxValue',
    ],
  ])('commits nothing when misconfigured: %o', async (props, problem) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { codes, emitted, slot, form } = mountPicker(props)
    expect(codes()).toEqual(['both:configuration'])
    expect(warn.mock.calls.flat().join(' ')).toContain(problem)
    await enter('2027-03-02', '9:00 AM')
    await leave()
    expect(emitted()).toEqual([])
    slot().openCalendar()
    slot().openList()
    await flushPromises()
    expect(document.querySelector('[role="listbox"]')).toBeNull()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(form.checkValidity()).toBe(false)
  })

  it('reports a kind that changes after setup', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { codes, setProps } = mountPicker()
    await setProps({ timeZone: CHICAGO })
    expect(codes()).toEqual(['both:configuration'])
    expect(warn.mock.calls.flat().join(' ')).toContain('Remount')
  })
})

describe('GhostDateTimePicker picking', () => {
  it('commits when the second half is picked', async () => {
    const { emitted, slot } = mountPicker({
      today: new CalendarDate(2027, 3, 1),
    })
    slot().openCalendar()
    await flushPromises()
    query('button[aria-label*="March 2, 2027"]').click()
    await flushPromises()
    expect(dateInput().value).toBe('2027-03-02')
    expect(emitted()).toEqual([])
    timeInput().focus()
    slot().openList()
    await flushPromises()
    const nine = [
      ...document.querySelectorAll<HTMLElement>('[role="option"]'),
    ].find((option) => option.textContent === '9:00 AM')
    nine?.click()
    await flushPromises()
    expect(emitted()).toEqual(['2027-03-02T09:00:00'])
  })
})

describe('GhostDateTimePicker in forms', () => {
  it('returns to the initial value on reset', async () => {
    const { form, entries } = mountPicker({
      defaultValue: parseDateTime('2027-03-01T09:00'),
    })
    await enter('2027-03-02', '10:00 AM')
    await leave()
    await type(timeInput(), 'x')
    form.reset()
    await waitForFormResetDeferral()
    await nextTick()
    expect([dateInput().value, timeInput().value]).toEqual([
      '2027-03-01',
      '9:00 AM',
    ])
    expect(entries()).toEqual([['starts', '2027-03-01T09:00']])
  })

  it('submits seconds only when the value has them, nothing while disabled', async () => {
    const { entries, setProps } = mountPicker({
      modelValue: new CalendarDateTime(2027, 3, 1, 9, 5, 7),
    })
    expect(entries()).toEqual([['starts', '2027-03-01T09:05:07']])
    await setProps({ disabled: true })
    expect(entries()).toEqual([])
    expect([dateInput().disabled, timeInput().disabled]).toEqual([true, true])
  })

  it('routes errors to the date and time fields and blocks the form', async () => {
    const onSubmit = vi.fn()
    const schema: StandardSchemaV1<{ starts: unknown }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: (value) => ({ value: value as { starts: unknown } }),
      },
    }
    const field = (name: string, part: () => VNode) =>
      h(GhostField, { name }, () => [
        h(GhostFieldControl, null, {
          default: (props: Record<string, unknown>) => {
            const input = part()
            return h(input.type as never, props)
          },
        }),
        h(GhostFieldError, { 'data-test': name }),
      ])
    render(() =>
      h(
        GhostForm as never,
        {
          schema,
          initialValues: { starts: parseDateTime('2027-03-01T09:00') },
          onSubmit,
        },
        () => [
          h(
            GhostDateTimePicker as never,
            { defaultValue: parseDateTime('2027-03-01T09:00') },
            () => [
              field('starts', () => h(GhostDatePickerInput)),
              field('startsTime', () => h(GhostTimePickerInput)),
            ],
          ),
          h('button', { id: 'outside', type: 'submit' }, 'Save'),
        ],
      ),
    )
    const shown = (name: string) =>
      query(`[data-test="${name}"]`).textContent.trim()
    await type(timeInput(), 'noon')
    query('#outside').focus()
    query('#outside').click()
    await flushPromises()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(shown('starts')).toBe('')
    expect(shown('startsTime')).toBe('Enter a time like 2:30 PM.')
    await type(timeInput(), '10:00 AM')
    query('#outside').focus()
    query('#outside').click()
    await flushPromises()
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('shows a required value on the date', async () => {
    const { form, codes } = mountPicker({ required: true })
    expect(form.checkValidity()).toBe(false)
    await nextTick()
    expect(codes()).toEqual(['both:required'])
    expect(dateInput().getAttribute('aria-invalid')).toBe('true')
    expect(timeInput().getAttribute('aria-invalid')).toBeNull()
    const ids = dateInput().getAttribute('aria-describedby')?.split(' ') ?? []
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual([
      'YYYY-MM-DD',
      'Enter a date and time.',
    ])
  })

  it('asks to confirm on a submit that no commit came before', async () => {
    const { form, codes, emitted } = mountPicker({
      defaultValue: parseDateTime('2027-03-01T09:00'),
    })
    await enter('2027-03-02', '10:00 AM')
    expect(form.checkValidity()).toBe(false)
    await nextTick()
    expect(codes()).toEqual(['date:uncommitted', 'time:uncommitted'])
    expect(emitted()).toEqual([])
  })
})
