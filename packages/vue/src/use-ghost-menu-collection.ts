import {
  onMounted,
  onUnmounted,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue'

import { isDisabledElement } from './get-tabbable-elements'
import { isImeComposing } from './is-ime-composing'
import { revealInContainer } from './reveal-in-container'
import { findTypeaheadMatch } from './typeahead-match'

export const MENU_ITEM_SELECTOR =
  '[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]'

export type GhostMenuCollectionCloseReason = 'tab'

export interface UseGhostMenuCollectionOptions {
  /** Called with the element of the chosen item. */
  onItemSelect?: (element: HTMLElement) => void
  /** APG: Tab closes the menu without restoring focus to the trigger. */
  onClose?: (reason?: GhostMenuCollectionCloseReason) => void
}

interface MenuLevelCollectionOptions extends UseGhostMenuCollectionOptions {
  onTab?: (event: KeyboardEvent) => void
  active?: () => boolean
  onFocusIn?: () => void
  onNavigate?: (target: HTMLElement) => void
}

/** Enabled menu items inside `root`, in DOM order. */
export function getMenuItems(root: ParentNode): HTMLElement[] {
  return enabledMenuItems(getAllMenuItems(root))
}

/** Roving tabindex: focus the first enabled item. */
export function focusFirstMenuItem(root: ParentNode): boolean {
  const items = getMenuItems(root)
  const first = items[0]
  if (!first) {
    return false
  }
  applyMenuTabStops(items, first)
  focusMenuItem(root, first)
  return true
}

/** Roving tabindex: focus the last enabled item. */
export function focusLastMenuItem(root: ParentNode): boolean {
  const items = getMenuItems(root)
  if (items.length === 0) {
    return false
  }
  const last = items[items.length - 1]
  if (!last) {
    return false
  }
  applyMenuTabStops(items, last)
  focusMenuItem(root, last)
  return true
}

/**
 * Focuses an item and scrolls its own menu, never the page, to show it. A
 * pointer press focuses items natively instead: a menu that moved between
 * press and release would miss the click.
 */
export function focusMenuItem(root: ParentNode, item: HTMLElement): void {
  item.focus({ preventScroll: true })
  if (root instanceof HTMLElement) revealInContainer(item, root, 'nearest')
}

function getAllMenuItems(root: ParentNode): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR)].filter(
    (item) => belongsToMenu(root, item),
  )
}

/** An inline submenu owns its own items even though the ancestor contains them. */
export function belongsToMenu(root: ParentNode, element: HTMLElement): boolean {
  const closest = element.closest('[data-ghost-menu-level]')
  return !closest || closest === root || !root.contains(closest)
}

function enabledMenuItems(items: HTMLElement[]): HTMLElement[] {
  return items.filter((item) => !isDisabledElement(item))
}

function applyMenuTabStops(
  items: HTMLElement[],
  current: HTMLElement | undefined,
): void {
  for (const item of items) {
    item.tabIndex = item === current && !isDisabledElement(item) ? 0 : -1
  }
}

function syncMenuTabStops(root: HTMLElement, active: boolean): void {
  const items = getAllMenuItems(root)
  const enabled = enabledMenuItems(items)
  const current =
    enabled.find((item) => item.tabIndex >= 0) ??
    enabled.find((item) => item === document.activeElement) ??
    enabled[0]
  applyMenuTabStops(items, active ? current : undefined)
}

/**
 * APG menu keyboard behavior: vertical roving, typeahead, and item activation.
 * Listeners attach in `onMounted` so SSR setup does not touch the document.
 */
export function useGhostMenuCollection(
  container: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: UseGhostMenuCollectionOptions,
): void {
  useGhostMenuLevelCollection(container, options)
}

