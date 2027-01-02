import { fromAbsolute } from '@internationalized/date'
import { computed, shallowRef, watch } from 'vue'

import type {
  SchedulerCreateContext,
  SchedulerEvent,
  SchedulerInterval,
} from './ghost-scheduler'
import type { PointerDragAxis } from './pointer-drag-session'
import { startSchedulerGesture } from './scheduler-gesture'
import { measureGridZone } from './scheduler-measure'
import type { drawnSpan } from './scheduler-model'
import type { SchedulerController } from './use-scheduler-controller'
import type { SchedulerDrag, SchedulerDragPlane } from './use-scheduler-drag'

/*
 * Drawing a time span on GhostScheduler's empty grid (docs/components/
 * scheduler-spec.md, "Drawing a new event"). It turns a pointer gesture into
 * two instants, hands them to the application's `startCreate` and forgets
 * them: there is no request, no outcome and no announcement. The listeners,
 * the touch hold, capture and auto-scroll are the shared
 * `pointer-drag-session.ts`, as for a dragged event, and the view says what a
 * point of the screen means (`SchedulerDrawPlace`).
 *
 * Both ends are kept as instants. The first one is read from the axis when
 * the gesture activates, so scrolling later cannot move it. With columns or
 * rows the span stays in the one of the press.
 */

/* Something inside the view that takes its own presses, events included. */
const PRESSABLE =
  '[data-event-id], a, button, input, label, select, summary, textarea'

/** Where a span is drawn: the day or the resource of the press. */
export interface SchedulerDrawPlace {
  readonly context: SchedulerCreateContext
  /** The instant at a point on screen, wherever the axis is by now. */
  readonly instantAt: (point: {
    readonly clientX: number
    readonly clientY: number
  }) => number
  /** From the first to the last snap target of two instants. */
  readonly span: (fromMs: number, toMs: number) => ReturnType<typeof drawnSpan>
}

export interface SchedulerDrawOptions extends Pick<
  SchedulerDragPlane<SchedulerEvent>,
  'surface' | 'zone'
> {
  /** The drags on the same view. */
  drag: Pick<SchedulerDrag<SchedulerEvent>, 'resourceIds' | 'cancel'>
  axis: PointerDragAxis
  /** Reads the page when a press begins to draw. Nothing where it can't. */
  placeAt: (
    surface: HTMLElement,
    press: PointerEvent,
  ) => SchedulerDrawPlace | undefined
}

export function useSchedulerDraw<TEvent extends SchedulerEvent>(
  scheduler: SchedulerController<TEvent>,
  options: SchedulerDrawOptions,
) {
  const { props, layout, timeZone } = scheduler

  /** The first and latest point in epoch milliseconds, once active. */
  const points = shallowRef<{
    readonly place: SchedulerDrawPlace
    readonly fromMs: number
    readonly toMs: number
  } | null>(null)
  let session: ReturnType<typeof startSchedulerGesture> | undefined
  let touch = false

  const enabled = computed(
    () => props.startCreate !== undefined && layout.value.validRange,
  )
  const active = computed(() => points.value !== null)

  /* What a drawing depends on: it is canceled when any of this changes. */
  const basis = computed(() =>
    [
      enabled.value,
      layout.value.startMs,
      layout.value.endMs,
      timeZone.value,
      options.drag.resourceIds.value,
    ].join(),
  )

  /* The same object while the span is the same, so a frame renders nothing. */
  const span = computed<ReturnType<typeof drawnSpan>>((previous) => {
    if (!points.value) return undefined
    const { place, fromMs, toMs } = points.value
    const next = place.span(fromMs, toMs)
    return next?.startMs === previous?.startMs &&
      next?.endMs === previous?.endMs
      ? previous
      : next
  })

  /** What is drawn now, in the display zone, and where. */
  const interval = computed<
    (SchedulerInterval & SchedulerCreateContext) | undefined
  >(
    () =>
      span.value && {
        start: fromAbsolute(span.value.startMs, timeZone.value),
        end: fromAbsolute(span.value.endMs, timeZone.value),
        ...points.value?.place.context,
      },
  )

  function cancel(): void {
    session?.stop()
    session = undefined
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
    if (
      scheduler.dragActive() ||
      scheduler.editing.value !== null ||
      scheduler.isDisposed()
    )
      return
    // A pending press whose release never arrived is replaced.
    cancel()
    options.drag.cancel()
    touch = event.pointerType === 'touch'
    // Mouse and pen: no text selection and no focus change on the press.
    // Touch keeps its default, so a swipe still scrolls.
    if (!touch) event.preventDefault()

    const pressedOn = basis.value
    let place: SchedulerDrawPlace | undefined
    const follow = (point: Parameters<SchedulerDrawPlace['instantAt']>[0]) => {
      if (points.value)
        points.value = {
          ...points.value,
          toMs: points.value.place.instantAt(point),
        }
    }
    session = startSchedulerGesture({
      event,
      surface,
      axis: options.axis,
      canActivate: () => {
        place = options.placeAt(surface, event)
        return place !== undefined
      },
      zone: () => options.zone(surface, false),
      onActivate: () => {
        if (!place) return
        const fromMs = place.instantAt(event)
        points.value = { place, fromMs, toMs: fromMs }
      },
      onMove: follow,
      onFinish: (_type, point) => {
        // A change in the task of the release has not reached the watcher yet.
        const released = basis.value === pressedOn ? point : undefined
        if (released) follow(released)
        const drawn = released && interval.value
        const context = points.value?.place.context ?? {}
        // Everything goes before the call: the application may refuse, throw
        // or open its form, and nothing of the gesture is left either way.
        cancel()
        if (drawn)
          props.startCreate?.({ start: drawn.start, end: drawn.end }, context)
      },
    })
  }

  /* A touch hold opens no callout or context menu. */
  function onContextMenu(event: Event): void {
    if (session && touch) event.preventDefault()
  }

  watch(basis, cancel)

  return {
    enabled,
    active,
    interval,
    cancel,
    follow: () => session?.follow(),
    onPointerDown,
    onContextMenu,
  }
}
