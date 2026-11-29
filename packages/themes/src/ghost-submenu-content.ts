import { defineComponent, h, type PropType } from 'vue'

import {
  GhostSubmenuContent as UnstyledSubmenuContent,
  type GhostPortalTarget,
} from '@ghostvue/vue'

/** Themed child menu surface, including when portaled. */
export const GhostSubmenuContent = defineComponent({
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

export type { GhostSubmenuContentProps } from '@ghostvue/vue'
