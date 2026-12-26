import { defineComponent, h, ref } from 'vue'

import {
  GhostNavigationMenuList as GhostUnstyledNavigationMenuList,
  type GhostNavigationMenuExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostNavigationMenuListComponent = defineComponent({
  name: 'GhostNavigationMenuList',
  inheritAttrs: false,
  setup(_props, { attrs, slots, expose }) {
    const inner = ref<GhostNavigationMenuExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostNavigationMenuExposed)

    return () =>
      h(GhostUnstyledNavigationMenuList, { ...attrs, ref: inner }, slots)
  },
})

/** Themed {@link GhostNavigationMenuList} wrapper. */
export const GhostNavigationMenuList =
  GhostNavigationMenuListComponent as GhostThemedComponent<
    typeof GhostNavigationMenuListComponent,
    typeof GhostUnstyledNavigationMenuList
  >
