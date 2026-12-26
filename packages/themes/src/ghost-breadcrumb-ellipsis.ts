import { defineComponent, h, type PropType } from 'vue'

import { GhostBreadcrumbEllipsis as GhostUnstyledBreadcrumbEllipsis } from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostBreadcrumbEllipsisComponent = defineComponent({
  name: 'GhostBreadcrumbEllipsis',
  inheritAttrs: false,
  props: {
    // Unset must reach the headless part, so the root's `messages` can apply.
    label: {
      type: String as PropType<string | undefined>,
      default: undefined,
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
