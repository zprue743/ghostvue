import { defineComponent, h, ref, type PropType, type SlotsType } from 'vue'

import {
  GhostNumberInput as GhostUnstyledNumberInput,
  type GhostNumberInputExposed,
  type GhostNumberInputFormatOptions,
  type GhostNumberInputMessages,
  type GhostNumberInputOutOfRange,
} from '@ghostvue/vue'

import type { GhostInputSize } from './ghost-input'
import type { GhostThemedComponent } from './themed-component'

const GhostNumberInputComponent = defineComponent({
  name: 'GhostNumberInput',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: Number as PropType<number | null | undefined>,
      default: undefined,
    },
    defaultValue: {
      type: Number as PropType<number | null>,
      default: null,
    },
    min: { type: Number as PropType<number | undefined>, default: undefined },
    max: { type: Number as PropType<number | undefined>, default: undefined },
    step: { type: Number, default: 1 },
    outOfRange: {
      type: String as PropType<GhostNumberInputOutOfRange>,
      default: 'clamp',
    },
    locale: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    formatOptions: {
      type: Object as PropType<GhostNumberInputFormatOptions | undefined>,
      default: undefined,
    },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    // Unset must reach the headless root, so a config provider can apply.
    messages: {
      type: Object as PropType<Partial<GhostNumberInputMessages> | undefined>,
      default: undefined,
    },
    decrementLabel: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    incrementLabel: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    size: { type: String as PropType<GhostInputSize>, default: 'md' },
    block: { type: Boolean, default: false },
  },
  emits: {
    'update:modelValue': (value: number | null) =>
      value === null || typeof value === 'number',
  },
  slots: Object as SlotsType<{
    decrement: Record<string, never>
    increment: Record<string, never>
  }>,
  setup(props, { attrs, emit, expose, slots }) {
    const inner = ref<GhostNumberInputExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus(options?: FocusOptions) {
        inner.value?.focus(options)
      },
      blur() {
        inner.value?.blur()
      },
      increment() {
        inner.value?.increment()
      },
      decrement() {
        inner.value?.decrement()
      },
    } satisfies GhostNumberInputExposed)

    return () => {
      /*
       * The headless component sends `class` and `style` to its text input,
       * so the scope span takes them instead and becomes the layout box (see
       * `.ghost-number-input-frame`). A consumer width then sizes the whole
       * control, buttons included. Every other attribute still reaches the
       * text input.
       */
      const { class: frameClass, style: frameStyle, ...inputAttrs } = attrs
      return h(
        'span',
        {
          class: ['ghost-themed-scope', 'ghost-number-input-frame', frameClass],
          style: frameStyle,
          'data-block': props.block ? '' : undefined,
          // Buttons without a slot, whose sign the recipe draws.
          'data-signs':
            (['decrement', 'increment'] as const)
              .filter((name) => !(name in slots))
              .join(' ') || undefined,
        },
        [
          h(
            GhostUnstyledNumberInput,
            {
              ...inputAttrs,
              ref: inner,
              ...(props.modelValue !== undefined
                ? { modelValue: props.modelValue }
                : {}),
              defaultValue: props.defaultValue,
              ...(props.min === undefined ? {} : { min: props.min }),
              ...(props.max === undefined ? {} : { max: props.max }),
              step: props.step,
              outOfRange: props.outOfRange,
              ...(props.locale === undefined ? {} : { locale: props.locale }),
              ...(props.formatOptions === undefined
                ? {}
                : { formatOptions: props.formatOptions }),
              disabled: props.disabled,
              readonly: props.readonly,
              invalid: props.invalid,
              required: props.required,
              messages: props.messages,
              decrementLabel: props.decrementLabel,
              incrementLabel: props.incrementLabel,
              'onUpdate:modelValue': (value: number | null) => {
                emit('update:modelValue', value)
              },
              'data-size': props.size === 'md' ? undefined : props.size,
              'data-block': props.block ? '' : undefined,
            },
            slots,
          ),
        ],
      )
    }
  },
})

/**
 * Themed numeric spinbutton: visual `data-*` on the root, behavior on the
 * unstyled primitive.
 */
export const GhostNumberInput =
  GhostNumberInputComponent as GhostThemedComponent<
    typeof GhostNumberInputComponent,
    typeof GhostUnstyledNumberInput
  >

export type {
  GhostNumberInputExposed,
  GhostNumberInputFormatOptions,
  GhostNumberInputMessages,
}
