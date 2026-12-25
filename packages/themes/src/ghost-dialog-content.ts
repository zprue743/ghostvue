import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostDialogContent as GhostUnstyledDialogContent,
  type GhostDialogContentElement,
  type GhostDialogContentExposed,
  type GhostDialogContentRole,
  type GhostPortalTarget,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostDialogContentComponent = defineComponent({
  name: 'GhostDialogContent',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostDialogContentElement>,
      default: 'div',
    },
    role: {
      type: String as PropType<GhostDialogContentRole>,
      default: 'dialog',
    },
    closeOnEscape: {
      type: Boolean,
      default: true,
    },
    closeOnOutsideClick: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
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
    // Focus-entry hooks forwarded unchanged to the headless content (GHO-209).
    focusReady: {
      type: Boolean,
      default: true,
    },
    initialFocus: {
      type: Function as PropType<(() => HTMLElement | null) | undefined>,
      default: undefined,
    },
    returnFocus: {
      type: Function as PropType<(() => HTMLElement | null) | undefined>,
      default: undefined,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostDialogContentExposed | null>(null)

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
    } satisfies GhostDialogContentExposed)

    return () =>
      h(
        GhostUnstyledDialogContent,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          role: props.role,
          closeOnEscape: props.closeOnEscape,
          closeOnOutsideClick: props.closeOnOutsideClick,
          portal: props.portal,
          portalTo: props.portalTo,
          focusReady: props.focusReady,
          initialFocus: props.initialFocus,
          returnFocus: props.returnFocus,
          'data-themed': '',
        },
        slots,
      )
  },
})

/**
 * Themed {@link GhostDialogContent} wrapper.
 * Sets `data-themed` so portaled dialogs pick up elevation-4, radius, border,
 * and surface tokens inside any `.ghost-theme` / `[data-ghost-theme]` host.
 */
export const GhostDialogContent =
  GhostDialogContentComponent as GhostThemedComponent<
    typeof GhostDialogContentComponent,
    typeof GhostUnstyledDialogContent
  >

export type {
  GhostDialogContentElement,
  GhostDialogContentExposed,
  GhostDialogContentRole,
  GhostPortalTarget,
}
