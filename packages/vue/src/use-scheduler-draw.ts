import type { SchedulerLayout } from '@ghostvue/core/scheduler'
import { fromAbsolute } from '@internationalized/date'
import {
  computed,
  shallowRef,
  watch,
  type ComputedRef,
  type ShallowRef,
} from 'vue'

import type {
  SchedulerEvent,
  SchedulerInterval,
  SchedulerView,
} from './ghost-scheduler'
import {
  startPointerDragSession,
  type PointerDragSession,
} from './pointer-drag-session'
import { measureGridZone, measureHourSize } from './scheduler-measure'
import { drawnSpan } from './scheduler-model'
import { followScreenShift, type ScreenShift } from './screen-shift'

/*
 * Drawing a time span on GhostScheduler's empty timeline (docs/components/
 * scheduler-spec.md, "Drawing a new event"). It turns a pointer gesture into
 * two instants, hands them to the application's `startCreate` and forgets
 * them: there is no request, no outcome and no announcement. The listeners,
 * the touch hold, capture and auto-scroll are the shared
 * `pointer-drag-session.ts`, as for a dragged event.
 *
 * Both ends are kept as instants. The first one is read from the axis when
 * the gesture activates, so scrolling later cannot move it.
 */

const HOUR_MS = 3_600_000

/* Something inside the timeline that takes its own presses, events included. */
const PRESSABLE =
  '[data-event-id], a, button, input, label, select, summary, textarea'

export interface SchedulerDrawOptions {
  layout: ComputedRef<SchedulerLayout<SchedulerEvent>>
  timeZone: ComputedRef<string>
  surface: Readonly<ShallowRef<HTMLElement | null>>
  view: () => SchedulerView
  snapMinutes: () => number
  startCreate: () => ((interval: SchedulerInterval) => void) | undefined
  /** Whether a press may start drawing now; ends a pending press if so. */
  begin: () => boolean
}

export function useSchedulerDraw(options: SchedulerDrawOptions) {
  const { layout, timeZone } = options

  /** The first and latest point in epoch milliseconds, once active. */
  const points = shallowRef<{ fromMs: number; toMs: number } | null>(null)
  let session: PointerDragSession | null = null
  let shift: ScreenShift | null = null
  let touch = false

  const enabled = computed(
    () =>
      options.startCreate() !== undefined &&
      options.view() === 'timeline' &&
      layout.value.validRange,
  )
  const active = computed(() => points.value !== null)

  /* What a drawing depends on: it is canceled when any of this changes. */
  const basis = computed(() =>
    [
      enabled.value,
      layout.value.startMs,
      layout.value.endMs,
      timeZone.value,
    ].join(),
  )

  /* The same object while the span is the same, so a frame renders nothing. */
  const span = computed<ReturnType<typeof drawnSpan>>((previous) => {
    if (!points.value) return undefined
    const next = drawnSpan(
      layout.value,
      points.value.fromMs,
      points.value.toMs,
      options.snapMinutes(),
      timeZone.value,
    )
    return next?.startMs === previous?.startMs &&
      next?.endMs === previous?.endMs
      ? previous
      : next
  })

  /** What is drawn now, in the display zone. */
  const interval = computed<SchedulerInterval | undefined>(
    () =>
      span.value && {
        start: fromAbsolute(span.value.startMs, timeZone.value),
        end: fromAbsolute(span.value.endMs, timeZone.value),
      },
  )

  function cancel(): void {
    session?.dispose()
    session = null
    shift?.stop()
    shift = null
    points.value = null
  }

  function onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || !event.isPrimary || !enabled.value) return
    const surface = options.surface.value
    const target = event.target
    if (!surface || !(target instanceof Element)) return
    const pressed = target.closest(PRESSABLE)
    if (pressed && surface.contains(pressed)) return
    if (target === surface) {
      // The scroll bar is the surface's too, outside its padding box.
      const { left, right } = measureGridZone(surface)
      if (event.clientX < left || event.clientX >= right) return
    }
    if (!options.begin()) return
    touch = event.pointerType === 'touch'
    // Mouse and pen: no text selection and no focus change on the press.
    // Touch keeps its default, so a swipe still scrolls.
    if (!touch) event.preventDefault()

    const pressedOn = basis.value
    let hourSize = 0
    let lastY = event.clientY
    /* The instant at a height on screen, wherever the axis is by now. */
    const instantAt = (clientY: number) => {
      const axis = surface.querySelector('[data-part="axis"]')
      const top = axis?.getBoundingClientRect().top ?? 0
      return layout.value.startMs + ((clientY - top) / hourSize) * HOUR_MS
    }
    const follow = (clientY: number) => {
      lastY = clientY
      if (!points.value) return
      points.value = { ...points.value, toMs: instantAt(clientY) }
    }
    session = startPointerDragSession({
      event,
      container: surface,
      axis: 'y',
      canActivate: () => {
        hourSize = measureHourSize(surface)
        // Nothing to read a time from (a hidden or unstyled timeline).
        return hourSize > 0
      },
      readZone: () => measureGridZone(surface),
      onActivate: () => {
        const fromMs = instantAt(event.clientY)
        points.value = { fromMs, toMs: fromMs }
        // The page can scroll under a still pointer.
        shift = followScreenShift(surface, () => {
          follow(lastY)
        })
      },
      onMove: (point) => {
        follow(point.clientY)
      },
      onFinish: (result) => {
        // A change in the task of the release has not reached the watcher yet.
        const released = result.type === 'release' && basis.value === pressedOn
        if (released) follow(result.point.clientY)
        const drawn = released ? interval.value : undefined
        // Everything goes before the call: the application may refuse, throw
        // or open its form, and nothing of the gesture is left either way.
        cancel()
        if (drawn) options.startCreate()?.(drawn)
      },
    })
  }

  /* A touch hold opens no callout or context menu. */
  function onContextMenu(event: Event): void {
    if (session && touch) event.preventDefault()
  }

  watch(basis, cancel)

  return { enabled, active, interval, cancel, onPointerDown, onContextMenu }
}
