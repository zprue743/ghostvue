import { CalendarDateTime } from '@internationalized/date'
import { h, shallowRef } from 'vue'

import {
  CalendarDate,
  useGhostDatePicker,
  GhostDatePicker,
  type GhostDatePickerError,
  type GhostDatePickerModelValue,
  type GhostDatePickerProps,
  type GhostDatePickerRange,
  type GhostDatePickerTextContext,
  type GhostDatePickerValue,
  type UseGhostDatePickerOptions,
} from '../src'

import { markUsed } from './mark-used'

const day = new CalendarDate(2026, 11, 17)

const single = { modelValue: day } satisfies GhostDatePickerProps
const range = {
  selectionMode: 'range',
  modelValue: { start: day, end: day },
} satisfies GhostDatePickerProps
const controlledEmpty = { modelValue: null } satisfies GhostDatePickerProps

// GhostDatePicker is a generic SFC (typed as a function), so its props are its
// first parameter rather than `InstanceType<typeof GhostDatePicker>['$props']`.
const componentProps: NonNullable<Parameters<typeof GhostDatePicker>[0]> = {
  modelValue: null,
  parse: (text: string) => (text === 'today' ? day : null),
  format: (date: CalendarDate, context: GhostDatePickerTextContext) =>
    `${context.part}:${date.toString()}`,
  validateRange: (value: GhostDatePickerRange) =>
    value.end.compare(value.start) > 7 ? 'Too long' : null,
  validationMessage: (error: GhostDatePickerError) => error.message,
  'onUpdate:modelValue': (value: GhostDatePickerValue) => {
    markUsed(value)
  },
}

// @ts-expect-error plain ISO strings are not values; parse them first
const stringModel = { modelValue: '2026-11-17' } satisfies GhostDatePickerProps

// @ts-expect-error JavaScript Date objects are rejected
const dateModel = { modelValue: new Date() } satisfies GhostDatePickerProps

const dateTimeModel = {
  // @ts-expect-error date-time values are not date-only CalendarDate values
  modelValue: new CalendarDateTime(2026, 11, 17, 9),
} satisfies GhostDatePickerProps

// @ts-expect-error a range needs both endpoints
const malformedRange: GhostDatePickerRange = { start: day }

const asyncParse = {
  // @ts-expect-error parsing is synchronous; promises are not supported
  parse: () => Promise.resolve(day),
} satisfies GhostDatePickerProps

const asyncValidate = {
  // @ts-expect-error range validation is synchronous
  validateRange: () => Promise.resolve(null),
} satisfies GhostDatePickerProps

const model = shallowRef<GhostDatePickerValue | undefined>(null)
const options: UseGhostDatePickerOptions = {
  modelValue: model,
  selectionMode: 'range',
  parse: () => (text) => (text ? day : null),
  onValueChange: (value) => {
    const next: GhostDatePickerValue = value
    markUsed(next)
  },
}
const bareCallback: UseGhostDatePickerOptions = {
  // @ts-expect-error callback options take a getter or ref, never the bare callback
  isDateDisabled: (date: CalendarDate) => date.day === 1,
}
const api = useGhostDatePicker(options)
const committed: GhostDatePickerValue = api.value.value

markUsed(single)
markUsed(range)
markUsed(controlledEmpty)
markUsed(componentProps)
markUsed(stringModel)
markUsed(dateModel)
markUsed(dateTimeModel)
markUsed(malformedRange)
markUsed(asyncParse)
markUsed(asyncValidate)
markUsed(bareCallback)
markUsed(committed)

// The payload follows `selectionMode`, and `null` is a cleared picker.
const oneDay: GhostDatePickerModelValue = new CalendarDate(2024, 6, 14)
const cleared: GhostDatePickerModelValue<'range'> = null
const eitherShape: GhostDatePickerValue = {} as GhostDatePickerModelValue<
  'single' | 'range'
>
// @ts-expect-error A range picker never emits one date.
const wrongStay: GhostDatePickerModelValue<'range'> = new CalendarDate(
  2024,
  6,
  14,
)

const rangeVNode = h(GhostDatePicker<'range'>, {
  selectionMode: 'range',
  'onUpdate:modelValue': (value: GhostDatePickerRange | null) => {
    markUsed(value)
  },
})

markUsed(oneDay)
markUsed(cleared)
markUsed(eitherShape)
markUsed(wrongStay)
markUsed(rangeVNode)
