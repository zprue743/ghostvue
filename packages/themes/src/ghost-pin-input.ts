import { defineComponent, ref, type PropType, type SlotsType } from 'vue'

import {
  GhostPinInput as GhostUnstyledPinInput,
  type GhostPinInputCell,
  type GhostPinInputCharacters,
  type GhostPinInputExposed,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

/** Visual size. Omitting it selects `md`. */
export type GhostPinInputSize = 'sm' | 'md' | 'lg'

const GhostPinInputComponent = defineComponent({
  name: 'GhostPinInput',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    defaultValue: { type: String, default: '' },
    length: { type: Number, default: 6 },
    characters: {
      type: String as PropType<GhostPinInputCharacters>,
      default: 'numeric',
    },
    mask: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    size: { type: String as PropType<GhostPinInputSize>, default: 'md' },
  },
  emits: {
    'update:modelValue': (value: string) => typeof value === 'string',
    complete: (value: string) => typeof value === 'string',
  },
  slots: Object as SlotsType<{
    /** Replaces what is drawn in a cell. */
    cell?: (slotProps: GhostPinInputCell) => unknown
  }>,
  setup(props, { emit, expose, slots }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostPinInputExposed | null>(null)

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
      clear() {
        inner.value?.clear()
      },
    } satisfies GhostPinInputExposed)

    return () =>
      themedScope(
        GhostUnstyledPinInput,
        {
          ref: inner,
          // Omit the model when unset so uncontrolled mode stays intact.
          ...(props.modelValue !== undefined
            ? { modelValue: props.modelValue }
            : {}),
          defaultValue: props.defaultValue,
          length: props.length,
          characters: props.characters,
          mask: props.mask,
          disabled: props.disabled,
          readonly: props.readonly,
          invalid: props.invalid,
          required: props.required,
          'onUpdate:modelValue': (value: string) => {
            emit('update:modelValue', value)
          },
          onComplete: (value: string) => {
            emit('complete', value)
          },
          // CSS treats a missing attribute as the default (md).
          'data-size': props.size === 'md' ? undefined : props.size,
        },
        slots.cell ? { cell: slots.cell } : {},
      )
  },
})

/** Themed wrapper: one box for each character of the code. */
export const GhostPinInput = GhostPinInputComponent as GhostThemedComponent<
  typeof GhostPinInputComponent,
  typeof GhostUnstyledPinInput
>

export type { GhostPinInputCell, GhostPinInputCharacters, GhostPinInputExposed }
