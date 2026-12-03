import { defineComponent, h, type PropType } from 'vue'

import {
  GhostBreadcrumbItem as GhostUnstyledBreadcrumbItem,
  type GhostBreadcrumbItemElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostBreadcrumbItemComponent = defineComponent({
  name: 'GhostBreadcrumbItem',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object] as PropType<GhostBreadcrumbItemElement>,
      default: 'li',
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledBreadcrumbItem,
        {
          ...attrs,
          as: props.as,
          'data-themed': '',
        },
        slots,
      )
  },
})

/** Themed {@link GhostBreadcrumbItem} wrapper. */
export const GhostBreadcrumbItem =
  GhostBreadcrumbItemComponent as GhostThemedComponent<
    typeof GhostBreadcrumbItemComponent,
    typeof GhostUnstyledBreadcrumbItem
  >
