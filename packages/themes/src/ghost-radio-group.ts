import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostRadioGroup as GhostUnstyledRadioGroup,
  type GhostRadioGroupExposed,
  type GhostRadioGroupOrientation,
} from '@ghostvue/vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import type { GhostThemedComponent } from './themed-component'

/** Visual density for radio stacks. */
export type GhostRadioGroupSize = 'sm' | 'md' | 'lg'

const GhostRadioGroupComponent = defineComponent({
  name: 'GhostRadioGroup',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    defaultValue: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    name: { type: String as PropType<string | undefined>, default: undefined },
    disabled: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    orientation: {
      type: String as PropType<GhostRadioGroupOrientation>,
      default: 'vertical',
    },
    size: { type: String as PropType<GhostRadioGroupSize>, default: 'md' },
  },
  emits: {
    'update:modelValue': (value: string) => typeof value === 'string',
  },
  setup(props, { attrs, slots, emit, expose }) {
    const scopeAttrs = useConsumerScopeAttrs()
    const inner = ref<GhostRadioGroupExposed | null>(null)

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
    } satisfies GhostRadioGroupExposed)

    return () =>
      h('span', { class: 'ghost-themed-scope' }, [
        h(
          GhostUnstyledRadioGroup,
          {
            ...attrs,
            ...scopeAttrs(),
            ref: inner,
            ...(props.modelValue !== undefined
              ? { modelValue: props.modelValue }
              : {}),
            defaultValue: props.defaultValue,
            name: props.name,
            disabled: props.disabled,
            required: props.required,
            invalid: props.invalid,
            orientation: props.orientation,
            'data-size': props.size === 'md' ? undefined : props.size,
            'onUpdate:modelValue': (value: string) => {
              emit('update:modelValue', value)
            },
          },
          slots,
        ),
      ])
  },
})

/**
 * Themed radio group: layout tokens only. Behavior stays on unstyled parts.
 */
export const GhostRadioGroup = GhostRadioGroupComponent as GhostThemedComponent<
  typeof GhostRadioGroupComponent,
  typeof GhostUnstyledRadioGroup
>

export { GhostRadioCard, type GhostRadioCardExposed } from './ghost-radio-card'

export {
  GhostRadioGroupItem,
  type GhostRadioGroupItemExposed,
} from './ghost-radio-group-item'

export type { GhostRadioGroupExposed }
