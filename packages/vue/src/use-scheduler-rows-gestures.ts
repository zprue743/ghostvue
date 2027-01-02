import type {
  SchedulerEvent,
  SchedulerEventId,
  SchedulerResourceId,
} from '@ghostvue/core/scheduler'
import { toCalendarDate } from '@internationalized/date'
import { computed, shallowRef, watch, type Ref } from 'vue'

import type { PointerDragZone } from './pointer-drag-session'
import type { SchedulerContext } from './scheduler-context'
import { clipToRange, drawnSpan, inZone } from './scheduler-model'
import {
  coverDays,
  makeRoom,
  snapInRow,
  spanOfDays,
  stepAt,
  type LaneBand,
  type PlacedEvent,
  type RowBand,
} from './scheduler-rows'
import type {
  RowModel,
  SchedulerRowsGrid,
  SchedulerRowsState,
  TimeMark,
} from './scheduler-rows-state'
import { resolveTextDirection } from './text-direction'
import {
  snapStep,
  useSchedulerDrag,
  type SchedulerDragPreview,
} from './use-scheduler-drag'
import { useSchedulerDraw } from './use-scheduler-draw'
import type { SchedulerRowsWindow } from './use-scheduler-rows-window'
import { flag } from './use-scheduler-view'

/*
 * Changing and drawing events in GhostSchedulerRows (docs/components/
 * scheduler-spec.md#scheduler-0-12-gestures). The rules of a drag are those of
 * the other views (`use-scheduler-drag.ts`). Here is what a point of the screen
 * means in rows, and what the rows show meanwhile: the event under the pointer,
 * its place, and the others that make room.
 */

/** Under this width of a day, events are too small to be dragged. */
const DRAG_FROM = 24
/** Bars that are less wide have no edges. */
const EDGES_FROM = 32
/** A day with a clock change can have 25 hours. */
const LONGEST_DAY = 1500
/** Resting this long on a closed group opens it. */
const OPEN_DELAY = 600

const MINUTES_PER_DAY = 1440
const MINUTE = 60_000

export interface RowsGesturesOptions {
  scheduler: SchedulerContext<SchedulerEvent>
  state: SchedulerRowsState
  /** What covers the top of the rows. */
  header: Readonly<Ref<HTMLElement | null>>
  content: Readonly<Ref<HTMLElement | null>>
  rowsWindow: SchedulerRowsWindow
  position: SchedulerRowsGrid['position']
  laneStyle: SchedulerRowsGrid['laneStyle']
}

