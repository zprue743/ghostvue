import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostHoverCardTrigger as GhostUnstyledHoverCardTrigger,
  type GhostHoverCardTriggerElement,
  type GhostHoverCardTriggerExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostHoverCardTriggerComponent = defineComponent({
  name: 'GhostHoverCardTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostHoverCardTriggerElement>,
      default: 'button',
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    triggerValue: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostHoverCardTriggerExposed | null>(null)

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
    } satisfies GhostHoverCardTriggerExposed)

    return () =>
      h(
        GhostUnstyledHoverCardTrigger,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          disabled: props.disabled,
          triggerValue: props.triggerValue,
        },
        slots,
      )
  },
})

/** Themed {@link GhostHoverCardTrigger} wrapper. */
export const GhostHoverCardTrigger =
  GhostHoverCardTriggerComponent as GhostThemedPolymorphicComponent<
    typeof GhostHoverCardTriggerComponent,
    GhostHoverCardTriggerElement,
    'button'
  >

export type { GhostHoverCardTriggerElement, GhostHoverCardTriggerExposed }
