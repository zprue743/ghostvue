import {
  defineComponent,
  shallowRef,
  useAttrs,
  type PropType,
  type SlotsType,
} from 'vue'

import {
  GhostCopyButton as GhostUnstyledCopyButton,
  type GhostCopyButtonCopySettledEvent,
  type GhostCopyButtonExposed,
  type GhostCopyButtonMessages,
  type GhostCopyButtonSlotProps,
} from '@ghostvue/vue'

import type {
  GhostButtonSize,
  GhostButtonTone,
  GhostButtonVariant,
} from './ghost-button'
import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

const GhostCopyButtonComponent = defineComponent({
  name: 'GhostCopyButton',
  inheritAttrs: false,
  props: {
    text: {
      type: [String, Function] as PropType<string | (() => string)>,
      required: true,
    },
    disabled: { type: Boolean, default: false },
    copiedDuration: { type: Number, default: 2000 },
    messages: {
      type: Object as PropType<Partial<GhostCopyButtonMessages>>,
      default: () => ({}),
    },
    variant: {
      type: String as PropType<GhostButtonVariant>,
      default: 'outline',
    },
    tone: { type: String as PropType<GhostButtonTone>, default: 'accent' },
    size: { type: String as PropType<GhostButtonSize>, default: 'md' },
    block: { type: Boolean, default: false },
    iconOnly: { type: Boolean, default: false },
  },
  emits: {
    copySettled: (event: GhostCopyButtonCopySettledEvent) =>
      typeof event === 'object',
  },
  slots: Object as SlotsType<{ default: GhostCopyButtonSlotProps }>,
  setup(props, { emit, expose, slots }) {
    const attrs = useAttrs()
    const themedScope = useThemedScopeWrapper('contents')
    const inner = shallowRef<GhostCopyButtonExposed | null>(null)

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
      copy() {
        return inner.value ? inner.value.copy() : Promise.resolve(false)
      },
    } satisfies GhostCopyButtonExposed)

    return () =>
      themedScope(
        GhostUnstyledCopyButton,
        {
          ref: inner,
          text: props.text,
          disabled: props.disabled,
          copiedDuration: props.copiedDuration,
          // Without text an icon-only button has no name of its own, so a
          // missing `aria-label` is reported instead of naming every row's
          // button "Copy".
          messages: props.iconOnly
            ? { ...props.messages, copy: '' }
            : props.messages,
          // The button recipe styles this class and the attributes below.
          class: ['ghost-button', attrs.class],
          'data-variant': props.variant === 'solid' ? undefined : props.variant,
          'data-tone': props.tone === 'accent' ? undefined : props.tone,
          'data-size': props.size === 'md' ? undefined : props.size,
          'data-block': props.block ? '' : undefined,
          'data-icon-only': props.iconOnly ? '' : undefined,
          onCopySettled: (event: GhostCopyButtonCopySettledEvent) => {
            emit('copySettled', event)
          },
        },
        slots,
      )
  },
})

/**
 * Themed copy button: the headless `GhostCopyButton` with the look and visual
 * props of the themed `GhostButton`, and a mark that shows the result.
 */
export const GhostCopyButton = GhostCopyButtonComponent as GhostThemedComponent<
  typeof GhostCopyButtonComponent,
  typeof GhostUnstyledCopyButton
>

export type {
  GhostCopyButtonCopySettledEvent,
  GhostCopyButtonExposed,
  GhostCopyButtonMessages,
}
