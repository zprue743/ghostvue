import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostAccordionTrigger as GhostUnstyledAccordionTrigger,
  type GhostAccordionTriggerElement,
  type GhostAccordionTriggerExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostAccordionTriggerComponent = defineComponent({
  name: 'GhostAccordionTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<string | object>,
      default: 'button',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostAccordionTriggerExposed | null>(null)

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
    } satisfies GhostAccordionTriggerExposed)

    return () =>
      h(
        GhostUnstyledAccordionTrigger,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          'data-themed': '',
        },
        slots,
      )
  },
})

/** Themed {@link GhostAccordionTrigger} wrapper. */
export const GhostAccordionTrigger =
  GhostAccordionTriggerComponent as GhostThemedPolymorphicComponent<
    typeof GhostAccordionTriggerComponent,
    GhostAccordionTriggerElement,
    'button'
  >
