import { defineComponent, h, type PropType, type SlotsType } from 'vue'

import {
  GhostTooltip as GhostUnstyledTooltip,
  type GhostTooltipSlotProps,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostTooltipComponent = defineComponent({
  name: 'GhostTooltip',
  inheritAttrs: false,
  props: {
    open: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
    defaultOpen: {
      type: Boolean,
      default: false,
    },
    delayDuration: {
      type: Number as PropType<number | undefined>,
      default: undefined,
    },
    closeDelay: {
      type: Number,
      default: 300,
    },
    disableHoverableContent: {
      type: Boolean,
      default: false,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  emits: {
    'update:open': (open: boolean) => typeof open === 'boolean',
  },
  // Mirrors the headless slot so themed templates infer the same slot props.
  slots: Object as SlotsType<{
    default?: (slotProps: GhostTooltipSlotProps) => unknown
  }>,
  setup(props, { attrs, emit, slots }) {
    return () =>
      h(
        GhostUnstyledTooltip,
        {
          ...attrs,
          open: props.open,
          defaultOpen: props.defaultOpen,
          ...(props.delayDuration !== undefined
            ? { delayDuration: props.delayDuration }
            : {}),
          closeDelay: props.closeDelay,
          disableHoverableContent: props.disableHoverableContent,
          disabled: props.disabled,
          'onUpdate:open': (next: boolean) => {
            emit('update:open', next)
          },
        },
        slots,
      )
  },
})

/**
 * Themed {@link GhostTooltip} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostTooltip = GhostTooltipComponent as GhostThemedComponent<
  typeof GhostTooltipComponent,
  typeof GhostUnstyledTooltip
>

export type { GhostTooltipSlotProps }
