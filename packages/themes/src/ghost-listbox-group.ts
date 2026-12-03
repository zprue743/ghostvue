import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostListboxGroup as GhostUnstyledListboxGroup,
  type GhostListboxGroupElement,
  type GhostListboxGroupExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostListboxGroupComponent = defineComponent({
  name: 'GhostListboxGroup',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostListboxGroupElement>,
      default: 'div',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostListboxGroupExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostListboxGroupExposed)

    return () =>
      h(
        GhostUnstyledListboxGroup,
        { ...attrs, ref: inner, as: props.as, 'data-themed': '' },
        slots,
      )
  },
})

/** Themed {@link GhostListboxGroup} wrapper. */
export const GhostListboxGroup =
  GhostListboxGroupComponent as GhostThemedComponent<
    typeof GhostListboxGroupComponent,
    typeof GhostUnstyledListboxGroup
  >

export type { GhostListboxGroupElement, GhostListboxGroupExposed }
