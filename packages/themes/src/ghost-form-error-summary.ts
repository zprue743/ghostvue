import {
  defineComponent,
  getCurrentInstance,
  ref,
  type PropType,
  type SlotsType,
} from 'vue'

import {
  GhostFormErrorSummary as GhostUnstyledFormErrorSummary,
  type GhostFormErrorSummaryExposed,
  type GhostFormErrorSummaryHeadingLevel,
  type GhostFormErrorSummaryItem,
  type GhostFormErrorSummaryMessages,
  type GhostFormErrorSummarySelectPayload,
  type GhostFormErrorSummarySlotProps,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

const GhostFormErrorSummaryComponent = defineComponent({
  name: 'GhostFormErrorSummary',
  inheritAttrs: false,
  props: {
    headingLevel: {
      type: Number as PropType<GhostFormErrorSummaryHeadingLevel>,
      default: 2,
    },
    focusOnSubmit: { type: Boolean, default: true },
    messages: {
      type: Object as PropType<
        Partial<GhostFormErrorSummaryMessages> | undefined
      >,
      default: undefined,
    },
  },
  emits: {
    select: (payload: GhostFormErrorSummarySelectPayload) =>
      typeof payload === 'object',
  },
  slots: Object as SlotsType<{
    /** Replaces the list. */
    default?: (slotProps: GhostFormErrorSummarySlotProps) => unknown
  }>,
  setup(props, { emit, expose, slots }) {
    const themedScope = useThemedScopeWrapper('contents')
    const instance = getCurrentInstance()
    const inner = ref<GhostFormErrorSummaryExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus(options?: FocusOptions) {
        inner.value?.focus(options)
      },
      focusItem(path: string) {
        return inner.value?.focusItem(path) ?? false
      },
    } satisfies GhostFormErrorSummaryExposed)

    return () =>
      themedScope(
        GhostUnstyledFormErrorSummary,
        {
          ref: inner,
          headingLevel: props.headingLevel,
          focusOnSubmit: props.focusOnSubmit,
          messages: props.messages,
          // The headless summary renders buttons only when someone listens.
          ...(instance?.vnode.props?.['onSelect']
            ? {
                onSelect: (payload: GhostFormErrorSummarySelectPayload) => {
                  emit('select', payload)
                },
              }
            : {}),
        },
        slots,
      )
  },
})

/** Themed wrapper: a danger box with the list of links. */
export const GhostFormErrorSummary =
  GhostFormErrorSummaryComponent as GhostThemedComponent<
    typeof GhostFormErrorSummaryComponent,
    typeof GhostUnstyledFormErrorSummary
  >

export type {
  GhostFormErrorSummaryExposed,
  GhostFormErrorSummaryHeadingLevel,
  GhostFormErrorSummaryItem,
  GhostFormErrorSummaryMessages,
  GhostFormErrorSummarySelectPayload,
  GhostFormErrorSummarySlotProps,
}
