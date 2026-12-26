import { defineComponent, h, type Component, type PropType } from 'vue'

import {
  GhostDateTimePicker as GhostUnstyledDateTimePicker,
  type CalendarDate,
  type GhostDatePickerFormat,
  type GhostDatePickerParse,
  type GhostDatePickerWeekday,
  type GhostDateTimePickerDateTime,
  type GhostDateTimePickerError,
  type GhostDateTimePickerMessages,
  type GhostDateTimePickerProps,
  type GhostDateTimePickerSlotProps,
  type GhostDateTimePickerValue,
  type GhostTimePickerHourCycle,
  type Time,
} from '@ghostvue/vue'

const optional = <T>(type: unknown) => ({
  type: type as PropType<T | undefined>,
  default: undefined,
})

const GhostDateTimePickerComponent = defineComponent({
  name: 'GhostDateTimePicker',
  inheritAttrs: false,
  props: {
    timeZone: optional<string>(String),
    // `null` is a controlled empty value; only `undefined` is uncontrolled.
    modelValue: optional<GhostDateTimePickerValue>(Object),
    defaultValue: optional<GhostDateTimePickerValue>(Object),
    minValue: optional<GhostDateTimePickerDateTime>(Object),
    maxValue: optional<GhostDateTimePickerDateTime>(Object),
    isDateDisabled: optional<(date: CalendarDate) => boolean>(Function),
    isTimeDisabled:
      optional<(time: Time, date: CalendarDate) => boolean>(Function),
    step: { type: Number, default: 1 },
    listStep: { type: Number, default: 30 },
    hourCycle: optional<GhostTimePickerHourCycle>(String),
    weekStartsOn: optional<GhostDatePickerWeekday>(Number),
    today: optional<CalendarDate>(Object),
    defaultVisibleMonth: optional<CalendarDate>(Object),
    parseDate: optional<GhostDatePickerParse>(Function),
    formatDate: optional<GhostDatePickerFormat>(Function),
    // Unset must reach the headless root, so a config provider can apply.
    locale: optional<string>(String),
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    name: optional<string>(String),
    form: optional<string>(String),
    messages: optional<Partial<GhostDateTimePickerMessages>>(Object),
  },
  emits: {
    'update:modelValue': (value: GhostDateTimePickerValue) =>
      value === null || typeof value === 'object',
  },
  setup(props, { attrs, emit, slots }) {
    return () =>
      h('span', { class: 'ghost-themed-scope' }, [
        h(
          GhostUnstyledDateTimePicker as Component,
          {
            ...attrs,
            ...props,
            'onUpdate:modelValue': (next: GhostDateTimePickerValue) => {
              emit('update:modelValue', next)
            },
          },
          slots,
        ),
      ])
  },
})

type Props<Zone extends string | undefined> = GhostDateTimePickerProps<Zone> & {
  'onUpdate:modelValue'?:
    ((value: GhostDateTimePickerValue<Zone>) => unknown) | undefined
}

/**
 * Themed {@link GhostDateTimePicker} root: a scope that adds no box of its own.
 * `timeZone` types the value, as on the unstyled root.
 */
export const GhostDateTimePicker =
  GhostDateTimePickerComponent as unknown as (new <
    Zone extends string | undefined = undefined,
  >(
    props: Props<Zone>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- mirrors DefineComponent
    ...args: any[]
  ) => Omit<
    InstanceType<typeof GhostDateTimePickerComponent>,
    '$props' | '$slots'
  > & {
    $props: Props<Zone>
    $slots: { default?: (props: GhostDateTimePickerSlotProps<Zone>) => unknown }
  }) &
    Pick<typeof GhostDateTimePickerComponent, 'emits' | 'props'>

export type {
  GhostDateTimePickerDateTime,
  GhostDateTimePickerError,
  GhostDateTimePickerMessages,
  GhostDateTimePickerSlotProps,
  GhostDateTimePickerValue,
}
