import { defineComponent, ref } from 'vue'

import {
  GhostColorPickerPanel as GhostUnstyledColorPickerPanel,
  type GhostColorPickerPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'
import { useThemedScopeWrapper } from './themed-scope-wrapper'

const GhostColorPickerPanelComponent = defineComponent({
  name: 'GhostColorPickerPanel',
  inheritAttrs: false,
  setup(_props, { expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostColorPickerPartExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostColorPickerPartExposed)

    return () => themedScope(GhostUnstyledColorPickerPanel, { ref: inner })
  },
})

/** Themed swatches, color area, sliders and hex field of GhostColorPicker. */
export const GhostColorPickerPanel =
  GhostColorPickerPanelComponent as GhostThemedComponent<
    typeof GhostColorPickerPanelComponent,
    typeof GhostUnstyledColorPickerPanel
  >
