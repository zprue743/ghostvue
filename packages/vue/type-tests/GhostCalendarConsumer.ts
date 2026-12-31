import { h, shallowRef } from 'vue'

import {
  CalendarDate,
  useGhostCalendar,
  GhostCalendar,
  type GhostCalendarGridCellSlotProps,
  type GhostCalendarModelValue,
  type GhostCalendarProps,
  type GhostCalendarRangeValue,
  type GhostCalendarSlotProps,
  type GhostCalendarValue,
  type UseGhostCalendarOptions,
} from '../src'

import { markUsed } from './mark-used'

const day = new CalendarDate(2024, 6, 14)

// `null` is accepted only as controlled-empty input.
const controlledEmpty = { modelValue: null } satisfies GhostCalendarProps
const uncontrolled = { modelValue: undefined } satisfies GhostCalendarProps
const controlledDay = {
  modelValue: day,
  defaultValue: day,
} satisfies GhostCalendarProps
// GhostCalendar is a generic SFC (typed as a function), so its props are its
// first parameter rather than `InstanceType<typeof GhostCalendar>['$props']`.
const componentProps: NonNullable<Parameters<typeof GhostCalendar>[0]> = {
  modelValue: null,
  selectionMode: 'range',
  onSelect: (date: CalendarDate) => {
    markUsed(date)
  },
  // No mode is picked here, so the payload is every shape a calendar emits.
  'onUpdate:modelValue': (value: GhostCalendarValue | CalendarDate[]) => {
    markUsed(value)
  },
}

const model = shallowRef<GhostCalendarRangeValue | null>(null)
const options: UseGhostCalendarOptions = {
  modelValue: model,
  selectionMode: 'range',
  onSelect: (date) => {
    const selected: CalendarDate = date
    markUsed(selected)
  },
  onValueChange: (value) => {
    // A cleared selection is reported as `null`, and never as `undefined`.
    const next: Exclude<GhostCalendarValue, undefined> | null = value
    // @ts-expect-error a handler typed without `null` does not fit
    const withoutNull: GhostCalendarValue = value
    markUsed(next)
    markUsed(withoutNull)
  },
}
const api = useGhostCalendar(options)
// Readers keep the existing output type: empty is `undefined`, never `null`.
const current: GhostCalendarValue = api.modelValue.value
// @ts-expect-error reading never gives null
const read: null = api.modelValue.value
markUsed(read)
// Either empty value clears it.
api.modelValue.value = null
api.modelValue.value = undefined
// Only a calendar for several dates reports an array, and it always does.
const several = useGhostCalendar({ selectionMode: 'multiple' })
const chosen: readonly CalendarDate[] = several.modelValue.value
several.modelValue.value = []
// @ts-expect-error several dates are cleared with an empty list
several.modelValue.value = null
useGhostCalendar({
  selectionMode: 'multiple',
  onValueChange: (value) => {
    const list: readonly CalendarDate[] = value
    markUsed(list)
  },
})
// @ts-expect-error a calendar without that mode never reports an array
const none: readonly CalendarDate[] = useGhostCalendar({}).modelValue.value
markUsed(chosen)
markUsed(none)

function useSlot(slot: GhostCalendarSlotProps) {
  const value: GhostCalendarValue = slot.modelValue
  // @ts-expect-error slot modelValue does not include null
  const asNull: null = slot.modelValue
  markUsed(value)
  markUsed(asNull)
}

// `#cell` slot props: `accessibleLabel` names the cell; `formattedDate` is its
// deprecated alias and still typed as a string until removal.
function useCellSlot(slot: GhostCalendarGridCellSlotProps) {
  const name: string = slot.accessibleLabel
  const day: number = slot.date.day
  // The disable directive doubles as the deprecation check: lint reports it
  // as unused if `formattedDate` ever loses its `@deprecated` tag.
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- asserts the alias stays deprecated but typed.
  const legacy: string = slot.formattedDate
  // @ts-expect-error the accessible name is a string, not the day number
  const asDay: number = slot.accessibleLabel
  markUsed(name)
  markUsed(day)
  markUsed(legacy)
  markUsed(asDay)
}

// @ts-expect-error GhostCalendarValue itself stays null-free
const nullValue: GhostCalendarValue = null

// @ts-expect-error defaultValue does not accept null; only modelValue does
const nullDefault = { defaultValue: null } satisfies GhostCalendarProps

// @ts-expect-error modelValue is a CalendarDate or range, not an ISO string
const stringModel = { modelValue: '2024-06-14' } satisfies GhostCalendarProps

const rangeSelect: UseGhostCalendarOptions = {
  // @ts-expect-error select reports the activated CalendarDate, not a range
  onSelect: (range: GhostCalendarRangeValue) => {
    markUsed(range)
  },
}

markUsed(controlledEmpty)
markUsed(uncontrolled)
markUsed(controlledDay)
markUsed(componentProps)
markUsed(current)
markUsed(useSlot)
markUsed(useCellSlot)
markUsed(nullValue)
markUsed(nullDefault)
markUsed(stringModel)
markUsed(rangeSelect)

// The payload follows `selectionMode`, and always holds calendar dates.
const oneDay: GhostCalendarModelValue = day
const stay: GhostCalendarModelValue<'range'> = { start: day, end: day }
const eitherShape: GhostCalendarValue = {} as GhostCalendarModelValue<
  'single' | 'range'
>
const onDay = (value: CalendarDate): void => {
  markUsed(value)
}
const rangeVNodeWithDayHandler = h(GhostCalendar<'range'>, {
  selectionMode: 'range',
  // @ts-expect-error A range calendar's handler must accept the range.
  'onUpdate:modelValue': onDay,
})
// @ts-expect-error A range calendar never emits one date.
const wrongStay: GhostCalendarModelValue<'range'> = day

const rangeVNode = h(GhostCalendar<'range'>, {
  selectionMode: 'range',
  'onUpdate:modelValue': (value: {
    start: CalendarDate
    end: CalendarDate
  }) => {
    markUsed(value)
  },
})

markUsed(oneDay)
markUsed(stay)
markUsed(eitherShape)
markUsed(rangeVNodeWithDayHandler)
markUsed(wrongStay)
markUsed(rangeVNode)
