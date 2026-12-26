import { defineComponent, h, ref } from 'vue'

import {
  GhostSplitterHandle as GhostUnstyledSplitterHandle,
  type GhostSplitterExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostSplitterHandleComponent = defineComponent({
  name: 'GhostSplitterHandle',
  inheritAttrs: false,
  setup(_props, { attrs, slots, expose }) {
    const inner = ref<GhostSplitterExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostSplitterExposed)

    return () => h(GhostUnstyledSplitterHandle, { ...attrs, ref: inner }, slots)
  },
})

/** Themed {@link GhostSplitterHandle} wrapper. */
export const GhostSplitterHandle =
  GhostSplitterHandleComponent as GhostThemedComponent<
    typeof GhostSplitterHandleComponent,
    typeof GhostUnstyledSplitterHandle
  >
