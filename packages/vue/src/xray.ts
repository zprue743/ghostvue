import type { GhostDiagnostic } from './ghost-diagnostic'
import { xrayBridge } from './xray-bridge'
import { describePart, type GhostXrayPart } from './xray-describe'
import { showXrayOverlay } from './xray-overlay'
import { matchesHotkey, parseHotkey } from './use-ghost-hotkeys-match'
import {
  ghostKbdNavigator,
  isAppleNavigator,
  resolveGhostKbdKey,
  toKbdTokens,
} from './use-ghost-kbd'

export type { GhostDiagnostic } from './ghost-diagnostic'
export type { GhostXrayPart, GhostXrayToken } from './xray-describe'

/** @experimental Options of `startGhostXray`. */
export interface GhostXrayOptions {
  /**
   * GhostKbd tokens, or `false` for none. A string is one key; an array is a
   * combination. @default ['alt', 'shift', 'g']
   */
  shortcut?: string | readonly string[] | false
}

/** @experimental The running inspector, also `__GHOST_XRAY__` in the console. */
export interface GhostXray {
  /** Whether the overlay is shown. */
  readonly active: boolean
  /** Shows or hides the overlay, or switches it without an argument. */
  toggle(active?: boolean): void
  /** What the panel shows for one element, as plain data. */
  describe(element: Element): GhostXrayPart | undefined
  /** GhostVue warnings since the page loaded, newest first, at most 100. */
  diagnostics(): readonly GhostDiagnostic[]
  /** The container that holds focus now, or `null`. */
  focusTrap(): Element | null
  /** Removes the overlay, listeners and observers. */
  stop(): void
}

const page = globalThis as { __GHOST_XRAY__?: GhostXray }

/**
 * Starts the inspector of GhostVue parts, tokens, focus and warnings. For
 * development: call it in a branch that a production build drops. A second
 * call returns the running inspector.
 *
 * @experimental
 */
export function startGhostXray(options: GhostXrayOptions = {}): GhostXray {
  if (typeof document === 'undefined') return createIdleXray()
  if (process.env.NODE_ENV === 'production') {
    console.error(
      '[ghostvue] startGhostXray() does nothing in a production build. Import @ghostvue/vue/xray only in development. See https://ghostvue.dev/tooling/x-ray',
    )
    return createIdleXray()
  }
  if (page.__GHOST_XRAY__) return page.__GHOST_XRAY__

  const { shortcut = ['alt', 'shift', 'g'] } = options
  const platform = isAppleNavigator(ghostKbdNavigator.read()) ? 'apple' : 'pc'
  const hotkey = shortcut === false ? null : parseHotkey(shortcut)
  const shortcutText =
    shortcut === false
      ? undefined
      : toKbdTokens(shortcut)
          .map((token) => resolveGhostKbdKey(token, platform).label)
          .join('+')
  if (shortcut !== false && !hotkey) {
    throw new TypeError(
      `[ghostvue] The X-Ray shortcut ${JSON.stringify(shortcut)} is not one key with any modifiers.`,
    )
  }

  const diagnostics = () =>
    (xrayBridge()?.diagnostics ?? [])
      .map(({ diagnostic }) => diagnostic)
      .reverse()
  const focusTrap = () =>
    [...(xrayBridge()?.focusTraps ?? [])]
      .flat()
      .reverse()
      .find(({ element }) => element.isConnected)?.element ?? null

  let hideOverlay: (() => void) | undefined
  const listeners = new AbortController()

  const inspector: GhostXray = {
    get active() {
      return hideOverlay !== undefined
    },
    toggle(active = !hideOverlay) {
      if (active === Boolean(hideOverlay) || listeners.signal.aborted) return
      if (active) {
        hideOverlay = showXrayOverlay({
          shortcut: shortcutText,
          diagnostics,
          focusTrap,
        })
      } else {
        hideOverlay?.()
        hideOverlay = undefined
      }
    },
    describe: describePart,
    diagnostics,
    focusTrap,
    stop() {
      inspector.toggle(false)
      listeners.abort()
      if (page.__GHOST_XRAY__ === inspector) delete page.__GHOST_XRAY__
    },
  }

  if (hotkey) {
    // First in line, so that it also works where a dialog or an editor stops
    // the key press.
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.isComposing || !matchesHotkey(hotkey, event, platform)) return
        event.preventDefault()
        event.stopPropagation()
        if (!event.repeat) inspector.toggle()
      },
      { capture: true, signal: listeners.signal },
    )
  }
  page.__GHOST_XRAY__ = inspector
  return inspector
}

/** For a server and a production build. */
function createIdleXray(): GhostXray {
  return {
    active: false,
    toggle: () => undefined,
    describe: () => undefined,
    diagnostics: () => [],
    focusTrap: () => null,
    stop: () => undefined,
  }
}
