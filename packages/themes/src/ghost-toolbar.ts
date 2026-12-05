import { defineComponent, ref } from 'vue'

import {
  GhostToolbar as GhostUnstyledToolbar,
  type GhostToolbarExposed,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

const GhostToolbarComponent = defineComponent({
  name: 'GhostToolbar',
  inheritAttrs: false,
  setup(_props, { slots, expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostToolbarExposed | null>(null)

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
    } satisfies GhostToolbarExposed)

    return () => themedScope(GhostUnstyledToolbar, { ref: inner }, slots)
  },
})

/** Themed wrapper: layout via instance-scoped CSS. Behavior stays unstyled. */
export const GhostToolbar = GhostToolbarComponent as GhostThemedComponent<
  typeof GhostToolbarComponent,
  typeof GhostUnstyledToolbar
>

export type { GhostToolbarExposed }
