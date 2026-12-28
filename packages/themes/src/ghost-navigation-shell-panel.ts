import { defineComponent, h, ref, type Component, type PropType } from 'vue'

import {
  GhostNavigationShellPanel as GhostUnstyledNavigationShellPanel,
  type GhostNavigationShellPanelExposed,
  type GhostNavigationShellPanelSlotProps,
  type GhostPortalTarget,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostNavigationShellPanelComponent = defineComponent({
  name: 'GhostNavigationShellPanel',
  inheritAttrs: false,
  props: {
    // Unset must reach the headless part, so the shell's `messages` can apply.
    label: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    closeLabel: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    closeAs: {
      type: [String, Object, Function] as PropType<
        Component | string | undefined
      >,
      default: undefined,
    },
    portalTo: {
      // Unset must reach the headless part, so a config provider can apply.
      type: [String, Object, null] as PropType<GhostPortalTarget | undefined>,
      default: undefined,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostNavigationShellPanelExposed | null>(null)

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
    } satisfies GhostNavigationShellPanelExposed)

    return () =>
      h(
        GhostUnstyledNavigationShellPanel,
        {
          ...attrs,
          ref: inner,
          label: props.label,
          closeLabel: props.closeLabel,
          portalTo: props.portalTo,
          // The headless default is `'button'`, which unset must keep.
          ...(props.closeAs === undefined ? {} : { closeAs: props.closeAs }),
          'data-themed': '',
        },
        slots as {
          default?: (slotProps: GhostNavigationShellPanelSlotProps) => unknown
          close?: () => unknown
        },
      )
  },
})

/**
 * Themed {@link GhostNavigationShellPanel} wrapper. Sets `data-themed` so the
 * portaled drawer keeps the themed surface outside the shell's own scope.
 */
export const GhostNavigationShellPanel =
  GhostNavigationShellPanelComponent as GhostThemedComponent<
    typeof GhostNavigationShellPanelComponent,
    typeof GhostUnstyledNavigationShellPanel
  >

export type {
  GhostNavigationShellPanelExposed,
  GhostNavigationShellPanelSlotProps,
}
