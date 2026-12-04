import {
  defineComponent,
  h,
  shallowRef,
  type PropType,
  type SlotsType,
  type VNode,
} from 'vue'

import {
  GhostCodeBlock as GhostUnstyledCodeBlock,
  type GhostClipboardState,
  type GhostCodeBlockCopySettledEvent,
  type GhostCodeBlockEmits,
  type GhostCodeBlockExposed,
  type GhostCodeBlockMessages,
  type GhostCodeBlockProps,
} from '@ghostvue/vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import type { GhostThemedComponent } from './themed-component'

/*
 * Runtime slot types for SlotsType. Declared here instead of reusing
 * GhostCodeBlockSlots because SlotsType wants each slot's props object, not
 * the slot function.
 */
interface ThemedCodeBlockSlots {
  default: Record<string, never>
  title: Record<string, never>
  actions: { copy: () => Promise<boolean>; state: GhostClipboardState }
  copy: { state: GhostClipboardState }
}

const GhostCodeBlockComponent = defineComponent({
  name: 'GhostCodeBlock',
  inheritAttrs: false,
  props: {
    code: { type: String, required: true as const },
    copyText: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    title: { type: String as PropType<string | undefined>, default: undefined },
    language: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    copyable: { type: Boolean, default: true },
    foldLines: {
      type: Number as PropType<number | undefined>,
      default: undefined,
    },
    expanded: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
    defaultExpanded: { type: Boolean, default: false },
    copiedDuration: { type: Number, default: 2000 },
    messages: {
      type: Object as PropType<Partial<GhostCodeBlockMessages>>,
      default: () => ({}),
    },
  } satisfies Record<keyof GhostCodeBlockProps, unknown>,
  emits: {
    'update:expanded': (expanded: boolean) => typeof expanded === 'boolean',
    copySettled: (event: GhostCodeBlockCopySettledEvent) =>
      typeof event === 'object',
  } satisfies Record<keyof GhostCodeBlockEmits, unknown>,
  slots: Object as SlotsType<ThemedCodeBlockSlots>,
  setup(props, { attrs, emit, expose, slots }) {
    const scopeAttrs = useConsumerScopeAttrs()
    const inner = shallowRef<GhostCodeBlockExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      copy() {
        return inner.value ? inner.value.copy() : Promise.resolve(false)
      },
    } satisfies GhostCodeBlockExposed)

    return () =>
      h('div', { class: 'ghost-themed-scope' }, [
        h(
          GhostUnstyledCodeBlock,
          {
            ...attrs,
            ...scopeAttrs(),
            ref: inner,
            code: props.code,
            copyText: props.copyText,
            title: props.title,
            language: props.language,
            copyable: props.copyable,
            foldLines: props.foldLines,
            // Forward only when bound, so the headless component stays
            // uncontrolled and reads defaultExpanded.
            ...(props.expanded === undefined
              ? {}
              : { expanded: props.expanded }),
            defaultExpanded: props.defaultExpanded,
            copiedDuration: props.copiedDuration,
            messages: props.messages,
            'onUpdate:expanded': (expanded: boolean) => {
              emit('update:expanded', expanded)
            },
            onCopySettled: (event: GhostCodeBlockCopySettledEvent) => {
              emit('copySettled', event)
            },
          },
          slots as Record<string, (...args: never[]) => VNode[]>,
        ),
      ])
  },
})

/**
 * Themed code block: surface, border, header, quiet Copy and fold buttons,
 * the copied check, the failure text and the collapsed fade, on top of the
 * headless `GhostCodeBlock`. Same props, events, slots and exposed members;
 * behavior and accessibility stay on the headless component.
 *
 * Wrapped in a block `div.ghost-themed-scope` (like `GhostTable`); `class`
 * and other attributes land on the code block root, which also gets the
 * parent's `<style scoped>` id so scoped rules on `class` match.
 */
export const GhostCodeBlock = GhostCodeBlockComponent as GhostThemedComponent<
  typeof GhostCodeBlockComponent,
  typeof GhostUnstyledCodeBlock
>

export type {
  GhostClipboardState,
  GhostCodeBlockCopySettledEvent,
  GhostCodeBlockExposed,
  GhostCodeBlockMessages,
}
