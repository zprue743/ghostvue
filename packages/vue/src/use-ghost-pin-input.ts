import {
  computed,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type CSSProperties,
} from 'vue'

import { logGhostCode } from './dev-codes'
import { useNativeFormReset } from './form-reset'
import type {
  GhostPinInputCell,
  UseGhostPinInputOptions,
} from './ghost-pin-input'
import {
  resolvePinEdit,
  toPinValue,
  type PinInputEdit,
  type PinInputRule,
  type PinInputSnapshot,
} from './pin-input-edit'
import { useControllableState } from './use-controllable-state'
import { useValueAttributeSeed } from './use-value-attribute-seed'

export interface GhostPinInputRootProps {
  class: 'ghost-pin-input'
  dir: 'ltr'
  'data-part': 'root'
  'data-state': 'invalid' | 'disabled' | 'readonly' | undefined
  style: CSSProperties
}

export interface GhostPinInputInputProps {
  type: 'password' | 'text'
  value: string
  defaultValue: string
  pattern: string
  inputmode: 'numeric' | 'text'
  autocomplete: string
  autocapitalize: 'none'
  spellcheck: 'false'
  disabled: boolean | undefined
  readonly: boolean | undefined
  required: boolean | undefined
  'aria-invalid': 'true' | undefined
  'data-part': 'input'
  style: CSSProperties
  onBeforeinput: (event: InputEvent) => void
  onInput: (event: Event) => void
  onCompositionstart: () => void
  onCompositionend: () => void
  onKeydown: (event: KeyboardEvent) => void
  onMousedown: (event: MouseEvent) => void
  onFocus: () => void
  onBlur: () => void
}

export interface UseGhostPinInputReturn {
  /** Attributes of the element around the input and the cells. */
  rootProps: ComputedRef<GhostPinInputRootProps>
  /** Attributes and listeners of the input. */
  inputProps: ComputedRef<GhostPinInputInputProps>
  /** One entry per character of the code. */
  cells: ComputedRef<GhostPinInputCell[]>
  /** Empties the value, emits, and focuses the input. */
  clear: () => void
}

const DEFAULT_LENGTH = 6
const MAX_LENGTH = 12

const rootStyle: CSSProperties = {
  display: 'inline-flex',
  position: 'relative',
}

/**
 * The input covers the cells and draws nothing. The padding leaves no room for
 * its text, caret and selection, which also holds in forced colors, where a
 * transparent color would not. It keeps its size and opacity, because browsers
 * and password managers do not fill an input that looks hidden. The delayed
 * transition holds back the background that browsers give a filled input.
 */
const inputStyle: CSSProperties = {
  appearance: 'none',
  background: 'transparent',
  blockSize: '100%',
  border: 0,
  boxSizing: 'border-box',
  caretColor: 'transparent',
  color: 'transparent',
  // iOS zooms the page into an input with smaller text.
  fontSize: 'max(16px, 1em)',
  inlineSize: '100%',
  inset: 0,
  margin: 0,
  minInlineSize: 0,
  outline: 'none',
  padding: '0 50%',
  position: 'absolute',
  transition: 'background-color 0s 99999s',
}

function clampLength(length: number | undefined): number {
  if (length === undefined || Number.isNaN(length)) return DEFAULT_LENGTH
  return Math.min(MAX_LENGTH, Math.max(1, Math.trunc(length)))
}

/**
 * One native input for a short code, and the state of the cells that show it.
 * Call it in `setup()`. Bind `rootProps` to an element whose direct children
 * are an `<input>` with `inputProps` and one element with `data-part="cell"`
 * and `aria-hidden="true"` for each entry of `cells`.
 */
