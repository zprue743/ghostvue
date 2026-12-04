import { defineComponent, h, type PropType } from 'vue'

import {
  GhostDropdownMenuLabel as GhostUnstyledDropdownMenuLabel,
  type GhostDropdownMenuLabelElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostDropdownMenuLabelComponent = defineComponent({
  name: 'GhostDropdownMenuLabel',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostDropdownMenuLabelElement>,
      default: 'div',
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledDropdownMenuLabel,
        {
          ...attrs,
          as: props.as,
        },
        slots,
      )
  },
})

/** Themed {@link GhostDropdownMenuLabel} wrapper. */
export const GhostDropdownMenuLabel =
  GhostDropdownMenuLabelComponent as GhostThemedComponent<
    typeof GhostDropdownMenuLabelComponent,
    typeof GhostUnstyledDropdownMenuLabel
  >

export type { GhostDropdownMenuLabelElement }
