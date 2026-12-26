import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostListboxOption as GhostUnstyledListboxOption,
  type GhostListboxOptionElement,
  type GhostListboxOptionExposed,
  type GhostListboxOptionSlotProps,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostListboxOptionComponent = defineComponent({
  name: 'GhostListboxOption',
  inheritAttrs: false,
  props: {
    as: {
      type: String as PropType<GhostListboxOptionElement>,
      default: 'div',
    },
    value: { type: String, required: true },
    textValue: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostListboxOptionExposed | null>(null)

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
    } satisfies GhostListboxOptionExposed)

    return () =>
      h(
        GhostUnstyledListboxOption,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          value: props.value,
          textValue: props.textValue,
          disabled: props.disabled,
          'data-themed': '',
        },
        slots as {
          default?: (slotProps: GhostListboxOptionSlotProps) => unknown
        },
      )
  },
})

/** Themed {@link GhostListboxOption} wrapper. */
export const GhostListboxOption =
  GhostListboxOptionComponent as GhostThemedPolymorphicComponent<
    typeof GhostListboxOptionComponent,
    GhostListboxOptionElement,
    'div'
  >

export type {
  GhostListboxOptionElement,
  GhostListboxOptionExposed,
  GhostListboxOptionSlotProps,
}
