import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostDatePickerTrigger as GhostUnstyledDatePickerTrigger,
  type GhostDatePickerPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

/**
 * Height and minimum width, read from `control.size.*`. Omitting it selects
 * `md`. The input beside the trigger takes its own `size`.
 */
export type GhostDatePickerTriggerSize = 'sm' | 'md' | 'lg'

const GhostDatePickerTriggerComponent = defineComponent({
  name: 'GhostDatePickerTrigger',
  inheritAttrs: false,
  props: {
    size: {
      type: String as PropType<GhostDatePickerTriggerSize>,
      default: 'md',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostDatePickerPartExposed | null>(null)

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
    } satisfies GhostDatePickerPartExposed)

    return () =>
      h(
        GhostUnstyledDatePickerTrigger,
        {
          ...attrs,
          ref: inner,
          'data-themed': '',
          // CSS treats a missing attribute as the default (md).
          'data-size': props.size === 'md' ? undefined : props.size,
        },
        slots,
      )
  },
})

/** Themed {@link GhostDatePickerTrigger}: icon button recipe via `data-themed`. */
export const GhostDatePickerTrigger =
  GhostDatePickerTriggerComponent as GhostThemedComponent<
    typeof GhostDatePickerTriggerComponent,
    typeof GhostUnstyledDatePickerTrigger
  >

export type { GhostDatePickerPartExposed }
