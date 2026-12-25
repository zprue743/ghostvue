import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostCommandPaletteOverlay as GhostUnstyledCommandPaletteOverlay,
  type GhostCommandPaletteOverlayElement,
  type GhostCommandPaletteOverlayExposed,
  type GhostPortalTarget,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostCommandPaletteOverlayComponent = defineComponent({
  name: 'GhostCommandPaletteOverlay',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostCommandPaletteOverlayElement>,
      default: 'div',
    },
    portal: { type: Boolean, default: true },
    portalTo: {
      // Unset must reach the headless part, so a config provider can apply.
      type: [String, Object, null] as PropType<GhostPortalTarget | undefined>,
      default: undefined,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostCommandPaletteOverlayExposed | null>(null)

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
    } satisfies GhostCommandPaletteOverlayExposed)

    return () =>
      h(
        GhostUnstyledCommandPaletteOverlay,
        { ...attrs, ...props, ref: inner, 'data-themed': '' },
        slots,
      )
  },
})

/**
 * Themed {@link GhostCommandPaletteOverlay} wrapper. Sets `data-themed` so the
 * portaled backdrop picks up `--ghost-scrim` outside any `.ghost-theme` host.
 */
export const GhostCommandPaletteOverlay =
  GhostCommandPaletteOverlayComponent as GhostThemedComponent<
    typeof GhostCommandPaletteOverlayComponent,
    typeof GhostUnstyledCommandPaletteOverlay
  >

export type {
  GhostCommandPaletteOverlayElement,
  GhostCommandPaletteOverlayExposed,
}
