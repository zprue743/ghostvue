import {
  computed,
  nextTick,
  shallowRef,
  toValue,
  type ComputedRef,
  type WritableComputedRef,
} from 'vue'

import type { GhostInputType, UseGhostInputOptions } from './ghost-input'
import { useControllableState } from './use-controllable-state'

export interface GhostInputRootProps {
  class: 'ghost-input'
  type: GhostInputType
  value: string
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

  // Text in the field while an input method composes, otherwise null. Writing
  // to the field in that time breaks the composition, so it renders this
  // instead of the model.
  const composedText = shallowRef<string | null>(null)
  let isComposing = false

  function applyFormReset(): void {
    isComposing = false
    composedText.value = null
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

    reconcileAfterFlush(el)
  }

  /**
   * Shows the model again if the parent changed or ignored a write.
   *
   * Controlled writes do not update local state, so the prop is still stale
   * here, and restoring it at once would jump the caret to the end. After the
   * flush: parent followed → values match, skip; parent ignored → restore the
   * prop and keep the selection.
   */
  function reconcileAfterFlush(target: HTMLInputElement): void {
    void nextTick(() => {
      if (isComposing) return
      if (target.isConnected && target.value !== value.value) {
        const { selectionStart, selectionEnd } = target
        target.value = value.value
        if (selectionStart != null && selectionEnd != null) {
          const max = target.value.length
          target.setSelectionRange(
            Math.min(selectionStart, max),
            Math.min(selectionEnd, max),
          )
        }
      }
      // Last, so the render that follows finds the model in the field already.
      composedText.value = null
    })
  }

  function handleInput(event: Event): void {
    const target = event.target
    if (!(target instanceof HTMLInputElement)) return
    if (composedText.value !== null) composedText.value = target.value
    // Native disabled/readonly already block typing; skip so scripted events
    // cannot bypass those states through the model.
    if (isDisabled.value || isReadonly.value) return
    value.value = target.value
    reconcileAfterFlush(target)
  }

  function handleCompositionStart(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return
    isComposing = true
    composedText.value = event.target.value
  }

  /** Also runs on blur, in case the browser has not reported the end. */
  function handleCompositionEnd(event: Event): void {
    const target = event.target
    if (!isComposing || !(target instanceof HTMLInputElement)) return
    isComposing = false
    // Some browsers send the last `input` only after this event. Without the
    // final text in the model, the field would go back to the text before it.
    if (target.value !== composedText.value) handleInput(event)
    reconcileAfterFlush(target)
  }

  const rootProps = computed((): GhostInputRootProps => ({
    class: 'ghost-input',
    type: toValue(options.type) ?? 'text',
    value: composedText.value ?? value.value,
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
    onInput: handleInput,
    onCompositionstart: handleCompositionStart,
    onCompositionend: handleCompositionEnd,
    onBlur: handleCompositionEnd,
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
