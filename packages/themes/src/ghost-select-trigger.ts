import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostSelectTrigger as GhostUnstyledSelectTrigger,
  type GhostSelectTriggerElement,
  type GhostSelectTriggerExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

/**
 * Trigger height, minimum width, label size and padding, read from
 * `control.size.*`. Omitting it selects `md`, matching a `GhostButton` or
 * `GhostInput` of the same size. The open listbox does not change.
 */
export type GhostSelectTriggerSize = 'sm' | 'md' | 'lg'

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
    /**
     * Consumed by the wrapper and rendered as `data-size`. It is not forwarded
     * to a component `as` host, even one that declares its own `size` prop.
     */
    size: { type: String as PropType<GhostSelectTriggerSize>, default: 'md' },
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
          'data-size': props.size === 'md' ? undefined : props.size,
        },
        slots,
      )
  },
})

/** Themed {@link GhostSelectTrigger} wrapper. */
export const GhostSelectTrigger =
  GhostSelectTriggerComponent as GhostThemedPolymorphicComponent<
    typeof GhostSelectTriggerComponent,
    GhostSelectTriggerElement,
    'button'
  >

export type { GhostSelectTriggerElement, GhostSelectTriggerExposed }
