import { defineComponent, h, ref } from 'vue'

import {
  GhostCalendarHeading as GhostUnstyledCalendarHeading,
  type GhostCalendarPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostCalendarHeadingComponent = defineComponent({
  name: 'GhostCalendarHeading',
  inheritAttrs: false,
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
        GhostUnstyledCalendarHeading,
        { ...attrs, ref: inner, 'data-themed': '' },
        slots,
      )
  },
})

export const GhostCalendarHeading =
  GhostCalendarHeadingComponent as GhostThemedComponent<
    typeof GhostCalendarHeadingComponent,
    typeof GhostUnstyledCalendarHeading
  >
