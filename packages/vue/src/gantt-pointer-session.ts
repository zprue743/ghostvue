import { snapDayOffset } from './gantt-model'
import type { GanttDirection } from './ghost-gantt'

/*
 * Pointer and touch mechanics of one GhostGantt bar gesture
 * (docs/components/gantt-spec.md, "Gestures"). This module owns listeners,
 * timers, pointer capture, measurement, and edge auto-scroll; it reports
 * whole-day offsets and how the gesture ended. Which task and dates the
 * offsets apply to, and what to emit, belong to the controller.
 *
 * Listener lifetime: a press registers only what the pending phase needs
 * (move, release, cancel, a second touch, window blur, and page
 * visibility). Activation adds the rest (Escape, lost capture, touch scroll
 * blocking).
 * Every exit path removes all of them, cancels the hold timer and the
 * animation frame, and releases capture. Nothing runs on the server: a
 * session starts only from a browser `pointerdown`.
 */

/** Pointer (mouse, pen) movement that activates a pending gesture. */
export const GANTT_POINTER_THRESHOLD = 4
/** Touch hold before activation (D7). */
export const GANTT_TOUCH_HOLD_MS = 500
/** Touch movement before activation that abandons the hold (D7). */
export const GANTT_TOUCH_SLOP = 8
/** Distance from the visible timeline's edge that starts auto-scroll. */
export const GANTT_EDGE_ZONE = 32
/** Auto-scroll speed at (or past) the edge, in CSS pixels per frame. */
export const GANTT_MAX_SCROLL_STEP = 16

/** How a session ended. */
export type GanttPointerResult =
  /** Released after activation, at this whole-day offset. */
  | { readonly type: 'release'; readonly days: number }
  /** Released before activation without moving away: a click or tap. */
  | { readonly type: 'click' }
  /**
   * Abandoned or interrupted: touch movement before the hold, `Escape`,
   * `pointercancel`, lost capture, window blur, a hidden page, a second
   * touch point, or an unmeasurable timeline. Never emits.
   */
  | { readonly type: 'cancel' }

export interface GanttPointerSessionOptions {
  /** The `pointerdown` on a gesture target. */
  readonly event: PointerEvent
  /** The treegrid: the chart's own scroll surface and the capture target. */
  readonly container: HTMLElement
  /** Direction read at gesture time. */
  readonly direction: GanttDirection
  /** Day width in CSS pixels, measured once at activation. */
  readonly measureDayWidth: () => number
  /** The gesture became active. */
  readonly onActivate: () => void
  /** The snapped day offset changed while active. */
  readonly onOffset: (days: number) => void
  /** Called once when the session ends on its own. Not called by `dispose()`. */
  readonly onFinish: (result: GanttPointerResult) => void
}

export interface GanttPointerSession {
  /** Ends the session silently: removes listeners and stops auto-scroll. */
  dispose: () => void
}

interface Zone {
  readonly left: number
  readonly right: number
}

/*
 * The visible timeline, in client coordinates: the treegrid's padding box
 * minus the sticky task-list cells that cover its inline-start side. Read at
 * activation; the sticky cells do not move while the chart scrolls
 * horizontally.
 */
function measureZone(container: HTMLElement, direction: GanttDirection): Zone {
  const box = container.getBoundingClientRect()
  let left = box.left + container.clientLeft
  let right = left + container.clientWidth
  const header = container.querySelector(':scope > [data-part="header"]')
  for (const cell of Array.from(header?.children ?? [])) {
    if (cell.getAttribute('data-part') === 'timeline') continue
    if (getComputedStyle(cell).position !== 'sticky') continue
    const rect = cell.getBoundingClientRect()
    if (direction === 'ltr') left = Math.max(left, rect.right)
    else right = Math.min(right, rect.left)
  }
  return { left, right }
}

