import {
  getCurrentInstance,
  hasInjectionContext,
  inject,
  onMounted,
  onUnmounted,
  provide,
  toValue,
  watch,
  type InjectionKey,
  type MaybeRefOrGetter,
} from 'vue'

import {
  isFocusInUpperDismissableLayer,
  isFocusRecoveryPending,
  resolveLayerTab,
} from './dismissable-layer-stack'
import {
  getTabbableElements,
  isFocusable,
  isSameRadioGroup,
} from './get-tabbable-elements'
import { revealInContainer } from './reveal-in-container'
import { shareXrayFocusTraps } from './xray-bridge'

export interface UseFocusScopeOptions {
  /** When true, focus and Tab/Shift+Tab cannot leave this container. Default false. */
  trapped?: MaybeRefOrGetter<boolean>
  /** When trapped, wrap from last to first (and the reverse). Default true. */
  loop?: MaybeRefOrGetter<boolean>
  /** Focus `[data-autofocus]` or the first tabbable on activate. Default true. */
  autoFocus?: MaybeRefOrGetter<boolean>
  /** Return focus to the previously focused node on deactivate. Default true. */
  restoreFocus?: MaybeRefOrGetter<boolean>
  /**
   * Preferred initial focus target, resolved once per activation (after mount)
   * and only when `autoFocus` is enabled. Pass a getter to resolve lazily, for
   * example a target that a descendant registers after it renders. A missing,
   * disconnected, unfocusable, or out-of-scope element falls back to
   * `[data-autofocus]`, then the first tabbable, then the container.
   */
  initialFocus?: MaybeRefOrGetter<HTMLElement | null | undefined>
  /**
   * Preferred restoration target, resolved once per deactivation and only
   * when `restoreFocus` is enabled. A missing, disconnected, or unfocusable
   * (for example disabled) element falls back to the node that was focused
   * when the scope activated.
   */
  returnFocus?: MaybeRefOrGetter<HTMLElement | null | undefined>
}

interface TrappedScopeEntry {
  readonly id: symbol
  readonly element: HTMLElement
  readonly ancestorIds: readonly symbol[]
  readonly wasConnected: boolean
  readonly getLoop: () => boolean
  lastFocused: HTMLElement | null
}

/**
 * Tracks Vue-tree focus-scope ancestry across `GhostPortal` / `<Teleport>`
 * boundaries where DOM `contains()` cannot observe parent-child relationships.
 */
const focusScopeAncestorsKey: InjectionKey<readonly symbol[]> = Symbol(
  'ghost-focus-scope-ancestors',
)

/**
 * Intentionally module-level (per loaded copy of `@ghostvue/vue`) rather than
 * an isolated per-app `provide`/`inject` stack: a browser document has a single
 * `activeElement`, so multiple Vue apps on the same page must coordinate
 * through one stack rather than fighting over focus, and standalone calls
 * work without a root provider or `app.use(GhostVue)`. Untrapped scopes stay
 * off this stack so a nested popover never disables an ancestor modal's trap.
 * Matches `layerStack` in `dismissable-layer-stack.ts`.
 */
const trappedStack: TrappedScopeEntry[] = []
let listenersAttached = false
let recoveringFocus = false

function attachDocumentListeners(): void {
  if (listenersAttached) {
    return
  }
  // Capture phase lets the trap intercept Tab and focusin before descendant
  // handlers can stop propagation, and a single shared listener pair avoids
  // duplicate checks when multiple trapped scopes stack.
  document.addEventListener('keydown', handleDocumentKeyDown, true)
  document.addEventListener('focusin', handleDocumentFocusIn, true)
  listenersAttached = true
}

function detachDocumentListeners(): void {
  if (!listenersAttached) {
    return
  }
  document.removeEventListener('keydown', handleDocumentKeyDown, true)
  document.removeEventListener('focusin', handleDocumentFocusIn, true)
  listenersAttached = false
}

