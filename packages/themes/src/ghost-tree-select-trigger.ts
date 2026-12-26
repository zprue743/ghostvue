import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostTreeSelectTrigger as GhostUnstyledTreeSelectTrigger,
  type GhostTreeSelectPartExposed,
  type GhostTreeSelectTriggerElement,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

/** Height, label size and padding of the trigger. Omitting it selects `md`. */
export type GhostTreeSelectTriggerSize = 'sm' | 'md' | 'lg'

const GhostTreeSelectTriggerComponent = defineComponent({
  name: 'GhostTreeSelectTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostTreeSelectTriggerElement>,
      default: 'button',
    },
    disabled: { type: Boolean, default: false },
    /** Fills the container's inline size. */
    block: { type: Boolean, default: false },
    size: {
      type: String as PropType<GhostTreeSelectTriggerSize>,
      default: 'md',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostTreeSelectPartExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostTreeSelectPartExposed)

    return () =>
      h(
        GhostUnstyledTreeSelectTrigger,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          disabled: props.disabled,
          // The recipe of GhostSelectTrigger, with its default open mark.
          class: ['ghost-select-trigger', attrs.class],
          'data-themed': '',
          'data-block': props.block ? '' : undefined,
          // CSS treats a missing attribute as the default (md).
          'data-size': props.size === 'md' ? undefined : props.size,
        },
        slots,
      )
  },
})

/** Themed closed field of GhostTreeSelect. It looks like GhostSelectTrigger. */
export const GhostTreeSelectTrigger =
  GhostTreeSelectTriggerComponent as GhostThemedPolymorphicComponent<
    typeof GhostTreeSelectTriggerComponent,
    GhostTreeSelectTriggerElement,
    'button'
  >
