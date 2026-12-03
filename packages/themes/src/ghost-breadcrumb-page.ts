import { defineComponent, h, type PropType } from 'vue'

import {
  GhostBreadcrumbPage as GhostUnstyledBreadcrumbPage,
  type GhostBreadcrumbPageElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostBreadcrumbPageComponent = defineComponent({
  name: 'GhostBreadcrumbPage',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object] as PropType<GhostBreadcrumbPageElement>,
      default: 'span',
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledBreadcrumbPage,
        {
          ...attrs,
          as: props.as,
          'data-themed': '',
        },
        slots,
      )
  },
})

/** Themed {@link GhostBreadcrumbPage} wrapper. */
export const GhostBreadcrumbPage =
  GhostBreadcrumbPageComponent as GhostThemedComponent<
    typeof GhostBreadcrumbPageComponent,
    typeof GhostUnstyledBreadcrumbPage
  >