function pushTrappedScope(entry: TrappedScopeEntry): void {
  // Vue runs child onMounted hooks before parent onMounted hooks. When nested
  // trapped scopes mount in the same render (inline or teleported), keep
  // descendants above ancestors so the innermost trapped scope owns focus.
  const descendantIndex = trappedStack.findIndex(
    (existing) =>
      (existing.element !== entry.element &&
        entry.element.contains(existing.element)) ||
      existing.ancestorIds.includes(entry.id),
  )
  if (descendantIndex >= 0) {
    trappedStack.splice(descendantIndex, 0, entry)
  } else {
    trappedStack.push(entry)
  }
  if (process.env.NODE_ENV !== 'production') shareXrayFocusTraps(trappedStack)
  attachDocumentListeners()
}

function removeTrappedScope(entry: TrappedScopeEntry): void {
  const index = trappedStack.lastIndexOf(entry)
  if (index >= 0) {
    trappedStack.splice(index, 1)
  }
  if (trappedStack.length === 0) {
    detachDocumentListeners()
  }
}

function getTopTrappedScope(): TrappedScopeEntry | undefined {
  // Prune connected scopes whose element left the DOM without Vue cleanup
  // (e.g. imperative DOM removal or HMR) so a stale node cannot wedge lower
  // traps. Detached unit-test mounts start disconnected and stay eligible.
  while (trappedStack.length > 0) {
    const top = trappedStack.at(-1)
    if (top && top.wasConnected && !top.element.isConnected) {
      trappedStack.pop()
      continue
    }
    return top
  }
  detachDocumentListeners()
  return undefined
}

/**
 * Returns `true` when focus currently sits inside an active trapped focus
 * scope (or an upper dismissable layer owned by that scope) outside
 * `container`, so callers such as `GhostForm` do not yank focus out of a
 * modal opened while an async check was in flight.
 */
export function isFocusInExternalTrappedScope(
  container: HTMLElement,
  activeElement: Element | null = typeof document !== 'undefined'
    ? document.activeElement
    : null,
): boolean {
  if (!activeElement || container.contains(activeElement)) {
    return false
  }
  const top = getTopTrappedScope()
  if (!top || container.contains(top.element)) {
    return false
  }
  return (
    isElementInScope(top.element, activeElement) ||
    isFocusInUpperDismissableLayer(top.element, activeElement)
  )
}

/**
 * The active (topmost) trapped scope when it contains `node`. Internal: the
 * shared trigger-neighbor helper measures Tab order inside the trap, with the
 * trap's own wrap rule, so a portaled surface behaves as it would inline.
 */
export function getActiveFocusTrap(
  node: Node,
): { root: HTMLElement; loop: boolean } | undefined {
  const top = getTopTrappedScope()
  if (!top || !isElementInScope(top.element, node)) {
    return undefined
  }
  return { root: top.element, loop: top.getLoop() }
}

/**
 * The active (topmost) trapped scope, which blocks what is behind it. Compare
 * `id` with {@link useFocusScopeAncestors}. Internal.
 */
export function getTopFocusTrap():
  { readonly id: symbol; readonly element: HTMLElement } | undefined {
  return getTopTrappedScope()
}

/**
 * Ids of the focus scopes around the calling component, outermost first, also
 * through a teleport. A scope of the component itself is not in the list.
 * Internal.
 */
export function useFocusScopeAncestors(): readonly symbol[] {
  return hasInjectionContext() ? inject(focusScopeAncestorsKey, []) : []
}

/** True when `target` can receive focus right now. Internal. */
export function canTakeFocus(target: unknown): target is HTMLElement {
  return (
    target instanceof HTMLElement && target.isConnected && isFocusable(target)
  )
}

/**
 * Focus entry, optional focus/Tab trap, and restoration for overlays.
 *
 * DOM work runs in `onMounted` / event handlers so SSR setup stays pure.
 * Listeners and stack membership are removed on unmount or when the container
 * leaves the document.
 */
