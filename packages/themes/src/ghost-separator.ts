import { defineComponent, h, type PropType } from 'vue'

import {
  GhostSeparator as GhostUnstyledSeparator,
  type GhostSeparatorElement,
  type GhostSeparatorOrientation,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostSeparatorComponent = defineComponent({
  name: 'GhostSeparator',
  inheritAttrs: false,
  props: {
    as: {
      type: String as PropType<GhostSeparatorElement>,
      default: undefined,
    },
    decorative: { type: Boolean, default: false },
    orientation: {
      type: String as PropType<GhostSeparatorOrientation>,
      default: 'horizontal',
    },
  },
  setup(props, { attrs }) {
    // No scope wrapper: `as="li"` must stay a direct child of its list, and a
    // span between `ul` and `li` is invalid markup. `data-themed` attaches
    // the recipe to the root itself, as on GhostSkeleton. The root is this
    // component's root, so Vue gives it the consumer's scoped-style id.
    return () =>
      h(GhostUnstyledSeparator, {
        ...attrs,
        // Omit `as` when unset so exactOptionalPropertyTypes stays satisfied
        // and the unstyled default (hr vs div) still applies.
        ...(props.as ? { as: props.as } : {}),
        decorative: props.decorative,
        orientation: props.orientation,
        'data-themed': '',
      })
  },
})

/**
 * Themed wrapper: `data-themed` for recipes, with no wrapper element. Behavior
 * stays on the unstyled primitive; native attrs fall through. `as` has no
 * static default — the headless component picks `hr` or `div` from
 * orientation.
 */
export const GhostSeparator = GhostSeparatorComponent as GhostThemedComponent<
  typeof GhostSeparatorComponent,
  typeof GhostUnstyledSeparator
>

export type { GhostSeparatorElement, GhostSeparatorOrientation }
