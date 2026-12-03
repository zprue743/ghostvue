import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostScrollSpyList as GhostUnstyledScrollSpyList,
  type GhostScrollSpyListElement,
  type GhostScrollSpyListExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostScrollSpyListComponent = defineComponent({
  name: 'GhostScrollSpyList',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object] as PropType<GhostScrollSpyListElement>,
      default: 'ol',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostScrollSpyListExposed | null>(null)
    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostScrollSpyListExposed)
    return () =>
      h(
        GhostUnstyledScrollSpyList,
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

/** Themed {@link GhostScrollSpyList} wrapper. */
export const GhostScrollSpyList =
  GhostScrollSpyListComponent as GhostThemedComponent<
    typeof GhostScrollSpyListComponent,
    typeof GhostUnstyledScrollSpyList
  >
