import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostTabsList as GhostUnstyledTabsList,
  type GhostTabsListElement,
  type GhostTabsListExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

/**
 * Height, label size and padding of every trigger in the list, read from
 * `control.size.*`. Omitting it selects `md`, matching a `GhostButton` or
 * `GhostInput` of the same size. Panels keep their padding at every size.
 */
export type GhostTabsListSize = 'sm' | 'md' | 'lg'

const GhostTabsListComponent = defineComponent({
  name: 'GhostTabsList',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostTabsListElement>,
      default: 'div',
    },
    size: {
      type: String as PropType<GhostTabsListSize>,
      default: 'md',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostTabsListExposed | null>(null)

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
    } satisfies GhostTabsListExposed)

    return () =>
      h(
        GhostUnstyledTabsList,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          'data-themed': '',
          // GhostTabs is renderless, so the list carries the size hook for
          // its triggers. A missing attribute means `md`.
          'data-size': props.size === 'md' ? undefined : props.size,
        },
        slots,
      )
  },
})

/** Themed {@link GhostTabsList} wrapper. */
export const GhostTabsList = GhostTabsListComponent as GhostThemedComponent<
  typeof GhostTabsListComponent,
  typeof GhostUnstyledTabsList
>

export type { GhostTabsListElement, GhostTabsListExposed }
