import { defineComponent, h, type PropType } from 'vue'

import {
  GhostMenubarSeparator as GhostUnstyledMenubarSeparator,
  type GhostMenubarSeparatorElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostMenubarSeparatorComponent = defineComponent({
  name: 'GhostMenubarSeparator',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostMenubarSeparatorElement>,
      default: 'div',
    },
    decorative: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { attrs }) {
    return () =>
      h(GhostUnstyledMenubarSeparator, {
        ...attrs,
        as: props.as,
        decorative: props.decorative,
      })
  },
})

/** Themed {@link GhostMenubarSeparator} wrapper. */
export const GhostMenubarSeparator =
  GhostMenubarSeparatorComponent as GhostThemedComponent<
    typeof GhostMenubarSeparatorComponent,
    typeof GhostUnstyledMenubarSeparator
  >

export type { GhostMenubarSeparatorElement }
