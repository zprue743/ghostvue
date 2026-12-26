import {
  onActivated,
  onDeactivated,
  onMounted,
  onUnmounted,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue'

import { logGhostCode } from './dev-codes'
import { isEscapeForLayer } from './dismissable-layer-stack'
import type { GhostHotkey, UseGhostHotkeysOptions } from './ghost-hotkeys'
import { isImeComposing } from './is-ime-composing'
import {
  getTopFocusTrap,
  isElementInScope,
  useFocusScopeAncestors,
} from './use-focus-scope'
import {
  hasCommandModifier,
  isTypedKey,
  matchesHotkey,
  parseHotkey,
  type ParsedHotkey,
} from './use-ghost-hotkeys-match'
import { ghostKbdNavigator, isAppleNavigator } from './use-ghost-kbd'

interface Registration {
  /** Order of the `useGhostHotkeys()` calls. */
  readonly order: number
  readonly hotkeys: MaybeRefOrGetter<readonly GhostHotkey[]>
  readonly options: UseGhostHotkeysOptions
  /** Focus scopes around the component, outermost first. */
  readonly scopes: readonly symbol[]
}

interface Candidate {
  readonly hotkey: GhostHotkey
  /** Steps from the focused element to `within`; `Infinity` without one. */
  readonly distance: number
  readonly depth: number
  readonly order: number
}

/**
 * Module-level like the focus-scope stack: one press has one answer in a
 * document, also with several Vue applications on the page.
 */
const registrations = new Set<Registration>()
let calls = 0

/** Problems already reported, by code and keys. Development only. */
const reported = new Set<string>()

function register(registration: Registration): void {
  if (registrations.size === 0) {
    document.addEventListener('keydown', handleKeyDown)
  }
  registrations.add(registration)
}

function unregister(registration: Registration): void {
  if (registrations.delete(registration) && registrations.size === 0) {
    document.removeEventListener('keydown', handleKeyDown)
  }
}

const TEXTLESS_INPUT =
  /^(?:button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/

/** Focus is where the reader types or picks from a native list. */
function isEditable(element: Element): boolean {
  if (element instanceof HTMLInputElement) {
    return !TEXTLESS_INPUT.test(element.type)
  }
  return (
    element.matches('select, textarea') ||
    (element instanceof HTMLElement && element.isContentEditable) ||
    // The nearest host decides, for engines without `isContentEditable`.
    (element.closest('[contenteditable]')?.getAttribute('contenteditable') ??
      'false') !== 'false'
  )
}

/** Widgets where typing moves the selection or starts an edit. */
const TYPING_WIDGETS =
  'select, [role="menu"], [role="menubar"], [role="listbox"], [role="tree"], [role="combobox"], [role="grid"], [role="treegrid"]'

const ACTIVATABLE_INPUT =
  /^(?:button|checkbox|color|file|image|radio|reset|submit)$/
const ACTIVATABLE_ROLE =
  /^(?:button|checkbox|link|menuitem(?:checkbox|radio)?|option|radio|switch|tab|treeitem)$/

/** Whether Enter or Space activates the focused element. */
function isActivatable(element: Element): boolean {
  return (
    element.matches('button, a[href], area[href], summary') ||
    (element instanceof HTMLInputElement &&
      ACTIVATABLE_INPUT.test(element.type)) ||
    ACTIVATABLE_ROLE.test(element.getAttribute('role') ?? '')
  )
}

const MOVES_RADIO = /^Arrow(?:Up|Down|Left|Right)$/
const MOVES_RANGE = /^(?:Arrow(?:Up|Down|Left|Right)|Home|End|Page(?:Up|Down))$/

/**
 * Whether the browser itself moves the value of the focused input. It does so
 * after the event, so `defaultPrevented` cannot tell. A slider or radio built
 * with ARIA handles its keys first and needs no rule.
 */
function movesNatively(element: Element, key: string): boolean {
  if (!(element instanceof HTMLInputElement)) return false
  if (element.type === 'radio') return MOVES_RADIO.test(key)
  return element.type === 'range' && MOVES_RANGE.test(key)
}

/** Keys that belong to what has focus, or to an open layer. */
function belongsElsewhere(
  parsed: ParsedHotkey,
  hotkey: GhostHotkey,
  event: KeyboardEvent,
  path: readonly EventTarget[],
): boolean {
  const target = path[0]
  const element = target instanceof Element ? target : null
  if (element && !hotkey.allowInEditable && isEditable(element)) return true
  if (hasCommandModifier(parsed)) return false
  if (parsed.key === 'esc' && isEscapeForLayer(event)) return true
  if (!element) return false
  return (
    (isTypedKey(parsed) &&
      path.some(
        (node) => node instanceof Element && node.matches(TYPING_WIDGETS),
      )) ||
    ((parsed.key === 'enter' || parsed.key === 'space') &&
      isActivatable(element)) ||
    movesNatively(element, event.key)
  )
}

function handleKeyDown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.repeat || isImeComposing(event)) return

  const platform = isAppleNavigator(ghostKbdNavigator.read()) ? 'apple' : 'pc'
  // The path holds the real target and hosts of an open shadow root.
  const path = event.composedPath()
  const trap = getTopFocusTrap()
  let best: Candidate | undefined
  let tied = false

  for (const { order, hotkeys, options, scopes } of registrations) {
    if (toValue(options.disabled)) continue
    const within = toValue(options.within)
    const distance =
      options.within === undefined
        ? Infinity
        : within
          ? path.indexOf(within)
          : -1
    if (distance < 0) continue
    // An open modal blocks what is behind it.
    if (
      trap &&
      !scopes.includes(trap.id) &&
      !(within && isElementInScope(trap.element, within))
    ) {
      continue
    }
    for (const hotkey of toValue(hotkeys)) {
      if (toValue(hotkey.disabled)) continue
      const parsed = parseHotkey(hotkey.keys)
      if (
        !parsed ||
        !matchesHotkey(parsed, event, platform) ||
        belongsElsewhere(parsed, hotkey, event, path)
      ) {
        continue
      }
      const candidate = { hotkey, distance, depth: scopes.length, order }
      const rank = best ? compare(candidate, best) : 1
      if (rank === 0) {
        tied = true
        // Later in the same list, or a later call.
        if (candidate.order >= (best?.order ?? 0)) best = candidate
      } else if (rank > 0) {
        tied = false
        best = candidate
      }
    }
  }

  if (!best) return
  if (process.env.NODE_ENV !== 'production' && tied) {
    report('GHOST231', best.hotkey.keys)
  }
  event.preventDefault()
  best.hotkey.handler(event)
}

