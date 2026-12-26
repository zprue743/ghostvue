import { defineComponent, h, ref, type PropType, type SlotsType } from 'vue'

import {
  GhostTimePickerContent as GhostUnstyledTimePickerContent,
  type GhostComboboxFlipOptions,
  type GhostComboboxOffsetOptions,
  type GhostComboboxPlacement,
  type GhostComboboxShiftOptions,
  type GhostComboboxStrategy,
  type GhostPortalTarget,
  type GhostTimePickerOption,
  type GhostTimePickerPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostTimePickerContentComponent = defineComponent({
  name: 'GhostTimePickerContent',
  inheritAttrs: false,
  props: {
    placement: {
      type: String as PropType<GhostComboboxPlacement>,
      default: 'bottom-start',
    },
    offset: {
      type: [Number, Object, Boolean] as PropType<
        GhostComboboxOffsetOptions | boolean | undefined
      >,
      default: undefined,
    },
    flip: {
      type: [Boolean, Object] as PropType<boolean | GhostComboboxFlipOptions>,
      default: true,
    },
    shift: {
      type: [Boolean, Object] as PropType<boolean | GhostComboboxShiftOptions>,
      default: true,
    },
    strategy: {
      type: String as PropType<GhostComboboxStrategy>,
      default: 'absolute',
    },
    portal: { type: Boolean, default: true },
    portalTo: {
      // Unset must reach the headless part, so a config provider can apply.
      type: [String, Object, null] as PropType<GhostPortalTarget | undefined>,
      default: undefined,
    },
  },
  slots: Object as SlotsType<{ option: GhostTimePickerOption }>,
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostTimePickerPartExposed | null>(null)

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
    } satisfies GhostTimePickerPartExposed)

    return () =>
      h(
        GhostUnstyledTimePickerContent,
        { ...attrs, ref: inner, ...props, 'data-themed': '' },
        slots,
      )
  },
})

/** Themed {@link GhostTimePickerContent}: list recipe via `data-themed`. */
export const GhostTimePickerContent =
  GhostTimePickerContentComponent as GhostThemedComponent<
    typeof GhostTimePickerContentComponent,
    typeof GhostUnstyledTimePickerContent
  >

export type { GhostTimePickerOption, GhostTimePickerPartExposed }
