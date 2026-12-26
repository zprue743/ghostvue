import { defineComponent, shallowRef } from 'vue'

import {
  GhostPromptComposerStop as GhostUnstyledPromptComposerStop,
  type GhostPromptComposerStopExposed,
  type GhostPromptComposerStopProps,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'
import { useThemedScopeWrapper } from './themed-scope-wrapper'

const GhostPromptComposerStopComponent = defineComponent({
  name: 'GhostPromptComposerStop',
  inheritAttrs: false,
  setup(_props, { expose, slots }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = shallowRef<GhostPromptComposerStopExposed | null>(null)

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
    } satisfies GhostPromptComposerStopExposed)

    return () =>
      themedScope(
        GhostUnstyledPromptComposerStop,
        { ref: inner, 'data-variant': 'outline', 'data-tone': 'neutral' },
        slots,
      )
  },
})

/** Themed {@link GhostPromptComposerStop}: the outline neutral button. */
export const GhostPromptComposerStop =
  GhostPromptComposerStopComponent as GhostThemedComponent<
    typeof GhostPromptComposerStopComponent,
    typeof GhostUnstyledPromptComposerStop
  >

export type { GhostPromptComposerStopExposed, GhostPromptComposerStopProps }
