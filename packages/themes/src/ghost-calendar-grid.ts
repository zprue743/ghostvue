import { defineComponent, h, ref, type SlotsType } from 'vue'

import {
  GhostCalendarGrid as GhostUnstyledCalendarGrid,
  type GhostCalendarCellText,
  type GhostCalendarGridCellSlotProps,
  type GhostCalendarPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostCalendarGridComponent = defineComponent({
  name: 'GhostCalendarGrid',
  inheritAttrs: false,
  // Mirrors the headless grid's slots so themed `#cell` templates infer the
  // same props, including the deprecated `formattedDate` alias.
  slots: Object as SlotsType<{
    default?: () => unknown
    /** Content of one day cell; the cell keeps its own accessible name. */
    cell?: (slotProps: GhostCalendarGridCellSlotProps) => unknown
  }>,
  setup(_props, { attrs, slots, expose }) {
    const inner = ref<GhostCalendarPartExposed | null>(null)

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
    } satisfies GhostCalendarPartExposed)

    return () =>
      h(
        GhostUnstyledCalendarGrid,
        { ...attrs, ref: inner, 'data-themed': '' },
        slots,
      )
  },
})

export const GhostCalendarGrid =
  GhostCalendarGridComponent as GhostThemedComponent<
    typeof GhostCalendarGridComponent,
    typeof GhostUnstyledCalendarGrid
  >

export type {
  GhostCalendarCellText,
  GhostCalendarGridCellSlotProps,
  GhostCalendarPartExposed as GhostCalendarGridExposed,
}
