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
      type: [String, Object, null] as PropType<GhostPortalTarget>,
      default: 'body',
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
