import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostBreadcrumbLink as GhostUnstyledBreadcrumbLink,
  type GhostBreadcrumbLinkElement,
  type GhostBreadcrumbLinkExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostBreadcrumbLinkComponent = defineComponent({
  name: 'GhostBreadcrumbLink',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object] as PropType<
        GhostBreadcrumbLinkElement | undefined
      >,
      // No default on purpose: a config provider may decide.
      default: undefined,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostBreadcrumbLinkExposed | null>(null)
    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus(options?: FocusOptions) {
        inner.value?.focus(options)
      },
      blur() {
        inner.value?.blur()
      },
    } satisfies GhostBreadcrumbLinkExposed)
    return () =>
      h(
        GhostUnstyledBreadcrumbLink,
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

/** Themed {@link GhostBreadcrumbLink} wrapper. */
export const GhostBreadcrumbLink =
  GhostBreadcrumbLinkComponent as GhostThemedPolymorphicComponent<
    typeof GhostBreadcrumbLinkComponent,
    GhostBreadcrumbLinkElement,
    'a'
  >
