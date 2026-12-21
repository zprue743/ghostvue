import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostAccordion as GhostUnstyledAccordion,
  type GhostAccordionContentElement,
  type GhostAccordionContentExposed,
  type GhostAccordionExposed,
  type GhostAccordionHeadingLevel,
  type GhostAccordionItemProps,
  type GhostAccordionTriggerElement,
  type GhostAccordionTriggerExposed,
  type GhostAccordionType,
  type GhostAccordionValue,
} from '@ghostvue/vue'

const GhostAccordionComponent = defineComponent({
  name: 'GhostAccordion',
  inheritAttrs: false,
  props: {
    type: {
      type: String as PropType<GhostAccordionType>,
      default: 'single',
    },
    collapsible: {
      type: Boolean,
      default: false,
    },
    modelValue: {
      type: [String, Array] as PropType<GhostAccordionValue>,
      default: undefined,
    },
    defaultValue: {
      type: [String, Array] as PropType<GhostAccordionValue>,
      default: undefined,
    },
    headingLevel: {
      type: Number as PropType<GhostAccordionHeadingLevel>,
      default: 3,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['update:modelValue'],
  setup(props, { attrs, emit, slots, expose }) {
    const inner = ref<GhostAccordionExposed | null>(null)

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
    } satisfies GhostAccordionExposed)

    return () =>
      h(
        GhostUnstyledAccordion,
        {
          ...attrs,
          ref: inner,
          type: props.type,
          collapsible: props.collapsible,
          modelValue: props.modelValue,
          defaultValue: props.defaultValue,
          headingLevel: props.headingLevel,
          disabled: props.disabled,
          // Visual opt-in for ghost-accordion.css; behavior hooks stay unstyled.
          'data-themed': '',
          'onUpdate:modelValue': (next: GhostAccordionValue) => {
            emit('update:modelValue', next)
          },
        },
        slots,
      )
  },
})

/**
 * Themed {@link GhostAccordion} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostAccordion = GhostAccordionComponent as GhostThemedComponent<
  typeof GhostAccordionComponent,
  typeof GhostUnstyledAccordion
>

export { GhostAccordionItem } from './ghost-accordion-item'
import type { GhostThemedComponent } from './themed-component'
export { GhostAccordionTrigger } from './ghost-accordion-trigger'
export { GhostAccordionContent } from './ghost-accordion-content'

export type {
  GhostAccordionContentElement,
  GhostAccordionContentExposed,
  GhostAccordionExposed,
  GhostAccordionHeadingLevel,
  GhostAccordionItemProps,
  GhostAccordionTriggerElement,
  GhostAccordionTriggerExposed,
  GhostAccordionType,
  GhostAccordionValue,
}
