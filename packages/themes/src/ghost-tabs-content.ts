import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostTabsContent as GhostUnstyledTabsContent,
  type GhostTabsContentElement,
  type GhostTabsContentExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

/**
 * Panel frame for the themed tab panel. `framed` (the default) draws the
 * raised, bordered, padded panel; `plain` draws no border, radius, background,
 * or padding, for a panel inside a surface that already frames it, such as a
 * card or a code block.
 */
export type GhostTabsContentVariant = 'framed' | 'plain'

const GhostTabsContentComponent = defineComponent({
  name: 'GhostTabsContent',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostTabsContentElement>,
      default: 'div',
    },
    value: {
      type: String,
      required: true,
    },
    lazy: {
      type: Boolean,
      default: false,
    },
    variant: {
      type: String as PropType<GhostTabsContentVariant>,
      default: 'framed',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostTabsContentExposed | null>(null)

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
    } satisfies GhostTabsContentExposed)

    return () =>
      h(
        GhostUnstyledTabsContent,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          value: props.value,
          lazy: props.lazy,
          'data-themed': '',
          'data-variant':
            props.variant === 'framed' ? undefined : props.variant,
        },
        slots,
      )
  },
})

/**
 * Themed {@link GhostTabsContent} wrapper. `variant` is visual only: it
 * renders `data-variant="plain"` (omitted for `framed`) and leaves the
 * tabpanel role, tab stop, and focus ring to the headless panel and theme.
 */
export const GhostTabsContent =
  GhostTabsContentComponent as GhostThemedComponent<
    typeof GhostTabsContentComponent,
    typeof GhostUnstyledTabsContent
  >

export type { GhostTabsContentElement, GhostTabsContentExposed }
