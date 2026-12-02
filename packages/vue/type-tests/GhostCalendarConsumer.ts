import { shallowRef } from 'vue'

import {
  CalendarDate,
  useGhostCalendar,
  type GhostCalendar,
  type GhostCalendarGridCellSlotProps,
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
const componentProps: InstanceType<typeof GhostCalendar>['$props'] = {
  modelValue: null,
  selectionMode: 'range',
  onSelect: (date: CalendarDate) => {
    markUsed(date)
  },
  'onUpdate:modelValue': (value: GhostCalendarValue) => {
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
    const next: GhostCalendarValue = value
    // @ts-expect-error emitted proposals keep the existing type and never carry null
    const asNull: null = value
    markUsed(next)
    markUsed(asNull)
  },
}
const api = useGhostCalendar(options)
// Readers keep the existing output type: empty is `undefined`, never `null`.
const current: GhostCalendarValue = api.modelValue.value
// @ts-expect-error the returned model is not widened to null
api.modelValue.value = null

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
