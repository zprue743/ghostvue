import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostDialogOverlay as GhostUnstyledDialogOverlay,
  type GhostDialogOverlayElement,
  type GhostDialogOverlayExposed,
  type GhostPortalTarget,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostDialogOverlayComponent = defineComponent({
  name: 'GhostDialogOverlay',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostDialogOverlayElement>,
      default: 'div',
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
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostDialogOverlayExposed | null>(null)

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
    } satisfies GhostDialogOverlayExposed)

    return () =>
      h(
        GhostUnstyledDialogOverlay,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          portal: props.portal,
          portalTo: props.portalTo,
          'data-themed': '',
        },
        slots,
      )
  },
})

/**
 * Themed {@link GhostDialogOverlay} wrapper.
 * Sets `data-themed` so portaled backdrops pick up `--ghost-scrim` tokens.
 */
export const GhostDialogOverlay =
  GhostDialogOverlayComponent as GhostThemedComponent<
    typeof GhostDialogOverlayComponent,
    typeof GhostUnstyledDialogOverlay
  >

export type {
  GhostDialogOverlayElement,
  GhostDialogOverlayExposed,
  GhostPortalTarget,
}
