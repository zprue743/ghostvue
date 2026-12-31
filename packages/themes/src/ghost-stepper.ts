import {
  defineComponent,
  h,
  shallowRef,
  type PropType,
  type SetupContext,
  type VNode,
} from 'vue'

import {
  GhostStepper as GhostUnstyledStepper,
  type GhostStepperEmits,
  type GhostStepperExposed,
  type GhostStepperMessages,
  type GhostStepperNavigation,
  type GhostStepperOrientation,
  type GhostStepperProps,
  type GhostStepperSlots,
  type GhostStepperStep,
  type GhostStepperStepContext,
  type GhostStepperValue,
  type GhostHostAttributes,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'

/** Trigger and indicator sizing. Omitting it selects `md`. */
export type GhostStepperSize = 'sm' | 'md' | 'lg'

interface ThemedStepperProps<
  TStep extends GhostStepperStep,
> extends GhostStepperProps<TStep> {
  /**
   * Trigger min height, label size and indicator size from
   * `control.size.<size>`. Renders `data-size` for `sm` and `lg` only.
   * @default 'md'
   */
  size?: GhostStepperSize
}

type StepperListeners<TStep extends GhostStepperStep> = {
  [Event in keyof GhostStepperEmits<TStep> as `on${Capitalize<Event>}`]?: (
    ...args: GhostStepperEmits<TStep>[Event]
  ) => void
}

const propOptions = {
  steps: {
    type: Array as PropType<readonly GhostStepperStep[]>,
    required: true,
  },
  modelValue: {
    type: String as PropType<string | undefined>,
    default: undefined,
  },
  defaultValue: {
    type: String as PropType<string | undefined>,
    default: undefined,
  },
  navigation: {
    type: String as PropType<GhostStepperNavigation>,
    default: 'linear',
  },
  orientation: {
    type: String as PropType<GhostStepperOrientation>,
    default: 'horizontal',
  },
  disabled: Boolean,
  // Unset must reach the headless root, so a config provider can apply.
  messages: {
    type: Object as PropType<Partial<GhostStepperMessages> | undefined>,
    default: undefined,
  },
  ariaLabel: {
    type: String as PropType<string | undefined>,
    default: undefined,
  },
  getPositionLabel: {
    type: Function as PropType<
      ((position: number, count: number) => string) | undefined
    >,
    default: undefined,
  },
  completeLabel: {
    type: String as PropType<string | undefined>,
    default: undefined,
  },
  invalidLabel: {
    type: String as PropType<string | undefined>,
    default: undefined,
  },
  size: { type: String as PropType<GhostStepperSize>, default: 'md' },
} satisfies Record<keyof ThemedStepperProps<GhostStepperStep>, unknown>

const emits = {
  'update:modelValue': (value: string) => typeof value === 'string',
} satisfies Record<keyof GhostStepperEmits<GhostStepperStep>, unknown>

/**
 * The headless text, with a check painted in CSS instead of the `✓` character.
 * The hidden status text still says that the step is completed.
 */
function defaultIndicator({
  invalid,
  state,
  position,
}: GhostStepperStepContext<GhostStepperStep>): string | VNode {
  if (invalid) return '!'
  if (state === 'complete') return h('span', { class: 'ghost-stepper-check' })
  return String(position)
}

// Vue infers the step type from setup. Attach runtime prop/emit options
// separately so constructors do not collapse TStep to GhostStepperStep.
const Stepper = Object.assign(
  defineComponent(
    <TStep extends GhostStepperStep = GhostStepperStep>(
      // Host attributes are type-only: the runtime props option lists the
      // declared props, so these stay fallthrough attributes.
      props: ThemedStepperProps<TStep> &
        StepperListeners<TStep> &
        GhostHostAttributes<'div'>,
      { emit, expose, slots }: SetupContext,
    ) => {
      const themedScope = useThemedScopeWrapper('contents')
      const inner = shallowRef<GhostStepperExposed | null>(null)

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
      } satisfies GhostStepperExposed)

      return () =>
        themedScope(
          GhostUnstyledStepper,
          {
            ref: inner,
            steps: props.steps,
            ...(props.modelValue === undefined
              ? {}
              : { modelValue: props.modelValue }),
            ...(props.defaultValue === undefined
              ? {}
              : { defaultValue: props.defaultValue }),
            navigation: props.navigation,
            orientation: props.orientation,
            disabled: props.disabled,
            messages: props.messages,
            ariaLabel: props.ariaLabel,
            getPositionLabel: props.getPositionLabel,
            completeLabel: props.completeLabel,
            invalidLabel: props.invalidLabel,
            'data-size': props.size === 'md' ? undefined : props.size,
            'onUpdate:modelValue': (value: GhostStepperValue<TStep>) => {
              emit('update:modelValue', value)
            },
          },
          { ...slots, indicator: slots['indicator'] ?? defaultIndicator },
        )
    },
    { name: 'GhostStepper', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed stepper: indicator circles, connector lines, focus ring and
 * `size` on top of the headless `GhostStepper`. Behavior, slots and the
 * accessibility contract stay on the headless component.
 */
export const GhostStepper = Stepper as (new <
  TStep extends GhostStepperStep = GhostStepperStep,
>(
  ...args: ConstructorParameters<typeof Stepper<TStep>>
) => InstanceType<typeof Stepper<TStep>> &
  GhostStepperExposed & {
    $slots: GhostStepperSlots<TStep>
  }) &
  Pick<typeof Stepper, 'props' | 'emits'>

export type { GhostStepperExposed, GhostStepperMessages }
