import {
  computed,
  toValue,
  type ComputedRef,
  type VNode,
  type WritableComputedRef,
} from 'vue'

import type { GhostInputType, UseGhostInputOptions } from './ghost-input'
import { useComposedText } from './use-composed-text'
import { useControllableState } from './use-controllable-state'

export interface GhostInputRootProps {
  class: 'ghost-input'
  type: GhostInputType
  /** The current text. Absent with `type="date"`, which the hooks below fill. */
  value?: string
  defaultValue: string
  disabled: boolean | undefined
  readonly: boolean | undefined
  required: boolean | undefined
  'aria-invalid': 'true' | undefined
  'data-part': 'root'
  'data-state': 'invalid' | 'disabled' | 'readonly' | undefined
  onInput: (event: Event) => void
  onCompositionstart: (event: Event) => void
  onCompositionend: (event: Event) => void
  onBlur: (event: Event) => void
  /** `type="date"` only: the date for server markup, never written again. */
  '^value'?: string
  /** `type="date"` only: shows the model. */
  onVnodeMounted?: (vnode: VNode) => void
  /** `type="date"` only: shows the model. */
  onVnodeBeforeUpdate?: (vnode: VNode) => void
  /** `type="date"` only: shows the model. */
  onVnodeUpdated?: (vnode: VNode) => void
}

/**
 * Native text-like input bindings: string model, disabled/readonly/invalid/
 * required, and `data-part` / `data-state`. `defaultValue` on the root is the
 * form-reset seed, not a live prop.
 */
export function useGhostInput(options: UseGhostInputOptions = {}): {
  /** The current value. Set it to change the value. */
  value: WritableComputedRef<string>
  /** Whether it is disabled. */
  isDisabled: ComputedRef<boolean>
  /** Whether it is read-only. */
  isReadonly: ComputedRef<boolean>
  /** Whether it is marked as invalid. */
  isInvalid: ComputedRef<boolean>
  /** Whether a value is required. */
  isRequired: ComputedRef<boolean>
  /** Restores the default value, as a native form reset does. */
  applyFormReset: () => void
  /** Attributes and listeners for the root element. */
  rootProps: ComputedRef<GhostInputRootProps>
} {
  // Captured once so later defaultValue writes cannot retarget form reset.
  const seed = toValue(options.defaultValue) ?? ''

  const value = useControllableState<string>({
    prop: () => toValue(options.modelValue),
    defaultValue: seed,
    onChange: (next) => {
      options.onChange?.(next)
    },
  })

  const isDisabled = computed(() => Boolean(toValue(options.disabled)))
  const isReadonly = computed(() => Boolean(toValue(options.readonly)))
  const isInvalid = computed(() => Boolean(toValue(options.invalid)))
  const isRequired = computed(() => Boolean(toValue(options.required)))

  const initialValue = value.value

  /**
   * Vue copies a bound `value` into the attribute on every render. In Firefox a
   * changed attribute makes a date field drop the parts of a half-typed date, so
   * a date writes the property alone, and only when it differs. A half-typed
   * date reads as `''`, like its model, and stays on screen. A model that is no
   * ISO date shows as empty, so writing it to an empty field would only erase.
   *
   * Before the update, so that post-flush watchers and a pending Suspense find
   * the new date in the field; after it, because a changed type clears the field.
   */
  function dateBindings(text: string): Partial<GhostInputRootProps> {
    const show = ({ el }: VNode): void => {
      if (
        el &&
        el['value'] !== text &&
        (el['value'] || /^\d{4,}-\d\d-\d\d$/.test(text))
      ) {
        el['value'] = text
      }
    }
    return {
      '^value': initialValue,
      onVnodeMounted: show,
      onVnodeBeforeUpdate: show,
      onVnodeUpdated: show,
    }
  }

  const composition = useComposedText<HTMLInputElement>({
    isField: (target) => target instanceof HTMLInputElement,
    model: () => value.value,
    onText(field) {
      // Native disabled/readonly already block typing; skip so scripted events
      // cannot bypass those states through the model.
      if (isDisabled.value || isReadonly.value) return false
      value.value = field.value
      return true
    },
    skipDetached: true,
  })

  function applyFormReset(): void {
    composition.cancel()
    value.value = seed
    const el = toValue(options.element)
    if (!el) return

    const controlled = toValue(options.modelValue) !== undefined
    if (!controlled) {
      if (el.value !== value.value) {
        el.value = value.value
      }
      return
    }

    composition.reconcileAfterFlush(el)
  }

  const rootProps = computed((): GhostInputRootProps => ({
    class: 'ghost-input',
    type: toValue(options.type) ?? 'text',
    ...(toValue(options.type) === 'date'
      ? dateBindings(value.value)
      : { value: composition.composedText.value ?? value.value }),
    defaultValue: seed,
    disabled: isDisabled.value || undefined,
    readonly: isReadonly.value || undefined,
    required: isRequired.value || undefined,
    'aria-invalid': isInvalid.value ? 'true' : undefined,
    'data-part': 'root',
    // Invalid wins so a disabled/readonly error stays stylable; native
    // disabled/readonly already cover unavailability.
    'data-state': isInvalid.value
      ? 'invalid'
      : isDisabled.value
        ? 'disabled'
        : isReadonly.value
          ? 'readonly'
          : undefined,
    onInput: composition.onInput,
    onCompositionstart: composition.onCompositionstart,
    onCompositionend: composition.onCompositionend,
    onBlur: composition.onCompositionend,
  }))

  return {
    value,
    isDisabled,
    isReadonly,
    isInvalid,
    isRequired,
    applyFormReset,
    rootProps,
  }
}
