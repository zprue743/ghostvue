import { defineComponent, h, useTemplateRef, type PropType } from 'vue'

import {
  GhostEditable as GhostUnstyledEditable,
  type GhostEditableCancelDetail,
  type GhostEditableCancelReason,
  type GhostEditableCommitOn,
  type GhostEditableExposed,
  type GhostEditableMessages,
  type GhostEditableProps,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

/** Size of the field and buttons. Omitting it selects `md`. */
export type GhostEditableSize = 'sm' | 'md' | 'lg'

const optionalString = {
  type: String as PropType<string | undefined>,
  default: undefined,
}

const GhostEditableComponent = defineComponent({
  name: 'GhostEditable',
  inheritAttrs: false,
  props: {
    label: { type: String, required: true },
    modelValue: optionalString,
    defaultValue: optionalString,
    editing: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
    defaultEditing: Boolean,
    commitOn: {
      type: String as PropType<GhostEditableCommitOn>,
      default: 'blur',
    },
    placeholder: optionalString,
    validate: {
      type: Function as PropType<GhostEditableProps['validate']>,
      default: undefined,
    },
    invalid: Boolean,
    disabled: Boolean,
    readonly: Boolean,
    name: optionalString,
    form: optionalString,
    messages: {
      type: Object as PropType<Partial<GhostEditableMessages> | undefined>,
      default: undefined,
    },
    size: { type: String as PropType<GhostEditableSize>, default: 'md' },
    block: Boolean,
  },
  emits: {
    'update:modelValue': (value: string) => typeof value === 'string',
    'update:editing': (editing: boolean) => typeof editing === 'boolean',
    cancel: (detail: GhostEditableCancelDetail) =>
      typeof detail.draft === 'string',
  },
  setup(props, { attrs, emit, expose, slots }) {
    const inner = useTemplateRef<GhostEditableExposed>('inner')
    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus(options) {
        inner.value?.focus(options)
      },
      edit() {
        inner.value?.edit()
      },
      commit: () => inner.value?.commit() ?? true,
      cancel() {
        inner.value?.cancel()
      },
    } satisfies GhostEditableExposed)

    return () => {
      const { label, size, block, ...editable } = props
      // `cancel` shares its name with a native DOM event. A record keeps `h()`
      // from resolving to the native-element overload.
      const forwarded: Record<string, unknown> = {
        ...attrs,
        ...editable,
        ref: 'inner',
        'data-themed': '',
        // CSS treats a missing attribute as the default (md).
        'data-size': size === 'md' ? undefined : size,
        'data-block': block ? '' : undefined,
        'onUpdate:modelValue': (value: string) => {
          emit('update:modelValue', value)
        },
        'onUpdate:editing': (editing: boolean) => {
          emit('update:editing', editing)
        },
        onCancel: (detail: GhostEditableCancelDetail) => {
          emit('cancel', detail)
        },
      }
      return h(GhostUnstyledEditable, { ...forwarded, label }, slots)
    }
  },
})

/** Themed text that turns into a text field in place. */
export const GhostEditable = GhostEditableComponent as GhostThemedComponent<
  typeof GhostEditableComponent,
  typeof GhostUnstyledEditable
>

export type {
  GhostEditableCancelDetail,
  GhostEditableCancelReason,
  GhostEditableCommitOn,
  GhostEditableExposed,
  GhostEditableMessages,
  GhostEditableProps,
}
