import { defineComponent, ref, type PropType, type SlotsType } from 'vue'

import {
  GhostFieldset as GhostUnstyledFieldset,
  type GhostFieldsetErrorSlotProps,
  type GhostFieldsetExposed,
  type GhostFieldsetSlotProps,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

const GhostFieldsetComponent = defineComponent({
  name: 'GhostFieldset',
  inheritAttrs: false,
  props: {
    id: { type: String as PropType<string | undefined>, default: undefined },
    name: { type: String as PropType<string | undefined>, default: undefined },
    disabled: { type: Boolean, default: false },
    invalid: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
  },
  slots: Object as SlotsType<{
    /** Name of the group. */
    legend?: () => unknown
    /** Hint after the legend. */
    description?: () => unknown
    /** Group error. Defaults to the first form error for `name`. */
    error?: (slotProps: GhostFieldsetErrorSlotProps) => unknown
    default?: (slotProps: GhostFieldsetSlotProps) => unknown
  }>,
  setup(props, { slots, expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostFieldsetExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostFieldsetExposed)

    return () =>
      themedScope(
        GhostUnstyledFieldset,
        {
          ref: inner,
          id: props.id,
          name: props.name,
          disabled: props.disabled,
          invalid: props.invalid,
        },
        slots,
      )
  },
})

/** Themed wrapper: a stacked group without the browser's frame. */
export const GhostFieldset = GhostFieldsetComponent as GhostThemedComponent<
  typeof GhostFieldsetComponent,
  typeof GhostUnstyledFieldset
>

export type {
  GhostFieldsetErrorSlotProps,
  GhostFieldsetExposed,
  GhostFieldsetSlotProps,
}
