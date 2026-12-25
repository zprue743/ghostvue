import { defineComponent, h, ref } from 'vue'

import {
  GhostCalendarMonthSelect as GhostUnstyledCalendarMonthSelect,
  type GhostCalendarPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostCalendarMonthSelectComponent = defineComponent({
  name: 'GhostCalendarMonthSelect',
  inheritAttrs: false,
  setup(_props, { attrs, expose }) {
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
      h(GhostUnstyledCalendarMonthSelect, {
        ...attrs,
        ref: inner,
        'data-themed': '',
      })
  },
})

/**
 * Themed {@link GhostCalendarMonthSelect}. The browser draws the arrow and the
 * list of a native select, so they follow the platform.
 */
export const GhostCalendarMonthSelect =
  GhostCalendarMonthSelectComponent as GhostThemedComponent<
    typeof GhostCalendarMonthSelectComponent,
    typeof GhostUnstyledCalendarMonthSelect
  >
