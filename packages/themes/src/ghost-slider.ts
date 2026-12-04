import { defineComponent, h, normalizeStyle, ref, type PropType } from 'vue'

import {
  GhostSlider as GhostUnstyledSlider,
  type GhostSliderExposed,
  type GhostSliderMessages,
  type GhostSliderValue,
} from '@ghostvue/vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import type { GhostThemedComponent } from './themed-component'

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

const GhostSliderComponent = defineComponent({
  name: 'GhostSlider',
  inheritAttrs: false,
  props: {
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
  },
  emits: {
    'update:modelValue': (value: GhostSliderValue) =>
      typeof value === 'number' || Array.isArray(value),
  },
  setup(props, { attrs, emit, slots, expose }) {
    const scopeAttrs = useConsumerScopeAttrs()
    const inner = ref<GhostSliderExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      get value() {
        return inner.value?.value ?? props.min
      },
      focus(options?: FocusOptions) {
        inner.value?.focus(options)
      },
      blur() {
        inner.value?.blur()
      },
    } satisfies GhostSliderExposed)

    return () =>
      h('span', { class: 'ghost-themed-scope' }, [
        h(
          GhostUnstyledSlider,
          {
            ...attrs,
            ...scopeAttrs(),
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
            'onUpdate:modelValue': (next: GhostSliderValue) => {
              emit('update:modelValue', next)
            },
          },
          slots,
        ),
      ])
  },
})

export const GhostSlider = GhostSliderComponent as GhostThemedComponent<
  typeof GhostSliderComponent,
  typeof GhostUnstyledSlider
>

export type { GhostSliderExposed }
