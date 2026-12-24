import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostNavigationShellTrigger as GhostUnstyledNavigationShellTrigger,
  type GhostNavigationShellTriggerElement,
  type GhostNavigationShellTriggerExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostNavigationShellTriggerComponent = defineComponent({
  name: 'GhostNavigationShellTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostNavigationShellTriggerElement>,
      default: 'button',
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostNavigationShellTriggerExposed | null>(null)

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
    } satisfies GhostNavigationShellTriggerExposed)

    return () =>
      h(
        GhostUnstyledNavigationShellTrigger,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          disabled: props.disabled,
        },
        slots,
      )
  },
})

/** Themed {@link GhostNavigationShellTrigger} wrapper. */
export const GhostNavigationShellTrigger =
  GhostNavigationShellTriggerComponent as GhostThemedPolymorphicComponent<
    typeof GhostNavigationShellTriggerComponent,
    GhostNavigationShellTriggerElement,
    'button'
  >

export type {
  GhostNavigationShellTriggerElement,
  GhostNavigationShellTriggerExposed,
}
