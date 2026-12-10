/*
 * Pointer and touch mechanics of one GhostScheduler drag
 * (docs/components/scheduler-spec.md, "Dragging"). This module owns
 * listeners, timers, pointer capture, measurement and edge auto-scroll; it
 * reports the vertical distance travelled, including timeline scroll since
 * activation, and how the gesture ended. Which event and instants that
 * distance applies to, and what to request, belong to the controller.
 *
 * The mechanics follow GhostGantt's gesture contract (spec "Composition")
 * on a vertical axis. Each host keeps its own copy until the evidence in
 * spec "Timed versus date-only moves" justifies a shared calculation.
 *
 * Listener lifetime: a press registers only what the pending phase needs
 * (move, release, cancel, a second touch, window blur and page visibility).
 * Activation adds the rest (Escape, lost capture, timeline scroll, touch
 * scroll blocking).
 * Every exit path removes all of them, cancels the hold timer and the
 * animation frame, and releases capture. Nothing runs on the server: a
 * session starts only from a browser `pointerdown`.
 */

/** Pointer (mouse, pen) vertical movement that activates a pending drag (S11). */
export const SCHEDULER_POINTER_THRESHOLD = 4
/** Touch hold before activation (S11). */
export const SCHEDULER_TOUCH_HOLD_MS = 500
/** Touch movement before activation that abandons the hold (S11). */
export const SCHEDULER_TOUCH_SLOP = 8
/** Distance from the visible timeline's top or bottom edge that starts auto-scroll. */
export const SCHEDULER_EDGE_ZONE = 32
/** Auto-scroll speed at (or past) the edge, in CSS pixels per frame. */
export const SCHEDULER_MAX_SCROLL_STEP = 16

/** How a session ended. */
export type SchedulerPointerResult =
  /** Released after activation, this many CSS pixels from the press. */
  | { readonly type: 'release'; readonly distance: number }
  /** Released before activation without moving away: a click or tap. */
  | { readonly type: 'click' }
  /**
   * Abandoned or interrupted: touch movement before the hold, `Escape`,
   * `pointercancel`, lost capture, window blur, a hidden page, a second
   * touch point, or an unmeasurable timeline. Never requests.
   */
  | { readonly type: 'cancel' }

export interface SchedulerPointerSessionOptions {
  /** The `pointerdown` on an event body. */
  readonly event: PointerEvent
  /** The timeline grid: the scheduler's own scroll surface and the capture target. */
  readonly container: HTMLElement
  /** The hour size in CSS pixels, measured once at activation. */
  readonly measureHourSize: () => number
  /** The drag became active. */
  readonly onActivate: (hourSize: number) => void
  /** The distance changed while active; coalesced per animation frame. */
  readonly onMove: (distance: number) => void
  /** Called once when the session ends on its own. Not called by `dispose()`. */
  readonly onFinish: (result: SchedulerPointerResult) => void
}

export interface SchedulerPointerSession {
  /** Ends the session silently: removes listeners and stops auto-scroll. */
  dispose: () => void
}

interface Zone {
  readonly top: number
  readonly bottom: number
}

/* The visible timeline's padding box, in client coordinates, read at activation. */
function measureZone(container: HTMLElement): Zone {
  const box = container.getBoundingClientRect()
  const top = box.top + container.clientTop
  return { top, bottom: top + container.clientHeight }
}

/* Faster closer to (or past) the edge; 0 outside the edge zones. */
function scrollStep(y: number, zone: Zone): number {
  const speed = (distance: number) =>
    Math.ceil(
      (SCHEDULER_MAX_SCROLL_STEP *
        Math.min(SCHEDULER_EDGE_ZONE, SCHEDULER_EDGE_ZONE - distance)) /
        SCHEDULER_EDGE_ZONE,
    )
  const toBottom = zone.bottom - y
  const toTop = y - zone.top
  if (toBottom < SCHEDULER_EDGE_ZONE && toBottom <= toTop) {
    return speed(toBottom)
  }
  if (toTop < SCHEDULER_EDGE_ZONE) return -speed(toTop)
  return 0
}

