/*
 * Pointer and touch mechanics of one drag on a planning view
 * (docs/plans/pointer-drag-session.md). GhostGantt (`axis: 'x'`) and
 * GhostScheduler (`axis: 'y'`) use it; `both` is there for the board. Not
 * exported from the package.
 *
 * The session owns listeners, the touch hold timer, pointer capture on the
 * host's scroll container and edge auto-scroll of that container. It reports
 * raw client positions and container scroll since activation; the host owns
 * everything that gives them meaning: measuring its unit and the auto-scroll
 * zone (in `canActivate`), snapping, direction, clamping, focus, previews,
 * records and announcements.
 *
 * Listener lifetime: a press registers only what the pending phase needs
 * (move, release, cancel, a second touch, window blur and page visibility).
 * Activation adds the rest (Escape, the container's lost capture and scroll,
 * touch scroll blocking). Every exit path removes all of them, cancels the
 * hold timer and the animation frame, and releases capture. Nothing runs on
 * the server: a session starts only from a browser `pointerdown`.
 *
 * Re-entrancy: the host may call `dispose()` from inside any callback. After
 * each callback the session checks whether it has ended and, if so, requests
 * no frame, writes no scroll and calls nothing else.
 */

/** Pointer (mouse, pen) movement that activates a pending drag, in CSS pixels. */
const POINTER_THRESHOLD = 4
/** Touch hold before activation, in milliseconds. */
const TOUCH_HOLD_MS = 500
/** Touch movement before activation that abandons the hold, in CSS pixels. */
const TOUCH_SLOP = 8
/** Distance from an edge of the host's zone that starts auto-scroll. */
const EDGE_ZONE = 32
/** Auto-scroll speed at (or past) an edge, in CSS pixels per frame. */
const MAX_SCROLL_STEP = 16

/** Which pointer movement the session tracks. */
export type PointerDragAxis = 'x' | 'y' | 'both'

