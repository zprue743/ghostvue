import {
  defineComponent,
  h,
  useTemplateRef,
  type PropType,
  type SlotsType,
} from 'vue'

import {
  GhostTagsInput as GhostUnstyledTagsInput,
  type GhostTagsInputExposed,
  type GhostTagsInputMessages,
  type GhostTagsInputProps,
} from '@ghostvue/vue'

/** The themed free-form tag editor, backed by the headless form control. */
export const GhostTagsInput = defineComponent({
  name: 'GhostTagsInput',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: Array as PropType<readonly string[]>,
      default: undefined,
    },
    defaultValue: {
      type: Array as PropType<readonly string[]>,
      default: () => [],
    },
    delimiters: {
      type: Array as PropType<readonly (',' | ';')[]>,
      default: () => [],
    },
    name: { type: String, default: undefined },
    disabled: Boolean,
    readonly: Boolean,
    required: Boolean,
    invalid: Boolean,
    messages: {
      type: Object as PropType<Partial<GhostTagsInputMessages>>,
      default: undefined,
    },
  },
  emits: {
    'update:modelValue': (value: string[]) => Array.isArray(value),
  },
  slots: Object as SlotsType<{ tag: { value: string } }>,
  setup(props, { attrs, emit, expose, slots }) {
    const inner = useTemplateRef<GhostTagsInputExposed>('inner')
    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus() {
        inner.value?.focus()
      },
    } satisfies GhostTagsInputExposed)

    return () =>
      h(
        GhostUnstyledTagsInput,
        {
          ...attrs,
          ...props,
          ref: 'inner',
          'data-themed': '',
          'onUpdate:modelValue': (value: string[]) => {
            emit('update:modelValue', value)
          },
        },
        slots,
      )
  },
})

export type {
  GhostTagsInputExposed,
  GhostTagsInputMessages,
  GhostTagsInputProps,
}
