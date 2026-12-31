import { defineComponent, shallowRef, type PropType, type SlotsType } from 'vue'

import {
  GhostToolCall as GhostUnstyledToolCall,
  type GhostToolCallDecideEvent,
  type GhostToolCallDecision,
  type GhostToolCallExposed,
  type GhostToolCallMessages,
  type GhostToolCallProps,
  type GhostToolCallSlots,
  type GhostToolCallStatus,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'
import { useThemedScopeWrapper } from './themed-scope-wrapper'

type SlotProps<Name extends keyof GhostToolCallSlots> = Parameters<
  NonNullable<GhostToolCallSlots[Name]>
>[0]

/** A prop that takes any value, so Vue has no type to check. */
const payload = { type: null, default: undefined } as unknown as {
  type: PropType<unknown>
}

const GhostToolCallComponent = defineComponent({
  name: 'GhostToolCall',
  inheritAttrs: false,
  props: {
    callId: { type: String, required: true },
    name: { type: String, required: true },
    status: {
      type: String as PropType<GhostToolCallStatus>,
      default: 'pending',
    },
    input: payload,
    output: payload,
    open: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
    defaultOpen: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
    messages: {
      type: Object as PropType<Partial<GhostToolCallMessages>>,
      default: () => ({}),
    },
  },
  emits: {
    decide: (event: GhostToolCallDecideEvent) => typeof event === 'object',
    'update:open': (open: boolean) => typeof open === 'boolean',
  },
  slots: Object as SlotsType<{
    label: SlotProps<'label'>
    input: SlotProps<'input'>
    output: SlotProps<'output'>
    approval: SlotProps<'approval'>
    footer: SlotProps<'footer'>
  }>,
  setup(props, { emit, expose, slots }) {
    const themedScope = useThemedScopeWrapper('code-block')
    const inner = shallowRef<GhostToolCallExposed | null>(null)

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
    } satisfies GhostToolCallExposed)

    return () =>
      themedScope(
        GhostUnstyledToolCall,
        {
          ...props,
          ref: inner,
          'data-themed': '',
          onDecide: (event: GhostToolCallDecideEvent) => {
            emit('decide', event)
          },
          'onUpdate:open': (open: boolean) => {
            emit('update:open', open)
          },
        },
        slots,
      )
  },
})

/**
 * A compact disclosure with a status badge. Approval requests have their own
 * surface, a solid Approve and an outline Reject. Same API as the headless component.
 *
 * Wrapped in a block `div.ghost-themed-scope` like `GhostCodeBlock`, so its
 * code blocks and buttons get their recipes; `class` and other attributes land
 * on the tool call's root.
 */
export const GhostToolCall = GhostToolCallComponent as GhostThemedComponent<
  typeof GhostToolCallComponent,
  typeof GhostUnstyledToolCall
>

export type {
  GhostToolCallDecideEvent,
  GhostToolCallDecision,
  GhostToolCallExposed,
  GhostToolCallMessages,
  GhostToolCallProps,
  GhostToolCallSlots,
  GhostToolCallStatus,
}
