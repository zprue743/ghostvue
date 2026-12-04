import { defineComponent, h, type PropType } from 'vue'

import {
  GhostBreadcrumbSeparator as GhostUnstyledBreadcrumbSeparator,
  type GhostBreadcrumbSeparatorElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostBreadcrumbSeparatorComponent = defineComponent({
  name: 'GhostBreadcrumbSeparator',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object] as PropType<GhostBreadcrumbSeparatorElement>,
      default: 'span',
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledBreadcrumbSeparator,
        {
          ...attrs,
          as: props.as,
          'data-themed': '',
        },
        slots,
      )
  },
})

/** Themed {@link GhostBreadcrumbSeparator} wrapper. */
export const GhostBreadcrumbSeparator =
  GhostBreadcrumbSeparatorComponent as GhostThemedComponent<
    typeof GhostBreadcrumbSeparatorComponent,
    typeof GhostUnstyledBreadcrumbSeparator
  >
