import { defineComponent, h, type PropType, type SlotsType } from 'vue'

import {
  GhostTimePicker as GhostUnstyledTimePicker,
  type GhostTimePickerError,
  type GhostTimePickerHourCycle,
  type GhostTimePickerMessages,
  type GhostTimePickerSlotProps,
  type GhostTimePickerValue,
  type Time,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const optional = <T>(type: unknown) => ({
  type: type as PropType<T | undefined>,
  default: undefined,
})

const GhostTimePickerComponent = defineComponent({
  name: 'GhostTimePicker',
  inheritAttrs: false,
  props: {
    // `null` is a controlled empty value; only `undefined` is uncontrolled.
    modelValue: optional<GhostTimePickerValue>(Object),
    defaultValue: {
      type: Object as PropType<GhostTimePickerValue>,
      default: null,
    },
    open: optional<boolean>(Boolean),
    defaultOpen: { type: Boolean, default: false },
    minValue: optional<Time>(Object),
    maxValue: optional<Time>(Object),
    step: { type: Number, default: 1 },
    listStep: { type: Number, default: 30 },
    isTimeDisabled: optional<(time: Time) => boolean>(Function),
    // Unset must reach the headless root, so a config provider can apply.
    locale: optional<string>(String),
    hourCycle: optional<GhostTimePickerHourCycle>(String),
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    name: optional<string>(String),
    form: optional<string>(String),
    messages: optional<Partial<GhostTimePickerMessages>>(Object),
  },
  emits: {
    'update:modelValue': (value: GhostTimePickerValue) =>
      value === null || typeof value === 'object',
    'update:open': (open: boolean) => typeof open === 'boolean',
  },
  slots: Object as SlotsType<{ default: GhostTimePickerSlotProps }>,
  setup(props, { attrs, emit, slots }) {
    return () =>
      h('span', { class: 'ghost-themed-scope' }, [
        h(
          GhostUnstyledTimePicker,
          {
            ...attrs,
            ...props,
            'onUpdate:modelValue': (next: GhostTimePickerValue) => {
              emit('update:modelValue', next)
            },
            'onUpdate:open': (next: boolean) => {
              emit('update:open', next)
            },
          },
          slots,
        ),
      ])
  },
})

/** Themed {@link GhostTimePicker} root: a scope that adds no box of its own. */
export const GhostTimePicker = GhostTimePickerComponent as GhostThemedComponent<
  typeof GhostTimePickerComponent,
  typeof GhostUnstyledTimePicker
>

export type {
  GhostTimePickerError,
  GhostTimePickerHourCycle,
  GhostTimePickerMessages,
  GhostTimePickerSlotProps,
  GhostTimePickerValue,
}