/** Positive when `a` is more specific. Zero leaves it to the order. */
function compare(a: Candidate, b: Candidate): number {
  return a.distance === b.distance
    ? a.depth - b.depth
    : a.distance < b.distance
      ? 1
      : -1
}

function report(
  code: 'GHOST230' | 'GHOST231',
  keys: GhostHotkey['keys'],
  replacements: Record<string, string> = {},
): void {
  const shown = JSON.stringify(keys)
  if (reported.has(code + shown)) return
  reported.add(code + shown)
  logGhostCode(code, { keys: shown, ...replacements })
}

/** Reports every shortcut of a list that can never answer. */
function reportUnreadableKeys(hotkeys: readonly GhostHotkey[]): void {
  for (const { keys } of hotkeys) {
    if (parseHotkey(keys)) continue
    const parts =
      typeof keys === 'string' ? keys.split('+').filter(Boolean) : []
    report('GHOST230', keys, {
      hint:
        parts.length > 1
          ? `Write a combination as an array: ${JSON.stringify(parts)}.`
          : 'Use GhostKbd tokens: any number of modifiers and one other key, such as ["mod","k"].',
    })
  }
}

/**
 * Registers application keyboard shortcuts while the component is mounted. One
 * key press runs at most one handler: the one closest to focus, never one
 * behind an open modal, and none while someone types or a component uses the
 * key itself.
 *
 * Call it in `setup()`. In a dialog, call it from a component inside the
 * dialog's content, not from the one that renders the dialog.
 *
 * @param hotkeys - The shortcuts. A getter is read at the time of the press.
 * @param options - `within` and `disabled` for the whole group.
 */
export function useGhostHotkeys(
  hotkeys: MaybeRefOrGetter<readonly GhostHotkey[]>,
  options: UseGhostHotkeysOptions = {},
): void {
  const registration: Registration = {
    // Taken here, not on mount: children mount before their parent, and a tie
    // must not depend on whether both appeared at the same time.
    order: (calls += 1),
    hotkeys,
    options,
    scopes: useFocusScopeAncestors(),
  }
  const start = (): void => {
    register(registration)
  }
  const stop = (): void => {
    unregister(registration)
  }
  onMounted(start)
  onActivated(start)
  onDeactivated(stop)
  onUnmounted(stop)

  if (process.env.NODE_ENV !== 'production') {
    onMounted(() => {
      watch(() => toValue(hotkeys), reportUnreadableKeys, { immediate: true })
    })
  }
}
