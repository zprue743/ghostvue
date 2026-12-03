import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostInteractiveSurface as GhostUnstyledInteractiveSurface,
  type InteractiveEffect,
  type InteractiveSurfaceElement,
  type GhostInteractiveSurfaceExposed,
} from '@ghostvue/vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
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
      type: Array as PropType<InteractiveEffect[]>,
      default: () => ['spotlight'],
    },
  },
  setup(props, { attrs, slots, expose }) {
    const scopeAttrs = useConsumerScopeAttrs()
    const inner = ref<GhostInteractiveSurfaceExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostInteractiveSurfaceExposed)

    return () =>
      h('span', { class: 'ghost-themed-scope' }, [
        h(
          GhostUnstyledInteractiveSurface,
          {
            ...attrs,
            ...scopeAttrs(),
            ref: inner,
            as: props.as,
            effects: props.effects,
          },
          slots,
        ),
      ])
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
  GhostInteractiveSurfaceExposed,
}