export function useSchedulerRowsGestures(options: RowsGesturesOptions) {
  const { scheduler, state, header, content, rowsWindow } = options
  const { layout, props, timeZone } = scheduler
  const { axis, arranged, dayBounds, models, resting, surface } = state

  // ---- Places on the screen ----------------------------------------------------------

  /** The time at a place on the screen, in minutes. */
  function minutesAt(clientX: number): number {
    const { inset } = state.sizes.value
    const box = content.value?.getBoundingClientRect()
    if (!box) return 0
    const from =
      resolveTextDirection(content.value) === 'rtl'
        ? box.right - clientX
        : clientX - box.left
    return ((from - inset) / (box.width - inset)) * layout.value.rangeMinutes
  }

  /** What is in view between the header, the headings and the other edges. */
  function zoneOf(element: HTMLElement, isAcross: boolean): PointerDragZone {
    const box = element.getBoundingClientRect()
    const { inset } = state.sizes.value
    const isRtl = resolveTextDirection(element) === 'rtl'
    const left = box.left + element.clientLeft
    const top = box.top + element.clientTop
    return {
      left: left + (isRtl ? 0 : inset),
      right: left + element.clientWidth - (isRtl ? inset : 0),
      // An event that stays in its row does not scroll the others.
      top: isAcross ? top + (header.value?.offsetHeight ?? 0) : -Infinity,
      bottom: isAcross ? top + element.clientHeight : Infinity,
    }
  }

  /** The row at a place on the screen, or the nearest one in view. */
  function rowAt(element: HTMLElement, clientY: number): RowModel | undefined {
    const { top, bottom } = zoneOf(element, true)
    const start = content.value?.getBoundingClientRect().top ?? 0
    return rowsWindow.rowAt(
      Math.max(top, Math.min(bottom - 1, clientY)) -
        start -
        (header.value?.offsetHeight ?? 0),
    )
  }

  // ---- A closed group ------------------------------------------------------------------

  let timer: ReturnType<typeof setTimeout> | undefined
  let over: SchedulerResourceId | undefined
  function restOn(row?: RowModel): void {
    if (row?.id === over) return
    over = row?.id
    clearTimeout(timer)
    if (row?.expanded === false)
      timer = setTimeout(() => {
        state.setOpen(row.id, true)
      }, OPEN_DELAY)
  }

  // ---- Moving and changing the length ----------------------------------------------------

  /** How far the pointer is from the press, and the event from its place. */
  const held = shallowRef({ minutes: 0, y: 0 })
  const plane = { surface, zone: zoneOf }
  /** In whole days there are none. */
  const step = () =>
    dayBounds.value ? 0 : stepAt(axis.zoom.value, snapStep(props.snapMinutes))
  const canDrag = computed(() => axis.zoom.value >= DRAG_FROM)

  const drag = useSchedulerDrag(scheduler, {
    ...plane,
    resources: scheduler.resources,
    step,
    axisOf: () => 'both',
    canDrag: () => canDrag.value,
    measure: (element, press, id, isAcross) => {
      // Without a stylesheet there are no places.
      if (!(state.sizes.value.lane > 0)) return undefined
      const from = minutesAt(press.clientX)
      const topOf = () =>
        scheduler.eventElement(id)?.getBoundingClientRect().top ?? 0
      const grabbed = press.clientY - topOf()
      held.value = { minutes: 0, y: 0 }
      return ({ clientX, clientY }) => {
        const row = isAcross ? rowAt(element, clientY) : undefined
        restOn(row)
        const minutes = minutesAt(clientX) - from
        held.value = {
          minutes,
          // From where it would be by itself, which changes with the rows.
          y: isAcross ? clientY - grabbed - (topOf() - held.value.y) : 0,
        }
        return { minutes, columns: 0, resourceId: row?.id }
      }
    },
    snap: (times, { minutes }) =>
      snapInRow(
        layout.value,
        times,
        minutes,
        step(),
        timeZone.value,
        dayBounds.value,
      ),
    hasEdge: (entry, edge) => {
      const { from, to } = coverDays(entry, dayBounds.value)
      return (
        ((to - from) * axis.zoom.value) / MINUTES_PER_DAY >= EDGES_FROM &&
        (!dayBounds.value || to - from > LONGEST_DAY) &&
        !(edge === 'start' ? entry.clippedStart : entry.clippedEnd)
      )
    },
    focusEvent: (id) => {
      scheduler.activeId.value = id
      // It is under the pointer, so nothing has to scroll.
      scheduler.eventElement(id)?.focus({ preventScroll: true })
    },
  })

  /** Where a dragged event is now: under the pointer, and not at a step. */
  function heldBand({ from, to }: PlacedEvent): RowBand {
    const { rangeMinutes } = layout.value
    const { minutes } = held.value
    const gesture = drag.preview.value?.gesture
    const within = (value: number, low: number, high: number) =>
      Math.max(low, Math.min(high, value))
    if (gesture === 'end')
      return { from, to: within(to + minutes, from, rangeMinutes) }
    const isStart = gesture === 'start'
    const start = within(
      from + minutes,
      0,
      isStart ? to : rangeMinutes - (to - from),
    )
    return { from: start, to: isStart ? to : start + to - from }
  }

  // ---- What the rows show meanwhile --------------------------------------------------------

  /** The place where the event goes on a release. */
  const dropPlace = shallowRef<LaneBand>()

  function arrange(preview: SchedulerDragPreview | undefined): void {
    const before = state.rowById.value
    dropPlace.value = undefined
    if (!preview) restOn()
    arranged.value =
      preview &&
      resting.value.map((row) => {
        const place =
          row.id === preview.resource?.id &&
          clipToRange(layout.value, preview.interval)
        const made = place
          ? makeRoom(
              row,
              preview.id,
              { ...preview, ...coverDays(place, dayBounds.value) },
              layout.value.rangeMinutes,
            )
          : row
        if ('place' in made) dropPlace.value = made.place
        // A row that became higher stays so, or the next ones would move under
        // the pointer.
        const lanes = Math.max(
          row.lanes,
          made.lanes,
          before.get(row.id)?.lanes ?? 0,
        )
        return made === row && lanes === row.lanes
          ? row
          : { ...row, lanes, events: made.events }
      })
  }
  // At once, so that the event goes back in the render that ends the drag.
  watch(
    () => drag.preview.value && ([drag.preview.value, resting.value] as const),
    (shown) => {
      arrange(shown?.[0])
    },
    { flush: 'sync' },
  )
  // What moves under a pointer that rests: a zoom, and rows that open or grow.
  watch(
    [axis.zoom, models],
    () => {
      drag.follow()
      draw.follow()
    },
    { flush: 'post' },
  )

  // ---- Drawing ------------------------------------------------------------------------------

  const draw = useSchedulerDraw(scheduler, {
    ...plane,
    drag,
    axis: 'x',
    placeAt: (element, press) => {
      const row = rowAt(element, press.clientY)
      if (
        !row ||
        !(state.sizes.value.lane > 0) ||
        row.node.resource.acceptsEvents === false
      )
        return undefined
      return {
        context: { resourceId: row.id },
        instantAt: ({ clientX }) =>
          layout.value.startMs + minutesAt(clientX) * MINUTE,
        span: (fromMs, toMs) =>
          dayBounds.value
            ? spanOfDays(layout.value, fromMs, toMs, dayBounds.value)
            : drawnSpan(layout.value, fromMs, toMs, step(), timeZone.value),
      }
    },
  })

  /** The place of a dragged event, or the time that is drawn, and its row. */
  const mark = computed<(TimeMark & { id: string | undefined }) | undefined>(
    () => {
      const preview = drag.preview.value
      const drawn = draw.interval.value
      const interval = preview?.interval ?? drawn
      const clipped = interval && clipToRange(layout.value, interval)
      if (!clipped) return undefined
      const { offset, length } = clipped
      const place = preview && dropPlace.value
      const { from, to } = axis.visible.value
      const part = preview ? 'drop-place' : 'draft-interval'
      return {
        id: preview ? preview.resource?.id : drawn?.resourceId,
        key: part,
        part,
        refused: flag(preview?.refusal !== undefined),
        label:
          preview?.refusal ??
          scheduler.intervalText(
            interval,
            // The header says which day it is, unless the day is what changes.
            dayBounds.value
              ? undefined
              : toCalendarDate(inZone(interval.start, timeZone.value)),
          ),
        style: {
          ...(place
            ? options.laneStyle(place)
            : options.position(offset, length)),
          // Nothing is under the last row, so there the text is over the place.
          ...(place &&
            models.value.length > 1 &&
            models.value.at(-1)?.id === preview.resource?.id && {
              flexWrap: 'wrap-reverse',
            }),
          // The text can be longer than the place, and goes on inwards.
          justifyContent:
            offset + length / 2 > ((from + to) / 2) * MINUTES_PER_DAY
              ? 'end'
              : 'start',
        },
      }
    },
  )

  // ---- Listeners ----------------------------------------------------------------------------

  function onPointerdown(event: PointerEvent): void {
    const target = event.target as Element
    const pressed = target.closest<HTMLElement>(
      '[data-part="event-details"][data-state="open"], [data-event-id], [data-part="resource-heading"], [data-part="resource-row"]',
    )
    const id: SchedulerEventId | undefined = pressed?.dataset['eventId']
    if (id !== undefined) drag.onRowPointerDown(id, event)
    else if (pressed?.dataset['part'] === 'resource-row')
      draw.onPointerDown(event)
  }

  return {
    drag,
    heldBand,
    /** How far a dragged event is above or below its place, in pixels. */
    heldY: () => held.value.y,
    markIn: (id: SchedulerResourceId) =>
      mark.value?.id === id ? mark.value : undefined,
    dragActive: () => drag.active() || draw.active.value,
    cancelDrag: () => {
      draw.cancel()
      drag.cancel()
    },
    canDraw: draw.enabled,
    onPointerdown,
    /** Blocks scrolling only during a gesture, but the browser asks before. */
    onTouchmove: (event: TouchEvent) => {
      if (scheduler.dragActive() && event.cancelable) event.preventDefault()
    },
    onContextmenu: (event: Event) => {
      drag.onRowContextMenu(event)
      draw.onContextMenu(event)
    },
  }
}

export type SchedulerRowsGestures = ReturnType<typeof useSchedulerRowsGestures>
