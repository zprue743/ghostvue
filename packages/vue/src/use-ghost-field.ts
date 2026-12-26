import { computed, toValue, type ComputedRef } from 'vue'

import type {
  GhostFieldContext,
  GhostFieldControlSlotProps,
  UseGhostFieldOptions,
  UseGhostFieldReturn,
} from './ghost-field'
import { useGhostId } from './use-ghost-id'

/**
 * SSR-stable ids and field state for {@link GhostField} parts.
 */
export function useGhostField(
  options: UseGhostFieldOptions = {},
): UseGhostFieldReturn {
  const controlId = useGhostId('ghost-field-control', () => toValue(options.id))
  const labelId = useGhostId('ghost-field-label')
  const descriptionId = useGhostId('ghost-field-description')
  const errorId = useGhostId('ghost-field-error')

  const disabled = computed(() => toValue(options.disabled) ?? false)
  const invalid = computed(() => toValue(options.invalid) ?? false)
  const required = computed(() => toValue(options.required) ?? false)

  return {
    controlId,
    labelId,
    descriptionId,
    errorId,
    disabled,
    invalid,
    required,
  }
}

/** Attributes that connect a control with its field. */
export function useFieldControlProps(
  context: GhostFieldContext,
): ComputedRef<GhostFieldControlSlotProps> {
  return computed(() => {
    const describedBy = context.ariaDescribedBy.value
    const props: GhostFieldControlSlotProps = {
      id: context.controlId.value,
      disabled: context.disabled.value,
      invalid: context.invalid.value,
      required: context.required.value,
    }
    if (describedBy) {
      props['aria-describedby'] = describedBy
    }
    if (context.invalid.value) {
      props['aria-invalid'] = true
    }
    return props
  })
}

export interface GhostFieldRootProps {
  'data-part': 'root'
  'data-ghost-field': ''
  'data-state'?: 'invalid' | 'disabled'
}
