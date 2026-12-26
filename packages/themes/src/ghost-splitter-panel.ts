import { defineComponent, h, ref } from 'vue'

import {
  GhostSplitterPanel as GhostUnstyledSplitterPanel,
  type GhostSplitterExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostSplitterPanelComponent = defineComponent({
  name: 'GhostSplitterPanel',
  inheritAttrs: false,
  setup(_props, { attrs, slots, expose }) {
    const inner = ref<GhostSplitterExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostSplitterExposed)

    // `side` arrives in attrs, and the headless panel requires it.
    return () =>
      h(GhostUnstyledSplitterPanel as never, { ...attrs, ref: inner }, slots)
  },
})

/** Themed {@link GhostSplitterPanel} wrapper. */
export const GhostSplitterPanel =
  GhostSplitterPanelComponent as GhostThemedComponent<
    typeof GhostSplitterPanelComponent,
    typeof GhostUnstyledSplitterPanel
  >
