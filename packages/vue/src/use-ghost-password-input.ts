import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  toValue,
  watch,
  type ComputedRef,
} from 'vue'

import { useNativeFormReset } from './form-reset'
import {
  defaultPasswordInputMessages,
  type UseGhostPasswordInputOptions,
} from './ghost-password-input'
import { useControllableState } from './use-controllable-state'
import { useGhostId } from './use-ghost-id'
import { useGhostInput } from './use-ghost-input'
import { useValueAttributeSeed } from './use-value-attribute-seed'

export interface GhostPasswordInputInputProps {
  id: string
  type: 'password' | 'text'
  value: string
  defaultValue: string
  disabled: boolean | undefined
  readonly: boolean | undefined
  required: boolean | undefined
  spellcheck: 'false'
  autocapitalize: 'none'
  autocorrect: 'off'
  'aria-invalid': 'true' | undefined
  'data-part': 'input'
  onInput: (event: Event) => void
  onCompositionstart: (event: Event) => void
  onCompositionend: (event: Event) => void
  onBlur: (event: Event) => void
}

export interface GhostPasswordInputToggleProps {
  type: 'button'
  disabled: boolean | undefined
  'aria-label': string
  'aria-pressed': 'true' | 'false'
  'aria-controls': string
  'data-part': 'toggle'
  onClick: () => void
  onMousedown: (event: MouseEvent) => void
}

export interface UseGhostPasswordInputReturn {
  /** Attributes and listeners of the input. */
  inputProps: ComputedRef<GhostPasswordInputInputProps>
  /** Attributes and listeners of the button. */
  toggleProps: ComputedRef<GhostPasswordInputToggleProps>
  /** Whether the text is visible. */
  revealed: ComputedRef<boolean>
  /** Shows hidden text or hides visible text. */
  toggle: () => void
}

/** Runs a change that can move the caret, then puts the selection back. */
function captureSelection(input: HTMLInputElement): () => void {
  const { selectionStart, selectionEnd, selectionDirection } = input
  return () => {
    if (
      selectionStart === null ||
      selectionEnd === null ||
      // Writing an unchanged selection can still scroll or focus the input.
      (input.selectionStart === selectionStart &&
        input.selectionEnd === selectionEnd &&
        input.selectionDirection === selectionDirection)
    ) {
      return
    }
    input.setSelectionRange(
      selectionStart,
      selectionEnd,
      selectionDirection ?? undefined,
    )
  }
}

/**
 * Password input and its visibility button. The text is hidden again when the
 * owner form is submitted or reset, so a browser never stores it as ordinary
 * autofill text. Call it in `setup()` and bind `inputProps` to a native
 * `<input>` that stays mounted, and `toggleProps` to a `<button>`.
 */
export function useGhostPasswordInput(
  options: UseGhostPasswordInputOptions = {},
): UseGhostPasswordInputReturn {
  const input = useGhostInput(options)
  const inputId = useGhostId(undefined, options.id)
  const getElement = (): HTMLInputElement | null =>
    toValue(options.element) ?? null

  const revealedState = useControllableState<boolean>({
    prop: () => toValue(options.revealed),
    defaultValue: toValue(options.defaultRevealed) ?? false,
    onChange: (next) => {
      options.onRevealedChange?.(next)
    },
  })
  const revealed = computed(() => revealedState.value)

  function toggle(): void {
    if (input.isDisabled.value) return
    revealedState.value = !revealedState.value
  }

  // Engines differ in where the caret lands after the type changes. A pre
  // flush runs before the new type is rendered, whoever changed the state.
  watch(revealed, () => {
    const element = getElement()
    if (!element) return
    const restoreSelection = captureSelection(element)
    void nextTick(restoreSelection)
  })

  function setNativeType(
    element: HTMLInputElement,
    type: 'password' | 'text',
  ): void {
    if (element.type === type) return
    const restoreSelection = captureSelection(element)
    element.type = type
    restoreSelection()
  }

  let restoreTimer: ReturnType<typeof setTimeout> | undefined

  function hideForSubmit(event: Event): void {
    const element = getElement()
    if (!element?.form || event.target !== element.form || !revealed.value) {
      return
    }
    // At once, because rendering can be later than the browser's own reading
    // of the form.
    setNativeType(element, 'password')
    revealedState.value = false
    // A controlled parent can keep the text visible. Vue then sees no change
    // to render, so write the type back. The timer waits for the end of the
    // dispatch: microtasks can run between two listeners of one event.
    clearTimeout(restoreTimer)
    restoreTimer = setTimeout(() => {
      if (revealed.value) setNativeType(element, 'text')
    }, 0)
  }

  // The password never stays readable in the markup.
  useValueAttributeSeed(getElement, () => input.rootProps.value.defaultValue)

  onMounted(() => {
    // Capture, so that `@submit.stop` on the form does not hide the event.
    document.addEventListener('submit', hideForSubmit, true)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('submit', hideForSubmit, true)
    clearTimeout(restoreTimer)
  })

  useNativeFormReset(getElement, () => {
    input.applyFormReset()
    revealedState.value = false
  })

  function keepInputFocus(event: MouseEvent): void {
    const element = getElement()
    const root = element?.getRootNode() as Document | ShadowRoot | undefined
    // The default action would move focus to the button and close a phone's
    // keyboard. When the input is not focused, the press stays ordinary.
    if (element && root?.activeElement === element) event.preventDefault()
  }

  const inputProps = computed((): GhostPasswordInputInputProps => {
    const root = input.rootProps.value
    return {
      id: inputId.value,
      type: revealed.value ? 'text' : 'password',
      value: root.value ?? '',
      defaultValue: root.defaultValue,
      disabled: root.disabled,
      readonly: root.readonly,
      required: root.required,
      // Off in both states: visible text would otherwise reach the browser's
      // spelling service, and capitalization help would change what is typed.
      spellcheck: 'false',
      autocapitalize: 'none',
      autocorrect: 'off',
      'aria-invalid': root['aria-invalid'],
      'data-part': 'input',
      onInput: root.onInput,
      onCompositionstart: root.onCompositionstart,
      onCompositionend: root.onCompositionend,
      onBlur: root.onBlur,
    }
  })

  const toggleProps = computed((): GhostPasswordInputToggleProps => ({
    type: 'button',
    disabled: input.isDisabled.value || undefined,
    'aria-label':
      toValue(options.messages)?.toggle ?? defaultPasswordInputMessages.toggle,
    'aria-pressed': revealed.value ? 'true' : 'false',
    'aria-controls': inputId.value,
    'data-part': 'toggle',
    onClick: toggle,
    onMousedown: keepInputFocus,
  }))

  return { inputProps, toggleProps, revealed, toggle }
}
