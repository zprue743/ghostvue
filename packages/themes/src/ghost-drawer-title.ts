import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostDrawerTitle as GhostUnstyledDrawerTitle,
  type GhostDrawerTitleElement,
  type GhostDrawerTitleExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostDrawerTitleComponent = defineComponent({
  name: 'GhostDrawerTitle',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostDrawerTitleElement>,
      default: 'h2',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostDrawerTitleExposed | null>(null)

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
    } satisfies GhostDrawerTitleExposed)

    return () =>
      h(
        GhostUnstyledDrawerTitle,
        {
          ...attrs,
          ref: inner,
          as: props.as,
        },
        slots,
      )
  },
})

/** Themed {@link GhostDrawerTitle} wrapper. */
export const GhostDrawerTitle =
  GhostDrawerTitleComponent as GhostThemedComponent<
    typeof GhostDrawerTitleComponent,
    typeof GhostUnstyledDrawerTitle
  >

export type { GhostDrawerTitleElement, GhostDrawerTitleExposed }
