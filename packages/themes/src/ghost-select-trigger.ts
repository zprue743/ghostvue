import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostSelectTrigger as GhostUnstyledSelectTrigger,
  type GhostSelectTriggerElement,
  type GhostSelectTriggerExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostSelectTriggerComponent = defineComponent({
  name: 'GhostSelectTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostSelectTriggerElement>,
      default: 'button',
    },
    disabled: { type: Boolean, default: false },
    /**
     * Fill the container's inline size. Without it the trigger takes its
     * content width, except in a flex column such as `GhostField`, which
     * stretches it.
     */
    block: { type: Boolean, default: false },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostSelectTriggerExposed | null>(null)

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
    } satisfies GhostSelectTriggerExposed)

    return () =>
      h(
        GhostUnstyledSelectTrigger,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          disabled: props.disabled,
          class: ['ghost-select-trigger', attrs.class],
          'data-themed': '',
          'data-block': props.block ? '' : undefined,
        },
        slots,
      )
  },
})

/** Themed {@link GhostSelectTrigger} wrapper. */
export const GhostSelectTrigger =
  GhostSelectTriggerComponent as GhostThemedComponent<
    typeof GhostSelectTriggerComponent,
    typeof GhostUnstyledSelectTrigger
  >

export type { GhostSelectTriggerElement, GhostSelectTriggerExposed }
