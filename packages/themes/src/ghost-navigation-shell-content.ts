import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostNavigationShellContent as GhostUnstyledNavigationShellContent,
  type GhostNavigationShellContentElement,
  type GhostNavigationShellContentExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostNavigationShellContentComponent = defineComponent({
  name: 'GhostNavigationShellContent',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostNavigationShellContentElement>,
      default: 'div',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostNavigationShellContentExposed | null>(null)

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
    } satisfies GhostNavigationShellContentExposed)

    return () =>
      h(
        GhostUnstyledNavigationShellContent,
        {
          ...attrs,
          ref: inner,
          as: props.as,
        },
        slots,
      )
  },
})

/** Themed {@link GhostNavigationShellContent} wrapper. */
export const GhostNavigationShellContent =
  GhostNavigationShellContentComponent as GhostThemedPolymorphicComponent<
    typeof GhostNavigationShellContentComponent,
    GhostNavigationShellContentElement,
    'div'
  >

export type {
  GhostNavigationShellContentElement,
  GhostNavigationShellContentExposed,
}
