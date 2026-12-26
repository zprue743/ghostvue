import { defineComponent, h, ref } from 'vue'

import {
  GhostTimePickerTrigger as GhostUnstyledTimePickerTrigger,
  type GhostTimePickerPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostTimePickerTriggerComponent = defineComponent({
  name: 'GhostTimePickerTrigger',
  inheritAttrs: false,
  setup(_props, { attrs, slots, expose }) {
    const inner = ref<GhostTimePickerPartExposed | null>(null)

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
    } satisfies GhostTimePickerPartExposed)

    return () =>
      h(
        GhostUnstyledTimePickerTrigger,
        { ...attrs, ref: inner, 'data-themed': '' },
        slots,
      )
  },
})

/** Themed {@link GhostTimePickerTrigger}: icon button recipe via `data-themed`. */
export const GhostTimePickerTrigger =
  GhostTimePickerTriggerComponent as GhostThemedComponent<
    typeof GhostTimePickerTriggerComponent,
    typeof GhostUnstyledTimePickerTrigger
  >

export type { GhostTimePickerPartExposed }
