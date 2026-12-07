import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostPopoverTrigger as GhostUnstyledPopoverTrigger,
  type GhostPopoverTriggerElement,
  type GhostPopoverTriggerExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostPopoverTriggerComponent = defineComponent({
  name: 'GhostPopoverTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostPopoverTriggerElement>,
      default: 'button',
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostPopoverTriggerExposed | null>(null)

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
    } satisfies GhostPopoverTriggerExposed)

    return () =>
      h(
        GhostUnstyledPopoverTrigger,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          disabled: props.disabled,
        },
        slots,
      )
  },
})

/** Themed {@link GhostPopoverTrigger} wrapper. */
export const GhostPopoverTrigger =
  GhostPopoverTriggerComponent as GhostThemedPolymorphicComponent<
    typeof GhostPopoverTriggerComponent,
    GhostPopoverTriggerElement,
    'button'
  >

export type { GhostPopoverTriggerElement, GhostPopoverTriggerExposed }
