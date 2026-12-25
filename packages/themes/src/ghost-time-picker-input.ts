import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostTimePickerInput as GhostUnstyledTimePickerInput,
  type GhostTimePickerInputExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

/** Visual size. Omitting it selects `md`. */
export type GhostTimePickerInputSize = 'sm' | 'md' | 'lg'

const GhostTimePickerInputComponent = defineComponent({
  name: 'GhostTimePickerInput',
  inheritAttrs: false,
  props: {
    disabled: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    size: { type: String as PropType<GhostTimePickerInputSize>, default: 'md' },
    block: { type: Boolean, default: false },
  },
  setup(props, { attrs, expose }) {
    const inner = ref<GhostTimePickerInputExposed | null>(null)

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
    } satisfies GhostTimePickerInputExposed)

    return () =>
      h(GhostUnstyledTimePickerInput, {
        ...attrs,
        ref: inner,
        disabled: props.disabled,
        invalid: props.invalid,
        required: props.required,
        'data-themed': '',
        // CSS treats missing attributes as the defaults (md).
        'data-size': props.size === 'md' ? undefined : props.size,
        'data-block': props.block ? '' : undefined,
      })
  },
})

/** Themed {@link GhostTimePickerInput}: text field recipe via `data-themed`. */
export const GhostTimePickerInput =
  GhostTimePickerInputComponent as GhostThemedComponent<
    typeof GhostTimePickerInputComponent,
    typeof GhostUnstyledTimePickerInput
  >

export type { GhostTimePickerInputExposed }
