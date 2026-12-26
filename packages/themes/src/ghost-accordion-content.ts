import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostAccordionContent as GhostUnstyledAccordionContent,
  type GhostAccordionContentExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostAccordionContentComponent = defineComponent({
  name: 'GhostAccordionContent',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object] as PropType<string | object>,
      default: 'div',
    },
    disableAnimation: { type: Boolean, default: false },
    lazy: { type: Boolean, default: false },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostAccordionContentExposed | null>(null)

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
    } satisfies GhostAccordionContentExposed)

    return () =>
      h(
        GhostUnstyledAccordionContent,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          disableAnimation: props.disableAnimation,
          lazy: props.lazy,
          'data-themed': '',
        },
        slots,
      )
  },
})

/** Themed {@link GhostAccordionContent} wrapper. */
export const GhostAccordionContent =
  GhostAccordionContentComponent as GhostThemedComponent<
    typeof GhostAccordionContentComponent,
    typeof GhostUnstyledAccordionContent
  >
