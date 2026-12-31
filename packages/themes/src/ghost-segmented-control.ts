import {
  defineComponent,
  h,
  ref,
  type Component,
  type PropType,
  type SetupContext,
} from 'vue'

import {
  GhostSegmentedControl as GhostUnstyledSegmentedControl,
  type GhostHostAttributes,
  type GhostSegmentedControlElement,
  type GhostSegmentedControlExposed,
  type GhostSegmentedControlModelValue,
  type GhostSegmentedControlOrientation,
  type GhostSegmentedControlValue,
} from '@ghostvue/vue'

import { useWholeWords } from './use-whole-words'

/**
 * Track height, label size and segment padding, read from `control.size.*`.
 * Omitting it selects `md`, matching a `GhostButton` or `GhostInput` of the
 * same size.
 */
export type GhostSegmentedControlSize = 'sm' | 'md' | 'lg'

/** Props the themed {@link GhostSegmentedControl} declares itself. */
interface ThemedSegmentedControlProps<
  Value extends string = string,
  Deselect extends boolean = false,
> {
  modelValue?: Value | undefined
  // Takes no part in the inference of `Value`.
  defaultValue?: GhostSegmentedControlValue
  orientation?: GhostSegmentedControlOrientation
  dir?: 'ltr' | 'rtl' | undefined
  as?: GhostSegmentedControlElement
  disabled?: boolean
  // The explicit boolean lets a bare `deselectable` attribute select
  // `Deselect = true`, as on the headless root.
  deselectable?: Deselect & boolean
  size?: GhostSegmentedControlSize
}

interface SegmentedControlListeners<
  Value extends string = string,
  Deselect extends boolean = false,
> {
  'onUpdate:modelValue'?: (
    value: GhostSegmentedControlModelValue<Value, Deselect>,
  ) => void
}

const propOptions = {
  modelValue: {
    type: String as PropType<GhostSegmentedControlValue>,
    default: undefined,
  },
  defaultValue: {
    type: String as PropType<GhostSegmentedControlValue>,
    default: undefined,
  },
  orientation: {
    type: String as PropType<GhostSegmentedControlOrientation>,
    default: 'horizontal',
  },
  dir: {
    type: String as PropType<'ltr' | 'rtl' | undefined>,
    default: undefined,
  },
  as: {
    type: [String, Object, Function] as PropType<GhostSegmentedControlElement>,
    default: 'div',
  },
  disabled: { type: Boolean, default: false },
  deselectable: { type: Boolean, default: false },
  size: { type: String as PropType<GhostSegmentedControlSize>, default: 'md' },
} satisfies Record<keyof ThemedSegmentedControlProps, unknown>

const emits = {
  'update:modelValue': (value: GhostSegmentedControlValue) =>
    value === undefined || typeof value === 'string',
}

// A generic setup signature, as on the themed GhostTree, so the
// `update:modelValue` payload follows the bound model and `deselectable`.
const SegmentedControl = Object.assign(
  defineComponent(
    <Value extends string = string, Deselect extends boolean = false>(
      // Host attributes are type-only, so they stay fallthrough attributes.
      props: ThemedSegmentedControlProps<Value, Deselect> &
        SegmentedControlListeners<Value, Deselect> &
        GhostHostAttributes<'div', 'dir'>,
      { attrs, emit, slots, expose }: SetupContext,
    ) => {
      const inner = ref<GhostSegmentedControlExposed | null>(null)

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
      } satisfies GhostSegmentedControlExposed)

      useWholeWords(
        () => inner.value?.element ?? null,
        () => props.size,
      )

      return () =>
        h(
          GhostUnstyledSegmentedControl as Component,
          {
            ...attrs,
            ref: inner,
            modelValue: props.modelValue,
            defaultValue: props.defaultValue,
            orientation: props.orientation,
            dir: props.dir,
            as: props.as,
            disabled: props.disabled,
            deselectable: props.deselectable,
            'data-themed': '',
            // CSS treats a missing attribute as `md`, as GhostButton does.
            'data-size': props.size === 'md' ? undefined : props.size,
            'onUpdate:modelValue': (
              value: GhostSegmentedControlModelValue<Value, Deselect>,
            ) => {
              emit('update:modelValue', value)
            },
          },
          slots,
        )
    },
    { name: 'GhostSegmentedControl', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed {@link GhostSegmentedControl} wrapper. The generic construct signature
 * lets the template checker infer the model type.
 */
export const GhostSegmentedControl = SegmentedControl as (new <
  Value extends string = string,
  Deselect extends boolean = false,
>(
  ...args: ConstructorParameters<typeof SegmentedControl<Value, Deselect>>
) => InstanceType<typeof SegmentedControl<Value, Deselect>> &
  GhostSegmentedControlExposed) &
  Pick<typeof SegmentedControl, 'props' | 'emits'>

export type { GhostSegmentedControlExposed, GhostSegmentedControlModelValue }
