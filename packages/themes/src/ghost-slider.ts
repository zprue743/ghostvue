import {
  defineComponent,
  normalizeStyle,
  ref,
  type PropType,
  type SetupContext,
} from 'vue'

import {
  GhostSlider as GhostUnstyledSlider,
  type GhostHostAttributes,
  type GhostSliderExposed,
  type GhostSliderMessages,
  type GhostSliderModelValue,
  type GhostSliderValue,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'

export type GhostSliderSize = 'sm' | 'md' | 'lg'
export type GhostSliderTone = 'accent' | 'neutral' | 'danger'

/*
 * The headless root sets an inline `inline-size: 12rem`, which no stylesheet
 * rule can override, so a horizontal slider could never fill its field. The
 * themed wrapper removes it ahead of the consumer's own style: Vue drops a
 * `null` style value, so no inline size is rendered and an `inline-size` from
 * a consumer class still applies (an inline `auto` would outrank it). The
 * wrapper hands the same 12rem to the recipe as a content width (see
 * ghost-slider.css), so a flex column such as GhostField stretches the slider
 * while other containers keep the headless default. Keep the length in sync
 * with GhostSlider.vue in @ghostvue/vue. Vertical sliders keep the headless
 * size.
 */
const HORIZONTAL_AUTO_SIZE = {
  inlineSize: null,
  '--_ghost-slider-content-inline-size': '12rem',
} as const

/** Props the themed {@link GhostSlider} declares itself. */
interface ThemedSliderProps<Range extends boolean = false> {
  modelValue?: GhostSliderValue | undefined
  defaultValue?: GhostSliderValue | undefined
  min?: number
  max?: number
  step?: number
  // The explicit boolean lets a bare `range` attribute select `Range = true`,
  // as on the headless root.
  range?: Range & boolean
  orientation?: 'horizontal' | 'vertical'
  disabled?: boolean
  name?: string | undefined
  nameMax?: string | undefined
  form?: string | undefined
  valueText?: string | undefined
  messages?: GhostSliderMessages | undefined
  size?: GhostSliderSize
  tone?: GhostSliderTone
}

interface SliderListeners<Range extends boolean = false> {
  'onUpdate:modelValue'?: (value: GhostSliderModelValue<Range>) => void
}

const propOptions = {
  modelValue: {
    type: [Number, Array] as PropType<GhostSliderValue | undefined>,
    default: undefined,
  },
  defaultValue: {
    type: [Number, Array] as PropType<GhostSliderValue | undefined>,
    default: undefined,
  },
  min: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  step: { type: Number, default: 1 },
  range: { type: Boolean, default: false },
  orientation: {
    type: String as PropType<'horizontal' | 'vertical'>,
    default: 'horizontal',
  },
  disabled: { type: Boolean, default: false },
  name: { type: String, default: undefined },
  nameMax: { type: String, default: undefined },
  form: { type: String, default: undefined },
  valueText: { type: String, default: undefined },
  messages: {
    type: Object as PropType<GhostSliderMessages | undefined>,
    default: undefined,
  },
  size: { type: String as PropType<GhostSliderSize>, default: 'md' },
  tone: { type: String as PropType<GhostSliderTone>, default: 'accent' },
} satisfies Record<keyof ThemedSliderProps<boolean>, unknown>

const emits = {
  'update:modelValue': (value: GhostSliderValue) =>
    typeof value === 'number' || Array.isArray(value),
}

/*
 * `h(GhostSlider<true>, …)` picks `Range` directly instead of inferring it
 * from `range`. Without `range` the slider runs in single mode and emits
 * numbers to a tuple handler, so that instantiation must pass `range: true`.
 * Other type arguments add no requirement. See the themed GhostSelect for why
 * this sits on the exported `$props` rather than the setup props.
 */
type ExplicitSliderArgProps<Range extends boolean> = [Range] extends [true]
  ? { range: true }
  : unknown

// A generic setup signature, as on the themed GhostSelect, so the
// `update:modelValue` payload follows `range`. Typing only the exported
// construct signature is not enough: the template checker would still read
// the payload from a non-generic `emits` option.
const Slider = Object.assign(
  defineComponent(
    <Range extends boolean = false>(
      // Host attributes are type-only: the runtime props option lists the
      // declared props, so these stay fallthrough attributes on the headless
      // root.
      props: ThemedSliderProps<Range> &
        SliderListeners<Range> &
        GhostHostAttributes<'div'>,
      { attrs, emit, slots, expose }: SetupContext,
    ) => {
      const themedScope = useThemedScopeWrapper('contents')
      const inner = ref<GhostSliderExposed | null>(null)

      expose({
        get element() {
          return inner.value?.element ?? null
        },
        get value() {
          return inner.value?.value ?? props.min ?? 0
        },
        focus(options?: FocusOptions) {
          inner.value?.focus(options)
        },
        blur() {
          inner.value?.blur()
        },
      } satisfies GhostSliderExposed)

      return () =>
        themedScope(
          GhostUnstyledSlider,
          {
            ref: inner,
            ...(props.modelValue === undefined
              ? {}
              : { modelValue: props.modelValue }),
            ...(props.defaultValue === undefined
              ? {}
              : { defaultValue: props.defaultValue }),
            min: props.min,
            max: props.max,
            step: props.step,
            range: props.range,
            orientation: props.orientation,
            disabled: props.disabled,
            ...(props.name ? { name: props.name } : {}),
            ...(props.nameMax ? { nameMax: props.nameMax } : {}),
            ...(props.form ? { form: props.form } : {}),
            ...(props.valueText ? { valueText: props.valueText } : {}),
            ...(props.messages ? { messages: props.messages } : {}),
            'data-size': props.size === 'md' ? undefined : props.size,
            'data-tone': props.tone === 'accent' ? undefined : props.tone,
            // The headless root reads only object styles; the array form
            // normalizes a consumer string style into one.
            ...(props.orientation === 'horizontal'
              ? { style: normalizeStyle([HORIZONTAL_AUTO_SIZE, attrs.style]) }
              : {}),
            'onUpdate:modelValue': (next: GhostSliderModelValue<Range>) => {
              emit('update:modelValue', next)
            },
          },
          slots,
        )
    },
    { name: 'GhostSlider', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed {@link GhostSlider}. The generic construct signature lets the
 * template checker infer `Range` from `range`, as on the themed GhostSelect.
 */
export const GhostSlider = Slider as (new <Range extends boolean = false>(
  ...args: ConstructorParameters<typeof Slider<Range>>
) => InstanceType<typeof Slider<Range>> &
  GhostSliderExposed & { $props: ExplicitSliderArgProps<Range> }) &
  Pick<typeof Slider, 'props' | 'emits'>

export type { GhostSliderExposed }
