import { defineComponent, h, ref } from 'vue'

import {
  GhostCalendarHeader as GhostUnstyledCalendarHeader,
  type GhostCalendarPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostCalendarHeaderComponent = defineComponent({
  name: 'GhostCalendarHeader',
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
        GhostUnstyledCalendarHeader,
        { ...attrs, ref: inner, 'data-themed': '' },
        slots,
      )
  },
})

export const GhostCalendarHeader =
  GhostCalendarHeaderComponent as GhostThemedComponent<
    typeof GhostCalendarHeaderComponent,
    typeof GhostUnstyledCalendarHeader
  >
