import { defineComponent, shallowRef, type PropType, type SlotsType } from 'vue'

import {
  GhostFloatingActionBar as GhostUnstyledFloatingActionBar,
  type GhostFloatingActionBarExposed,
  type GhostFloatingActionBarMessages,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

const GhostFloatingActionBarComponent = defineComponent({
  name: 'GhostFloatingActionBar',
  inheritAttrs: false,
  props: {
    open: { type: Boolean, required: true },
    label: { type: String, required: true },
    returnFocus: {
      type: Function as PropType<(() => HTMLElement | null) | undefined>,
      default: undefined,
    },
    messages: {
      type: Object as PropType<Partial<GhostFloatingActionBarMessages>>,
      default: () => ({}),
    },
  },
  slots: Object as SlotsType<{ default: undefined; summary: undefined }>,
  setup(props, { expose, slots }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = shallowRef<GhostFloatingActionBarExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus(options?: FocusOptions) {
        inner.value?.focus(options)
      },
    } satisfies GhostFloatingActionBarExposed)

    return () =>
      themedScope(
        GhostUnstyledFloatingActionBar,
        { ref: inner, ...props },
        slots,
      )
  },
})

/**
 * Themed floating action bar: the headless `GhostFloatingActionBar`, kept in
 * view at the bottom of its container on a raised surface.
 */
export const GhostFloatingActionBar =
  GhostFloatingActionBarComponent as GhostThemedComponent<
    typeof GhostFloatingActionBarComponent,
    typeof GhostUnstyledFloatingActionBar
  >

export type { GhostFloatingActionBarExposed, GhostFloatingActionBarMessages }