export function useGhostPinInput(
  options: UseGhostPinInputOptions = {},
): UseGhostPinInputReturn {
  const rule = computed((): PinInputRule => ({
    length: clampLength(toValue(options.length)),
    characters: toValue(options.characters) ?? 'numeric',
  }))
  const getElement = (): HTMLInputElement | null =>
    toValue(options.element) ?? null

  // Captured once so later defaultValue writes cannot retarget form reset.
  const seed = toPinValue(toValue(options.defaultValue) ?? '', rule.value)
  const state = useControllableState<string>({
    prop: () => toValue(options.modelValue),
    defaultValue: seed,
    onChange: (next) => {
      options.onChange?.(next)
    },
  })
  const value = computed(() => toPinValue(state.value, rule.value))
  const isInvalid = computed(() => Boolean(toValue(options.invalid)))
  const isDisabled = computed(() => Boolean(toValue(options.disabled)))
  const isReadonly = computed(() => Boolean(toValue(options.readonly)))
  const isRequired = computed(() => Boolean(toValue(options.required)))
  const isMasked = computed(() => Boolean(toValue(options.mask)))

  // Selected characters while the input is focused. A collapsed selection only
  // stands after the last character.
  const selection = shallowRef<{ start: number; end: number } | null>(null)
  // Raw text while an input method composes. It must stay in the input.
  const composing = shallowRef<string | null>(null)
  let snapshot: PinInputSnapshot | undefined
  let selectionTarget: Node | undefined
  let focusTimer: ReturnType<typeof setTimeout> | undefined

  if (process.env.NODE_ENV !== 'production') {
    watch(
      () => toValue(options.length),
      (length) => {
        if (length !== undefined && clampLength(length) !== length) {
          logGhostCode('GHOST171', {
            length: String(length),
            used: String(clampLength(length)),
          })
        }
      },
      { immediate: true },
    )
  }

  const activeIndex = computed(() => {
    // Browsers send no blur event when a focused input becomes disabled.
    if (!selection.value || isDisabled.value) return -1
    return Math.min(selection.value.start, rule.value.length - 1)
  })

  const cells = computed((): GhostPinInputCell[] => {
    const text =
      composing.value === null
        ? value.value
        : toPinValue(composing.value, rule.value)
    return Array.from({ length: rule.value.length }, (_, index) => {
      const character = text.charAt(index)
      return {
        index,
        character: character && isMasked.value ? '•' : character,
        filled: character !== '',
        active: index === activeIndex.value,
      }
    })
  })

  /** Takes the native selection over, moving a caret between cells onto one. */
  function syncSelection(): void {
    const element = getElement()
    if (!element || !selection.value || composing.value !== null) return
    const start = element.selectionStart ?? 0
    let end = element.selectionEnd ?? start
    if (start === end && start < element.value.length) {
      end = start + 1
      element.setSelectionRange(start, end)
    }
    if (selection.value.start !== start || selection.value.end !== end) {
      selection.value = { start, end }
    }
  }

  function cancelFocusTimer(): void {
    clearTimeout(focusTimer)
    focusTimer = undefined
  }

  /**
   * Safari selects the whole text after the focus event, and sends no event for
   * it. The next key would replace the code. Runs once the browser is done, or
   * before the first edit if that comes sooner.
   */
  function settleFocus(): void {
    if (focusTimer !== undefined) moveTo(rule.value.length)
  }

  /** Makes the cell at `index` active, or the first empty one before it. */
  function moveTo(index: number): void {
    const element = getElement()
    cancelFocusTimer()
    // Selecting text in Safari focuses the input.
    if (!element || !selection.value) return
    const start = Math.min(index, element.value.length)
    element.setSelectionRange(start, Math.min(start + 1, element.value.length))
    syncSelection()
  }

  /** Shows the state again when a controlled parent did not take an edit. */
  function reconcile(): void {
    const element = getElement()
    if (!element || composing.value !== null) return
    if (element.value !== value.value) {
      const start = element.selectionStart ?? 0
      element.value = value.value
      moveTo(start)
    }
    syncSelection()
  }

  function commit(element: HTMLInputElement, edit: PinInputEdit): void {
    const previous = value.value
    // The input holds the code before the events, so that a handler can submit
    // the form.
    if (element.value !== edit.value) element.value = edit.value
    moveTo(edit.caret)
    if (edit.value !== previous) {
      state.value = edit.value
      if (edit.value.length === rule.value.length) {
        options.onComplete?.(edit.value)
      }
    }
    void nextTick(reconcile)
  }

  function applyNativeEdit(element: HTMLInputElement): void {
    const before = snapshot
    snapshot = undefined
    if (isDisabled.value || isReadonly.value) {
      void nextTick(reconcile)
      return
    }
    const raw = element.value
    if (before) {
      const caret = element.selectionStart ?? raw.length
      commit(element, resolvePinEdit(before, raw, caret, rule.value))
      return
    }
    // Autofill and password managers write the whole value. Firefox also sends
    // this event after a composition that is already applied.
    if (raw === value.value) return
    const filled = toPinValue(raw, rule.value)
    commit(element, { value: filled, caret: filled.length })
  }

  function takeSnapshot(type: string): void {
    const element = getElement()
    if (!element) return
    const { value: text, selectionStart, selectionEnd } = element
    snapshot = {
      value: text,
      start: selectionStart ?? text.length,
      end: selectionEnd ?? text.length,
      type,
    }
  }

  function handleBeforeInput(event: InputEvent): void {
    settleFocus()
    if (composing.value === null) takeSnapshot(event.inputType)
  }

  function handleInput(event: Event): void {
    const element = getElement()
    if (!element || event.target !== element) return
    if (composing.value !== null) {
      composing.value = element.value
      return
    }
    applyNativeEdit(element)
  }

  function handleCompositionStart(): void {
    settleFocus()
    takeSnapshot('insertCompositionText')
    composing.value = getElement()?.value ?? ''
  }

  function handleCompositionEnd(): void {
    composing.value = null
    const element = getElement()
    if (element) applyNativeEdit(element)
  }

  function handleKeydown(event: KeyboardEvent): void {
    const element = getElement()
    settleFocus()
    // The event for a selection the browser just changed can still be queued.
    syncSelection()
    const current = selection.value
    if (
      !element ||
      !current ||
      composing.value !== null ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return
    }
    const count = element.value.length
    const active = activeIndex.value

    if (event.key === 'Delete') {
      // After a full code the caret has nothing to its right, but the last
      // cell is active. Select it, so that the browser deletes it.
      if (!event.shiftKey && current.start === count && active < count) {
        element.setSelectionRange(active, count)
      }
      return
    }

    if (event.shiftKey) {
      extendSelection(element, event)
      return
    }

    const last = Math.min(count, rule.value.length - 1)
    const target = {
      ArrowLeft: Math.max(active - 1, 0),
      ArrowRight: Math.min(active + 1, last),
      Home: 0,
      End: last,
    }[event.key]
    if (target === undefined) return
    event.preventDefault()
    if (target !== active || current.end - current.start > 1) moveTo(target)
  }

  /**
   * The browser extends a selection from one of its ends. The active cell is a
   * selection of one character, and it has to stay selected in both directions.
   */
  function extendSelection(
    element: HTMLInputElement,
    event: KeyboardEvent,
  ): void {
    const start = element.selectionStart ?? 0
    const end = element.selectionEnd ?? start
    if (start === end) return
    const isBackward = element.selectionDirection === 'backward'
    const anchor = isBackward ? end - 1 : start
    if (event.key === 'Home') {
      element.setSelectionRange(0, anchor + 1, 'backward')
    } else if (event.key === 'End') {
      element.setSelectionRange(anchor, element.value.length, 'forward')
    } else if (event.key === 'ArrowLeft' && end - start === 1) {
      element.setSelectionRange(Math.max(start - 1, 0), end, 'backward')
    } else if (
      event.key === 'ArrowRight' &&
      end - start === 1 &&
      end < element.value.length
    ) {
      element.setSelectionRange(start, end + 1, 'forward')
    } else {
      return
    }
    event.preventDefault()
    syncSelection()
  }

  function handleMousedown(event: MouseEvent): void {
    const element = getElement()
    if (
      !element ||
      event.button !== 0 ||
      event.shiftKey ||
      event.defaultPrevented ||
      isDisabled.value
    ) {
      return
    }
    // The input's own text is not where the cells are, so the browser cannot
    // place the caret.
    event.preventDefault()
    element.focus({ preventScroll: true })
    moveTo(findCell(element, event))
  }

  function findCell(element: HTMLInputElement, event: MouseEvent): number {
    const rects = Array.from(
      element.parentElement?.querySelectorAll(':scope > [data-part="cell"]') ??
        [],
      (cell) => cell.getBoundingClientRect(),
    )
    const distances = rects.map((rect) =>
      Math.max(rect.left - event.clientX, event.clientX - rect.right, 0),
    )
    const nearest = distances.indexOf(Math.min(...distances))
    return nearest === -1 ? element.value.length : nearest
  }

  function handleFocus(): void {
    const element = getElement()
    if (!element) return
    selection.value = { start: element.value.length, end: element.value.length }
    moveTo(element.value.length)
    focusTimer = setTimeout(settleFocus)
    // Shadow roots get the event from the input, and it does not leave them.
    selectionTarget = element.getRootNode()
    selectionTarget.addEventListener('selectionchange', syncSelection)
  }

  function handleBlur(): void {
    cancelFocusTimer()
    selection.value = null
    selectionTarget?.removeEventListener('selectionchange', syncSelection)
    selectionTarget = undefined
  }

  onBeforeUnmount(handleBlur)

  // The app can change the value or the length while the input is focused.
  watch(value, reconcile, { flush: 'post' })

  useNativeFormReset(getElement, () => {
    state.value = seed
    void nextTick(reconcile)
  })

  // A masked PIN never stays readable in the markup.
  useValueAttributeSeed(getElement, () => seed)

  function clear(): void {
    const element = getElement()
    if (element) element.value = ''
    state.value = ''
    element?.focus()
    moveTo(0)
    void nextTick(reconcile)
  }

  const rootProps = computed((): GhostPinInputRootProps => ({
    class: 'ghost-pin-input',
    // A code reads left to right on every page.
    dir: 'ltr',
    'data-part': 'root',
    'data-state': isInvalid.value
      ? 'invalid'
      : isDisabled.value
        ? 'disabled'
        : isReadonly.value
          ? 'readonly'
          : undefined,
    style: rootStyle,
  }))

  const inputProps = computed((): GhostPinInputInputProps => {
    const isNumeric = rule.value.characters === 'numeric'
    return {
      type: isMasked.value ? 'password' : 'text',
      value: composing.value ?? value.value,
      defaultValue: seed,
      pattern: `${isNumeric ? '[0-9]' : '[A-Za-z0-9]'}{${String(rule.value.length)}}`,
      inputmode: isNumeric ? 'numeric' : 'text',
      autocomplete: isMasked.value ? 'off' : 'one-time-code',
      autocapitalize: 'none',
      spellcheck: 'false',
      disabled: isDisabled.value || undefined,
      readonly: isReadonly.value || undefined,
      required: isRequired.value || undefined,
      'aria-invalid': isInvalid.value ? 'true' : undefined,
      'data-part': 'input',
      style: inputStyle,
      onBeforeinput: handleBeforeInput,
      onInput: handleInput,
      onCompositionstart: handleCompositionStart,
      onCompositionend: handleCompositionEnd,
      onKeydown: handleKeydown,
      onMousedown: handleMousedown,
      onFocus: handleFocus,
      onBlur: handleBlur,
    }
  })

  return { rootProps, inputProps, cells, clear }
}
