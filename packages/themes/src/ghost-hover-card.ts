import { defineComponent, h, type PropType, type SlotsType } from 'vue'

import {
  GhostHoverCard as GhostUnstyledHoverCard,
  type GhostHoverCardSlotProps,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostHoverCardComponent = defineComponent({
  name: 'GhostHoverCard',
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
    openDelay: {
      type: Number,
      default: 700,
    },
    closeDelay: {
      type: Number,
      default: 300,
    },
    closeOnEscape: {
      type: Boolean,
      default: true,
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
    default?: (slotProps: GhostHoverCardSlotProps) => unknown
  }>,
  setup(props, { attrs, emit, slots }) {
    return () =>
      h(
        GhostUnstyledHoverCard,
        {
          ...attrs,
          open: props.open,
          defaultOpen: props.defaultOpen,
          openDelay: props.openDelay,
          closeDelay: props.closeDelay,
          closeOnEscape: props.closeOnEscape,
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
 * Themed {@link GhostHoverCard} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostHoverCard = GhostHoverCardComponent as GhostThemedComponent<
  typeof GhostHoverCardComponent,
  typeof GhostUnstyledHoverCard
>

export type { GhostHoverCardSlotProps }
