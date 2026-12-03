import { defineComponent, h, type PropType } from 'vue'

import {
  GhostContextMenuGroup as GhostUnstyledContextMenuGroup,
  type GhostContextMenuGroupElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostContextMenuGroupComponent = defineComponent({
  name: 'GhostContextMenuGroup',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostContextMenuGroupElement>,
      default: 'div',
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledContextMenuGroup,
        {
          ...attrs,
          as: props.as,
        },
        slots,
      )
  },
})

/** Themed {@link GhostContextMenuGroup} wrapper. */
export const GhostContextMenuGroup =
  GhostContextMenuGroupComponent as GhostThemedComponent<
    typeof GhostContextMenuGroupComponent,
    typeof GhostUnstyledContextMenuGroup
  >

export type { GhostContextMenuGroupElement }
