import {
  defineComponent,
  h,
  shallowRef,
  type PropType,
  type SlotsType,
} from 'vue'

import {
  GhostReasoning as GhostUnstyledReasoning,
  type GhostReasoningExposed,
  type GhostReasoningMessages,
  type GhostReasoningProps,
  type GhostReasoningSlotProps,
  type GhostReasoningStatus,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostReasoningComponent = defineComponent({
  name: 'GhostReasoning',
  inheritAttrs: false,
  props: {
    status: {
      type: String as PropType<GhostReasoningStatus>,
      default: 'complete',
    },
    open: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
    defaultOpen: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
    collapseOnComplete: { type: Boolean, default: true },
    messages: {
      type: Object as PropType<Partial<GhostReasoningMessages>>,
      default: () => ({}),
    },
  } satisfies Record<keyof GhostReasoningProps, unknown>,
  emits: {
    'update:open': (open: boolean) => typeof open === 'boolean',
  },
  slots: Object as SlotsType<{
    default: GhostReasoningSlotProps
    label: GhostReasoningSlotProps
  }>,
  setup(props, { attrs, emit, expose, slots }) {
    const inner = shallowRef<GhostReasoningExposed | null>(null)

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
    } satisfies GhostReasoningExposed)

    return () =>
      h(
        GhostUnstyledReasoning,
        {
          ...attrs,
          ...props,
          ref: inner,
          'data-themed': '',
          'onUpdate:open': (open: boolean) => {
            emit('update:open', open)
          },
        },
        slots,
      )
  },
})

/**
 * Themed progress summaries: quiet text, a rule beside the content, a chevron,
 * and a pulsing label while streaming. Same API as the headless component;
 * `data-themed` on the root scopes the recipe, so there is no wrapper element.
 */
export const GhostReasoning = GhostReasoningComponent as GhostThemedComponent<
  typeof GhostReasoningComponent,
  typeof GhostUnstyledReasoning
>

export type {
  GhostReasoningExposed,
  GhostReasoningMessages,
  GhostReasoningProps,
  GhostReasoningSlotProps,
  GhostReasoningStatus,
}
