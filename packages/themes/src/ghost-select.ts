import {
  createVNode,
  defineComponent,
  ref,
  resolveDynamicComponent,
  type SetupContext,
} from 'vue'

import {
  GhostSelect as GhostUnstyledSelect,
  type GhostSelectExposed,
  type GhostSelectModelValue,
  type GhostSelectProps,
  type GhostSelectValueInput,
} from '@ghostvue/vue'

interface SelectListeners<Multiple extends boolean = false, Seed = undefined> {
  'onUpdate:modelValue'?: (value: GhostSelectModelValue<Multiple, Seed>) => void
  'onUpdate:open'?: (open: boolean) => void
}

const propOptions = {
  multiple: Boolean,
  modelValue: null,
  defaultValue: null,
  name: String,
  form: String,
  disabled: Boolean,
  required: Boolean,
  invalid: Boolean,
  open: { type: Boolean, default: undefined },
  defaultOpen: Boolean,
  placeholder: String,
  messages: Object,
  getLabel: Function,
} satisfies Record<keyof GhostSelectProps<boolean>, unknown>

const emits = {
  'update:modelValue': (value: unknown) =>
    value === undefined ||
    typeof value === 'string' ||
    (Array.isArray(value) && value.every((item) => typeof item === 'string')),
  'update:open': (open: boolean) => typeof open === 'boolean',
}

/*
 * Props an explicit instantiation must pass to earn its narrowed payload.
 * Templates infer `Multiple` and `Seed` from `multiple` and `defaultValue`,
 * but `h(GhostSelect<true>, …)` or `h(GhostSelect<false, string>, …)` picks
 * them directly. Without `multiple` the select runs in scalar mode and emits
 * strings; without a string `defaultValue` a native form reset emits
 * `undefined`. Each branch is `unknown` (no requirement) whenever the type
 * arguments do not narrow the payload, so inferred and default uses are
 * unchanged. It lives on the exported `$props` only: `h()` reads props from
 * there, and putting a conditional in the setup props would hide their members.
 */
type ExplicitSelectArgProps<Multiple extends boolean, Seed> = ([
  Multiple,
] extends [true]
  ? { multiple: true }
  : unknown) &
  ([Seed] extends [string] ? { defaultValue: Seed } : unknown)

// Generic setup overload mirrors GhostDataTable so `multiple` infers scalar vs
// string[] v-model payloads on the themed wrapper, and a string `defaultValue`
// (`Seed`) narrows the scalar payload as it does on the headless root.
const Select = Object.assign(
  defineComponent(
    <
      Multiple extends boolean = false,
      Seed extends GhostSelectValueInput<Multiple> | undefined =
        GhostSelectValueInput<Multiple> | undefined,
    >(
      props: GhostSelectProps<Multiple, Seed> & SelectListeners<Multiple, Seed>,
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
        createVNode(
          resolveDynamicComponent(GhostUnstyledSelect),
          {
            ...attrs,
            ...props,
            ref: inner,
            'onUpdate:modelValue': (
              next: GhostSelectModelValue<Multiple, Seed>,
            ) => {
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

/** Themed {@link GhostSelect} root wrapper. */
export const GhostSelect = Select as (new <
  Multiple extends boolean = false,
  Seed extends GhostSelectValueInput<Multiple> | undefined =
    GhostSelectValueInput<Multiple> | undefined,
>(
  ...args: ConstructorParameters<typeof Select<Multiple, Seed>>
) => InstanceType<typeof Select<Multiple, Seed>> &
  GhostSelectExposed & {
    $props: ExplicitSelectArgProps<Multiple, Seed>
    $slots: { default?: () => unknown }
  }) &
  Pick<typeof Select, 'props' | 'emits'>

export type {
  GhostSelectExposed,
  GhostSelectModelValue,
  GhostSelectProps,
  GhostSelectValueInput,
}
