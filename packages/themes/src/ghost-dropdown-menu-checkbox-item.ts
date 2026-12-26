import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostDropdownMenuCheckboxItem as GhostUnstyledDropdownMenuCheckboxItem,
  type GhostDropdownMenuCheckboxItemElement,
  type GhostDropdownMenuCheckboxItemExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

const GhostDropdownMenuCheckboxItemComponent = defineComponent({
  name: 'GhostDropdownMenuCheckboxItem',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostDropdownMenuCheckboxItemElement>,
      default: 'div',
    },
    checked: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
    /** Same state as `checked`, for plain `v-model`. `checked` wins when both are set. */
    modelValue: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
    defaultChecked: {
      type: Boolean,
      default: false,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  emits: {
    'update:checked': (checked: boolean) => typeof checked === 'boolean',
    'update:modelValue': (checked: boolean) => typeof checked === 'boolean',
  },
  setup(props, { attrs, slots, emit, expose }) {
    const inner = ref<GhostDropdownMenuCheckboxItemExposed | null>(null)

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
    } satisfies GhostDropdownMenuCheckboxItemExposed)

    return () =>
      h(
        GhostUnstyledDropdownMenuCheckboxItem,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          checked: props.checked,
          modelValue: props.modelValue,
          defaultChecked: props.defaultChecked,
          disabled: props.disabled,
          'onUpdate:checked': (next: boolean) => {
            emit('update:checked', next)
          },
          'onUpdate:modelValue': (next: boolean) => {
            emit('update:modelValue', next)
          },
        },
        slots,
      )
  },
})

/** Themed {@link GhostDropdownMenuCheckboxItem} wrapper. */
export const GhostDropdownMenuCheckboxItem =
  GhostDropdownMenuCheckboxItemComponent as GhostThemedPolymorphicComponent<
    typeof GhostDropdownMenuCheckboxItemComponent,
    GhostDropdownMenuCheckboxItemElement,
    'div'
  >

export type {
  GhostDropdownMenuCheckboxItemElement,
  GhostDropdownMenuCheckboxItemExposed,
}
