import { defineComponent, h, type PropType } from 'vue'

import {
  GhostTabs as GhostUnstyledTabs,
  type GhostTabsActivationMode,
  type GhostTabsOrientation,
  type GhostTabsSlotProps,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostTabsComponent = defineComponent({
  name: 'GhostTabs',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    defaultValue: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    activationMode: {
      type: String as PropType<GhostTabsActivationMode>,
      default: 'automatic',
    },
    orientation: {
      type: String as PropType<GhostTabsOrientation>,
      default: 'horizontal',
    },
    dir: {
      type: String as PropType<'ltr' | 'rtl' | undefined>,
      default: undefined,
    },
  },
  emits: {
    'update:modelValue': (value: string) => typeof value === 'string',
  },
  setup(props, { attrs, emit, slots }) {
    return () =>
      h(
        GhostUnstyledTabs,
        {
          // Forwarded so the unstyled root reports GHOST122 for attributes it
          // cannot place; this wrapper renders no element either.
          ...attrs,
          modelValue: props.modelValue,
          defaultValue: props.defaultValue,
          activationMode: props.activationMode,
          orientation: props.orientation,
          dir: props.dir,
          'onUpdate:modelValue': (value: string) => {
            emit('update:modelValue', value)
          },
        },
        slots,
      )
  },
})

/** Themed {@link GhostTabs} root wrapper. */
export const GhostTabs = GhostTabsComponent as GhostThemedComponent<
  typeof GhostTabsComponent,
  typeof GhostUnstyledTabs
>

export type { GhostTabsSlotProps }
