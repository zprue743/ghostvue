import { defineComponent, ref, type PropType } from 'vue'

import {
  GhostMenubar as GhostUnstyledMenubar,
  type GhostMenubarExposed,
  type GhostMenubarProps,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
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
  setup(props, { slots, expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostMenubarExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostMenubarExposed)

    return () =>
      themedScope(
        GhostUnstyledMenubar,
        {
          ref: inner,
          as: props.as,
          dir: props.dir,
        },
        slots,
      )
  },
})

/** Themed {@link GhostMenubar} root wrapper. */
export const GhostMenubar = GhostMenubarComponent as GhostThemedComponent<
  typeof GhostMenubarComponent,
  typeof GhostUnstyledMenubar
>

export type { GhostMenubarExposed, GhostMenubarProps }
