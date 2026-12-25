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

import type { GhostThemedComponent } from './themed-component'

const GhostTagsInputComponent = defineComponent({
  name: 'GhostTagsInput',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: Array as PropType<readonly string[] | undefined>,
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
    name: { type: String as PropType<string | undefined>, default: undefined },
    disabled: Boolean,
    readonly: Boolean,
    required: Boolean,
    invalid: Boolean,
    messages: {
      type: Object as PropType<Partial<GhostTagsInputMessages> | undefined>,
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

/** The themed free-form tag editor, backed by the headless form control. */
export const GhostTagsInput = GhostTagsInputComponent as GhostThemedComponent<
  typeof GhostTagsInputComponent,
  typeof GhostUnstyledTagsInput
>

export type {
  GhostTagsInputExposed,
  GhostTagsInputMessages,
  GhostTagsInputProps,
}
