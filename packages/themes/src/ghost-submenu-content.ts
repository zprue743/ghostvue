import { defineComponent, h, type PropType } from 'vue'

import {
  GhostSubmenuContent as UnstyledSubmenuContent,
  type GhostPortalTarget,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostSubmenuContentComponent = defineComponent({
  name: 'GhostSubmenuContent',
  inheritAttrs: false,
  props: {
    portal: Boolean,
    portalTo: {
      // Unset must reach the headless part, so a config provider can apply.
      type: [String, Object, null] as PropType<GhostPortalTarget | undefined>,
      default: undefined,
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        UnstyledSubmenuContent,
        { ...attrs, ...props, 'data-themed': '' },
        slots,
      )
  },
})

/** Themed child menu surface, including when portaled. */
export const GhostSubmenuContent =
  GhostSubmenuContentComponent as GhostThemedComponent<
    typeof GhostSubmenuContentComponent,
    typeof UnstyledSubmenuContent
  >

export type { GhostSubmenuContentProps } from '@ghostvue/vue'
