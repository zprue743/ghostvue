import { defineComponent, h, ref } from 'vue'

import {
  GhostRadioCard as GhostUnstyledGhostRadioCard,
  type GhostRadioCardExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostRadioCardComponent = defineComponent({
  name: 'GhostRadioCard',
  inheritAttrs: false,
  props: {
    value: { type: String, required: true },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostRadioCardExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      get inputElement() {
        return inner.value?.inputElement ?? null
      },
      focus(options?: FocusOptions) {
        inner.value?.focus(options)
      },
      blur() {
        inner.value?.blur()
      },
    } satisfies GhostRadioCardExposed)

    return () =>
      h(
        GhostUnstyledGhostRadioCard,
        {
          ...attrs,
          ref: inner,
          value: props.value,
          disabled: props.disabled,
        },
        slots,
      )
  },
})

/**
 * Themed {@link GhostRadioCard} wrapper: a card-shaped member of the themed
 * {@link GhostRadioGroup}. It adds no props; the surface styles live in
 * `ghost-radio-card.css` and read existing semantic tokens. Attributes and
 * slots pass through to the unstyled card, which splits them between its
 * `<label>` root and the inner input.
 */
export const GhostRadioCard = GhostRadioCardComponent as GhostThemedComponent<
  typeof GhostRadioCardComponent,
  typeof GhostUnstyledGhostRadioCard
>

export type { GhostRadioCardExposed }
