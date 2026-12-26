import { defineComponent, type PropType } from 'vue'

import {
  GhostColorSwatch as GhostUnstyledColorSwatch,
  type GhostColorSwatchProps,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

/** Chip dimensions. Omitting it selects `md`. */
export type GhostColorSwatchSize = 'sm' | 'md' | 'lg'

const GhostColorSwatchComponent = defineComponent({
  name: 'GhostColorSwatch',
  inheritAttrs: false,
  props: {
    color: { type: String, required: true },
    size: { type: String as PropType<GhostColorSwatchSize>, default: 'md' },
  },
  setup(props) {
    const themedScope = useThemedScopeWrapper('contents')
    return () =>
      themedScope(GhostUnstyledColorSwatch, {
        color: props.color,
        // CSS treats a missing attribute as the default (md).
        'data-size': props.size === 'md' ? undefined : props.size,
      })
  },
})

/** Themed color chip with a border, and a checkerboard behind the color. */
export const GhostColorSwatch =
  GhostColorSwatchComponent as GhostThemedComponent<
    typeof GhostColorSwatchComponent,
    typeof GhostUnstyledColorSwatch
  >

export type { GhostColorSwatchProps }
