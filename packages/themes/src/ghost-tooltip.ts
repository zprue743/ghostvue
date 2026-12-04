import { defineComponent, h, type PropType } from 'vue'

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
  },
  emits: {
    'update:open': (open: boolean) => typeof open === 'boolean',
  },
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
          'onUpdate:open': (next: boolean) => {
            emit('update:open', next)
          },
        },
        slots as {
          default?: (slotProps: GhostTooltipSlotProps) => unknown
        },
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
