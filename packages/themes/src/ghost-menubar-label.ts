import { defineComponent, h, type PropType } from 'vue'

import {
  GhostMenubarLabel as GhostUnstyledMenubarLabel,
  type GhostMenubarLabelElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostMenubarLabelComponent = defineComponent({
  name: 'GhostMenubarLabel',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostMenubarLabelElement>,
      default: 'div',
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledMenubarLabel,
        {
          ...attrs,
          as: props.as,
        },
        slots,
      )
  },
})

/** Themed {@link GhostMenubarLabel} wrapper. */
export const GhostMenubarLabel =
  GhostMenubarLabelComponent as GhostThemedComponent<
    typeof GhostMenubarLabelComponent,
    typeof GhostUnstyledMenubarLabel
  >

export type { GhostMenubarLabelElement }
