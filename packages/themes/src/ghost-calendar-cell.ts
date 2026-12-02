import { defineComponent, h, type PropType, type SlotsType } from 'vue'

import {
  GhostCalendarCell as GhostUnstyledCalendarCell,
  type CalendarDate,
  type GhostCalendarGridCellSlotProps,
} from '@ghostvue/vue'

export const GhostCalendarCell = defineComponent({
  name: 'GhostCalendarCell',
  inheritAttrs: false,
  props: {
    date: { type: Object as PropType<CalendarDate>, required: true },
  },
  // Same slot props as the headless cell, so themed custom content infers them.
  slots: Object as SlotsType<{
    default?: (slotProps: GhostCalendarGridCellSlotProps) => unknown
  }>,
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledCalendarCell,
        { ...attrs, date: props.date, 'data-themed': '' },
        slots,
      )
  },
})
