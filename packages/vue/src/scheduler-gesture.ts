import {
  startPointerDragSession,
  type PointerDragAxis,
  type PointerDragPoint,
  type PointerDragResult,
  type PointerDragZone,
} from './pointer-drag-session'
import { followScreenShift, type ScreenShift } from './screen-shift'

/*
 * What a dragged event and a drawn span of GhostScheduler have in common: the
 * shared pointer session, which reports the scroll of the view only, and the
 * page around it, which can scroll under a still pointer.
 */

/**
 * Behavioral inline styles of what can be dragged (docs/components/
 * scheduler-spec.md, "Touch"): scrolling stays available before activation, and a
 * long press selects no text and opens no callout. Not theming hooks.
 */
export const DRAG_STYLE: Readonly<Record<string, string>> = {
  'touch-action': 'pan-x pan-y',
  'user-select': 'none',
  '-webkit-user-select': 'none',
  '-webkit-touch-callout': 'none',
}

/** Where the pointer is in the view, compared with the press. */
export interface SchedulerPoint {
  readonly clientX: number
  readonly clientY: number
  /** The same point, as if neither the view nor the page had scrolled. */
  readonly x: number
  readonly y: number
}

export interface SchedulerGestureOptions {
  /** The press that may begin it. */
  event: PointerEvent
  surface: HTMLElement
  axis: PointerDragAxis
  /** Measures what the gesture needs. `false` when there is nothing to measure. */
  canActivate: () => boolean
  /** Where the view scrolls when the pointer comes near an edge. */
  zone: () => PointerDragZone
  onActivate: () => void
  /** At most once in a frame. */
  onMove: (point: SchedulerPoint) => void
  /** With the point of a release. */
  onFinish: (
    type: PointerDragResult['type'],
    point: SchedulerPoint | undefined,
  ) => void
}

/** Follows one press. */
export function startSchedulerGesture(options: SchedulerGestureOptions): {
  /** Ends it silently, in any phase. */
  readonly stop: () => void
  /** Reports the last point again, where something moved below it. */
  readonly follow: () => void
} {
  const { event, surface } = options
  /** Only while the gesture is active, so nothing listens outside of it. */
  let shift: ScreenShift | undefined
  let last: PointerDragPoint = {
    clientX: event.clientX,
    clientY: event.clientY,
    scrollX: 0,
    scrollY: 0,
  }
  const toPoint = ({
    clientX,
    clientY,
    scrollX,
    scrollY,
  }: PointerDragPoint) => ({
    clientX,
    clientY,
    x: clientX + scrollX - (shift?.x ?? 0),
    y: clientY + scrollY - (shift?.y ?? 0),
  })
  const follow = () => {
    if (shift) options.onMove(toPoint(last))
  }
  const stop = () => {
    shift?.stop()
    shift = undefined
  }
  const session = startPointerDragSession({
    event,
    container: surface,
    axis: options.axis,
    canActivate: () => {
      if (!options.canActivate()) return false
      shift = followScreenShift(surface, follow)
      return true
    },
    readZone: () => {
      shift?.measure()
      return options.zone()
    },
    onActivate: () => {
      options.onActivate()
      // Also where the first move has not come far enough to be a new point.
      follow()
    },
    onMove: (point) => {
      last = point
      options.onMove(toPoint(point))
    },
    onFinish: (result) => {
      // A release counts at the scroll positions of that moment, page included.
      shift?.measure()
      const point =
        result.type === 'release' ? toPoint(result.point) : undefined
      stop()
      options.onFinish(result.type, point)
    },
  })
  return {
    stop: () => {
      session.dispose()
      stop()
    },
    follow,
  }
}
