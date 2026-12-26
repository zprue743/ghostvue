import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostComboboxTrigger as GhostUnstyledComboboxTrigger,
  type GhostComboboxTriggerElement,
  type GhostComboboxTriggerExposed,
} from '@ghostvue/vue'

import type { GhostComboboxSize } from './ghost-combobox-size'
import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostComboboxTriggerComponent = defineComponent({
  name: 'GhostComboboxTrigger',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostComboboxTriggerElement>,
      default: 'button',
    },
    disabled: { type: Boolean, default: false },
    /**
     * Consumed by the wrapper and rendered as `data-size`. It is not forwarded
     * to a component `as` host, even one that declares its own `size` prop.
     */
    size: { type: String as PropType<GhostComboboxSize>, default: 'md' },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostComboboxTriggerExposed | null>(null)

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
    } satisfies GhostComboboxTriggerExposed)

    return () =>
      h(
        GhostUnstyledComboboxTrigger,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          disabled: props.disabled,
          class: ['ghost-combobox-trigger', attrs.class],
          'data-themed': '',
          'data-size': props.size === 'md' ? undefined : props.size,
        },
        slots,
      )
  },
})

/** Themed {@link GhostComboboxTrigger} wrapper. */
export const GhostComboboxTrigger =
  GhostComboboxTriggerComponent as GhostThemedPolymorphicComponent<
    typeof GhostComboboxTriggerComponent,
    GhostComboboxTriggerElement,
    'button'
  >

export type { GhostComboboxTriggerElement, GhostComboboxTriggerExposed }
