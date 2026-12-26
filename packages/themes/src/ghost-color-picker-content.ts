import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostColorPickerContent as GhostUnstyledColorPickerContent,
  type GhostPopoverFlipOptions,
  type GhostPopoverOffsetOptions,
  type GhostPopoverPlacement,
  type GhostPopoverShiftOptions,
  type GhostPopoverStrategy,
  type GhostPortalTarget,
  type GhostColorPickerPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostColorPickerContentComponent = defineComponent({
  name: 'GhostColorPickerContent',
  inheritAttrs: false,
  props: {
    placement: {
      type: String as PropType<GhostPopoverPlacement>,
      default: 'bottom',
    },
    offset: {
      type: [Number, Object, Boolean] as PropType<
        GhostPopoverOffsetOptions | boolean | undefined
      >,
      default: undefined,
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
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostColorPickerPartExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostColorPickerPartExposed)

    return () =>
      h(
        GhostUnstyledColorPickerContent,
        { ...attrs, ...props, ref: inner, 'data-themed': '' },
        slots,
      )
  },
})

/** Themed popover around GhostColorPickerPanel. It looks like GhostPopoverContent. */
export const GhostColorPickerContent =
  GhostColorPickerContentComponent as GhostThemedComponent<
    typeof GhostColorPickerContentComponent,
    typeof GhostUnstyledColorPickerContent
  >
