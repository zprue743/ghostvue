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

/**
 * Height of one row, font size and tag height, read from `control.size.*`.
 * Omitting it selects `md`, matching a `GhostInput` of the same size.
 */
export type GhostTagsInputSize = 'sm' | 'md' | 'lg'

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
    size: { type: String as PropType<GhostTagsInputSize>, default: 'md' },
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
      blur() {
        inner.value?.blur()
      },
    } satisfies GhostTagsInputExposed)

    return () => {
      const { size, ...forwarded } = props
      return h(
        GhostUnstyledTagsInput,
        {
          ...attrs,
          ...forwarded,
          ref: 'inner',
          'data-themed': '',
          // CSS treats a missing attribute as the default (md).
          'data-size': size === 'md' ? undefined : size,
          'onUpdate:modelValue': (value: string[]) => {
            emit('update:modelValue', value)
          },
        },
        slots,
      )
    }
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
