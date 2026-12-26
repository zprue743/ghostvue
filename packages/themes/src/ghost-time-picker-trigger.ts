import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostTimePickerTrigger as GhostUnstyledTimePickerTrigger,
  type GhostTimePickerPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

/**
 * Height and minimum width, read from `control.size.*`. Omitting it selects
 * `md`. The input beside the trigger takes its own `size`.
 */
export type GhostTimePickerTriggerSize = 'sm' | 'md' | 'lg'

const GhostTimePickerTriggerComponent = defineComponent({
  name: 'GhostTimePickerTrigger',
  inheritAttrs: false,
  props: {
    size: {
      type: String as PropType<GhostTimePickerTriggerSize>,
      default: 'md',
    },
  },
  setup(props, { attrs, slots, expose }) {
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

/** Themed {@link GhostTimePickerTrigger}: icon button recipe via `data-themed`. */
export const GhostTimePickerTrigger =
  GhostTimePickerTriggerComponent as GhostThemedComponent<
    typeof GhostTimePickerTriggerComponent,
    typeof GhostUnstyledTimePickerTrigger
  >

export type { GhostTimePickerPartExposed }
