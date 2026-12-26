import { CalendarDate, Time } from '@internationalized/date'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, reactive, type EffectScope } from 'vue'

import type {
  GhostTimePickerMessages,
  GhostTimePickerValue,
} from './ghost-time-picker'
import { toMinutes } from './time-picker-value'
import { useGhostTimePicker } from './use-ghost-time-picker'

interface Props {
  modelValue?: GhostTimePickerValue
  defaultValue?: GhostTimePickerValue
  open?: boolean
  minValue?: Time
  maxValue?: Time
  step?: number
  listStep?: number
  isTimeDisabled?: (time: Time) => boolean
  locale?: string
  hourCycle?: 'h12' | 'h23'
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  invalid?: boolean
  messages?: Partial<GhostTimePickerMessages>
}

const scopes: EffectScope[] = []
afterEach(() => {
  for (const scope of scopes.splice(0)) scope.stop()
  vi.restoreAllMocks()
})

function createPicker(initial: Props = {}) {
  // `Time` has private fields, which a deep proxy would break.
  const props = reactive({ current: Object.freeze({ ...initial }) }) as {
    current: Props
  }
  const onValueChange = vi.fn<(value: GhostTimePickerValue) => void>()
  const onOpenChange = vi.fn<(open: boolean) => void>()
  const scope = effectScope()
  scopes.push(scope)
  const picker = scope.run(() =>
    useGhostTimePicker({
      modelValue: () => props.current.modelValue,
      defaultValue: () => props.current.defaultValue,
      open: () => props.current.open,
      minValue: () => props.current.minValue,
      maxValue: () => props.current.maxValue,
      step: () => props.current.step,
      listStep: () => props.current.listStep,
      isTimeDisabled: () => props.current.isTimeDisabled,
      locale: () => props.current.locale,
      hourCycle: () => props.current.hourCycle,
      disabled: () => props.current.disabled,
      readonly: () => props.current.readonly,
      required: () => props.current.required,
      invalid: () => props.current.invalid,
      messages: () => props.current.messages,
      onValueChange,
      onOpenChange,
    }),
  )
  if (!picker) throw new Error('The scope did not run')
  return {
    picker,
    onValueChange,
    onOpenChange,
    setProps: (next: Props) => {
      props.current = Object.freeze({ ...props.current, ...next })
    },
    /** Types and commits; returns the value, or the code of the error. */
    enter: (text: string) => {
      picker.setDraft(text)
      return picker.commitText()
        ? (picker.value.value?.toString() ?? null)
        : picker.errors.value[0]?.code
    },
    codes: () => picker.errors.value.map((error) => error.code),
    texts: () => picker.options.value.map((option) => option.text),
  }
}

const at = (hour: number, minute = 0) => new Time(hour, minute)
const isAt = (time: Time, other: Time) => time.compare(other) === 0

describe('committing text', () => {
  it('keeps invalid text and the value, and never clamps or rounds', () => {
    const { picker, enter, onValueChange } = createPicker({
      defaultValue: at(10),
      minValue: at(8),
      maxValue: at(18),
      step: 15,
      isTimeDisabled: (time) => isAt(time, at(14)),
    })

    expect(enter('soon')).toBe('parse')
    expect(enter('7 AM')).toBe('out-of-range')
    expect(enter('9:07 AM')).toBe('step')
    expect(enter('2 PM')).toBe('unavailable')
    expect(picker.text.value).toBe('2 PM')
    expect(picker.value.value?.toString()).toBe('10:00:00')
    expect(onValueChange).not.toHaveBeenCalled()

    expect(enter('9:15 AM')).toBe('09:15:00')
    expect(picker.text.value).toBe('9:15 AM')
    expect(onValueChange).toHaveBeenCalledOnce()
  })

  it.each([
    // Either half is possible.
    [{}, '2:30', 'day-period'],
    // Booked and off-step times never choose the other half.
    [
      { isTimeDisabled: (time: Time) => isAt(time, at(14, 30)) },
      '2:30',
      'day-period',
    ],
    [{ minValue: at(1), step: 700 }, '1', 'day-period'],
    [{ step: 15 }, '2:31', 'step'],
    // AM or PM would not help.
    [{ minValue: at(9), maxValue: at(18) }, '8', 'out-of-range'],
    // Only one half is in range.
    [{ minValue: at(9), maxValue: at(18) }, '2:30', '14:30:00'],
    [{ minValue: at(9), maxValue: at(18) }, '9', '09:00:00'],
    [
      {
        minValue: at(9),
        maxValue: at(18),
        isTimeDisabled: (time: Time) => isAt(time, at(14, 30)),
      },
      '2:30',
      'unavailable',
    ],
    // Written as 24-hour time.
    [{}, '14:30', '14:30:00'],
    [{}, '0:30', '00:30:00'],
    [{ hourCycle: 'h23' as const }, '2:30', '02:30:00'],
  ])('with %o reads %j as %s', (props, text, expected) => {
    expect(createPicker(props).enter(text)).toBe(expected)
  })

  it('accepts both sides of midnight and nothing between', () => {
    const { enter } = createPicker({
      minValue: at(22),
      maxValue: at(6),
      step: 30,
      hourCycle: 'h23',
    })
    expect(enter('22:00')).toBe('22:00:00')
    expect(enter('1:30')).toBe('01:30:00')
    expect(enter('6')).toBe('06:00:00')
    expect(enter('1:45')).toBe('step')
    expect(enter('6:01')).toBe('out-of-range')
    expect(enter('12')).toBe('out-of-range')
  })

  it('counts steps from the earliest time', () => {
    const { enter } = createPicker({ minValue: at(8, 10), step: 20 })
    expect(enter('8:30 am')).toBe('08:30:00')
    expect(enter('8:40 am')).toBe('step')
  })

  it('keeps seconds until a different time is committed', () => {
    const { picker, enter, onValueChange } = createPicker({
      defaultValue: new Time(9, 30, 15),
    })
    expect(picker.text.value).toBe('9:30 AM')
    expect(enter('930a')).toBe('09:30:15')
    expect(onValueChange).not.toHaveBeenCalled()
    expect(enter('9:31 AM')).toBe('09:31:00')
  })

  it('commits null for empty text', () => {
    const { picker, enter } = createPicker({
      defaultValue: at(9),
      required: true,
    })
    expect(enter('  ')).toBeNull()
    expect(picker.errors.value).toEqual([])
    picker.markValidationAttempted()
    expect(picker.errors.value).toEqual([
      { code: 'required', message: 'Enter a time.' },
    ])
  })
})

