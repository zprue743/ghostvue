import { defineComponent, h } from 'vue'

import { GhostCalendarHeader as GhostUnstyledCalendarHeader } from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostCalendarHeaderComponent = defineComponent({
  name: 'GhostCalendarHeader',
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    return () =>
      h(GhostUnstyledCalendarHeader, { ...attrs, 'data-themed': '' }, slots)
  },
})

export const GhostCalendarHeader =
  GhostCalendarHeaderComponent as GhostThemedComponent<
    typeof GhostCalendarHeaderComponent,
    typeof GhostUnstyledCalendarHeader
  >