export function startSchedulerPointerSession(
  options: SchedulerPointerSessionOptions,
): SchedulerPointerSession {
  const { event, container } = options
  const doc = container.ownerDocument
  const win = doc.defaultView
  const pointerId = event.pointerId
  const touch = event.pointerType === 'touch'
  const startX = event.clientX
  const startY = event.clientY

  let phase: 'pending' | 'active' | 'done' = 'pending'
  let lastY = startY
  let scrollOrigin = 0
  let zone: Zone | null = null
  let lastDistance = 0
  let frame = 0
  let holdTimer: ReturnType<typeof setTimeout> | undefined

  // Horizontal movement is ignored; lanes are presentation (spec "Targets").
  const currentDistance = () =>
    lastY - startY + (container.scrollTop - scrollOrigin)

  function report(): void {
    const distance = currentDistance()
    if (distance === lastDistance) return
    lastDistance = distance
    options.onMove(distance)
  }

  /* Scrolls the timeline only; returns whether it moved (false at a limit). */
  function autoScroll(): boolean {
    if (!zone) return false
    const step = scrollStep(lastY, zone)
    if (step === 0) return false
    const before = container.scrollTop
    container.scrollTop = before + step
    return container.scrollTop !== before
  }

  function tick(): void {
    frame = 0
    if (phase !== 'active') return
    const scrolled = autoScroll()
    report()
    if (scrolled) requestFrame()
  }

  function requestFrame(): void {
    if (frame !== 0 || !win) return
    frame = win.requestAnimationFrame(tick)
  }

  // ---- Listeners ---------------------------------------------------------------

  function onPointerMove(next: PointerEvent): void {
    if (next.pointerId !== pointerId) return
    lastY = next.clientY
    if (phase === 'pending') {
      const dy = next.clientY - startY
      if (touch) {
        // Swipe before the hold: let the browser scroll (spec "Touch").
        if (Math.hypot(next.clientX - startX, dy) >= SCHEDULER_TOUCH_SLOP) {
          finish({ type: 'cancel' })
        }
      } else if ((next.buttons & 1) === 0) {
        // The release was lost (outside the window, for example): a hover
        // with no button held never starts a drag.
        finish({ type: 'cancel' })
      } else if (Math.abs(dy) >= SCHEDULER_POINTER_THRESHOLD) {
        activate()
      }
      return
    }
    // Moves are coalesced per animation frame (spec "Drag cost").
    requestFrame()
  }

  function onPointerUp(next: PointerEvent): void {
    if (next.pointerId !== pointerId) return
    if (phase === 'pending') {
      finish({ type: 'click' })
      return
    }
    lastY = next.clientY
    finish({ type: 'release', distance: currentDistance() })
  }

  function onPointerCancel(next: PointerEvent): void {
    if (next.pointerId === pointerId) finish({ type: 'cancel' })
  }

  function onOtherPointerDown(next: PointerEvent): void {
    if (next.pointerType === 'touch' && next.pointerId !== pointerId) {
      finish({ type: 'cancel' })
    }
  }

  function onKeyDown(next: KeyboardEvent): void {
    if (next.key !== 'Escape') return
    // Default-prevented only while active, so an enclosing dialog stays open.
    next.preventDefault()
    finish({ type: 'cancel' })
  }

  /*
   * Only the grid's own capture counts. A touch press is implicitly captured
   * by the pressed element; taking capture on the grid at activation makes
   * that element lose it, and its `lostpointercapture` bubbles up here.
   */
  function onLostCapture(next: PointerEvent): void {
    if (next.pointerId === pointerId && next.target === container) {
      finish({ type: 'cancel' })
    }
  }

  function onBlur(): void {
    finish({ type: 'cancel' })
  }

  function onVisibilityChange(): void {
    if (doc.visibilityState === 'hidden') finish({ type: 'cancel' })
  }

  /*
   * The timeline can scroll by other means during a drag (a wheel, a
   * trackpad, the app). Scroll is part of the distance, so the preview
   * follows it, and release never requests other than what is shown.
   */
  function onScroll(): void {
    requestFrame()
  }

  /* After activation, the page and the timeline do not scroll under a touch. */
  function onTouchMove(next: TouchEvent): void {
    if (next.cancelable) next.preventDefault()
  }

  const capture = { capture: true } as const
  const blocking = { passive: false } as const
  const passive = { passive: true } as const

  function addPendingListeners(): void {
    win?.addEventListener('pointermove', onPointerMove)
    win?.addEventListener('pointerup', onPointerUp)
    win?.addEventListener('pointercancel', onPointerCancel)
    win?.addEventListener('pointerdown', onOtherPointerDown, capture)
    // Leaving the window or page interrupts a pending press too.
    win?.addEventListener('blur', onBlur)
    doc.addEventListener('visibilitychange', onVisibilityChange)
  }

  function addActiveListeners(): void {
    win?.addEventListener('keydown', onKeyDown, capture)
    container.addEventListener('lostpointercapture', onLostCapture)
    container.addEventListener('scroll', onScroll, passive)
    if (touch) win?.addEventListener('touchmove', onTouchMove, blocking)
  }

  function removeListeners(): void {
    win?.removeEventListener('pointermove', onPointerMove)
    win?.removeEventListener('pointerup', onPointerUp)
    win?.removeEventListener('pointercancel', onPointerCancel)
    win?.removeEventListener('pointerdown', onOtherPointerDown, capture)
    win?.removeEventListener('keydown', onKeyDown, capture)
    win?.removeEventListener('blur', onBlur)
    doc.removeEventListener('visibilitychange', onVisibilityChange)
    container.removeEventListener('lostpointercapture', onLostCapture)
    container.removeEventListener('scroll', onScroll)
    win?.removeEventListener('touchmove', onTouchMove)
  }

  // ---- Lifecycle ---------------------------------------------------------------

  function activate(): void {
    if (phase !== 'pending') return
    if (holdTimer !== undefined) clearTimeout(holdTimer)
    holdTimer = undefined
    const hourSize = options.measureHourSize()
    if (!(hourSize > 0)) {
      // Nothing to snap to (for example a hidden or unstyled timeline).
      finish({ type: 'cancel' })
      return
    }
    phase = 'active'
    scrollOrigin = container.scrollTop
    zone = measureZone(container)
    addActiveListeners()
    // Capture on the grid, which a keyed row move never re-parents, so a
    // reorder mid-drag does not lose capture.
    try {
      container.setPointerCapture(pointerId)
    } catch {
      // The pointer is already gone; its pointerup or pointercancel ends us.
    }
    options.onActivate(hourSize)
    report()
    requestFrame()
  }

  function teardown(): void {
    phase = 'done'
    if (holdTimer !== undefined) clearTimeout(holdTimer)
    holdTimer = undefined
    if (frame !== 0) win?.cancelAnimationFrame(frame)
    frame = 0
    // Listeners first, so releasing capture is not reported as an interruption.
    removeListeners()
    try {
      if (container.hasPointerCapture(pointerId)) {
        container.releasePointerCapture(pointerId)
      }
    } catch {
      // Capture was never taken or is already released.
    }
  }

  function finish(result: SchedulerPointerResult): void {
    if (phase === 'done') return
    teardown()
    options.onFinish(result)
  }

  addPendingListeners()
  if (touch) holdTimer = setTimeout(activate, SCHEDULER_TOUCH_HOLD_MS)

  return {
    dispose: () => {
      if (phase !== 'done') teardown()
    },
  }
}