describe('messages', () => {
  it('names what to do, in the locale', () => {
    const { picker, enter, setProps } = createPicker({
      minValue: at(8),
      maxValue: at(18),
      step: 15,
      required: true,
      invalid: true,
    })
    const messageOf = (text: string) => {
      enter(text)
      return picker.errors.value[0]?.message
    }
    expect(messageOf('soon')).toBe('Enter a time like 2:30 PM.')
    expect(messageOf('7 am')).toBe('Choose a time from 8:00 AM to 6:00 PM.')
    expect(messageOf('9:07 am')).toBe(
      'Choose a time in steps of 15 minutes, like 9:15 AM.',
    )
    expect(picker.errors.value.at(-1)?.message).toBe('Check this time.')

    // A rejected text is read again when a rule changes.
    setProps({ step: 1, maxValue: at(9) })
    expect(picker.errors.value.map((error) => error.code)).toEqual([
      'out-of-range',
      'external-invalid',
    ])
    setProps({ maxValue: at(18), invalid: false })
    expect(picker.errors.value).toEqual([])
    expect(picker.validityMessage.value).toBe('Confirm this time.')
  })

  it('describes one missing bound', () => {
    const min = createPicker({ minValue: at(8), hourCycle: 'h23' })
    min.enter('7')
    expect(min.picker.errors.value[0]?.message).toBe(
      'Choose a time no earlier than 08:00.',
    )
    const max = createPicker({ maxValue: at(8), hourCycle: 'h23' })
    max.enter('9')
    expect(max.picker.errors.value[0]?.message).toBe(
      'Choose a time no later than 08:00.',
    )
  })

  it('takes overrides one by one', () => {
    const { picker, enter } = createPicker({
      messages: { dayPeriod: 'Morning or afternoon?' },
    })
    enter('2')
    expect(picker.errors.value[0]?.message).toBe('Morning or afternoon?')
    enter('x')
    expect(picker.errors.value[0]?.message).toBe('Enter a time like 2:30 PM.')
  })
})

