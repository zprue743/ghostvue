import type { SchedulerLayout } from '@ghostvue/core/scheduler'
import { fromAbsolute } from '@internationalized/date'
import { computed, shallowRef, watch, type ComputedRef, type Ref } from 'vue'

import type {
  SchedulerCreateContext,
  SchedulerEvent,
  SchedulerInterval,
  SchedulerResource,
  SchedulerView,
} from './ghost-scheduler'
import {
  startPointerDragSession,
  type PointerDragSession,
} from './pointer-drag-session'
import { instantOnAxis, type SchedulerDayAxis } from './scheduler-days'
import {
  columnAt,
  measureColumns,
  measureGridZone,
  measureHourSize,
} from './scheduler-measure'
import { drawnSpan } from './scheduler-model'
import { followScreenShift, type ScreenShift } from './screen-shift'

/*
 * Drawing a time span on GhostScheduler's empty grid (docs/components/
 * scheduler-spec.md, "Drawing a new event"). It turns a pointer gesture into
 * two instants, hands them to the application's `startCreate` and forgets
 * them: there is no request, no outcome and no announcement. The listeners,
 * the touch hold, capture and auto-scroll are the shared
 * `pointer-drag-session.ts`, as for a dragged event.
 *
 * Both ends are kept as instants. The first one is read from the axis when
 * the gesture activates, so scrolling later cannot move it. With columns the
 * span stays in the column of the press.
 */

const HOUR_MS = 3_600_000

/* Something inside the timeline that takes its own presses, events included. */
const PRESSABLE =
  '[data-event-id], a, button, input, label, select, summary, textarea'

export interface SchedulerDrawOptions {
  layout: ComputedRef<SchedulerLayout<SchedulerEvent>>
  /** The shared axis of the day columns; not set in the other views. */
  days: ComputedRef<SchedulerDayAxis | undefined>
  /** The columns of the timeline, if it has any, and their IDs in order. */
  resources: ComputedRef<readonly SchedulerResource[] | undefined>
  resourceIds: ComputedRef<string>
  timeZone: ComputedRef<string>
  surface: Readonly<Ref<HTMLElement | null>>
  head: Readonly<Ref<HTMLElement | null>>
  view: () => SchedulerView
  snapMinutes: () => number
  startCreate: () =>
    | ((interval: SchedulerInterval, context: SchedulerCreateContext) => void)
    | undefined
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
  /** The column of the press. */
  let column = 0

  const enabled = computed(
    () =>
      options.startCreate() !== undefined &&
      options.view() !== 'agenda' &&
      layout.value.validRange,
  )
  const active = computed(() => points.value !== null)

  /* What a drawing depends on: it is canceled when any of this changes. */
  const basis = computed(() =>
    [
      enabled.value,
      options.view(),
      layout.value.startMs,
      layout.value.endMs,
      timeZone.value,
      options.resourceIds.value,
    ].join(),
  )

  /* The same object while the span is the same, so a frame renders nothing. */
  const span = computed<ReturnType<typeof drawnSpan>>((previous) => {
    if (!points.value) return undefined
    const parts = options.days.value?.columns[column]?.parts
    const next = drawnSpan(
      // A span ends with the day of its column.
      parts
        ? {
            ...layout.value,
            startMs: parts[0]?.startMs ?? 0,
            endMs: parts[parts.length - 1]?.endMs ?? 0,
          }
        : layout.value,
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

  /** Where the span is: the resource, when columns are resources. */
  const context = computed<SchedulerCreateContext>(() => {
    const id = points.value && options.resources.value?.[column]?.id
    return id == null ? {} : { resourceId: id }
  })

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
      const hours = (clientY - top) / hourSize
      return options.days.value
        ? instantOnAxis(options.days.value, column, hours * 60)
        : layout.value.startMs + hours * HOUR_MS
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
        const columns = measureColumns(options.head.value, surface)
        column = columnAt(columns, event.clientX)
        if (columns.length > 0) {
          // The hour labels beside the columns belong to none.
          const sides = columns[column]
          if (
            !sides ||
            event.clientX < sides.left ||
            event.clientX > sides.right
          )
            return false
        }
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
        const where = context.value
        // Everything goes before the call: the application may refuse, throw
        // or open its form, and nothing of the gesture is left either way.
        cancel()
        if (drawn) options.startCreate()?.(drawn, where)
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
    context,
    cancel,
    onPointerDown,
    onContextMenu,
  }
}