export function useFocusScope(
  container: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: UseFocusScopeOptions,
): void {
  const scopeId = Symbol('ghost-focus-scope')
  const instance = getCurrentInstance()
  const ancestorIds = instance ? inject(focusScopeAncestorsKey, []) : []
  if (instance) {
    provide(focusScopeAncestorsKey, [...ancestorIds, scopeId])
  }

  let stopWatch: (() => void) | undefined

  onMounted(() => {
    stopWatch = watch(
      () => toValue(container),
      (element, _previous, onCleanup) => {
        if (!element) {
          return
        }

        const previouslyFocused =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null

        // Register the trap before running focusInitial so an existing outer or
        // sibling-app trap does not intercept the newly mounted scope's autofocus.
        const stopTrap = watch(
          () => toValue(options?.trapped) ?? false,
          (trapped, _wasTrapped, onTrapCleanup) => {
            if (!trapped) {
              return
            }

            const entry: TrappedScopeEntry = {
              id: scopeId,
              element,
              ancestorIds,
              wasConnected: element.isConnected,
              getLoop: () => toValue(options?.loop) ?? true,
              lastFocused:
                document.activeElement instanceof HTMLElement &&
                isElementInScope(element, document.activeElement)
                  ? document.activeElement
                  : null,
            }
            pushTrappedScope(entry)
            onTrapCleanup(() => {
              removeTrappedScope(entry)
            })
          },
          { immediate: true },
        )

        // onMounted has already committed the container, so autofocus can run
        // synchronously. Deferring would race nested scopes and SSR tests.
        // Resolvers run here and in cleanup only, never during setup, so SSR
        // stays side-effect free and consumer getters may read the DOM.
        if (toValue(options?.autoFocus) ?? true) {
          const preferred = toValue(options?.initialFocus)
          if (canTakeFocus(preferred) && isElementInScope(element, preferred)) {
            // The browser would scroll the page too, so only the scope scrolls.
            preferred.focus({ preventScroll: true })
            revealInContainer(preferred, element, 'nearest')
          } else {
            focusInitial(element)
          }
        }

        onCleanup(() => {
          stopTrap()
          if (!(toValue(options?.restoreFocus) ?? true)) {
            return
          }
          // Resolve after stopTrap so the target is evaluated against the
          // post-close DOM (for example an opener that was removed or disabled
          // while the scope was active).
          const preferred = toValue(options?.returnFocus)
          if (canTakeFocus(preferred)) {
            preferred.focus({ preventScroll: true })
            return
          }
          if (previouslyFocused?.isConnected) {
            previouslyFocused.focus({ preventScroll: true })
          }
          // Neither could take focus, for example because the app disabled the
          // opener. A trap around this scope then keeps focus off the page.
          const active = document.activeElement
          if (active === document.body || element.contains(active)) {
            const outer = isFocusRecoveryPending()
              ? undefined
              : getTopTrappedScope()
            // Without one, focus still leaves a surface that is only fading out,
            // now and not when the browser notices that it is inert.
            if (outer) recoverFocus(outer)
            else (active as HTMLElement).blur()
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

function focusInitial(root: HTMLElement): void {
  const designated = root.querySelector<HTMLElement>('[data-autofocus]')
  if (designated && isFocusable(designated)) {
    designated.focus({ preventScroll: true })
    return
  }

  const first = getTabbableElements(root)[0]
  if (first) {
    first.focus({ preventScroll: true })
    return
  }

  root.focus({ preventScroll: true })
}

/** `root.contains(node)`, also through open shadow roots. Internal. */
export function isElementInScope(root: HTMLElement, node: Node): boolean {
  if (root.contains(node)) {
    return true
  }
  let rootNode = node.getRootNode()
  while (rootNode instanceof ShadowRoot) {
    if (rootNode.host === root || root.contains(rootNode.host)) {
      return true
    }
    rootNode = rootNode.host.getRootNode()
  }
  return false
}

function handleDocumentFocusIn(event: FocusEvent): void {
  const top = getTopTrappedScope()
  if (!top) {
    return
  }

  const path =
    typeof event.composedPath === 'function' ? event.composedPath() : []
  const target =
    path[0] instanceof Element
      ? path[0]
      : event.target instanceof Element
        ? event.target
        : document.activeElement
  if (!target) {
    return
  }

  if (path.includes(top.element) || isElementInScope(top.element, target)) {
    if (target instanceof HTMLElement) {
      top.lastFocused = target
    }
    return
  }

  // A non-trapped dismissable layer (such as a portaled popover) opened above
  // this scope may hold focus without being pulled back to the modal.
  if (isFocusInUpperDismissableLayer(top.element, target)) {
    return
  }

  // Live notification regions (toast stacks) stay operable while a modal is
  // open (ADR 0012), so focus the user moves into one is not pulled back.
  // Tab from there still re-enters the trap through handleTab.
  if (target.closest('[data-ghost-live]')) {
    return
  }

  if (recoveringFocus) {
    return
  }
  recoverFocus(top)
}

function recoverFocus(entry: TrappedScopeEntry): void {
  recoveringFocus = true
  try {
    const last = entry.lastFocused
    if (last && isElementInScope(entry.element, last) && isFocusable(last)) {
      last.focus({ preventScroll: true })
      return
    }
    focusInitial(entry.element)
    if (
      document.activeElement instanceof HTMLElement &&
      isElementInScope(entry.element, document.activeElement)
    ) {
      entry.lastFocused = document.activeElement
    }
  } finally {
    recoveringFocus = false
  }
}

function handleDocumentKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'Tab' || event.defaultPrevented) {
    return
  }
  const top = getTopTrappedScope()
  if (!top) {
    return
  }
  // A non-trapped dismissable layer (such as a portaled popover) opened above
  // this scope owns Tab while focus sits inside it.
  if (isFocusInUpperDismissableLayer(top.element, document.activeElement)) {
    return
  }
  // A portaled popover opened from inside this scope places its content
  // right after its trigger, so Tab from that trigger (or Shift+Tab from the
  // stop after it) is the popover's to route, even at the trap's edge.
  if (resolveLayerTab(event, top.element)) {
    return
  }
  handleTab(event, top.element, top.getLoop())
}

function handleTab(
  event: KeyboardEvent,
  root: HTMLElement,
  loop: boolean,
): void {
  const tabbables = getTabbableElements(root)
  const first = tabbables[0]
  const last = tabbables[tabbables.length - 1]
  if (!first || !last) {
    event.preventDefault()
    root.focus({ preventScroll: true })
    return
  }

  const active = document.activeElement
  if (!isLeavingTabSequence(root, tabbables, active, event.shiftKey)) {
    return
  }

  event.preventDefault()
  const isOutside = !active || !isElementInScope(root, active)
  if (!loop && !isOutside) {
    return
  }

  // No `preventScroll`: the browser's own Tab reveals the stop it moves to, and
  // in a surface that scrolls the other end is usually out of view.
  const target = event.shiftKey ? last : first
  target.focus()
}

/**
 * Whether `Tab` (or `Shift+Tab` when `backward`) from `active` leaves the Tab
 * sequence `tabbables` of `root`: focus outside `root`, on the edge stop, or
 * on a non-tabbable node past that edge (such as `root` itself). A named
 * native radio group counts as one stop, so any radio of the edge group is on
 * the edge. Shared with the portaled popover and hover card Tab routing.
 */
export function isLeavingTabSequence(
  root: HTMLElement,
  tabbables: readonly HTMLElement[],
  active: Element | null,
  backward: boolean,
): boolean {
  const first = tabbables[0]
  const last = tabbables[tabbables.length - 1]
  if (!first || !last || !active || !isElementInScope(root, active)) {
    return true
  }
  const isNonTabbableInside = !(
    active instanceof HTMLElement && tabbables.includes(active)
  )
  return backward
    ? active === first ||
        (isNonTabbableInside && isBeforeTabbables(active, tabbables))
    : active === last ||
        (isNonTabbableInside && isAfterTabbables(active, tabbables))
}

function isBeforeTabbables(
  active: Element,
  tabbables: readonly HTMLElement[],
): boolean {
  return tabbables.every(
    (tabbable) =>
      isSameRadioGroup(active, tabbable) ||
      Boolean(
        tabbable.compareDocumentPosition(active) &
        Node.DOCUMENT_POSITION_PRECEDING,
      ),
  )
}

function isAfterTabbables(
  active: Element,
  tabbables: readonly HTMLElement[],
): boolean {
  return tabbables.every(
    (tabbable) =>
      isSameRadioGroup(active, tabbable) ||
      Boolean(
        tabbable.compareDocumentPosition(active) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      ),
  )
}
