import { defineComponent, ref } from 'vue'

import {
  GhostSplitter as GhostUnstyledSplitter,
  type GhostSplitterExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'
import { useThemedScopeWrapper } from './themed-scope-wrapper'

const GhostSplitterComponent = defineComponent({
  name: 'GhostSplitter',
  inheritAttrs: false,
  setup(_props, { slots, expose }) {
    // No box of its own, so a height set on the splitter resolves against the
    // app's element.
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostSplitterExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostSplitterExposed)

    return () => themedScope(GhostUnstyledSplitter, { ref: inner }, slots)
  },
})

/** Themed {@link GhostSplitter}: two panels with a line between them to drag. */
export const GhostSplitter = GhostSplitterComponent as GhostThemedComponent<
  typeof GhostSplitterComponent,
  typeof GhostUnstyledSplitter
>

export type { GhostSplitterExposed }
