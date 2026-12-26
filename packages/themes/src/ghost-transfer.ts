import { defineComponent, ref, type SetupContext } from 'vue'

import {
  GhostTransfer as GhostUnstyledTransfer,
  type GhostHostAttributes,
  type GhostTransferExposed,
  type GhostTransferItem,
  type GhostTransferItemSlotProps,
  type GhostTransferMessages,
  type GhostTransferProps,
  type GhostTransferSide,
  type GhostTransferSlots,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'

/** Size of the filter fields and buttons. Omitting it selects `md`. */
export type GhostTransferSize = 'sm' | 'md'

interface ThemedTransferProps {
  /** Size of the filter fields and buttons. */
  size?: GhostTransferSize
  'onUpdate:modelValue'?: (value: string[]) => void
}

const propOptions = {
  items: { type: Array, required: true },
  modelValue: null,
  defaultValue: null,
  sourceLabel: { type: String, required: true },
  targetLabel: { type: String, required: true },
  filterable: Boolean,
  filter: Function,
  disabled: Boolean,
  invalid: Boolean,
  name: String,
  form: String,
  messages: Object,
  size: { type: String, default: 'md' },
} satisfies Record<keyof GhostTransferProps | 'size', unknown>

const emits = {
  'update:modelValue': (value: unknown) => Array.isArray(value),
}

const Transfer = Object.assign(
  defineComponent(
    <TItem extends GhostTransferItem = GhostTransferItem>(
      // Host attributes are type-only: the runtime props option lists the
      // declared props, so these stay fallthrough attributes.
      props: GhostTransferProps<TItem> &
        ThemedTransferProps &
        GhostHostAttributes<'div'>,
      { emit, slots, expose }: SetupContext,
    ) => {
      const themedScope = useThemedScopeWrapper('contents')
      const inner = ref<GhostTransferExposed | null>(null)

      expose({
        get element() {
          return inner.value?.element ?? null
        },
        focus(options) {
          inner.value?.focus(options)
        },
      } satisfies GhostTransferExposed)

      return () => {
        const { size, ...transfer } = props
        return themedScope(
          GhostUnstyledTransfer,
          {
            ...transfer,
            ref: inner,
            // CSS treats a missing attribute as the default (md).
            'data-size': size === 'md' ? undefined : size,
            'onUpdate:modelValue': (value: string[]) => {
              emit('update:modelValue', value)
            },
          },
          slots,
        )
      }
    },
    { name: 'GhostTransfer', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/** Themed pair of lists that assigns items by moving them. */
export const GhostTransfer = Transfer as (new <
  TItem extends GhostTransferItem = GhostTransferItem,
>(
  ...args: ConstructorParameters<typeof Transfer<TItem>>
) => InstanceType<typeof Transfer<TItem>> &
  GhostTransferExposed & { $slots: GhostTransferSlots<TItem> }) &
  Pick<typeof Transfer, 'props' | 'emits'>

export type {
  GhostTransferExposed,
  GhostTransferItem,
  GhostTransferItemSlotProps,
  GhostTransferMessages,
  GhostTransferProps,
  GhostTransferSide,
  GhostTransferSlots,
}
