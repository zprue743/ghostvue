import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostMenubar as GhostUnstyledMenubar,
  type GhostMenubarExposed,
  type GhostMenubarProps,
} from '@ghostvue/vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import type { GhostThemedComponent } from './themed-component'

const GhostMenubarComponent = defineComponent({
  name: 'GhostMenubar',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<
        NonNullable<GhostMenubarProps['as']>
      >,
      default: 'div',
    },
    dir: {
      type: String as PropType<GhostMenubarProps['dir']>,
      default: undefined,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const scopeAttrs = useConsumerScopeAttrs()
    const inner = ref<GhostMenubarExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostMenubarExposed)

    return () =>
      h('span', { class: 'ghost-themed-scope' }, [
        h(
          GhostUnstyledMenubar,
          {
            ...attrs,
            ...scopeAttrs(),
            ref: inner,
            as: props.as,
            dir: props.dir,
          },
          slots,
        ),
      ])
  },
})

/** Themed {@link GhostMenubar} root wrapper. */
export const GhostMenubar = GhostMenubarComponent as GhostThemedComponent<
  typeof GhostMenubarComponent,
  typeof GhostUnstyledMenubar
>

export type { GhostMenubarExposed, GhostMenubarProps }