/** A box in client coordinates; edges outside the axis are ignored. */
export interface PointerDragZone {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

/** Raw values only: no unit conversion, snapping or direction handling. */
export interface PointerDragPoint {
  /** Latest pointer position on a tracked axis; the press value otherwise. */
  readonly clientX: number
  readonly clientY: number
  /** Container `scrollLeft` / `scrollTop` minus its value at activation; 0 off-axis. */
  readonly scrollX: number
  readonly scrollY: number
}

/** How a session ended. */
export type PointerDragResult =
  /** Released after activation, at the `pointerup` position and current scroll. */
  | { readonly type: 'release'; readonly point: PointerDragPoint }
  /** Released before activation: a click or tap. */
  | { readonly type: 'click' }
  /**
   * Abandoned or interrupted: touch movement before the hold, a lost
   * primary button, `canActivate` returning false, `Escape`,
   * `pointercancel`, the container's lost capture, window blur, a hidden
   * page or a second touch point.
   */
  | { readonly type: 'cancel' }

export interface PointerDragSessionOptions {
  /** The `pointerdown` the host accepted as a drag press. */
  readonly event: PointerEvent
  /**
   * The host's own scroll surface: the capture target, the only element
   * auto-scroll changes and the source of scroll deltas. The host picks an
   * element a keyed reorder never re-parents, so capture survives a reorder.
   */
  readonly container: HTMLElement
  readonly axis: PointerDragAxis
  /**
   * Called once at activation, before capture or listener changes; the host
   * measures here. `false` ends the session with `cancel`.
   */
  readonly canActivate: () => boolean
  /** Called once per frame while active; `null` means no auto-scroll step. */
  readonly readZone: () => PointerDragZone | null
  /** The drag became active, after capture was requested. */
  readonly onActivate: () => void
  /** A tracked member of the point changed; at most once per frame. */
  readonly onMove: (point: PointerDragPoint) => void
  /** Called once when the session ends on its own. Not called after `dispose()`. */
  readonly onFinish: (result: PointerDragResult) => void
}

export interface PointerDragSession {
  /** Ends the session silently in any phase. Idempotent. */
  dispose: () => void
}

/*
 * Signed step toward the nearer edge of [start, end], 0 outside both edge
 * zones. The end edge wins a tie, as both hosts did before the extraction.
 */
function edgeStep(position: number, start: number, end: number): number {
  const speed = (distance: number) =>
    Math.ceil(
      (MAX_SCROLL_STEP * Math.min(EDGE_ZONE, EDGE_ZONE - distance)) / EDGE_ZONE,
    )
  const toEnd = end - position
  const toStart = position - start
  if (toEnd < EDGE_ZONE && toEnd <= toStart) return speed(toEnd)
  if (toStart < EDGE_ZONE) return -speed(toStart)
  return 0
}

export function startPointerDragSession(
  options: PointerDragSessionOptions,
): PointerDragSession {
  const { event, container, axis } = options
  const doc = container.ownerDocument
  const win = doc.defaultView
  const pointerId = event.pointerId
  const touch = event.pointerType === 'touch'
  const startX = event.clientX
  const startY = event.clientY
  const trackX = axis !== 'y'
  const trackY = axis !== 'x'

  let phase: 'pending' | 'active' | 'done' = 'pending'
  let lastX = startX
  let lastY = startY
  let originLeft = 0
  let originTop = 0
  let reported: PointerDragPoint = {
    clientX: startX,
    clientY: startY,
    scrollX: 0,
    scrollY: 0,
  }
  let frame = 0
  let holdTimer: ReturnType<typeof setTimeout> | undefined

  /*
   * A function rather than inline comparisons: host callbacks can end the
   * session, which control-flow narrowing of `phase` cannot see.
   */
  const ended = () => phase === 'done'

  /* Off-axis members stay at the press value and 0, so they never differ. */
  function currentPoint(): PointerDragPoint {
    return {
      clientX: trackX ? lastX : startX,
      clientY: trackY ? lastY : startY,
      scrollX: trackX ? container.scrollLeft - originLeft : 0,
      scrollY: trackY ? container.scrollTop - originTop : 0,
    }
  }

  function report(): void {
    const point = currentPoint()
    if (
      point.clientX === reported.clientX &&
      point.clientY === reported.clientY &&
      point.scrollX === reported.scrollX &&
      point.scrollY === reported.scrollY
    ) {
      return
    }
    reported = point
    options.onMove(point)
  }

  /* Scrolls the container only; returns whether it moved (false at a limit). */
  function autoScroll(zone: PointerDragZone): boolean {
    let moved = false
    if (trackX) {
      const step = edgeStep(lastX, zone.left, zone.right)
      if (step !== 0) {
        const before = container.scrollLeft
        container.scrollLeft = before + step
        moved = container.scrollLeft !== before
      }
    }
    if (trackY) {
      const step = edgeStep(lastY, zone.top, zone.bottom)
      if (step !== 0) {
        const before = container.scrollTop
        container.scrollTop = before + step
        moved = container.scrollTop !== before || moved
      }
    }
    return moved
  }

  function tick(): void {
    frame = 0
    if (phase !== 'active') return
    const zone = options.readZone()
    if (ended()) return
    const scrolled = zone ? autoScroll(zone) : false
    report()
    if (ended()) return
    // Only while an axis moved, so scrolling stops at a limit or zone exit.
    if (scrolled) requestFrame()
  }

  function requestFrame(): void {
    if (frame !== 0 || !win) return
    frame = win.requestAnimationFrame(tick)
  }

  // ---- Listeners ---------------------------------------------------------------

  function passedThreshold(dx: number, dy: number): boolean {
    if (axis === 'x') return Math.abs(dx) >= POINTER_THRESHOLD
    if (axis === 'y') return Math.abs(dy) >= POINTER_THRESHOLD
    return Math.hypot(dx, dy) >= POINTER_THRESHOLD
  }

  function onPointerMove(next: PointerEvent): void {
    if (next.pointerId !== pointerId) return
    lastX = next.clientX
    lastY = next.clientY
    if (phase === 'pending') {
      const dx = next.clientX - startX
      const dy = next.clientY - startY
      if (touch) {
        // Swipe before the hold, on either axis: let the browser scroll.
        if (Math.hypot(dx, dy) >= TOUCH_SLOP) finish({ type: 'cancel' })
      } else if ((next.buttons & 1) === 0) {
        // The release was lost (outside the window, for example): a hover
        // with no button held never starts a drag.
        finish({ type: 'cancel' })
      } else if (passedThreshold(dx, dy)) {
        activate()
      }
      return
    }
    // Moves are coalesced per animation frame.
    requestFrame()
  }

  function onPointerUp(next: PointerEvent): void {
    if (next.pointerId !== pointerId) return
    if (phase === 'pending') {
      finish({ type: 'click' })
      return
    }
    lastX = next.clientX
    lastY = next.clientY
    finish({ type: 'release', point: currentPoint() })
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
   * Only the container's own capture counts. A touch press is implicitly
   * captured by the pressed element; taking capture on the container at
   * activation makes that element lose it, and its `lostpointercapture`
   * bubbles up here.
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
   * The container can scroll by other means during a drag (a wheel, a
   * trackpad, the app). Scroll is part of the point, so the host's preview
   * follows it and the release reports what was shown. Page and ancestor
   * scroll are not followed (note section 6, N2).
   */
  function onScroll(): void {
    requestFrame()
  }

  /* After activation, neither the page nor the container scrolls under a touch. */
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
    const allowed = options.canActivate()
    // Disposed inside `canActivate`: its answer is ignored, nothing follows.
    if (ended()) return
    if (!allowed) {
      finish({ type: 'cancel' })
      return
    }
    phase = 'active'
    // Scroll between the press and activation is not part of the drag.
    originLeft = container.scrollLeft
    originTop = container.scrollTop
    addActiveListeners()
    try {
      container.setPointerCapture(pointerId)
    } catch {
      // The pointer is already gone; its pointerup or pointercancel ends us.
    }
    options.onActivate()
    if (ended()) return
    report()
    if (ended()) return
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

  function finish(result: PointerDragResult): void {
    if (ended()) return
    teardown()
    options.onFinish(result)
  }

  addPendingListeners()
  if (touch) holdTimer = setTimeout(activate, TOUCH_HOLD_MS)

  return {
    dispose: () => {
      if (!ended()) teardown()
    },
  }
}
