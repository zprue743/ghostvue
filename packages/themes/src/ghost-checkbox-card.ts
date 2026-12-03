import { defineComponent, h, ref } from 'vue'

import {
  GhostCheckboxCard as GhostUnstyledGhostCheckboxCard,
  type GhostCheckboxCardExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostCheckboxCardComponent = defineComponent({
  name: 'GhostCheckboxCard',
  inheritAttrs: false,
  props: {
    value: { type: String, required: true },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostCheckboxCardExposed | null>(null)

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
    } satisfies GhostCheckboxCardExposed)

    return () =>
      h(
        GhostUnstyledGhostCheckboxCard,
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
 * Themed {@link GhostCheckboxCard} wrapper: a card-shaped member of the themed
 * {@link GhostCheckboxGroup}. It adds no props; the surface styles live in
 * `ghost-checkbox-card.css` and read existing semantic tokens. Attributes and
 * slots pass through to the unstyled card, which splits them between its
 * `<label>` root and the inner input.
 */
export const GhostCheckboxCard =
  GhostCheckboxCardComponent as GhostThemedComponent<
    typeof GhostCheckboxCardComponent,
    typeof GhostUnstyledGhostCheckboxCard
  >

export type { GhostCheckboxCardExposed }
