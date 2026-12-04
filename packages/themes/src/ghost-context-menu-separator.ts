import { defineComponent, h, type PropType } from 'vue'

import {
  GhostContextMenuSeparator as GhostUnstyledContextMenuSeparator,
  type GhostContextMenuSeparatorElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostContextMenuSeparatorComponent = defineComponent({
  name: 'GhostContextMenuSeparator',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostContextMenuSeparatorElement>,
      default: 'div',
    },
    decorative: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { attrs }) {
    return () =>
      h(GhostUnstyledContextMenuSeparator, {
        ...attrs,
        as: props.as,
        decorative: props.decorative,
      })
  },
})

/** Themed {@link GhostContextMenuSeparator} wrapper. */
export const GhostContextMenuSeparator =
  GhostContextMenuSeparatorComponent as GhostThemedComponent<
    typeof GhostContextMenuSeparatorComponent,
    typeof GhostUnstyledContextMenuSeparator
  >

export type { GhostContextMenuSeparatorElement }
