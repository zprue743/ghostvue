import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostContextMenuTrigger as GhostUnstyledContextMenuTrigger,
  type GhostContextMenuFocusTarget,
  type GhostContextMenuTriggerElement,
  type GhostContextMenuTriggerExposed,
} from '@ghostvue/vue'

/** Themed {@link GhostContextMenuTrigger} wrapper. */
export const GhostContextMenuTrigger = defineComponent({
  name: 'GhostContextMenuTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostContextMenuTriggerElement>,
      // Resolved in render: a native button stays focusable without a
      // tabindex, so descendant mode defaults to a passive `div` instead.
      default: undefined,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    focusTarget: {
      type: String as PropType<GhostContextMenuFocusTarget>,
      default: 'self',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostContextMenuTriggerExposed | null>(null)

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
    } satisfies GhostContextMenuTriggerExposed)

    return () =>
      h(
        GhostUnstyledContextMenuTrigger,
        {
          ...attrs,
          ref: inner,
          as:
            props.as ?? (props.focusTarget === 'descendant' ? 'div' : 'button'),
          disabled: props.disabled,
          focusTarget: props.focusTarget,
        },
        slots,
      )
  },
})

export type {
  GhostContextMenuFocusTarget,
  GhostContextMenuTriggerElement,
  GhostContextMenuTriggerExposed,
}
