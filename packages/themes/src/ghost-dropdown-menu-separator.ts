import { defineComponent, h, type PropType } from 'vue'

import {
  GhostDropdownMenuSeparator as GhostUnstyledDropdownMenuSeparator,
  type GhostDropdownMenuSeparatorElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostDropdownMenuSeparatorComponent = defineComponent({
  name: 'GhostDropdownMenuSeparator',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostDropdownMenuSeparatorElement>,
      default: 'div',
    },
    decorative: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { attrs }) {
    return () =>
      h(GhostUnstyledDropdownMenuSeparator, {
        ...attrs,
        as: props.as,
        decorative: props.decorative,
      })
  },
})

/** Themed {@link GhostDropdownMenuSeparator} wrapper. */
export const GhostDropdownMenuSeparator =
  GhostDropdownMenuSeparatorComponent as GhostThemedComponent<
    typeof GhostDropdownMenuSeparatorComponent,
    typeof GhostUnstyledDropdownMenuSeparator
  >

export type { GhostDropdownMenuSeparatorElement }
