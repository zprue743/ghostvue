import {
  defineComponent,
  h,
  ref,
  type Component,
  type PropType,
  type SetupContext,
} from 'vue'

import {
  GhostToggleGroup as GhostUnstyledToggleGroup,
  type GhostHostAttributes,
  type GhostToggleGroupElement,
  type GhostToggleGroupExposed,
  type GhostToggleGroupModelValue,
  type GhostToggleGroupOrientation,
  type GhostToggleGroupType,
} from '@ghostvue/vue'

/**
 * Track height, label size and item padding, read from `control.size.*`.
 * Omitting it selects `md`, matching a `GhostButton` or `GhostInput` of the
 * same size.
 */
export type GhostToggleGroupSize = 'sm' | 'md' | 'lg'

/** Props the themed {@link GhostToggleGroup} declares itself. */
interface ThemedToggleGroupProps<
  Type extends GhostToggleGroupType = 'single',
  Value extends string = string,
> {
  type?: Type
  modelValue?: Value | readonly Value[] | undefined
  // Takes no part in the inference of `Value`.
  defaultValue?: string | readonly string[] | undefined
  orientation?: GhostToggleGroupOrientation
  dir?: 'ltr' | 'rtl' | undefined
  as?: GhostToggleGroupElement
  disabled?: boolean
  size?: GhostToggleGroupSize
}

interface ToggleGroupListeners<
  Type extends GhostToggleGroupType = 'single',
  Value extends string = string,
> {
  'onUpdate:modelValue'?: (
    value: GhostToggleGroupModelValue<Type, Value>,
  ) => void
}

const propOptions = {
  type: { type: String as PropType<GhostToggleGroupType>, default: 'single' },
  modelValue: {
    type: [String, Array] as PropType<string | readonly string[] | undefined>,
    default: undefined,
  },
  defaultValue: {
    type: [String, Array] as PropType<string | readonly string[] | undefined>,
    default: undefined,
  },
  orientation: {
    type: String as PropType<GhostToggleGroupOrientation>,
    default: 'horizontal',
  },
  dir: {
    type: String as PropType<'ltr' | 'rtl' | undefined>,
    default: undefined,
  },
  as: {
    type: [String, Object, Function] as PropType<GhostToggleGroupElement>,
    default: 'div',
  },
  disabled: { type: Boolean, default: false },
  size: { type: String as PropType<GhostToggleGroupSize>, default: 'md' },
} satisfies Record<keyof ThemedToggleGroupProps, unknown>

const emits = {
  'update:modelValue': (value: string | readonly string[] | undefined) =>
    value === undefined || typeof value === 'string' || Array.isArray(value),
}

/*
 * `h(GhostToggleGroup<'multiple'>, …)` picks the mode directly instead of
 * inferring it. Without `type` the group emits one string to an array handler,
 * so that instantiation must pass the prop. See the themed GhostSelect for why
 * this sits on the exported `$props` rather than the setup props.
 */
type ExplicitToggleGroupArgProps<Type extends GhostToggleGroupType> = [
  Type,
] extends ['multiple']
  ? { type: 'multiple' }
  : unknown

// A generic setup signature, as on the themed GhostTree, so the
// `update:modelValue` payload follows `type` and the bound model.
const ToggleGroup = Object.assign(
  defineComponent(
    <
      Type extends GhostToggleGroupType = 'single',
      Value extends string = string,
    >(
      // Host attributes are type-only, so they stay fallthrough attributes.
      props: ThemedToggleGroupProps<Type, Value> &
        ToggleGroupListeners<Type, Value> &
        GhostHostAttributes<'div', 'dir'>,
      { attrs, emit, slots, expose }: SetupContext,
    ) => {
      const inner = ref<GhostToggleGroupExposed | null>(null)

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
      } satisfies GhostToggleGroupExposed)

      return () =>
        h(
          GhostUnstyledToggleGroup as Component,
          {
            ...attrs,
            ref: inner,
            type: props.type,
            modelValue: props.modelValue,
            defaultValue: props.defaultValue,
            orientation: props.orientation,
            dir: props.dir,
            as: props.as,
            disabled: props.disabled,
            'data-themed': '',
            // CSS treats a missing attribute as `md`, as GhostButton does.
            'data-size': props.size === 'md' ? undefined : props.size,
            'onUpdate:modelValue': (
              value: GhostToggleGroupModelValue<Type, Value>,
            ) => {
              emit('update:modelValue', value)
            },
          },
          slots,
        )
    },
    { name: 'GhostToggleGroup', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed {@link GhostToggleGroup} wrapper. The generic construct signature lets
 * the template checker infer the model type.
 */
export const GhostToggleGroup = ToggleGroup as (new <
  Type extends GhostToggleGroupType = 'single',
  Value extends string = string,
>(
  ...args: ConstructorParameters<typeof ToggleGroup<Type, Value>>
) => InstanceType<typeof ToggleGroup<Type, Value>> &
  GhostToggleGroupExposed & { $props: ExplicitToggleGroupArgProps<Type> }) &
  Pick<typeof ToggleGroup, 'props' | 'emits'>

export type { GhostToggleGroupExposed, GhostToggleGroupModelValue }
