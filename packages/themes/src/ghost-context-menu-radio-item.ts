import { defineComponent, h, ref, type Component, type PropType } from 'vue'

import {
  GhostContextMenuRadioItem as GhostUnstyledContextMenuRadioItem,
  type GhostContextMenuRadioItemElement,
  type GhostContextMenuRadioItemExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostContextMenuRadioItemComponent = defineComponent({
  name: 'GhostContextMenuRadioItem',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostContextMenuRadioItemElement>,
      default: 'div',
    },
    value: {
      type: String,
      required: true,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  emits: {
    select: (value: string, event: Event) =>
      typeof value === 'string' && event instanceof Event,
  },
  setup(props, { attrs, slots, emit, expose }) {
    const inner = ref<GhostContextMenuRadioItemExposed | null>(null)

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
    } satisfies GhostContextMenuRadioItemExposed)

    const UnstyledRadioItem = GhostUnstyledContextMenuRadioItem as Component

    return () =>
      h(
        UnstyledRadioItem,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          value: props.value,
          disabled: props.disabled,
          onSelect: (value: string, event: Event) => {
            emit('select', value, event)
          },
        },
        slots,
      )
  },
})

/** Themed {@link GhostContextMenuRadioItem} wrapper. */
export const GhostContextMenuRadioItem =
  GhostContextMenuRadioItemComponent as GhostThemedPolymorphicComponent<
    typeof GhostContextMenuRadioItemComponent,
    GhostContextMenuRadioItemElement,
    'div'
  >

export type {
  GhostContextMenuRadioItemElement,
  GhostContextMenuRadioItemExposed,
}