/** Connects one registered level of a nested menu to the shared collection. */
export function useGhostMenuLevelCollection(
  container: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: MenuLevelCollectionOptions,
): void {
  let stopWatch: (() => void) | undefined
  let typeahead = ''
  let typeaheadTimer: ReturnType<typeof setTimeout> | undefined

  onMounted(() => {
    stopWatch = watch(
      () => [toValue(container), options?.active?.() ?? true] as const,
      ([element, active], _previous, onCleanup) => {
        if (!element) {
          return
        }

        const owner = element.ownerDocument
        const initialFocus = owner.activeElement
        let lastFocused =
          initialFocus instanceof HTMLElement &&
          element.contains(initialFocus) &&
          belongsToMenu(element, initialFocus)
            ? initialFocus
            : null
        syncMenuTabStops(element, active)
        const observer = options?.active
          ? new MutationObserver((changes) => {
              const isActive = options.active?.() ?? true
              const previous = lastFocused
              if (
                isActive &&
                previous &&
                owner.activeElement === owner.body &&
                changes.some((change) =>
                  [...change.removedNodes].some((node) =>
                    node.contains(previous),
                  ),
                )
              ) {
                if (
                  element.contains(previous) &&
                  !isDisabledElement(previous)
                ) {
                  focusMenuItem(element, previous)
                } else if (!focusFirstMenuItem(element)) {
                  element.focus({ preventScroll: true })
                }
              }
              syncMenuTabStops(element, isActive)
            })
          : undefined
        observer?.observe(element, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['aria-disabled', 'disabled'],
        })

        const onKeyDown = (event: KeyboardEvent): void => {
          if (
            event.target instanceof HTMLElement &&
            !belongsToMenu(element, event.target)
          )
            return
          handleMenuKeyDown(event, element, options, {
            getTypeahead: () => typeahead,
            setTypeahead: (next) => {
              typeahead = next
            },
            resetTypeaheadTimer: () => {
              if (typeaheadTimer !== undefined) {
                clearTimeout(typeaheadTimer)
              }
              typeaheadTimer = setTimeout(() => {
                typeahead = ''
                typeaheadTimer = undefined
              }, 500)
            },
          })
        }

        // Runs before the items: a checkbox item toggles on Space itself, but a
        // Space typed into a query ("show s") is part of the label.
        const onTypeaheadSpace = (event: KeyboardEvent): void => {
          if (event.key === ' ' && typeahead) onKeyDown(event)
        }

        const onFocusIn = (event: FocusEvent): void => {
          const target = event.target
          if (
            !(target instanceof HTMLElement) ||
            !element.contains(target) ||
            !belongsToMenu(element, target)
          ) {
            return
          }
          lastFocused = target
          options?.onFocusIn?.()
          if (!target.matches(MENU_ITEM_SELECTOR)) {
            return
          }
          const items = getAllMenuItems(element)
          if (items.includes(target)) {
            applyMenuTabStops(items, target)
          }
        }

        element.addEventListener('keydown', onTypeaheadSpace, true)
        element.addEventListener('keydown', onKeyDown)
        element.addEventListener('focusin', onFocusIn)
        onCleanup(() => {
          observer?.disconnect()
          element.removeEventListener('keydown', onTypeaheadSpace, true)
          element.removeEventListener('keydown', onKeyDown)
          element.removeEventListener('focusin', onFocusIn)
          typeahead = ''
          if (typeaheadTimer !== undefined) {
            clearTimeout(typeaheadTimer)
            typeaheadTimer = undefined
          }
        })
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    stopWatch?.()
  })
}

interface TypeaheadState {
  getTypeahead: () => string
  setTypeahead: (value: string) => void
  resetTypeaheadTimer: () => void
}

function handleMenuKeyDown(
  event: KeyboardEvent,
  root: HTMLElement,
  options: MenuLevelCollectionOptions | undefined,
  typeaheadState: TypeaheadState,
): void {
  // Keys owned by an active IME composition (candidate navigation, confirm,
  // cancel, composed characters) are neither menu commands nor typeahead.
  if (
    event.defaultPrevented ||
    isEditableTarget(event.target) ||
    isImeComposing(event)
  ) {
    return
  }

  if (event.key === 'Tab') {
    if (options?.onTab) options.onTab(event)
    else options?.onClose?.('tab')
    return
  }

  // Alt, Control and Meta combinations are browser and system shortcuts: they
  // do not move focus, run typeahead or activate an item.
  if (event.altKey || event.ctrlKey || event.metaKey) {
    return
  }

  const items = getAllMenuItems(root)
  const enabled = enabledMenuItems(items)
  // An item keeps focus when it becomes disabled, so arrows start from it too.
  const active =
    items.find((item) => item === document.activeElement) ??
    enabled.find((item) => item.tabIndex >= 0) ??
    enabled[0]

  const arrowDelta = menuArrowDelta(event.key)
  if (arrowDelta !== undefined && active) {
    event.preventDefault()
    const ordered = items.filter(
      (item) => item === active || !isDisabledElement(item),
    )
    const nextIndex = loopIndex(
      ordered.indexOf(active) + arrowDelta,
      ordered.length,
    )
    const next = ordered[nextIndex]
    if (next && !isDisabledElement(next)) {
      options?.onNavigate?.(next)
      applyMenuTabStops(items, next)
      focusMenuItem(root, next)
    }
    return
  }

  if (event.key === 'Home' && enabled[0]) {
    event.preventDefault()
    options?.onNavigate?.(enabled[0])
    applyMenuTabStops(items, enabled[0])
    focusMenuItem(root, enabled[0])
    return
  }

  if (event.key === 'End') {
    const last = enabled[enabled.length - 1]
    if (last) {
      event.preventDefault()
      options?.onNavigate?.(last)
      applyMenuTabStops(items, last)
      focusMenuItem(root, last)
    }
    return
  }

  const isTypeaheadSpace =
    event.key === ' ' && typeaheadState.getTypeahead().length > 0

  if (event.key.length === 1 && (event.key !== ' ' || isTypeaheadSpace)) {
    const nextQuery = typeaheadState.getTypeahead() + event.key
    typeaheadState.setTypeahead(nextQuery)
    typeaheadState.resetTypeaheadTimer()
    const match = findTypeaheadMatch(enabled, nextQuery, active, menuItemText)
    if (match) {
      event.preventDefault()
      options?.onNavigate?.(match)
      applyMenuTabStops(items, match)
      focusMenuItem(root, match)
    } else if (isTypeaheadSpace) {
      // Still part of the query: it must not press an item or scroll.
      event.preventDefault()
    }
    return
  }

  if (event.key === 'Enter' || event.key === ' ') {
    const target = event.target
    if (!(target instanceof HTMLElement) || !root.contains(target)) {
      return
    }
    if (!target.matches(MENU_ITEM_SELECTOR) || isDisabledElement(target)) {
      return
    }

    const role = target.getAttribute('role')
    if (role === 'menuitemcheckbox') {
      // Checkbox items own Space/Enter toggling on the host element.
      return
    }

    if (role === 'menuitem' || role === 'menuitemradio') {
      event.preventDefault()
      if (role === 'menuitemradio') {
        target.click()
      } else {
        options?.onItemSelect?.(target)
        target.click()
      }
      return
    }
  }
}

function menuArrowDelta(key: string): number | undefined {
  if (key === 'ArrowDown') {
    return 1
  }
  if (key === 'ArrowUp') {
    return -1
  }
  return undefined
}

function loopIndex(index: number, count: number): number {
  if (count === 0) {
    return 0
  }
  return (index + count) % count
}

/** Item text without decorative content such as a check mark or an icon. */
function menuItemText(item: Node): string {
  if (item.nodeType === Node.TEXT_NODE) {
    return item.nodeValue ?? ''
  }
  return item instanceof Element && item.getAttribute('aria-hidden') === 'true'
    ? ''
    : [...item.childNodes].map(menuItemText).join('')
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  ) {
    return true
  }
  return target instanceof HTMLElement && target.isContentEditable
}
