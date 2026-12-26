import { isFocusable } from './get-tabbable-elements'

/** Whether a press on `target` moves focus to it or to one of its ancestors. */
export function hasFocusableAncestor(target: EventTarget | null): boolean {
  let node = target as Node | null
  // Clicks can land on a text node or an SVG shape inside of a button.
  while (node && node !== document.body) {
    if (node instanceof HTMLElement && isFocusable(node)) return true
    node = node.parentElement
  }
  return false
}

/**
 * Keeps the focus that closing a layer returned. Pressing a non-focusable
 * target moves focus to `<body>` on `mousedown`, after the dismissal on
 * `pointerdown` already restored it. Touch dispatches `mousedown` only when the
 * tap ends, so wait for the event rather than a fixed delay.
 */
export function keepFocusAfterPress(isOpen: () => boolean): void {
  const press = new AbortController()
  const options = { capture: true, signal: press.signal }
  const cancel = () => {
    press.abort()
  }
  document.addEventListener(
    'mousedown',
    () => {
      cancel()
      const restored = document.activeElement as HTMLElement | null
      setTimeout(() => {
        if (!isOpen() && document.activeElement === document.body) {
          restored?.focus({ preventScroll: true })
        }
      })
    },
    options,
  )
  document.addEventListener('pointercancel', cancel, options)
  // A press that never produced a mousedown must not affect the next one.
  setTimeout(() => {
    document.addEventListener('pointerdown', cancel, options)
  })
}
