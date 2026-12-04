import { defineComponent, h, type PropType } from 'vue'

import {
  GhostDropdownMenuGroup as GhostUnstyledDropdownMenuGroup,
  type GhostDropdownMenuGroupElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostDropdownMenuGroupComponent = defineComponent({
  name: 'GhostDropdownMenuGroup',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostDropdownMenuGroupElement>,
      default: 'div',
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledDropdownMenuGroup,
        {
          ...attrs,
          as: props.as,
        },
        slots,
      )
  },
})

/** Themed {@link GhostDropdownMenuGroup} wrapper. */
export const GhostDropdownMenuGroup =
  GhostDropdownMenuGroupComponent as GhostThemedComponent<
    typeof GhostDropdownMenuGroupComponent,
    typeof GhostUnstyledDropdownMenuGroup
  >

export type { GhostDropdownMenuGroupElement }
