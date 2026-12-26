import {
  defineComponent,
  h,
  type Component,
  type PropType,
  type SetupContext,
} from 'vue'

import {
  GhostDatePicker as GhostUnstyledDatePicker,
  type CalendarDate,
  type GhostDatePickerError,
  type GhostDatePickerFormat,
  type GhostDatePickerMessages,
  type GhostDatePickerModelValue,
  type GhostDatePickerParse,
  type GhostDatePickerProps,
  type GhostDatePickerRange,
  type GhostDatePickerSelectionMode,
  type GhostDatePickerSlotProps,
  type GhostDatePickerValidateRange,
  type GhostDatePickerValue,
  type GhostDatePickerWeekday,
} from '@ghostvue/vue'

const optional = <T>(type: unknown) => ({
  type: type as PropType<T | undefined>,
  default: undefined,
})

type ThemedDatePickerProps<
  Mode extends GhostDatePickerSelectionMode = 'single',
> = Omit<GhostDatePickerProps, 'selectionMode'> & { selectionMode?: Mode }

interface DatePickerListeners<
  Mode extends GhostDatePickerSelectionMode = 'single',
> {
  'onUpdate:modelValue'?: (value: GhostDatePickerModelValue<Mode>) => void
  'onUpdate:open'?: (open: boolean) => void
}

const propOptions = {
  selectionMode: {
    type: String as PropType<GhostDatePickerSelectionMode>,
    default: 'single',
  },
  // `null` is forwarded as a controlled empty value; only `undefined`
  // leaves the headless root uncontrolled.
  modelValue: optional<GhostDatePickerValue>(Object),
  defaultValue: {
    type: Object as PropType<GhostDatePickerValue>,
    default: null,
  },
  open: optional<boolean>(Boolean),
  defaultOpen: { type: Boolean, default: false },
  minValue: optional<CalendarDate>(Object),
  maxValue: optional<CalendarDate>(Object),
  isDateDisabled: optional<(date: CalendarDate) => boolean>(Function),
  validateRange: optional<GhostDatePickerValidateRange>(Function),
  // Unset must reach the headless root, so a config provider can apply.
  locale: {
    type: String as PropType<string | undefined>,
    default: undefined,
  },
  weekStartsOn: optional<GhostDatePickerWeekday>(Number),
  today: optional<CalendarDate>(Object),
  defaultVisibleMonth: optional<CalendarDate>(Object),
  parse: optional<GhostDatePickerParse>(Function),
  format: optional<GhostDatePickerFormat>(Function),
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  name: optional<string>(String),
  startName: optional<string>(String),
  endName: optional<string>(String),
  form: optional<string>(String),
  messages: optional<Partial<GhostDatePickerMessages>>(Object),
  formatHint: optional<string>(String),
  validationMessage:
    optional<(error: GhostDatePickerError) => string>(Function),
} satisfies Record<keyof ThemedDatePickerProps, unknown>

const emits = {
  'update:modelValue': (value: GhostDatePickerValue) =>
    value === null || typeof value === 'object',
  'update:open': (open: boolean) => typeof open === 'boolean',
}

/*
 * `h(GhostDatePicker<'range'>, …)` picks the mode directly instead of inferring
 * it, so it must pass the prop that makes the picker emit ranges. See the
 * themed GhostSelect for why this sits on the exported `$props`.
 */
type ExplicitDatePickerArgProps<Mode extends GhostDatePickerSelectionMode> = [
  Mode,
] extends ['range']
  ? { selectionMode: 'range' }
  : unknown

// A generic setup signature, as on the themed GhostSlider, so the
// `update:modelValue` payload follows `selectionMode`.
const DatePicker = Object.assign(
  defineComponent(
    <Mode extends GhostDatePickerSelectionMode = 'single'>(
      props: ThemedDatePickerProps<Mode> & DatePickerListeners<Mode>,
      { attrs, emit, slots }: SetupContext,
    ) =>
      () =>
        h('span', { class: 'ghost-themed-scope' }, [
          h(
            GhostUnstyledDatePicker as Component,
            {
              ...attrs,
              ...props,
              'onUpdate:modelValue': (
                next: GhostDatePickerModelValue<Mode>,
              ) => {
                emit('update:modelValue', next)
              },
              'onUpdate:open': (next: boolean) => {
                emit('update:open', next)
              },
            },
            slots,
          ),
        ]),
    { name: 'GhostDatePicker', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed {@link GhostDatePicker} root. Wraps the renderless headless root in a
 * `display: contents` `.ghost-themed-scope` so inputs and the trigger pick up
 * the recipe; behavior and form ownership stay on the unstyled primitive.
 */
export const GhostDatePicker = DatePicker as (new <
  Mode extends GhostDatePickerSelectionMode = 'single',
>(
  ...args: ConstructorParameters<typeof DatePicker<Mode>>
) => InstanceType<typeof DatePicker<Mode>> & {
  $props: ExplicitDatePickerArgProps<Mode>
  $slots: { default?: (props: GhostDatePickerSlotProps<Mode>) => unknown }
}) &
  Pick<typeof DatePicker, 'props' | 'emits'>

export type {
  GhostDatePickerError,
  GhostDatePickerMessages,
  GhostDatePickerModelValue,
  GhostDatePickerRange,
  GhostDatePickerSlotProps,
  GhostDatePickerValue,
}
