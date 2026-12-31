import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostCollapsibleTrigger as GhostUnstyledCollapsibleTrigger,
  type GhostCollapsibleTriggerElement,
  type GhostCollapsibleTriggerExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

/** Another GhostVue control, such as GhostButton, keeps its own look. */
function isGhostControl(host: GhostCollapsibleTriggerElement): boolean {
  if (typeof host === 'string') return false
  return /^Ghost[A-Z]/u.test(host.name ?? '')
}

const GhostCollapsibleTriggerComponent = defineComponent({
  name: 'GhostCollapsibleTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostCollapsibleTriggerElement>,
      default: 'button',
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostCollapsibleTriggerExposed | null>(null)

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
    } satisfies GhostCollapsibleTriggerExposed)

    return () =>
      h(
        GhostUnstyledCollapsibleTrigger,
        {
          ...attrs,
          ref: inner,
          // Private: tells the recipe that this trigger may have its mark.
          'data-disclosure': isGhostControl(props.as) ? undefined : '',
          as: props.as,
          disabled: props.disabled,
        },
        slots,
      )
  },
})

/** Themed {@link GhostCollapsibleTrigger} wrapper. */
export const GhostCollapsibleTrigger =
  GhostCollapsibleTriggerComponent as GhostThemedPolymorphicComponent<
    typeof GhostCollapsibleTriggerComponent,
    GhostCollapsibleTriggerElement,
    'button'
  >

export type { GhostCollapsibleTriggerElement, GhostCollapsibleTriggerExposed }
