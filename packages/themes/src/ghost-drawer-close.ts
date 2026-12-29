import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostDrawerClose as GhostUnstyledDrawerClose,
  type GhostDrawerCloseElement,
  type GhostDrawerCloseExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostDrawerCloseComponent = defineComponent({
  name: 'GhostDrawerClose',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostDrawerCloseElement>,
      default: 'button',
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostDrawerCloseExposed | null>(null)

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
    } satisfies GhostDrawerCloseExposed)

    return () =>
      h(
        GhostUnstyledDrawerClose,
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
 * Themed {@link GhostDrawerClose} wrapper. It has no themed look of its own:
 * render it `as` `GhostButton` for a themed button.
 */
export const GhostDrawerClose =
  GhostDrawerCloseComponent as GhostThemedPolymorphicComponent<
    typeof GhostDrawerCloseComponent,
    GhostDrawerCloseElement,
    'button'
  >

export type { GhostDrawerCloseElement, GhostDrawerCloseExposed }
