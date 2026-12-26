import { defineComponent, h, type PropType } from 'vue'

import {
  GhostBreadcrumb as GhostUnstyledBreadcrumb,
  type GhostBreadcrumbElement,
  type GhostBreadcrumbEllipsisExposed,
  type GhostBreadcrumbEllipsisProps,
  type GhostBreadcrumbExposed,
  type GhostBreadcrumbItemElement,
  type GhostBreadcrumbItemExposed,
  type GhostBreadcrumbLinkElement,
  type GhostBreadcrumbLinkExposed,
  type GhostBreadcrumbListElement,
  type GhostBreadcrumbListExposed,
  type GhostBreadcrumbMessages,
  type GhostBreadcrumbPageElement,
  type GhostBreadcrumbPageExposed,
  type GhostBreadcrumbProps,
  type GhostBreadcrumbSeparatorElement,
  type GhostBreadcrumbSeparatorExposed,
} from '@ghostvue/vue'

const GhostBreadcrumbComponent = defineComponent({
  name: 'GhostBreadcrumb',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object] as PropType<GhostBreadcrumbElement>,
      default: 'nav',
    },
    // Unset must reach the headless root, so a config provider can apply.
    ariaLabel: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    messages: {
      type: Object as PropType<Partial<GhostBreadcrumbMessages> | undefined>,
      default: undefined,
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledBreadcrumb,
        {
          ...attrs,
          as: props.as,
          ariaLabel: props.ariaLabel,
          messages: props.messages,
        },
        slots,
      )
  },
})

/** Themed {@link GhostBreadcrumb} root wrapper. */
export const GhostBreadcrumb = GhostBreadcrumbComponent as GhostThemedComponent<
  typeof GhostBreadcrumbComponent,
  typeof GhostUnstyledBreadcrumb
>

export { GhostBreadcrumbList } from './ghost-breadcrumb-list'
import type { GhostThemedComponent } from './themed-component'
export { GhostBreadcrumbItem } from './ghost-breadcrumb-item'
export { GhostBreadcrumbLink } from './ghost-breadcrumb-link'
export { GhostBreadcrumbPage } from './ghost-breadcrumb-page'
export { GhostBreadcrumbSeparator } from './ghost-breadcrumb-separator'
export { GhostBreadcrumbEllipsis } from './ghost-breadcrumb-ellipsis'

export type {
  GhostBreadcrumbElement,
  GhostBreadcrumbEllipsisExposed,
  GhostBreadcrumbEllipsisProps,
  GhostBreadcrumbExposed,
  GhostBreadcrumbItemElement,
  GhostBreadcrumbItemExposed,
  GhostBreadcrumbLinkElement,
  GhostBreadcrumbLinkExposed,
  GhostBreadcrumbListElement,
  GhostBreadcrumbListExposed,
  GhostBreadcrumbMessages,
  GhostBreadcrumbPageElement,
  GhostBreadcrumbPageExposed,
  GhostBreadcrumbProps,
  GhostBreadcrumbSeparatorElement,
  GhostBreadcrumbSeparatorExposed,
}
