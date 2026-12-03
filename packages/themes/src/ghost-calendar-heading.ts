import { defineComponent, h } from 'vue'

import { GhostCalendarHeading as GhostUnstyledCalendarHeading } from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostCalendarHeadingComponent = defineComponent({
  name: 'GhostCalendarHeading',
  inheritAttrs: false,
  setup(_props, { attrs, slots }) {
    return () =>
      h(GhostUnstyledCalendarHeading, { ...attrs, 'data-themed': '' }, slots)
  },
})

export const GhostCalendarHeading =
  GhostCalendarHeadingComponent as GhostThemedComponent<
    typeof GhostCalendarHeadingComponent,
    typeof GhostUnstyledCalendarHeading
  >
