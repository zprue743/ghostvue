import { defineComponent, h, ref, type PropType, type SlotsType } from 'vue'

import {
  GhostCalendarCell as GhostUnstyledCalendarCell,
  type CalendarDate,
  type GhostCalendarGridCellSlotProps,
  type GhostCalendarPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostCalendarCellComponent = defineComponent({
  name: 'GhostCalendarCell',
  inheritAttrs: false,
  props: {
    date: { type: Object as PropType<CalendarDate>, required: true },
  },
  // Same slot props as the headless cell, so themed custom content infers them.
  slots: Object as SlotsType<{
    default?: (slotProps: GhostCalendarGridCellSlotProps) => unknown
  }>,
  setup(props, { attrs, slots, expose }) {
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
        GhostUnstyledCalendarCell,
        { ...attrs, ref: inner, date: props.date, 'data-themed': '' },
        slots,
      )
  },
})

export const GhostCalendarCell =
  GhostCalendarCellComponent as GhostThemedComponent<
    typeof GhostCalendarCellComponent,
    typeof GhostUnstyledCalendarCell
  >
