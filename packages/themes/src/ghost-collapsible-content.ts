import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostCollapsibleContent as GhostUnstyledCollapsibleContent,
  type GhostCollapsibleContentElement,
  type GhostCollapsibleContentExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

/**
 * Panel frame for the themed collapsible content. `framed` (the default) draws
 * the bordered, padded panel under its trigger; `plain` draws no border,
 * radius, background, or padding, for a panel inside a surface that already
 * frames it, such as a card or a code block.
 */
export type GhostCollapsibleContentVariant = 'framed' | 'plain'

const GhostCollapsibleContentComponent = defineComponent({
  name: 'GhostCollapsibleContent',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostCollapsibleContentElement>,
      default: 'div',
    },
    disableAnimation: {
      type: Boolean,
      default: false,
    },
    lazy: {
      type: Boolean,
      default: false,
    },
    variant: {
      type: String as PropType<GhostCollapsibleContentVariant>,
      default: 'framed',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostCollapsibleContentExposed | null>(null)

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
    } satisfies GhostCollapsibleContentExposed)

    return () =>
      h(
        GhostUnstyledCollapsibleContent,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          disableAnimation: props.disableAnimation,
          lazy: props.lazy,
          'data-variant':
            props.variant === 'framed' ? undefined : props.variant,
        },
        slots,
      )
  },
})

/**
 * Themed {@link GhostCollapsibleContent} wrapper. `variant` is visual only: it
 * renders `data-variant="plain"` (omitted for `framed`) and leaves disclosure
 * state, `hidden` timing, and the height motion to the headless panel.
 */
export const GhostCollapsibleContent =
  GhostCollapsibleContentComponent as GhostThemedComponent<
    typeof GhostCollapsibleContentComponent,
    typeof GhostUnstyledCollapsibleContent
  >

export type { GhostCollapsibleContentElement, GhostCollapsibleContentExposed }
