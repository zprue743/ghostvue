import { defineComponent, h, type PropType } from 'vue'

import {
  GhostMenubarGroup as GhostUnstyledMenubarGroup,
  type GhostMenubarGroupElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostMenubarGroupComponent = defineComponent({
  name: 'GhostMenubarGroup',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostMenubarGroupElement>,
      default: 'div',
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledMenubarGroup,
        {
          ...attrs,
          as: props.as,
        },
        slots,
      )
  },
})

/** Themed {@link GhostMenubarGroup} wrapper. */
export const GhostMenubarGroup =
  GhostMenubarGroupComponent as GhostThemedComponent<
    typeof GhostMenubarGroupComponent,
    typeof GhostUnstyledMenubarGroup
  >

export type { GhostMenubarGroupElement }
