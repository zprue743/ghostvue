import { isImeComposing } from './is-ime-composing'

/**
 * Internal module-level stack of active dismissable layers (per copy of
 * `@ghostvue/vue`). Shared between `useDismissableLayer` and `useFocusScope`
 * without a circular import or new public exports.
 */

/**
 * Tab routing for a portaled surface that takes the place right after its
 * trigger in the Tab order (`GhostPopoverContent`, `GhostHoverCardContent`).
 * Internal: never part of the public `useDismissableLayer` options.
 */
export interface LayerTabRouting {
  /**
   * Where this `Tab` / `Shift+Tab` keydown should move focus, or `null` to
   * leave it to the browser (or to an enclosing focus trap).
   */
  readonly resolve: (event: KeyboardEvent) => HTMLElement | null
  /**
   * The stop reached when focus leaves the surface from its last stop
   * (`backward: false`) or its first stop (`backward: true`), as if the
   * surface sat inline after its trigger. `ignore` lists further surfaces
   * (such as a nested portaled popover) whose stops never count, or `null`
   * to leave the key to the browser.
   */
  readonly exit: (
    backward: boolean,
    ignore: readonly HTMLElement[],
  ) => HTMLElement | null
}

export interface DismissableLayerEntry {
  readonly id: symbol
  readonly element: HTMLElement
  readonly branches?: (() => readonly HTMLElement[]) | undefined
  /**
   * Escape-only layers (such as an open tooltip) take part in `Escape`
   * ordering but never in outside-pointer dismissal or focus ownership, so they
   * cannot block or steal those interactions from the layers beneath them.
   */
  readonly escapeOnly?: boolean
  /** Portaled Tab order routing; see {@link LayerTabRouting}. */
  readonly tab?: LayerTabRouting | undefined
}

const layerStack: DismissableLayerEntry[] = []

export function pushDismissableLayer(entry: DismissableLayerEntry): void {
  // Vue runs child onMounted hooks before parent onMounted hooks. When nested
  // DOM layers mount in the same render, keep descendants above ancestors.
  const descendantIndex = layerStack.findIndex(
    (existing) =>
      existing.element !== entry.element &&
      entry.element.contains(existing.element),
  )
  if (descendantIndex >= 0) {
    layerStack.splice(descendantIndex, 0, entry)
    return
  }
  layerStack.push(entry)
}

export function removeDismissableLayer(entry: DismissableLayerEntry): void {
  const index = layerStack.lastIndexOf(entry)
  if (index >= 0) {
    layerStack.splice(index, 1)
    for (const listener of removalListeners) listener()
  }
}

const removalListeners = new Set<() => void>()

/**
 * Calls `listener` whenever a layer leaves the stack. Returns the cleanup. The
 * listener takes over a focus that the layer could not return; see
 * {@link isFocusRecoveryPending}.
 */
export function onDismissableLayerRemoved(listener: () => void): () => void {
  removalListeners.add(listener)
  return () => {
    removalListeners.delete(listener)
  }
}

/** Whether a closing layer can leave focus it could not return to someone else. */
export function isFocusRecoveryPending(): boolean {
  return removalListeners.size > 0
}

export function getTopDismissableLayer(): DismissableLayerEntry | undefined {
  return layerStack.at(-1)
}

/** Active layers ordered bottom to top. Read-only view of the live stack. */
export function getDismissableLayers(): readonly DismissableLayerEntry[] {
  return layerStack
}

const answeredEscapes = new WeakSet<KeyboardEvent>()

/** Records that a layer answered this `Escape`. */
export function markEscapeAnswered(event: KeyboardEvent): void {
  answeredEscapes.add(event)
}

/**
 * Whether an open layer owns this `Escape`. A layer can close and leave the
 * stack before the next listener for the same press runs, so an empty stack
 * alone does not mean that the key is free.
 */
export function isEscapeForLayer(event: KeyboardEvent): boolean {
  return layerStack.length > 0 || answeredEscapes.has(event)
}

export function hasDismissableLayers(): boolean {
  return layerStack.length > 0
}

/**
 * `Tab` routing is skipped when a consumer handler already called
 * `preventDefault()`, while an IME owns the key, and for Alt/Ctrl/Meta
 * chords, which browsers and assistive technology reserve for other commands.
 */
export function isRoutableTab(event: KeyboardEvent): boolean {
  return (
    event.key === 'Tab' &&
    !event.defaultPrevented &&
    !isImeComposing(event) &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey
  )
}

/**
 * Topmost Tab-routed layer whose surface contains `node`. Lets the shared
 * trigger-neighbor helper continue from an enclosing portaled surface's own
 * trigger when a nested trigger is that surface's first or last stop.
 */
export function findTabRoutedLayer(
  node: Node,
): { element: HTMLElement; tab: LayerTabRouting } | undefined {
  for (let index = layerStack.length - 1; index >= 0; index -= 1) {
    const layer = layerStack[index]
    if (layer?.tab && layer.element.contains(node)) {
      return { element: layer.element, tab: layer.tab }
    }
  }
  return undefined
}

/**
 * Resolves a `Tab` keydown against the Tab-routed layers, topmost first, and
 * returns the first destination one of them claims. Pass `scopeRoot` to
 * consult only the layers stacked above the layer that owns it (a modal trap
 * defers to a portaled popover opened from inside it).
 */
export function resolveLayerTab(
  event: KeyboardEvent,
  scopeRoot?: HTMLElement,
): HTMLElement | null {
  if (!isRoutableTab(event)) {
    return null
  }
  const lowest = scopeRoot ? findScopeLayerIndex(scopeRoot) + 1 : 0
  for (let index = layerStack.length - 1; index >= lowest; index -= 1) {
    const target = layerStack[index]?.tab?.resolve(event)
    if (target) {
      return target
    }
  }
  return null
}

function findScopeLayerIndex(scopeRoot: HTMLElement): number {
  for (let i = layerStack.length - 1; i >= 0; i -= 1) {
    if (layerStack[i]?.element === scopeRoot) {
      return i
    }
  }
  for (let i = layerStack.length - 1; i >= 0; i -= 1) {
    if (layerStack[i]?.element.contains(scopeRoot)) {
      return i
    }
  }
  return -1
}

/**
 * Returns `true` when `activeElement` sits inside a dismissable layer stacked
 * above the layer owning `scopeRoot`. Used by a trapped `useFocusScope` to
 * ignore `Tab` while focus lives inside a portaled popover opened from the modal.
 */
export function isFocusInUpperDismissableLayer(
  scopeRoot: HTMLElement,
  activeElement: Element | null,
): boolean {
  if (!activeElement || scopeRoot.contains(activeElement)) {
    return false
  }

  const scopeLayerIndex = findScopeLayerIndex(scopeRoot)

  for (let index = scopeLayerIndex + 1; index < layerStack.length; index += 1) {
    const layer = layerStack[index]
    // Escape-only layers (tooltips) never own focus, so they must not open a
    // hole in a modal focus trap beneath them.
    if (
      layer &&
      !layer.escapeOnly &&
      (layer.element.contains(activeElement) ||
        layer.branches?.().some((branch) => branch.contains(activeElement)))
    ) {
      return true
    }
  }

  return false
}
