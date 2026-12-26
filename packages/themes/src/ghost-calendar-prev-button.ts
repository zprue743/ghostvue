import { defineComponent, h, ref } from 'vue'

import {
  GhostCalendarPrevButton as GhostUnstyledCalendarPrevButton,
  type GhostCalendarNavButtonElement,
  type GhostCalendarPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostCalendarPrevButtonComponent = defineComponent({
  name: 'GhostCalendarPrevButton',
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
        GhostUnstyledCalendarPrevButton,
        { ...attrs, ref: inner, 'data-themed': '' },
        {
          default:
            slots['default'] ??
            (() => h('span', { 'data-part': 'icon', 'aria-hidden': 'true' })),
        },
      )
  },
})

/**
 * Themed {@link GhostCalendarPrevButton}. Without slot content it renders
 * a decorative, CSS-painted chevron (ADR 0013); the button keeps its
 * `aria-label` ("Previous month" by default) as the accessible name. Pass
 * slot content to replace the chevron.
 */
export const GhostCalendarPrevButton =
  GhostCalendarPrevButtonComponent as GhostThemedPolymorphicComponent<
    typeof GhostCalendarPrevButtonComponent,
    GhostCalendarNavButtonElement,
    'button'
  >
