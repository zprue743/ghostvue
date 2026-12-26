import {
  defineComponent,
  h,
  ref,
  type Component,
  type PropType,
  type SetupContext,
} from 'vue'

import {
  GhostCalendar as GhostUnstyledCalendar,
  type CalendarDate,
  type DateValue,
  type GhostCalendarExposed,
  type GhostCalendarModelValue,
  type GhostCalendarSelection,
  type GhostCalendarSelectionMode,
  type GhostCalendarSlotProps,
  type GhostCalendarValue,
} from '@ghostvue/vue'

/** Props the themed {@link GhostCalendar} declares or passes through. */
interface ThemedCalendarProps<
  Mode extends GhostCalendarSelectionMode = 'single',
> {
  modelValue?: GhostCalendarValue | readonly DateValue[] | null
  defaultValue?: GhostCalendarValue | readonly DateValue[]
  selectionMode?: Mode
  minValue?: CalendarDate | undefined
  maxValue?: CalendarDate | undefined
  // Not a runtime prop of the wrapper: it falls through to the headless root.
  isDateDisabled?: ((date: CalendarDate) => boolean) | undefined
  locale?: string | undefined
  weekStartsOn?: number | undefined
  visibleMonth?: CalendarDate | undefined
  defaultVisibleMonth?: CalendarDate | undefined
  today?: CalendarDate | undefined
  disabled?: boolean
}

interface CalendarListeners<
  Mode extends GhostCalendarSelectionMode = 'single',
> {
  'onUpdate:modelValue'?: (value: GhostCalendarModelValue<Mode>) => void
  'onUpdate:visibleMonth'?: (month: CalendarDate) => void
  onSelect?: (date: CalendarDate) => void
}

const propOptions = {
  // `null` is forwarded as a controlled empty selection; only `undefined`
  // leaves the headless root uncontrolled.
  modelValue: {
    type: [Object, Array] as PropType<ThemedCalendarProps['modelValue']>,
    default: undefined,
  },
  defaultValue: {
    type: [Object, Array] as PropType<ThemedCalendarProps['defaultValue']>,
    default: undefined,
  },
  selectionMode: {
    type: String as PropType<GhostCalendarSelectionMode>,
    default: 'single',
  },
  minValue: {
    type: Object as PropType<CalendarDate | undefined>,
    default: undefined,
  },
  maxValue: {
    type: Object as PropType<CalendarDate | undefined>,
    default: undefined,
  },
  // Unset must reach the headless root, so a config provider can apply.
  locale: {
    type: String as PropType<string | undefined>,
    default: undefined,
  },
  weekStartsOn: {
    type: Number as PropType<number | undefined>,
    default: undefined,
  },
  visibleMonth: {
    type: Object as PropType<CalendarDate | undefined>,
    default: undefined,
  },
  defaultVisibleMonth: {
    type: Object as PropType<CalendarDate | undefined>,
    default: undefined,
  },
  today: {
    type: Object as PropType<CalendarDate | undefined>,
    default: undefined,
  },
  disabled: { type: Boolean, default: false },
} satisfies Record<keyof Omit<ThemedCalendarProps, 'isDateDisabled'>, unknown>

const emits = ['update:modelValue', 'update:visibleMonth', 'select']

/*
 * `h(GhostCalendar<'range'>, …)` picks the mode directly instead of inferring
 * it, so it must pass the prop that makes the calendar emit that shape. See the
 * themed GhostSelect for why this sits on the exported `$props`.
 */
type ExplicitCalendarArgProps<Mode extends GhostCalendarSelectionMode> = [
  Mode,
] extends ['range' | 'multiple']
  ? { selectionMode: Mode }
  : unknown

// A generic setup signature, as on the themed GhostSlider, so the
// `update:modelValue` payload follows `selectionMode`.
const Calendar = Object.assign(
  defineComponent(
    <Mode extends GhostCalendarSelectionMode = 'single'>(
      props: ThemedCalendarProps<Mode> & CalendarListeners<Mode>,
      { attrs, emit, slots, expose }: SetupContext,
    ) => {
      // The headless root is renderless and always exposes `element: null`.
      // This wrapper does render an element, the scope container, so it
      // exposes that instead: a ref on the themed root then reaches the
      // calendar's outer box, as the themed manifest documents.
      const scope = ref<HTMLElement | null>(null)

      expose({
        get element() {
          return scope.value
        },
      } satisfies GhostCalendarExposed)

      return () => {
        const { class: scopeClass, style: scopeStyle, ...rootAttrs } = attrs
        const calendarProps: Record<string, unknown> = {
          ...rootAttrs,
          selectionMode: props.selectionMode,
          locale: props.locale,
          disabled: props.disabled,
          'onUpdate:modelValue': (value: GhostCalendarModelValue<Mode>) => {
            emit('update:modelValue', value)
          },
          'onUpdate:visibleMonth': (month: CalendarDate) => {
            emit('update:visibleMonth', month)
          },
          onSelect: (date: CalendarDate) => {
            emit('select', date)
          },
        }
        if (props.modelValue !== undefined) {
          calendarProps['modelValue'] = props.modelValue
        }
        if (props.defaultValue !== undefined) {
          calendarProps['defaultValue'] = props.defaultValue
        }
        if (props.minValue !== undefined) {
          calendarProps['minValue'] = props.minValue
        }
        if (props.maxValue !== undefined) {
          calendarProps['maxValue'] = props.maxValue
        }
        if (props.weekStartsOn !== undefined) {
          calendarProps['weekStartsOn'] = props.weekStartsOn
        }
        if (props.visibleMonth !== undefined) {
          calendarProps['visibleMonth'] = props.visibleMonth
        }
        if (props.defaultVisibleMonth !== undefined) {
          calendarProps['defaultVisibleMonth'] = props.defaultVisibleMonth
        }
        if (props.today !== undefined) {
          calendarProps['today'] = props.today
        }
        return h(
          'div',
          {
            ref: scope,
            class: ['ghost-themed-scope', scopeClass],
            style: scopeStyle,
          },
          [h(GhostUnstyledCalendar as Component, calendarProps, slots)],
        )
      }
    },
    { name: 'GhostCalendar', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed {@link GhostCalendar} root wrapper. The headless root renders no
 * element, so this wrapper adds a block `.ghost-themed-scope` container that
 * activates the calendar recipe for every part, including the weekday header,
 * week rows, and cells the grid renders itself. Consumer `class` and `style`
 * land on that container; other attributes and props reach the headless root.
 */
export const GhostCalendar = Calendar as (new <
  Mode extends GhostCalendarSelectionMode = 'single',
>(
  ...args: ConstructorParameters<typeof Calendar<Mode>>
) => InstanceType<typeof Calendar<Mode>> &
  GhostCalendarExposed & {
    $props: ExplicitCalendarArgProps<Mode>
    $slots: { default?: (props: GhostCalendarSlotProps<Mode>) => unknown }
  }) &
  Pick<typeof Calendar, 'props' | 'emits'>

export type {
  GhostCalendarModelValue,
  GhostCalendarSelection,
  GhostCalendarSlotProps,
}
