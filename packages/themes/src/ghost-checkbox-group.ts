import {
  createVNode,
  defineComponent,
  h,
  resolveDynamicComponent,
  shallowRef,
  type PropType,
  type SetupContext,
} from 'vue'

import {
  GhostCheckboxGroup as GhostUnstyledCheckboxGroup,
  type GhostCheckboxGroupElement,
  type GhostCheckboxGroupEmits,
  type GhostCheckboxGroupExposed,
  type GhostCheckboxGroupProps,
  type GhostHostAttributes,
} from '@ghostvue/vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'

type CheckboxGroupListeners<TValue extends string> = {
  [
    Event in keyof GhostCheckboxGroupEmits<TValue> as `on${Capitalize<Event>}`
  ]?: (...args: GhostCheckboxGroupEmits<TValue>[Event]) => void
}

const propOptions = {
  modelValue: null as unknown as PropType<readonly string[] | undefined>,
  defaultValue: null as unknown as PropType<readonly string[] | undefined>,
  name: String as PropType<string | undefined>,
  disabled: Boolean,
  invalid: Boolean,
  as: {
    type: [String, Object, Function] as PropType<
      GhostCheckboxGroupElement | undefined
    >,
    default: 'fieldset',
  },
} satisfies Record<keyof GhostCheckboxGroupProps<string>, unknown>

const emits = {
  'update:modelValue': (value: string[]) => Array.isArray(value),
} satisfies Record<keyof GhostCheckboxGroupEmits<string>, unknown>

// Vue infers the generic value union from setup. Attach runtime prop/emit
// options separately so constructors do not collapse TValue to string.
const CheckboxGroup = Object.assign(
  defineComponent(
    <TValue extends string = string>(
      // Host attributes are type-only: `propOptions` below is the runtime
      // prop list, so they stay fallthrough attributes on the fieldset.
      props: GhostCheckboxGroupProps<TValue> &
        CheckboxGroupListeners<TValue> &
        GhostHostAttributes<'fieldset', 'disabled' | 'name'>,
      { attrs, emit, expose, slots }: SetupContext,
    ) => {
      const scopeAttrs = useConsumerScopeAttrs()
      const inner = shallowRef<GhostCheckboxGroupExposed | null>(null)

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
      } satisfies GhostCheckboxGroupExposed)

      return () =>
        h('span', { class: 'ghost-themed-scope' }, [
          createVNode(
            resolveDynamicComponent(GhostUnstyledCheckboxGroup),
            {
              ...attrs,
              ...scopeAttrs(),
              ref: inner,
              ...(props.modelValue !== undefined
                ? { modelValue: props.modelValue }
                : {}),
              ...(props.defaultValue !== undefined
                ? { defaultValue: props.defaultValue }
                : {}),
              name: props.name,
              disabled: props.disabled,
              invalid: props.invalid,
              as: props.as,
              'onUpdate:modelValue': (value: TValue[]) => {
                emit('update:modelValue', value)
              },
            },
            slots,
          ),
        ])
    },
    { name: 'GhostCheckboxGroup', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed checkbox group: `.ghost-themed-scope` plus fieldset reset and vertical
 * stack gap. Adds no visual props or per-component tokens.
 */
export const GhostCheckboxGroup = CheckboxGroup as (new <
  TValue extends string = string,
>(
  ...args: ConstructorParameters<typeof CheckboxGroup<TValue>>
) => InstanceType<typeof CheckboxGroup<TValue>> &
  GhostCheckboxGroupExposed & {
    $slots: { default?: () => unknown }
  }) &
  Pick<typeof CheckboxGroup, 'props' | 'emits'>

export type { GhostCheckboxGroupExposed }

export {
  GhostCheckboxCard,
  type GhostCheckboxCardExposed,
} from './ghost-checkbox-card'
