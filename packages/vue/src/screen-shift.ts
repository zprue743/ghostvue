import type { PointerDragZone } from './pointer-drag-session'

/*
 * How far a planning view's scroll container has moved on screen during a
 * drag, for GhostGantt and GhostScheduler. The shared pointer drag session
 * reports the container's own scroll only (docs/plans/pointer-drag-session.md,
 * N2), so these two follow the page and scrolling ancestors here, as the
 * board does in its own controller. Not exported from the package.
 */

export interface ScreenShift {
  /** Movement on screen since the start, as last measured, in CSS pixels. */
  readonly x: number
  readonly y: number
  /** Reads the container's position again. */
  measure: () => void
  /** `zone`, measured at the start, where it is on screen now. */
  moved: (zone: PointerDragZone) => PointerDragZone
  /** Removes the listener and any pending frame. Idempotent. */
  stop: () => void
}

/**
 * Starts following `container`. `onScroll` runs at most once per frame after
 * the page or an ancestor scrolled, with the shift already measured. Start it
 * at activation and stop it on every exit, so nothing listens outside a drag.
 */
export function followScreenShift(
  container: HTMLElement,
  onScroll: () => void,
): ScreenShift {
  const view = container.ownerDocument.defaultView
  const origin = container.getBoundingClientRect()
  let x = 0
  let y = 0
  let frame = 0

  function measure(): void {
    const box = container.getBoundingClientRect()
    x = box.left - origin.left
    y = box.top - origin.top
  }

  function onAnyScroll(event: Event): void {
    // The session follows the container's own scroll.
    if (event.target === container || frame !== 0 || !view) return
    frame = view.requestAnimationFrame(() => {
      frame = 0
      measure()
      onScroll()
    })
  }

  // Scroll events do not bubble. A capturing listener on the window hears the
  // document and every scrolling ancestor.
  const listening = { capture: true, passive: true } as const
  view?.addEventListener('scroll', onAnyScroll, listening)

  return {
    get x() {
      return x
    },
    get y() {
      return y
    },
    measure,
    moved: (zone) => ({
      left: zone.left + x,
      right: zone.right + x,
      top: zone.top + y,
      bottom: zone.bottom + y,
    }),
    stop: () => {
      view?.removeEventListener('scroll', onAnyScroll, listening)
      if (frame !== 0) view?.cancelAnimationFrame(frame)
      frame = 0
    },
  }
}
