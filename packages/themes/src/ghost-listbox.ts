import {
  createVNode,
  defineComponent,
  ref,
  resolveDynamicComponent,
  type SetupContext,
} from 'vue'

import {
  GhostListbox as GhostUnstyledListbox,
  type GhostListboxElement,
  type GhostListboxExposed,
  type GhostListboxModelValue,
  type GhostListboxOrientation,
  type GhostListboxProps,
  type GhostListboxSelectionBehavior,
  type GhostListboxSlotProps,
  type GhostListboxValueInput,
  type GhostHostAttributes,
} from '@ghostvue/vue'

interface ListboxListeners<Multiple extends boolean = false> {
  'onUpdate:modelValue'?: (value: GhostListboxModelValue<Multiple>) => void
}

const propOptions = {
  as: { type: String, default: 'div' },
  multiple: Boolean,
  modelValue: null,
  defaultValue: null,
  selectionFollowsFocus: Boolean,
  selectionBehavior: { type: String, default: 'toggle' },
  orientation: { type: String, default: 'vertical' },
  loop: Boolean,
  disabled: Boolean,
} satisfies Record<keyof GhostListboxProps<boolean>, unknown>

const emits = {
  'update:modelValue': (value: unknown) =>
    value === undefined ||
    typeof value === 'string' ||
    (Array.isArray(value) && value.every((item) => typeof item === 'string')),
}

// Generic setup overload mirrors the themed GhostSelect so `multiple` infers
// scalar vs string[] v-model payloads on the themed wrapper.
const Listbox = Object.assign(
  defineComponent(
    <Multiple extends boolean = false>(
      // Host attributes are type-only: the runtime props option lists the
      // declared props, so these stay fallthrough attributes.
      props: GhostListboxProps<Multiple> &
        ListboxListeners<Multiple> &
        GhostHostAttributes<'div'>,
      { attrs, emit, slots, expose }: SetupContext,
    ) => {
      const inner = ref<GhostListboxExposed | null>(null)

      expose({
        get element() {
          return inner.value?.element ?? null
        },
        focus(options?: FocusOptions) {
          inner.value?.focus(options)
        },
        focusOption(value: string, options?: FocusOptions) {
          return inner.value?.focusOption(value, options) ?? false
        },
        blur() {
          inner.value?.blur()
        },
      } satisfies GhostListboxExposed)

      return () =>
        createVNode(
          resolveDynamicComponent(GhostUnstyledListbox),
          {
            ...attrs,
            ...props,
            ref: inner,
            'data-themed': '',
            'onUpdate:modelValue': (next: GhostListboxModelValue<Multiple>) => {
              emit('update:modelValue', next)
            },
          },
          slots,
        )
    },
    { name: 'GhostListbox', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed {@link GhostListbox} root wrapper. Importing it loads the default
 * stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostListbox = Listbox as (new <Multiple extends boolean = false>(
  ...args: ConstructorParameters<typeof Listbox<Multiple>>
) => InstanceType<typeof Listbox<Multiple>> &
  GhostListboxExposed & {
    $slots: { default?: (props: GhostListboxSlotProps) => unknown }
  }) &
  Pick<typeof Listbox, 'props' | 'emits'>

export type {
  GhostListboxElement,
  GhostListboxExposed,
  GhostListboxModelValue,
  GhostListboxOrientation,
  GhostListboxProps,
  GhostListboxSelectionBehavior,
  GhostListboxSlotProps,
  GhostListboxValueInput,
}