describe('supplied values', () => {
  it('shows and marks a value outside the rules without changing it', () => {
    const { picker, codes, onValueChange, setProps } = createPicker({
      modelValue: at(7),
      minValue: at(8),
    })
    expect(picker.text.value).toBe('7:00 AM')
    expect(codes()).toEqual(['out-of-range'])
    setProps({ modelValue: at(8, 1), step: 5 })
    expect(codes()).toEqual(['step'])
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('replaces the draft when the app changes the value', async () => {
    const { picker, enter, setProps } = createPicker({ modelValue: at(7) })
    enter('x')
    setProps({ modelValue: at(8) })
    await nextTick()
    expect(picker.text.value).toBe('8:00 AM')
    expect(picker.errors.value).toEqual([])
  })

  it('keeps showing the value of a parent that ignores the update', () => {
    const { picker, enter, onValueChange } = createPicker({ modelValue: at(7) })
    enter('8 AM')
    expect(onValueChange).toHaveBeenCalledOnce()
    expect(picker.text.value).toBe('7:00 AM')
  })

  it.each([
    ['step is 0', { step: 0 }],
    ['step is 1.5', { step: 1.5 }],
    ['step is 721', { step: 721 }],
    ['minValue is not a Time', { minValue: '08:00' as unknown as Time }],
    ['maxValue is not a Time', { maxValue: new Date() as unknown as Time }],
    [
      'the value is not a Time',
      { defaultValue: new CalendarDate(2026, 1, 1) as unknown as Time },
    ],
  ])('reports a configuration error when %s', (problem, props) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { picker, enter, codes } = createPicker(props)
    expect(warn.mock.calls.join()).toContain('GHOST175')
    expect(warn.mock.calls.join()).toContain(problem)
    expect(codes()).toEqual(['configuration'])
    picker.openList()
    expect(picker.isOpen.value).toBe(false)
    expect(enter('9 AM')).toBe('configuration')
  })
})

describe('list', () => {
  it.each([
    [{}, 48, '12:00 AM', '11:30 PM'],
    [{ minValue: at(8), maxValue: at(18) }, 21, '8:00 AM', '6:00 PM'],
    [{ minValue: at(8, 10), maxValue: at(9) }, 2, '8:10 AM', '8:40 AM'],
    [{ maxValue: at(1, 15) }, 3, '12:00 AM', '1:00 AM'],
    [{ minValue: at(22), maxValue: at(6) }, 17, '10:00 PM', '6:00 AM'],
    // Rounded up to a multiple of the step, and at least five minutes.
    [{ step: 20 }, 36, '12:00 AM', '11:20 PM'],
    [{ step: 1, listStep: 1 }, 288, '12:00 AM', '11:55 PM'],
    [{ step: 720 }, 2, '12:00 AM', '12:00 PM'],
  ])('with %o has %i times from %s to %s', (props, count, first, last) => {
    const { picker, texts } = createPicker(props)
    expect(texts()).toEqual([])
    picker.openList()
    expect(texts()).toHaveLength(count)
    expect(texts()[0]).toBe(first)
    expect(texts().at(-1)).toBe(last)
  })

  it('highlights only an enabled time that the text names', () => {
    const { picker } = createPicker({
      minValue: at(9),
      maxValue: at(18),
      isTimeDisabled: (time) => isAt(time, at(10)),
    })
    const highlighted = () => picker.highlightedOption.value?.text
    picker.openList()
    expect(highlighted()).toBeUndefined()
    picker.setDraft('9')
    expect(highlighted()).toBe('9:00 AM')
    picker.setDraft('9:07')
    expect(highlighted()).toBeUndefined()
    expect(picker.nearestOption.value?.text).toBe('9:00 AM')
    picker.setDraft('10')
    expect(highlighted()).toBeUndefined()
  })

  it('moves over enabled times from the text and stops at the ends', () => {
    const { picker } = createPicker({
      minValue: at(9),
      maxValue: at(11),
      isTimeDisabled: (time) => isAt(time, at(10)),
    })
    const move = (direction: 1 | -1) => {
      picker.moveHighlight(direction)
      return picker.highlightedOption.value?.text
    }
    picker.openList()
    expect(move(1)).toBe('9:00 AM')
    expect(move(-1)).toBe('9:00 AM')
    expect(move(1)).toBe('9:30 AM')
    expect(move(1)).toBe('10:30 AM')
    picker.setDraft('10:40')
    expect(move(1)).toBe('11:00 AM')
    expect(move(1)).toBe('11:00 AM')
    picker.setDraft('10:40')
    expect(move(-1)).toBe('10:30 AM')
    // An empty field starts at the end that the key comes from.
    picker.setDraft('')
    expect(move(-1)).toBe('11:00 AM')
  })

  it('commits an enabled option and closes', () => {
    const { picker, onOpenChange } = createPicker({
      isTimeDisabled: (time) => time.hour === 0,
    })
    picker.openList()
    const [disabled] = picker.options.value
    const enabled = picker.options.value[2]
    if (!disabled || !enabled) throw new Error('The list is empty')
    picker.selectOption(disabled)
    expect(picker.value.value).toBeNull()
    picker.selectOption(enabled)
    expect(picker.value.value && toMinutes(picker.value.value)).toBe(60)
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
  })

  it.each(['disabled', 'readonly'] as const)(
    'closes and stays closed when %s',
    async (state) => {
      const { picker, setProps, onOpenChange } = createPicker()
      picker.openList()
      setProps({ [state]: true })
      expect(picker.isOpen.value).toBe(false)
      await nextTick()
      expect(onOpenChange).toHaveBeenLastCalledWith(false)
      picker.openList()
      picker.setDraft('9 AM')
      picker.clear()
      expect(picker.isOpen.value).toBe(false)
      expect(picker.text.value).toBe('')
      expect(picker.commitText()).toBe(false)
    },
  )
})

it('keeps text that was not committed out of a native submit', () => {
  const { picker } = createPicker()
  expect(picker.validityMessage.value).toBe('')
  picker.setDraft('9 AM')
  expect(picker.validityMessage.value).toBe('Confirm this time.')
  expect(picker.errors.value).toEqual([])
  picker.markValidationAttempted()
  expect(picker.errors.value[0]?.code).toBe('uncommitted')
  picker.revertText()
  expect(picker.validityMessage.value).toBe('')
})
