import { defineComponent, h, ref } from 'vue'

import {
  GhostDataTableColumnResizer as GhostUnstyledDataTableColumnResizer,
  type GhostDataTableColumnResizerExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostDataTableColumnResizerComponent = defineComponent({
  name: 'GhostDataTableColumnResizer',
  inheritAttrs: false,
  setup(_props, { attrs, slots, expose }) {
    const inner = ref<GhostDataTableColumnResizerExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostDataTableColumnResizerExposed)

    return () =>
      h(
        GhostUnstyledDataTableColumnResizer as never,
        { ...attrs, ref: inner },
        slots,
      )
  },
})

/** Themed {@link GhostDataTableColumnResizer} wrapper. */
export const GhostDataTableColumnResizer =
  GhostDataTableColumnResizerComponent as GhostThemedComponent<
    typeof GhostDataTableColumnResizerComponent,
    typeof GhostUnstyledDataTableColumnResizer
  >
