import { defineComponent, h } from 'vue'

import { GhostBreadcrumbEllipsis as GhostUnstyledBreadcrumbEllipsis } from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostBreadcrumbEllipsisComponent = defineComponent({
  name: 'GhostBreadcrumbEllipsis',
  inheritAttrs: false,
  props: {
    label: {
      type: String,
      default: 'Show more breadcrumb segments',
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledBreadcrumbEllipsis,
        {
          ...attrs,
          label: props.label,
          'data-themed': '',
        },
        slots,
      )
  },
})

/** Themed {@link GhostBreadcrumbEllipsis} wrapper. */
export const GhostBreadcrumbEllipsis =
  GhostBreadcrumbEllipsisComponent as GhostThemedComponent<
    typeof GhostBreadcrumbEllipsisComponent,
    typeof GhostUnstyledBreadcrumbEllipsis
  >
