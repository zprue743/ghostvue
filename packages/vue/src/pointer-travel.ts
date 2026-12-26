/** How far back the direction of a pointer is measured, in milliseconds. */
const WINDOW = 150

/** How far beside the target a pointer may aim, in pixels. */
const SLACK = 16

interface TravelPoint {
  readonly x: number
  readonly y: number
  readonly time: number
}

type TravelTarget = Pick<DOMRectReadOnly, 'left' | 'right' | 'top' | 'bottom'>

function getDistance(point: TravelPoint, target: TravelTarget): number {
  return Math.hypot(
    Math.max(target.left - point.x, 0, point.x - target.right),
    Math.max(target.top - point.y, 0, point.y - target.bottom),
  )
}

/** Whether the line from `from` through `to` goes on into `target`. */
function isAimedAt(
  from: TravelPoint,
  to: TravelPoint,
  target: TravelTarget,
): boolean {
  let near = 0
  let far = Infinity
  for (const [start, step, min, max] of [
    [to.x, to.x - from.x, target.left - SLACK, target.right + SLACK],
    [to.y, to.y - from.y, target.top - SLACK, target.bottom + SLACK],
  ] as const) {
    if (step === 0) {
      if (start < min || start > max) return false
      continue
    }
    const a = (min - start) / step
    const b = (max - start) / step
    near = Math.max(near, Math.min(a, b))
    far = Math.min(far, Math.max(a, b))
  }
  return near <= far
}

/** Follows a pointer and tells where it is heading. */
export interface PointerTravel {
  add: (event: PointerEvent) => void
  /** Whether the pointer comes closer to `target` and is aimed at it. */
  isToward: (target: TravelTarget) => boolean
  clear: () => void
}

/**
 * The direction is taken over the last moments and not from the last event,
 * because a slow diagonal arrives as single steps to the side and down.
 */
export function createPointerTravel(): PointerTravel {
  let points: TravelPoint[] = []

  return {
    add(event) {
      const time = event.timeStamp
      const last = points.at(-1)
      if (last?.time === time) return
      points = points.filter((point) => time - point.time <= WINDOW)
      if (points.length === 0 && last) points.push(last)
      points.push({ x: event.clientX, y: event.clientY, time })
    },
    isToward(target) {
      const from = points[0]
      const to = points.at(-1)
      if (!from || !to || from === to) return false
      return (
        getDistance(to, target) < getDistance(from, target) &&
        isAimedAt(from, to, target)
      )
    },
    clear() {
      points = []
    },
  }
}
