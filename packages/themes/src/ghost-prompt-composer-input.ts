import { defineComponent, shallowRef, type PropType } from 'vue'

import {
  GhostPromptComposerInput as GhostUnstyledPromptComposerInput,
  type GhostPromptComposerInputExposed,
  type GhostPromptComposerInputProps,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'
import { useThemedScopeWrapper } from './themed-scope-wrapper'

const GhostPromptComposerInputComponent = defineComponent({
  name: 'GhostPromptComposerInput',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    defaultValue: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    readonly: { type: Boolean, default: false },
    rows: { type: Number, default: 1 },
    maxRows: { type: Number, default: 8 },
    autoResize: { type: Boolean, default: true },
    submitOnEnter: { type: Boolean, default: true },
  } satisfies Record<keyof GhostPromptComposerInputProps, unknown>,
  emits: {
    'update:modelValue': (value: string) => typeof value === 'string',
  },
  setup(props, { emit, expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = shallowRef<GhostPromptComposerInputExposed | null>(null)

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
    } satisfies GhostPromptComposerInputExposed)

    return () =>
      themedScope(GhostUnstyledPromptComposerInput, {
        ...props,
        ref: inner,
        'onUpdate:modelValue': (value: string) => {
          emit('update:modelValue', value)
        },
      })
  },
})

/** Themed {@link GhostPromptComposerInput}: a text area without its own frame. */
export const GhostPromptComposerInput =
  GhostPromptComposerInputComponent as GhostThemedComponent<
    typeof GhostPromptComposerInputComponent,
    typeof GhostUnstyledPromptComposerInput
  >

export type { GhostPromptComposerInputExposed, GhostPromptComposerInputProps }
