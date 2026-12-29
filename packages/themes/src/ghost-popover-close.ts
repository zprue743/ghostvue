import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostPopoverClose as GhostUnstyledPopoverClose,
  type GhostPopoverCloseElement,
  type GhostPopoverCloseExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostPopoverCloseComponent = defineComponent({
  name: 'GhostPopoverClose',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostPopoverCloseElement>,
      default: 'button',
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostPopoverCloseExposed | null>(null)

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
    } satisfies GhostPopoverCloseExposed)

    return () =>
      h(
        GhostUnstyledPopoverClose,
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

/**
 * Themed {@link GhostPopoverClose} wrapper. It has no themed look of its own:
 * render it `as` `GhostButton` for a themed button.
 */
export const GhostPopoverClose =
  GhostPopoverCloseComponent as GhostThemedPolymorphicComponent<
    typeof GhostPopoverCloseComponent,
    GhostPopoverCloseElement,
    'button'
  >

export type { GhostPopoverCloseElement, GhostPopoverCloseExposed }
