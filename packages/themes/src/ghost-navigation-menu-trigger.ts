import { defineComponent, h, ref } from 'vue'

import {
  GhostNavigationMenuTrigger as GhostUnstyledNavigationMenuTrigger,
  type GhostNavigationMenuExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostNavigationMenuTriggerComponent = defineComponent({
  name: 'GhostNavigationMenuTrigger',
  inheritAttrs: false,
  setup(_props, { attrs, slots, expose }) {
    const inner = ref<GhostNavigationMenuExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostNavigationMenuExposed)

    return () =>
      h(GhostUnstyledNavigationMenuTrigger, { ...attrs, ref: inner }, slots)
  },
})

/** Themed {@link GhostNavigationMenuTrigger} wrapper. */
export const GhostNavigationMenuTrigger =
  GhostNavigationMenuTriggerComponent as GhostThemedComponent<
    typeof GhostNavigationMenuTriggerComponent,
    typeof GhostUnstyledNavigationMenuTrigger
  >
