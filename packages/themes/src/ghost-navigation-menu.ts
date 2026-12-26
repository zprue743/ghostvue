import { defineComponent, ref } from 'vue'

import {
  GhostNavigationMenu as GhostUnstyledNavigationMenu,
  type GhostNavigationMenuExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'
import { useThemedScopeWrapper } from './themed-scope-wrapper'

const GhostNavigationMenuComponent = defineComponent({
  name: 'GhostNavigationMenu',
  inheritAttrs: false,
  setup(_props, { slots, expose }) {
    // No box of its own, so the menu is laid out by the app's header.
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostNavigationMenuExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostNavigationMenuExposed)

    return () => themedScope(GhostUnstyledNavigationMenu, { ref: inner }, slots)
  },
})

/** Themed {@link GhostNavigationMenu}: site links, some of which open a panel. */
export const GhostNavigationMenu =
  GhostNavigationMenuComponent as GhostThemedComponent<
    typeof GhostNavigationMenuComponent,
    typeof GhostUnstyledNavigationMenu
  >

export type { GhostNavigationMenuExposed }
