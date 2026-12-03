import { defineComponent, h, type PropType } from 'vue'

import {
  GhostCollapsible as GhostUnstyledCollapsible,
  type GhostCollapsibleSlotProps,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostCollapsibleComponent = defineComponent({
  name: 'GhostCollapsible',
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
    disabled: {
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
        GhostUnstyledCollapsible,
        {
          ...attrs,
          open: props.open,
          defaultOpen: props.defaultOpen,
          disabled: props.disabled,
          'onUpdate:open': (next: boolean) => {
            emit('update:open', next)
          },
        },
        slots as {
          default?: (slotProps: GhostCollapsibleSlotProps) => unknown
        },
      )
  },
})

/**
 * Themed {@link GhostCollapsible} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 */
export const GhostCollapsible =
  GhostCollapsibleComponent as GhostThemedComponent<
    typeof GhostCollapsibleComponent,
    typeof GhostUnstyledCollapsible
  >

export type { GhostCollapsibleSlotProps }
