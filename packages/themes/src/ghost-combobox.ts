import {
  createVNode,
  defineComponent,
  ref,
  resolveDynamicComponent,
  type PropType,
  type SetupContext,
} from 'vue'

import {
  GhostCombobox as GhostUnstyledCombobox,
  type GhostComboboxExposed,
  type GhostComboboxMessages,
  type GhostComboboxModelValue,
  type GhostComboboxSearchPayload,
  type GhostComboboxValue,
} from '@ghostvue/vue'

/** Props the themed {@link GhostCombobox} forwards to the unstyled root. */
interface ThemedComboboxProps<Multiple extends boolean = false> {
  modelValue?: GhostComboboxValue
  defaultValue?: GhostComboboxValue
  // The explicit boolean lets a bare `multiple` attribute select
  // `Multiple = true`, as on the headless root.
  multiple?: Multiple & boolean
  /** @deprecated No effect. Use `GhostComboboxVirtualOptions`. */
  virtualized?: boolean
  search?: string | undefined
  defaultSearch?: string
  name?: string | undefined
  form?: string | undefined
  disabled?: boolean
  required?: boolean
  invalid?: boolean
  loading?: boolean
  allowDeselect?: boolean
  open?: boolean | undefined
  defaultOpen?: boolean
  placeholder?: string | undefined
  messages?: GhostComboboxMessages | undefined
}

interface ComboboxListeners<Multiple extends boolean = false> {
  'onUpdate:modelValue'?: (value: GhostComboboxModelValue<Multiple>) => void
  'onUpdate:search'?: (query: string) => void
  'onUpdate:open'?: (open: boolean) => void
  onSearch?: (payload: GhostComboboxSearchPayload) => void
}

const propOptions = {
  modelValue: {
    type: [String, Array] as PropType<GhostComboboxValue>,
    default: undefined,
  },
  defaultValue: {
    type: [String, Array] as PropType<GhostComboboxValue>,
    default: undefined,
  },
  multiple: { type: Boolean, default: false },
  virtualized: { type: Boolean, default: false },
  search: { type: String, default: undefined },
  defaultSearch: { type: String, default: '' },
  name: { type: String, default: undefined },
  form: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  allowDeselect: { type: Boolean, default: false },
  open: { type: Boolean, default: undefined },
  defaultOpen: { type: Boolean, default: false },
  placeholder: { type: String, default: undefined },
  messages: {
    type: Object as PropType<GhostComboboxMessages | undefined>,
    default: undefined,
  },
} satisfies Record<keyof ThemedComboboxProps<boolean>, unknown>

const emits = {
  'update:modelValue': (value: GhostComboboxValue) =>
    value === undefined || typeof value === 'string' || Array.isArray(value),
  'update:search': (query: string) => typeof query === 'string',
  'update:open': (open: boolean) => typeof open === 'boolean',
  search: (payload: GhostComboboxSearchPayload) =>
    typeof payload.query === 'string' && typeof payload.requestId === 'number',
}

/*
 * `h(GhostCombobox<true>, …)` picks `Multiple` directly instead of inferring it
 * from `multiple`. Without `multiple` the combobox emits strings to an array
 * handler, so that instantiation must pass `multiple: true`. See the themed
 * GhostSelect for why this sits on the exported `$props` rather than the setup
 * props.
 */
type ExplicitComboboxArgProps<Multiple extends boolean> = [Multiple] extends [
  true,
]
  ? { multiple: true }
  : unknown

// A generic setup signature, as on the themed GhostSelect, so the
// `update:modelValue` payload follows `multiple`.
const Combobox = Object.assign(
  defineComponent(
    <Multiple extends boolean = false>(
      props: ThemedComboboxProps<Multiple> & ComboboxListeners<Multiple>,
      { attrs, emit, slots, expose }: SetupContext,
    ) => {
      const inner = ref<GhostComboboxExposed | null>(null)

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
      } satisfies GhostComboboxExposed)

      return () =>
        createVNode(
          resolveDynamicComponent(GhostUnstyledCombobox),
          {
            ...attrs,
            ...props,
            ref: inner,
            'onUpdate:modelValue': (
              next: GhostComboboxModelValue<Multiple>,
            ) => {
              emit('update:modelValue', next)
            },
            'onUpdate:search': (next: string) => {
              emit('update:search', next)
            },
            'onUpdate:open': (next: boolean) => {
              emit('update:open', next)
            },
            onSearch: (payload: GhostComboboxSearchPayload) => {
              emit('search', payload)
            },
          },
          slots,
        )
    },
    { name: 'GhostCombobox', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed {@link GhostCombobox} root wrapper. The generic construct signature
 * lets the template checker infer `Multiple` from `multiple`, as on the themed
 * GhostSelect.
 */
export const GhostCombobox = Combobox as (new <
  Multiple extends boolean = false,
>(
  ...args: ConstructorParameters<typeof Combobox<Multiple>>
) => InstanceType<typeof Combobox<Multiple>> &
  GhostComboboxExposed & {
    $props: ExplicitComboboxArgProps<Multiple>
    $slots: { default?: () => unknown }
  }) &
  Pick<typeof Combobox, 'props' | 'emits'>

export type { GhostComboboxExposed }
