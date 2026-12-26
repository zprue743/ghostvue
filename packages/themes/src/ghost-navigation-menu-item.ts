import { defineComponent, h, ref } from 'vue'

import {
  GhostNavigationMenuItem as GhostUnstyledNavigationMenuItem,
  type GhostNavigationMenuExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostNavigationMenuItemComponent = defineComponent({
  name: 'GhostNavigationMenuItem',
  inheritAttrs: false,
  setup(_props, { attrs, slots, expose }) {
    const inner = ref<GhostNavigationMenuExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostNavigationMenuExposed)

    return () =>
      h(GhostUnstyledNavigationMenuItem, { ...attrs, ref: inner }, slots)
  },
})

/** Themed {@link GhostNavigationMenuItem} wrapper. */
export const GhostNavigationMenuItem =
  GhostNavigationMenuItemComponent as GhostThemedComponent<
    typeof GhostNavigationMenuItemComponent,
    typeof GhostUnstyledNavigationMenuItem
  >
