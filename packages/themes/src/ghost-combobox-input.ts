import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostComboboxInput as GhostUnstyledComboboxInput,
  type GhostComboboxInputElement,
  type GhostComboboxInputExposed,
} from '@ghostvue/vue'

import type { GhostComboboxSize } from './ghost-combobox-size'
import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostComboboxInputComponent = defineComponent({
  name: 'GhostComboboxInput',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostComboboxInputElement>,
      default: 'input',
    },
    disabled: { type: Boolean, default: false },
    /**
     * Consumed by the wrapper and rendered as `data-size`. It is not forwarded
     * to the host, where a native input would read it as a width in characters.
     */
    size: { type: String as PropType<GhostComboboxSize>, default: 'md' },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostComboboxInputExposed | null>(null)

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
    } satisfies GhostComboboxInputExposed)

    return () =>
      h(
        GhostUnstyledComboboxInput,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          disabled: props.disabled,
          class: ['ghost-combobox-input', attrs.class],
          'data-themed': '',
          'data-size': props.size === 'md' ? undefined : props.size,
        },
        slots,
      )
  },
})

/** Themed {@link GhostComboboxInput} wrapper. */
export const GhostComboboxInput =
  GhostComboboxInputComponent as GhostThemedPolymorphicComponent<
    typeof GhostComboboxInputComponent,
    GhostComboboxInputElement,
    'input'
  >

export type { GhostComboboxInputElement, GhostComboboxInputExposed }
