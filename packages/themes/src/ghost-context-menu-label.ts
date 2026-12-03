import { defineComponent, h, type PropType } from 'vue'

import {
  GhostContextMenuLabel as GhostUnstyledContextMenuLabel,
  type GhostContextMenuLabelElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostContextMenuLabelComponent = defineComponent({
  name: 'GhostContextMenuLabel',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostContextMenuLabelElement>,
      default: 'div',
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledContextMenuLabel,
        {
          ...attrs,
          as: props.as,
        },
        slots,
      )
  },
})

/** Themed {@link GhostContextMenuLabel} wrapper. */
export const GhostContextMenuLabel =
  GhostContextMenuLabelComponent as GhostThemedComponent<
    typeof GhostContextMenuLabelComponent,
    typeof GhostUnstyledContextMenuLabel
  >

export type { GhostContextMenuLabelElement }
