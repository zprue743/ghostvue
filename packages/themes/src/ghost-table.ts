import { defineComponent, h, ref } from 'vue'

import {
  GhostTable as GhostUnstyledTable,
  type GhostTableExposed,
} from '@ghostvue/vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import type { GhostThemedComponent } from './themed-component'

const GhostTableComponent = defineComponent({
  name: 'GhostTable',
  inheritAttrs: false,
  props: {
    containHorizontal: {
      type: Boolean,
      default: false,
    },
    scrollLabel: {
      type: String,
      default: undefined,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const scopeAttrs = useConsumerScopeAttrs()
    const inner = ref<GhostTableExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostTableExposed)

    return () =>
      h('div', { class: 'ghost-themed-scope' }, [
        h(
          GhostUnstyledTable,
          {
            ...attrs,
            ...scopeAttrs(),
            containHorizontal: props.containHorizontal,
            ...(props.scrollLabel ? { scrollLabel: props.scrollLabel } : {}),
            ref: inner,
          },
          slots,
        ),
      ])
  },
})

/**
 * Themed {@link GhostTable} root. Sub-parts stay unstyled; recipes target
 * `data-part` under `.ghost-themed-scope`.
 */
export const GhostTable = GhostTableComponent as GhostThemedComponent<
  typeof GhostTableComponent,
  typeof GhostUnstyledTable
>

export type { GhostTableExposed }
