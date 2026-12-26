import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostDatePickerContent as GhostUnstyledDatePickerContent,
  type GhostDatePickerPartExposed,
  type GhostPopoverFlipOptions,
  type GhostPopoverOffsetOptions,
  type GhostPopoverPlacement,
  type GhostPopoverShiftOptions,
  type GhostPopoverStrategy,
  type GhostPortalTarget,
} from '@ghostvue/vue'

import { GhostDatePickerCalendar } from './ghost-date-picker-calendar'
import type { GhostThemedComponent } from './themed-component'

const GhostDatePickerContentComponent = defineComponent({
  name: 'GhostDatePickerContent',
  inheritAttrs: false,
  props: {
    placement: {
      type: String as PropType<GhostPopoverPlacement>,
      default: 'bottom-start',
    },
    offset: {
      type: [Number, Object, Boolean] as PropType<
        GhostPopoverOffsetOptions | boolean | undefined
      >,
      default: 4,
    },
    flip: {
      type: [Boolean, Object] as PropType<boolean | GhostPopoverFlipOptions>,
      default: true,
    },
    shift: {
      type: [Boolean, Object] as PropType<boolean | GhostPopoverShiftOptions>,
      default: true,
    },
    strategy: {
      type: String as PropType<GhostPopoverStrategy>,
      default: 'absolute',
    },
    portal: { type: Boolean, default: true },
    portalTo: {
      // Unset must reach the headless part, so a config provider can apply.
      type: [String, Object, null] as PropType<GhostPortalTarget | undefined>,
      default: undefined,
    },
    // Unset must reach the headless part, so the root's `messages` can apply.
    closeLabel: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    endDateInstruction: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostDatePickerPartExposed | null>(null)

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
    } satisfies GhostDatePickerPartExposed)

    return () =>
      h(
        GhostUnstyledDatePickerContent,
        { ...attrs, ...props, ref: inner, 'data-themed': '' },
        {
          default: () =>
            h(
              'div',
              { class: 'ghost-themed-scope' },
              slots['default']?.() ?? [h(GhostDatePickerCalendar)],
            ),
        },
      )
  },
})

/**
 * Themed {@link GhostDatePickerContent}. Sets `data-themed` for the elevated
 * surface and wraps the slot in a `display: contents` `.ghost-themed-scope`
 * so the portaled calendar parts pick up the calendar recipe.
 */
export const GhostDatePickerContent =
  GhostDatePickerContentComponent as GhostThemedComponent<
    typeof GhostDatePickerContentComponent,
    typeof GhostUnstyledDatePickerContent
  >

export type { GhostDatePickerPartExposed }
