import { defineComponent, h, ref } from 'vue'

import {
  GhostCalendarNextButton as GhostUnstyledCalendarNextButton,
  type GhostCalendarNavButtonElement,
  type GhostCalendarPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostCalendarNextButtonComponent = defineComponent({
  name: 'GhostCalendarNextButton',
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
        GhostUnstyledCalendarNextButton,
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
 * Themed {@link GhostCalendarNextButton}. Without slot content it renders
 * a decorative, CSS-painted chevron (ADR 0013); the button keeps its
 * `aria-label` ("Next month" by default) as the accessible name. Pass
 * slot content to replace the chevron.
 */
export const GhostCalendarNextButton =
  GhostCalendarNextButtonComponent as GhostThemedPolymorphicComponent<
    typeof GhostCalendarNextButtonComponent,
    GhostCalendarNavButtonElement,
    'button'
  >
