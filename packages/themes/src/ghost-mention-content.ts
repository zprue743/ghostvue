import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostMentionContent as GhostUnstyledMentionContent,
  type GhostComboboxFlipOptions,
  type GhostComboboxOffsetOptions,
  type GhostComboboxPlacement,
  type GhostComboboxShiftOptions,
  type GhostComboboxStrategy,
  type GhostMentionContentExposed,
  type GhostPortalTarget,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostMentionContentComponent = defineComponent({
  name: 'GhostMentionContent',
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
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostMentionContentExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostMentionContentExposed)

    return () =>
      h(
        GhostUnstyledMentionContent,
        { ...attrs, ref: inner, ...props, 'data-themed': '' },
        slots,
      )
  },
})

/** Themed {@link GhostMentionContent} wrapper. */
export const GhostMentionContent =
  GhostMentionContentComponent as GhostThemedComponent<
    typeof GhostMentionContentComponent,
    typeof GhostUnstyledMentionContent
  >
