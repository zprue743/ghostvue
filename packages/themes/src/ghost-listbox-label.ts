import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostListboxLabel as GhostUnstyledListboxLabel,
  type GhostListboxLabelElement,
  type GhostListboxLabelExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostListboxLabelComponent = defineComponent({
  name: 'GhostListboxLabel',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostListboxLabelElement>,
      default: 'div',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostListboxLabelExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostListboxLabelExposed)

    return () =>
      h(
        GhostUnstyledListboxLabel,
        { ...attrs, ref: inner, as: props.as, 'data-themed': '' },
        slots,
      )
  },
})

/** Themed {@link GhostListboxLabel} wrapper. */
export const GhostListboxLabel =
  GhostListboxLabelComponent as GhostThemedComponent<
    typeof GhostListboxLabelComponent,
    typeof GhostUnstyledListboxLabel
  >

export type { GhostListboxLabelElement, GhostListboxLabelExposed }
