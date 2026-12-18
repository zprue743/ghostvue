import {
  onMounted,
  onUnmounted,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue'

import {
  getFocusableElements,
  isDisabledElement,
} from './get-tabbable-elements'
import { isImeComposing } from './is-ime-composing'

export type RovingOrientation = 'horizontal' | 'vertical' | 'both'
export type TextDirection = 'ltr' | 'rtl'

export interface UseRovingFocusOptions {
  /** Arrow keys that move the tab stop. Default `horizontal`. */
  orientation?: MaybeRefOrGetter<RovingOrientation>
  /** Wrap from last to first (and the reverse). Default true. */
  loop?: MaybeRefOrGetter<boolean>
  /** Explicit text direction. When omitted, read from the container or document. */
  dir?: MaybeRefOrGetter<TextDirection>
  /** Fires whenever the roving tab stop moves among items. */
  onTabStopChange?: (current: HTMLElement | undefined) => void
}

const ROVING_OBSERVER_ATTRIBUTES = [
  'disabled',
  'aria-disabled',
  'hidden',
  'inert',
  'aria-hidden',
  'style',
]

/**
 * APG roving tabindex: one tab stop, arrows/Home/End move among enabled items.
 * Horizontal arrows flip in RTL. Disabled and aria-disabled items are skipped.
 *
 * Listeners attach in `onMounted` so SSR setup does not touch the document.
 */
export function useRovingFocus(
  container: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: UseRovingFocusOptions,
): void {
  useRovingFocusItems(container, options, getItems)
}

/** Composites with nested widgets can restrict roving to their own controls. */
export function useRovingFocusItems(
  container: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: UseRovingFocusOptions | undefined,
  itemsIn: (root: HTMLElement) => HTMLElement[],
): void {
  let stopWatch: (() => void) | undefined

  onMounted(() => {
    stopWatch = watch(
      () => toValue(container),
      (element, _previous, onCleanup) => {
        if (!element) {
          return
        }

        let currentStop: HTMLElement | undefined

        /*
         * While focus is inside the container the remembered stop (the last
         * focused item) always wins. Once focus leaves, selection composites
         * (Tabs, ToggleGroup, SegmentedControl) move the stop back to their
         * selection on `focusout`, and a later observed DOM change must not
         * undo that reset, so outside focus the remembered stop is kept only
         * while it still holds `tabindex="0"`, i.e. nothing has moved the
         * stop since. A toolbar, which has no selection to return to, then
         * keeps its last focused item even when an item is inserted before it.
         */
        const keepsCurrentStop = (enabled: HTMLElement[]): boolean => {
          if (!currentStop || !enabled.includes(currentStop)) {
            return false
          }
          const active = element.ownerDocument.activeElement
          return (
            (active !== null && element.contains(active)) ||
            currentStop.tabIndex >= 0
          )
        }

        const sync = (preferred?: HTMLElement): void => {
          const items = itemsIn(element)
          const enabled = enabledItems(items)
          const nextStop =
            preferred && items.includes(preferred)
              ? preferred
              : currentStop && keepsCurrentStop(enabled)
                ? currentStop
                : (enabled.find((item) => item.tabIndex >= 0) ?? enabled[0])
          currentStop =
            nextStop && enabled.includes(nextStop) ? nextStop : undefined
          applyTabStops(items, nextStop, options)
        }

        sync()

        const observer = new MutationObserver(() => {
          sync()
        })
        observer.observe(element, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ROVING_OBSERVER_ATTRIBUTES,
        })

        const onKeyDown = (event: KeyboardEvent): void => {
          const movedTo = handleRovingKey(event, element, options, itemsIn)
          if (movedTo) {
            currentStop = movedTo
          }
        }
        const onFocusIn = (event: FocusEvent): void => {
          const target = event.target
          if (!(target instanceof HTMLElement) || !element.contains(target)) {
            return
          }
          const items = itemsIn(element)
          if (items.includes(target)) {
            sync(target)
          }
        }

        element.addEventListener('keydown', onKeyDown)
        element.addEventListener('focusin', onFocusIn)
        onCleanup(() => {
          observer.disconnect()
          element.removeEventListener('keydown', onKeyDown)
          element.removeEventListener('focusin', onFocusIn)
        })
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    stopWatch?.()
  })
}

function getItems(root: HTMLElement): HTMLElement[] {
  return getFocusableElements(root).filter((element) => element !== root)
}

function enabledItems(items: HTMLElement[]): HTMLElement[] {
  return items.filter((item) => !isDisabledElement(item))
}

function applyTabStops(
  items: HTMLElement[],
  current: HTMLElement | undefined,
  options: UseRovingFocusOptions | undefined,
): void {
  for (const item of items) {
    const nextTabIndex = item === current ? 0 : -1
    if (item.tabIndex !== nextTabIndex) {
      item.tabIndex = nextTabIndex
    }
  }
  options?.onTabStopChange?.(current)
}

function handleRovingKey(
  event: KeyboardEvent,
  root: HTMLElement,
  options: UseRovingFocusOptions | undefined,
  itemsIn: (root: HTMLElement) => HTMLElement[],
): HTMLElement | undefined {
  if (
    event.defaultPrevented ||
    isModifiedOrComposing(event) ||
    isEditableTarget(event.target)
  ) {
    return undefined
  }

  const items = itemsIn(root)
  const enabled = enabledItems(items)
  const current =
    enabled.find((item) => item === document.activeElement) ??
    enabled.find((item) => item.tabIndex >= 0) ??
    enabled[0]
  if (!current) {
    return undefined
  }

  const orientation = toValue(options?.orientation) ?? 'horizontal'
  const loop = toValue(options?.loop) ?? true
  const dir = resolveDir(root, options?.dir)
  const nextIndex = nextEnabledIndex(
    enabled.indexOf(current),
    enabled.length,
    event.key,
    orientation,
    dir,
    loop,
  )
  if (nextIndex === undefined) {
    return undefined
  }

  event.preventDefault()
  const next = enabled[nextIndex]
  if (!next) {
    return undefined
  }
  applyTabStops(items, next, options)
  next.focus({ preventScroll: true })
  return next
}

function nextEnabledIndex(
  currentIndex: number,
  count: number,
  key: string,
  orientation: RovingOrientation,
  dir: TextDirection,
  loop: boolean,
): number | undefined {
  if (key === 'Home') {
    return 0
  }
  if (key === 'End') {
    return count - 1
  }

  const delta = movementDelta(key, orientation, dir)
  if (delta === undefined) {
    return undefined
  }

  const candidate = currentIndex + delta
  if (loop) {
    return (candidate + count) % count
  }
  if (candidate < 0 || candidate >= count) {
    return currentIndex
  }
  return candidate
}

function movementDelta(
  key: string,
  orientation: RovingOrientation,
  dir: TextDirection,
): number | undefined {
  const horizontal = orientation === 'horizontal' || orientation === 'both'
  const vertical = orientation === 'vertical' || orientation === 'both'

  if (horizontal) {
    if (key === (dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight')) {
      return 1
    }
    if (key === (dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft')) {
      return -1
    }
  }
  if (vertical) {
    if (key === 'ArrowDown') {
      return 1
    }
    if (key === 'ArrowUp') {
      return -1
    }
  }
  return undefined
}

/**
 * Text direction for arrow keys: the explicit option, else `ltr`/`rtl` from
 * the nearest `[dir]`, else the document. `auto` or an invalid value on the
 * nearest `[dir]` falls through to the document rather than meaning LTR.
 * Internal: shared with composites that roll their own roving (listbox), not
 * re-exported from the package barrel.
 */
export function resolveDir(
  root: HTMLElement,
  dir: MaybeRefOrGetter<TextDirection> | undefined,
): TextDirection {
  const explicit = toValue(dir)
  if (explicit === 'ltr' || explicit === 'rtl') {
    return explicit
  }
  const closest = root.closest('[dir]')?.getAttribute('dir')
  if (closest === 'ltr' || closest === 'rtl') {
    return closest
  }
  return document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'
}

/**
 * Alt/Ctrl/Meta chords belong to the browser, OS, assistive technology, or the
 * app (for example Alt+Left history back, Cmd+Left line start, Ctrl+Home), so
 * the composite neither moves focus nor calls `preventDefault()` for them.
 * Shift is deliberately not a bail-out: APG roving composites document no
 * Shift+Arrow meaning, and existing callers treat Shift+Arrow like Arrow.
 *
 * IME composition keystrokes belong to the input method editor and are ignored
 * for the same reason; see `isImeComposing` for the browser compatibility
 * signals.
 */
function isModifiedOrComposing(event: KeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey || isImeComposing(event)
}

/**
 * Native `<input>` types that do not use Arrow, Home, or End themselves. A
 * checkbox or button-like input is an ordinary roving item, so the composite
 * moves focus off it; exempting it would let arrows reach it but never leave.
 */
const NON_EDITING_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'image',
  'reset',
  'submit',
])

/**
 * Arrow, Home, and End inside a field that uses them natively belong to the
 * field, not the composite: text-entry inputs (caret), number, date and time
 * inputs (stepping), range (value), radio (the browser's own group
 * movement), `<textarea>`, `<select>`, and `contenteditable`.
 */
function isEditableTarget(target: EventTarget | null): boolean {
  if (target instanceof HTMLInputElement) {
    return !NON_EDITING_INPUT_TYPES.has(target.type)
  }
  if (
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  ) {
    return true
  }
  return target instanceof HTMLElement && target.isContentEditable
}
