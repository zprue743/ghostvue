import { watch } from 'vue'

/**
 * Zooms by `factor`. The date that was at `fromX` is at `toX` afterwards. Both
 * are `clientX` values.
 */
export type FollowTimelineGesture = (
  factor: number,
  fromX: number,
  toX: number,
) => void

/** Safari's own event for two fingers on a trackpad, which sends no wheel. */
interface TrackpadGestureEvent extends Event {
  readonly scale: number
  readonly clientX: number
}

/** A notch of a mouse wheel is 100 or more, and would be too large a step. */
const MAX_WHEEL_STEP = 30
/** About a line of text, for wheels that count lines. */
const WHEEL_LINE = 16

/** Where two fingers are, or `undefined` for any other number of them. */
function readFingers(
  event: TouchEvent,
  element: HTMLElement,
): { x: number; distance: number } | undefined {
  const [a, b, more] = event.touches
  // While the browser scrolls, its touches can't be taken over anymore.
  if (!event.cancelable || !a || !b || more) return
  if (!element.contains(a.target as Node)) return
  if (!element.contains(b.target as Node)) return
  return {
    x: (a.clientX + b.clientX) / 2,
    // Fingers on top of each other would make every movement a huge step.
    distance: Math.max(
      20,
      Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    ),
  }
}

/**
 * Zooms with `Ctrl` or `Cmd` and the wheel, a pinch on a trackpad and two
 * fingers on a touch screen. What arrives in one frame is one call of `follow`.
 *
 * `scroller` returns nothing while this is off: a listener that can stop the
 * wheel makes the browser wait for it before each scroll.
 */
export function useTimelineGestures(
  scroller: () => HTMLElement | null | undefined,
  follow: FollowTimelineGesture,
): void {
  watch(
    scroller,
    (element, _previous, onCleanup) => {
      if (!element) return

      let frame = 0
      let step: { factor: number; from: number; to: number } | undefined
      /** Without `from` the pointer may move, and the dates do not move with it. */
      const add = (factor: number, to: number, from?: number) => {
        if (!step) {
          frame = requestAnimationFrame(() => {
            const { factor, from, to } = step ?? { factor: 1, from: 0, to: 0 }
            step = undefined
            follow(factor, from, to)
          })
        }
        step = {
          factor: (step?.factor ?? 1) * factor,
          from: from === undefined ? to : (step?.from ?? from),
          to,
        }
      }

      const onWheel = (event: WheelEvent) => {
        if (!event.ctrlKey && !event.metaKey) return
        event.preventDefault()
        const delta = event.deltaY * (event.deltaMode ? WHEEL_LINE : 1)
        const size = Math.min(MAX_WHEEL_STEP, Math.abs(delta))
        // For a pinch, browsers send 100 times the logarithm of its scale.
        add(Math.exp((-Math.sign(delta) * size) / 100), event.clientX)
      }

      let fingers: ReturnType<typeof readFingers>
      const onTouch = (event: TouchEvent) => {
        const next = readFingers(event, element)
        if (next && event.type !== 'touchend') event.preventDefault()
        if (next && fingers && event.type === 'touchmove') {
          add(next.distance / fingers.distance, next.x, fingers.x)
        }
        fingers = next
      }

      let scale = 1
      const onGesture = (event: Event) => {
        event.preventDefault()
        const next = event as TrackpadGestureEvent
        // On a touch screen, Safari sends these beside the touches.
        if (event.type === 'gesturechange' && !fingers) {
          add(next.scale / scale, next.clientX)
        }
        scale = next.scale
      }

      const listeners: [string, (event: never) => void][] = [
        ['wheel', onWheel],
        ['touchstart', onTouch],
        ['touchmove', onTouch],
        ['touchend', onTouch],
        ['touchcancel', onTouch],
        ['gesturestart', onGesture],
        ['gesturechange', onGesture],
      ]
      for (const [type, listener] of listeners) {
        element.addEventListener(type, listener as EventListener, {
          passive: false,
        })
      }
      onCleanup(() => {
        cancelAnimationFrame(frame)
        for (const [type, listener] of listeners) {
          element.removeEventListener(type, listener as EventListener)
        }
      })
    },
    { immediate: true, flush: 'post' },
  )
}
