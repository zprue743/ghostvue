import { defineComponent, ref, type PropType } from 'vue'

import {
  GhostInteractiveSurface as GhostUnstyledInteractiveSurface,
  type InteractiveEffect,
  type InteractiveSurfaceElement,
  type InteractiveSurfaceRest,
  type GhostInteractiveSurfaceExposed,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

const GhostInteractiveSurfaceComponent = defineComponent({
  name: 'GhostInteractiveSurface',
  inheritAttrs: false,
  props: {
    as: {
      type: String as PropType<InteractiveSurfaceElement>,
      default: 'div',
    },
    effects: {
      type: Array as PropType<readonly InteractiveEffect[]>,
      default: () => ['spotlight'],
    },
    rest: {
      type: String as PropType<InteractiveSurfaceRest>,
      default: 'hidden',
    },
  },
  setup(props, { slots, expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostInteractiveSurfaceExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostInteractiveSurfaceExposed)

    return () =>
      themedScope(
        GhostUnstyledInteractiveSurface,
        {
          ref: inner,
          as: props.as,
          effects: props.effects,
          rest: props.rest,
        },
        slots,
      )
  },
})

/**
 * Themed wrapper: instance-scoped CSS. Behavior stays on the unstyled
 * primitive; native attrs fall through.
 */
export const GhostInteractiveSurface =
  GhostInteractiveSurfaceComponent as GhostThemedComponent<
    typeof GhostInteractiveSurfaceComponent,
    typeof GhostUnstyledInteractiveSurface
  >

export type {
  InteractiveEffect,
  InteractiveSurfaceElement,
  InteractiveSurfaceRest,
  GhostInteractiveSurfaceExposed,
}
