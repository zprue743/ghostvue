import { defineComponent, ref, type PropType } from 'vue'

import {
  GhostField as GhostUnstyledField,
  type GhostFieldExposed,
} from '@ghostvue/vue'

const GhostFieldComponent = defineComponent({
  name: 'GhostField',
  inheritAttrs: false,
  props: {
    id: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    name: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    label: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    description: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    error: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    invalid: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
    required: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { slots, expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostFieldExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostFieldExposed)

    return () =>
      themedScope(
        GhostUnstyledField,
        {
          ref: inner,
          id: props.id,
          name: props.name,
          label: props.label,
          description: props.description,
          error: props.error,
          disabled: props.disabled,
          invalid: props.invalid,
          required: props.required,
        },
        slots,
      )
  },
})

/** Themed {@link GhostField} wrapper. Behavior stays on the unstyled primitive. */
export const GhostField = GhostFieldComponent as GhostThemedComponent<
  typeof GhostFieldComponent,
  typeof GhostUnstyledField
>

export {
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  type GhostFieldControlSlotProps,
  type GhostFieldErrorSlotProps,
  type GhostFieldExposed,
  type GhostFieldLabelAssociate,
  type GhostFieldSlotProps,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'
