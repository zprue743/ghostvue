import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostTooltipTrigger as GhostUnstyledTooltipTrigger,
  type GhostTooltipTriggerElement,
  type GhostTooltipTriggerExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostTooltipTriggerComponent = defineComponent({
  name: 'GhostTooltipTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostTooltipTriggerElement>,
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
    const inner = ref<GhostTooltipTriggerExposed | null>(null)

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
    } satisfies GhostTooltipTriggerExposed)

    return () =>
      h(
        GhostUnstyledTooltipTrigger,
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

/** Themed {@link GhostTooltipTrigger} wrapper. */
export const GhostTooltipTrigger =
  GhostTooltipTriggerComponent as GhostThemedPolymorphicComponent<
    typeof GhostTooltipTriggerComponent,
    GhostTooltipTriggerElement,
    'button'
  >

export type { GhostTooltipTriggerElement, GhostTooltipTriggerExposed }
