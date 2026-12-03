import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostBreadcrumbList as GhostUnstyledBreadcrumbList,
  type GhostBreadcrumbListElement,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostBreadcrumbListComponent = defineComponent({
  name: 'GhostBreadcrumbList',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object] as PropType<GhostBreadcrumbListElement>,
      default: 'ol',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<{ element: HTMLElement | null } | null>(null)
    expose({
      get element() {
        return inner.value?.element ?? null
      },
    })
    return () =>
      h(
        GhostUnstyledBreadcrumbList,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          'data-themed': '',
        },
        slots,
      )
  },
})

/** Themed {@link GhostBreadcrumbList} wrapper. */
export const GhostBreadcrumbList =
  GhostBreadcrumbListComponent as GhostThemedComponent<
    typeof GhostBreadcrumbListComponent,
    typeof GhostUnstyledBreadcrumbList
  >
