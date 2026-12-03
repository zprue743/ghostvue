import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostTabsList as GhostUnstyledTabsList,
  type GhostTabsListElement,
  type GhostTabsListExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostTabsListComponent = defineComponent({
  name: 'GhostTabsList',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostTabsListElement>,
      default: 'div',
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
