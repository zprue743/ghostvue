import { defineComponent, h, ref } from 'vue'

import {
  GhostCalendarYearSelect as GhostUnstyledCalendarYearSelect,
  type GhostCalendarPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostCalendarYearSelectComponent = defineComponent({
  name: 'GhostCalendarYearSelect',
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
      h(GhostUnstyledCalendarYearSelect, {
        ...attrs,
        ref: inner,
        'data-themed': '',
      })
  },
})

/**
 * Themed {@link GhostCalendarYearSelect}. The browser draws the arrow and the
 * list of a native select, so they follow the platform.
 */
export const GhostCalendarYearSelect =
  GhostCalendarYearSelectComponent as GhostThemedComponent<
    typeof GhostCalendarYearSelectComponent,
    typeof GhostUnstyledCalendarYearSelect
  >
