import { defineComponent, h, ref, type SetupContext } from 'vue'

import {
  GhostSelect as GhostUnstyledSelect,
  type GhostSelectExposed,
  type GhostSelectMessages,
  type GhostSelectModelValue,
  type GhostSelectValueInput,
} from '@ghostvue/vue'

/** Props of the themed {@link GhostSelect} root, generic over `multiple`. */
export interface GhostSelectThemedProps<Multiple extends boolean = false> {
  /** Selects the `string[]` model. Read once at setup. @default false */
  multiple?: Multiple
  modelValue?: GhostSelectValueInput<Multiple> | undefined
  defaultValue?: GhostSelectValueInput<Multiple> | undefined
  name?: string | undefined
  form?: string | undefined
  disabled?: boolean
  required?: boolean
  invalid?: boolean
  open?: boolean | undefined
  defaultOpen?: boolean
  placeholder?: string | undefined
  messages?: GhostSelectMessages | undefined
}

// Listener props in the generic setup signature let consumers infer the
// emitted payload from `multiple`; at runtime they are ordinary emits.
interface SelectListeners<Multiple extends boolean> {
  'onUpdate:modelValue'?: (value: GhostSelectModelValue<Multiple>) => void
  'onUpdate:open'?: (open: boolean) => void
}

const propOptions = {
  // Boolean casting keeps the bare `multiple` attribute `true` at runtime.
  multiple: { type: Boolean, default: false },
  // `null` accepts both shapes; the inner root validates nothing further.
  modelValue: { type: null, default: undefined },
  defaultValue: { type: null, default: undefined },
  name: { type: String, default: undefined },
  form: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  open: { type: Boolean, default: undefined },
  defaultOpen: { type: Boolean, default: false },
  placeholder: { type: String, default: undefined },
  messages: { type: Object, default: undefined },
} satisfies Record<keyof GhostSelectThemedProps<boolean>, unknown>

function isModelValue(value: unknown): boolean {
  return (
    value === undefined ||
    typeof value === 'string' ||
    (Array.isArray(value) &&
      value.every((member) => typeof member === 'string'))
  )
}

const emits = {
  'update:modelValue': isModelValue,
  'update:open': (open: unknown) => typeof open === 'boolean',
}

// Vue infers `Multiple` from the generic setup. Runtime prop and emit
// options are attached separately so their constructors cannot narrow it.
const Select = Object.assign(
  defineComponent(
    <Multiple extends boolean = false>(
      props: GhostSelectThemedProps<Multiple> & SelectListeners<Multiple>,
      { attrs, emit, slots, expose }: SetupContext,
    ) => {
      const inner = ref<GhostSelectExposed | null>(null)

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
      } satisfies GhostSelectExposed)

      return () =>
        h(
          GhostUnstyledSelect,
          {
            ...attrs,
            ref: inner,
            multiple: props.multiple ?? false,
            modelValue: props.modelValue,
            defaultValue: props.defaultValue,
            name: props.name,
            form: props.form,
            disabled: props.disabled ?? false,
            required: props.required ?? false,
            invalid: props.invalid ?? false,
            open: props.open,
            defaultOpen: props.defaultOpen ?? false,
            placeholder: props.placeholder,
            messages: props.messages,
            // `h()` sees the inner root's union payload; forward it as is.
            'onUpdate:modelValue': (next: GhostSelectModelValue<boolean>) => {
              emit('update:modelValue', next)
            },
            'onUpdate:open': (next: boolean) => {
              emit('update:open', next)
            },
          },
          slots,
        )
    },
    { name: 'GhostSelect', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed {@link GhostSelect} root wrapper. The generic constructor keeps
 * `Multiple` inference from the bare `multiple` attribute in templates.
 */
export const GhostSelect = Select as (new <Multiple extends boolean = false>(
  ...args: ConstructorParameters<typeof Select<Multiple>>
) => InstanceType<typeof Select<Multiple>> & GhostSelectExposed) &
  Pick<typeof Select, 'props' | 'emits'>

export type { GhostSelectExposed }