/* Faster closer to (or past) the edge; 0 outside the edge zones. */
function scrollStep(x: number, zone: Zone): number {
  const speed = (distance: number) =>
    Math.ceil(
      (GANTT_MAX_SCROLL_STEP *
        Math.min(GANTT_EDGE_ZONE, GANTT_EDGE_ZONE - distance)) /
        GANTT_EDGE_ZONE,
    )
  const toRight = zone.right - x
  const toLeft = x - zone.left
  if (toRight < GANTT_EDGE_ZONE && toRight <= toLeft) return speed(toRight)
  if (toLeft < GANTT_EDGE_ZONE) return -speed(toLeft)
  return 0
}

export function startGanttPointerSession(
  options: GanttPointerSessionOptions,
): GanttPointerSession {
  const { event, container, direction } = options
  const doc = container.ownerDocument
  const win = doc.defaultView
  const pointerId = event.pointerId
  const touch = event.pointerType === 'touch'
  const startX = event.clientX
  const startY = event.clientY

  let phase: 'pending' | 'active' | 'done' = 'pending'
  let lastX = startX
  let dayWidth = 0
  let scrollOrigin = 0
  let zone: Zone | null = null
  let lastDays = 0
  let frame = 0
  let holdTimer: ReturnType<typeof setTimeout> | undefined

  const currentDays = () =>
    snapDayOffset(
      lastX - startX + (container.scrollLeft - scrollOrigin),
      dayWidth,
      direction,
    )

  function report(): void {
    const days = currentDays()
    if (days === lastDays) return
    lastDays = days
    options.onOffset(days)
  }

  /* Scrolls the treegrid only; returns whether it moved (false at a limit). */
  function autoScroll(): boolean {
    if (!zone) return false
    const step = scrollStep(lastX, zone)
    if (step === 0) return false
    const before = container.scrollLeft
    container.scrollLeft = before + step
    return container.scrollLeft !== before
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
    lastX = next.clientX
    if (phase === 'pending') {
      const dx = next.clientX - startX
      if (touch) {
        // Swipe before the hold: let the browser scroll (spec "Touch").
        if (Math.hypot(dx, next.clientY - startY) >= GANTT_TOUCH_SLOP) {
          finish({ type: 'cancel' })
        }
      } else if ((next.buttons & 1) === 0) {
        // The release was lost (outside the window, for example): a hover
        // with no button held never starts a drag.
        finish({ type: 'cancel' })
      } else if (Math.abs(dx) >= GANTT_POINTER_THRESHOLD) {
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
    finish({ type: 'release', days: currentDays() })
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

  function onLostCapture(next: PointerEvent): void {
    if (next.pointerId === pointerId) finish({ type: 'cancel' })
  }

  function onBlur(): void {
    finish({ type: 'cancel' })
  }

  function onVisibilityChange(): void {
    if (doc.visibilityState === 'hidden') finish({ type: 'cancel' })
  }

  /* After activation, the page and the chart do not scroll under a touch. */
  function onTouchMove(next: TouchEvent): void {
    if (next.cancelable) next.preventDefault()
  }

  const capture = { capture: true } as const
  const blocking = { passive: false } as const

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
    win?.removeEventListener('touchmove', onTouchMove)
  }

  // ---- Lifecycle ---------------------------------------------------------------

  function activate(): void {
    if (phase !== 'pending') return
    if (holdTimer !== undefined) clearTimeout(holdTimer)
    holdTimer = undefined
    dayWidth = options.measureDayWidth()
    if (!(dayWidth > 0)) {
      // Nothing to snap to (for example a hidden or unstyled timeline).
      finish({ type: 'cancel' })
      return
    }
    phase = 'active'
    scrollOrigin = container.scrollLeft
    zone = measureZone(container, direction)
    addActiveListeners()
    // Capture on the treegrid, which a keyed row move never re-parents, so a
    // reorder mid-gesture does not lose capture.
    try {
      container.setPointerCapture(pointerId)
    } catch {
      // The pointer is already gone; its pointerup or pointercancel ends us.
    }
    options.onActivate()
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

  function finish(result: GanttPointerResult): void {
    if (phase === 'done') return
    teardown()
    options.onFinish(result)
  }

  addPendingListeners()
  if (touch) holdTimer = setTimeout(activate, GANTT_TOUCH_HOLD_MS)

  return {
    dispose: () => {
      if (phase !== 'done') teardown()
    },
  }
}
