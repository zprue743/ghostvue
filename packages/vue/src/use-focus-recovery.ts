import { nextTick, onScopeDispose, watch } from 'vue'

import {
  getDismissableLayers,
  onDismissableLayerRemoved,
  type DismissableLayerEntry,
} from './dismissable-layer-stack'
import { getFocusableBefore } from './get-tabbable-elements'
import { canTakeFocus } from './use-focus-scope'

export interface UseFocusRecoveryOptions {
  /** The region, or `null` while it is closed. */
  region: () => HTMLElement | null
  /** An element right after the region that stays when the region goes. */
  anchor: () => HTMLElement | null
  /** The app's own target. Called once per close, and only when it is needed. */
  returnFocus: () => HTMLElement | null | undefined
}

/**
 * Moves focus to a usable element when a region that is not an overlay goes
 * away with focus in it.
 *
 * Focus in an overlay that was opened from the region counts as inside. Such an
 * overlay returns focus to a control that went away with the region, so recovery
 * waits until the overlay has closed.
 */
export function useFocusRecovery(options: UseFocusRecoveryOptions): void {
  /** Focus is in the region, or in an overlay opened from there. */
  let isInside = false
  /** What had focus before it entered the region. */
  let origin: EventTarget | null = null
  /** Overlays that were open before that, which the region did not open. */
  let earlierLayers: readonly DismissableLayerEntry[] = []
  let attempt = 0
  let stopTracking: (() => void) | undefined
  let stopWaiting: (() => void) | undefined

  function openedLayers(): DismissableLayerEntry[] {
    return getDismissableLayers().filter(
      (layer) => !layer.escapeOnly && !earlierLayers.includes(layer),
    )
  }

  function isInOpenedLayer(node: Element): boolean {
    return openedLayers().some((layer) =>
      [layer.element, ...(layer.branches?.() ?? [])].some((surface) =>
        surface.contains(node),
      ),
    )
  }

  function handleFocusIn(event: FocusEvent): void {
    const target = event.target
    if (!(target instanceof Element)) return
    if (options.region()?.contains(target)) {
      if (!isInside) {
        isInside = true
        origin = event.relatedTarget
        earlierLayers = [...getDismissableLayers()]
      }
      return
    }
    // An overlay registers its layer in the update that also moves focus into
    // it, in no fixed order, so look after that update.
    queueMicrotask(() => {
      if (document.activeElement === target && !isInOpenedLayer(target)) {
        isInside = false
      }
    })
  }

  function stop(): void {
    attempt += 1
    stopTracking?.()
    stopWaiting?.()
    stopTracking = stopWaiting = undefined
  }

  async function recover(): Promise<void> {
    const current = (attempt += 1)
    // The update that closed the region, or the overlay, also restores focus
    // and runs the app's own handlers. Look at the result of all of that.
    await nextTick()
    if (current !== attempt) return
    const active = document.activeElement
    const isUsable =
      active !== null &&
      active !== document.body &&
      (!(active instanceof HTMLElement) || canTakeFocus(active))
    if (isUsable && !isInOpenedLayer(active)) {
      // The app has already moved focus.
      stop()
      return
    }
    // Still open: its removal calls this again.
    if (openedLayers().length > 0) return
    stop()
    isInside = false
    const targets = [
      options.returnFocus,
      () => origin,
      () => {
        const anchor = options.anchor()
        return anchor && getFocusableBefore(anchor)
      },
    ]
    for (const resolve of targets) {
      const target = resolve()
      if (canTakeFocus(target)) {
        // Scrolls to it, because the user may have scrolled away from it.
        target.focus()
        return
      }
    }
  }

  // Before the update, while the region is still in the document.
  watch(options.region, (region, previous) => {
    if (region) {
      stop()
      document.addEventListener('focusin', handleFocusIn, true)
      stopTracking = () => {
        document.removeEventListener('focusin', handleFocusIn, true)
      }
    } else if (isInside || previous?.contains(document.activeElement)) {
      // From here on, so an overlay that closes in this same update leaves the
      // focus it cannot return to this function.
      stopWaiting ??= onDismissableLayerRemoved(() => void recover())
      void recover()
    } else {
      stop()
    }
  })

  onScopeDispose(stop)
}
