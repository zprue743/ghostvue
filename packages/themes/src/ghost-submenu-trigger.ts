import { defineComponent, h } from 'vue'

import { GhostSubmenuTrigger as UnstyledSubmenuTrigger } from '@ghostvue/vue'

/** Themed menu item that opens a submenu. */
export const GhostSubmenuTrigger = defineComponent({
  name: 'GhostSubmenuTrigger',
  inheritAttrs: false,
  props: { disabled: Boolean },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        UnstyledSubmenuTrigger,
        { ...attrs, ...props, 'data-themed': '' },
        slots,
      )
  },
})

export type { GhostSubmenuTriggerProps } from '@ghostvue/vue'
