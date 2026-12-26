import { defineComponent, shallowRef } from 'vue'

import {
  GhostPromptComposerSubmit as GhostUnstyledPromptComposerSubmit,
  type GhostPromptComposerSubmitExposed,
  type GhostPromptComposerSubmitProps,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'
import { useThemedScopeWrapper } from './themed-scope-wrapper'

const GhostPromptComposerSubmitComponent = defineComponent({
  name: 'GhostPromptComposerSubmit',
  inheritAttrs: false,
  setup(_props, { expose, slots }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = shallowRef<GhostPromptComposerSubmitExposed | null>(null)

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
    } satisfies GhostPromptComposerSubmitExposed)

    return () =>
      themedScope(GhostUnstyledPromptComposerSubmit, { ref: inner }, slots)
  },
})

/** Themed {@link GhostPromptComposerSubmit}: the solid accent button. */
export const GhostPromptComposerSubmit =
  GhostPromptComposerSubmitComponent as GhostThemedComponent<
    typeof GhostPromptComposerSubmitComponent,
    typeof GhostUnstyledPromptComposerSubmit
  >

export type { GhostPromptComposerSubmitExposed, GhostPromptComposerSubmitProps }
