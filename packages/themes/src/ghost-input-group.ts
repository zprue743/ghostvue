import { defineComponent, ref, type PropType } from 'vue'

import {
  GhostInputGroup as GhostUnstyledInputGroup,
  type GhostInputGroupControlProps,
  type GhostInputGroupExposed,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

/** Visual size of the frame and the input in it. Omitting it selects `md`. */
export type GhostInputGroupSize = 'sm' | 'md' | 'lg'

const GhostInputGroupComponent = defineComponent({
  name: 'GhostInputGroup',
  inheritAttrs: false,
  props: {
    id: { type: String as PropType<string | undefined>, default: undefined },
    disabled: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    size: { type: String as PropType<GhostInputGroupSize>, default: 'md' },
    block: { type: Boolean, default: false },
  },
  setup(props, { slots, expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostInputGroupExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus(options?: FocusOptions) {
        inner.value?.focus(options)
      },
    } satisfies GhostInputGroupExposed)

    return () =>
      themedScope(
        GhostUnstyledInputGroup,
        {
          ref: inner,
          id: props.id,
          disabled: props.disabled,
          invalid: props.invalid,
          required: props.required,
          // CSS treats missing attributes as the defaults (md).
          'data-size': props.size === 'md' ? undefined : props.size,
          'data-block': props.block ? '' : undefined,
        },
        slots,
      )
  },
})

/** Themed wrapper: one frame around the input and the parts beside it. */
export const GhostInputGroup = GhostInputGroupComponent as GhostThemedComponent<
  typeof GhostInputGroupComponent,
  typeof GhostUnstyledInputGroup
>

export type { GhostInputGroupControlProps, GhostInputGroupExposed }
