import { defineComponent, h, ref, type PropType, type SlotsType } from 'vue'

import {
  GhostTooltipContent as GhostUnstyledTooltipContent,
  type GhostTooltipContentElement,
  type GhostTooltipContentExposed,
  type GhostTooltipContentSlotProps,
  type GhostTooltipFlipOptions,
  type GhostTooltipOffsetOptions,
  type GhostTooltipPlacement,
  type GhostTooltipShiftOptions,
  type GhostTooltipStrategy,
  type GhostPortalTarget,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostTooltipContentComponent = defineComponent({
  name: 'GhostTooltipContent',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostTooltipContentElement>,
      default: 'div',
    },
    placement: {
      type: String as PropType<GhostTooltipPlacement>,
      default: 'top',
    },
    offset: {
      type: [Number, Object, Boolean] as PropType<
        GhostTooltipOffsetOptions | boolean | undefined
      >,
      default: undefined,
    },
    flip: {
      type: [Boolean, Object] as PropType<boolean | GhostTooltipFlipOptions>,
      default: true,
    },
    shift: {
      type: [Boolean, Object] as PropType<boolean | GhostTooltipShiftOptions>,
      default: true,
    },
    strategy: {
      type: String as PropType<GhostTooltipStrategy>,
      default: 'absolute',
    },
    portal: {
      type: Boolean,
      default: true,
    },
    portalTo: {
      // Unset must reach the headless part, so a config provider can apply.
      type: [String, Object, null] as PropType<GhostPortalTarget | undefined>,
      default: undefined,
    },
  },
  // Mirrors the headless slot so themed templates infer the same slot props.
  slots: Object as SlotsType<{
    default?: (slotProps: GhostTooltipContentSlotProps) => unknown
  }>,
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostTooltipContentExposed | null>(null)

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
    } satisfies GhostTooltipContentExposed)

    return () =>
      h(
        GhostUnstyledTooltipContent,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          placement: props.placement,
          offset: props.offset,
          flip: props.flip,
          shift: props.shift,
          strategy: props.strategy,
          portal: props.portal,
          portalTo: props.portalTo,
          'data-themed': '',
        },
        slots,
      )
  },
})

/**
 * Themed {@link GhostTooltipContent} wrapper.
 * Sets `data-themed` so portaled tooltips pick up elevation, radius, border,
 * and surface tokens inside any `.ghost-theme` / `[data-ghost-theme]` host.
 */
export const GhostTooltipContent =
  GhostTooltipContentComponent as GhostThemedComponent<
    typeof GhostTooltipContentComponent,
    typeof GhostUnstyledTooltipContent
  >

export type {
  GhostTooltipContentElement,
  GhostTooltipContentExposed,
  GhostTooltipContentSlotProps,
  GhostTooltipFlipOptions,
  GhostTooltipOffsetOptions,
  GhostTooltipPlacement,
  GhostTooltipShiftOptions,
  GhostTooltipStrategy,
  GhostPortalTarget,
}
