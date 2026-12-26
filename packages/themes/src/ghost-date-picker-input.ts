import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostDatePickerInput as GhostUnstyledDatePickerInput,
  type GhostDatePickerInputExposed,
  type GhostDatePickerPart,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

/** Visual size. Omitting it selects `md`. The trigger takes its own `size`. */
export type GhostDatePickerInputSize = 'sm' | 'md' | 'lg'

const GhostDatePickerInputComponent = defineComponent({
  name: 'GhostDatePickerInput',
  inheritAttrs: false,
  props: {
    part: {
      type: String as PropType<GhostDatePickerPart>,
      default: 'single',
    },
    disabled: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    size: { type: String as PropType<GhostDatePickerInputSize>, default: 'md' },
    /**
     * Take the width that is left in the container, instead of the width of a
     * date.
     */
    block: { type: Boolean, default: false },
  },
  setup(props, { attrs, expose }) {
    const inner = ref<GhostDatePickerInputExposed | null>(null)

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
    } satisfies GhostDatePickerInputExposed)

    return () =>
      h(GhostUnstyledDatePickerInput, {
        ...attrs,
        ref: inner,
        part: props.part,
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

/** Themed {@link GhostDatePickerInput}: text field recipe via `data-themed`. */
export const GhostDatePickerInput =
  GhostDatePickerInputComponent as GhostThemedComponent<
    typeof GhostDatePickerInputComponent,
    typeof GhostUnstyledDatePickerInput
  >

export type { GhostDatePickerInputExposed }
