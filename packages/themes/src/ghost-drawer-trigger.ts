import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostDrawerTrigger as GhostUnstyledDrawerTrigger,
  type GhostDrawerTriggerElement,
  type GhostDrawerTriggerExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostDrawerTriggerComponent = defineComponent({
  name: 'GhostDrawerTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostDrawerTriggerElement>,
      default: 'button',
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostDrawerTriggerExposed | null>(null)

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
    } satisfies GhostDrawerTriggerExposed)

    return () =>
      h(
        GhostUnstyledDrawerTrigger,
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

/** Themed {@link GhostDrawerTrigger} wrapper. */
export const GhostDrawerTrigger =
  GhostDrawerTriggerComponent as GhostThemedPolymorphicComponent<
    typeof GhostDrawerTriggerComponent,
    GhostDrawerTriggerElement,
    'button'
  >

export type { GhostDrawerTriggerElement, GhostDrawerTriggerExposed }
