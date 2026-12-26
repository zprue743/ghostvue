import {
  defineComponent,
  h,
  shallowRef,
  type Component,
  type PropType,
  type SetupContext,
} from 'vue'

import {
  GhostTour as GhostUnstyledTour,
  type GhostHostAttributes,
  type GhostPortalTarget,
  type GhostTourExposed,
  type GhostTourMessages,
  type GhostTourProps,
  type GhostTourSlots,
  type GhostTourStep,
} from '@ghostvue/vue'

const propOptions = {
  steps: {
    type: Array as PropType<readonly GhostTourStep[]>,
    required: true as const,
  },
  open: { type: Boolean as PropType<boolean | undefined>, default: undefined },
  defaultOpen: { type: Boolean, default: false },
  modelValue: {
    type: String as PropType<string | undefined>,
    default: undefined,
  },
  defaultValue: {
    type: String as PropType<string | undefined>,
    default: undefined,
  },
  returnFocus: {
    type: Function as PropType<(() => HTMLElement | null) | undefined>,
    default: undefined,
  },
  portalTo: {
    // Unset must reach the headless part, so a config provider can apply.
    type: [String, Object, null] as PropType<GhostPortalTarget | undefined>,
    default: undefined,
  },
  messages: {
    type: Object as PropType<Partial<GhostTourMessages>>,
    default: () => ({}),
  },
} satisfies Record<keyof GhostTourProps, unknown>

const emits = {
  'update:open': (open: boolean) => typeof open === 'boolean',
  'update:modelValue': (value: string) => typeof value === 'string',
  finish: () => true,
  dismiss: (payload: { value: string }) => typeof payload.value === 'string',
}

interface TourListeners {
  'onUpdate:open'?: ((open: boolean) => unknown) | undefined
  'onUpdate:modelValue'?: ((value: string) => unknown) | undefined
  onFinish?: (() => unknown) | undefined
  onDismiss?: ((payload: { value: string }) => unknown) | undefined
}

// Vue infers the step type from setup. The runtime options are attached because
// a function component signature carries none.
const Tour = Object.assign(
  defineComponent(
    <T extends GhostTourStep = GhostTourStep>(
      props: GhostTourProps<T> &
        TourListeners &
        GhostHostAttributes<'div', 'role' | 'title'>,
      { attrs, slots, expose, emit }: SetupContext,
    ) => {
      const inner = shallowRef<GhostTourExposed | null>(null)

      expose({
        get element() {
          return inner.value?.element ?? null
        },
      } satisfies GhostTourExposed)

      return () =>
        h(
          GhostUnstyledTour as Component,
          {
            ...attrs,
            ref: inner,
            steps: props.steps,
            open: props.open,
            defaultOpen: props.defaultOpen,
            modelValue: props.modelValue,
            defaultValue: props.defaultValue,
            returnFocus: props.returnFocus,
            portalTo: props.portalTo,
            messages: props.messages,
            // The dialog is its own recipe scope, so the buttons in it are
            // themed wherever the portal places them.
            class: ['ghost-themed-scope', attrs.class],
            'data-themed': '',
            'onUpdate:open': (open: boolean) => {
              emit('update:open', open)
            },
            'onUpdate:modelValue': (value: string) => {
              emit('update:modelValue', value)
            },
            onFinish: () => {
              emit('finish')
            },
            onDismiss: (payload: { value: string }) => {
              emit('dismiss', payload)
            },
          },
          slots,
        )
    },
    { name: 'GhostTour', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed tour: the headless `GhostTour` on the dialog's surface, with a dimmed
 * page and a ring around the target.
 */
export const GhostTour = Tour as (new <T extends GhostTourStep = GhostTourStep>(
  ...args: ConstructorParameters<typeof Tour<T>>
) => InstanceType<typeof Tour<T>> &
  GhostTourExposed & { $slots: GhostTourSlots<T> }) &
  Pick<typeof Tour, 'props' | 'emits'>

export type { GhostTourExposed }
