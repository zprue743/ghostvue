import type {
  SchedulerEntry,
  SchedulerEvent,
  SchedulerEventId,
  SchedulerInterval,
  SchedulerLayout,
  SchedulerResourceId,
} from '@ghostvue/core/scheduler'
import { fromAbsolute } from '@internationalized/date'
import { computed, shallowRef, watch, type ComputedRef, type Ref } from 'vue'

import type { SchedulerResource } from './ghost-scheduler'
import {
  startPointerDragSession,
  type PointerDragPoint,
  type PointerDragResult,
  type PointerDragSession,
  type PointerDragZone,
} from './pointer-drag-session'
import type { SchedulerDayColumns } from './scheduler-days'
import {
  columnAt,
  measureColumns,
  measureGridZone,
  measureHourSize,
  type SchedulerColumnSides,
} from './scheduler-measure'
import {
  dragBounds,
  endInRange,
  snapDragStart,
  snapResizeEnd,
} from './scheduler-model'
import { followScreenShift, type ScreenShift } from './screen-shift'
import {
  activeElement,
  changeText,
  exactDuration,
  overlapTitles,
  type SchedulerController,
} from './use-scheduler-controller'

/*
 * Direct dragging on the scheduler's grid (docs/components/scheduler-spec.md,
 * "Dragging"). One drag at a time: which event, whether it has activated, and
 * its snapped preview start. The listeners, capture and auto-scroll of a
 * gesture live in the shared `pointer-drag-session.ts`
 * (docs/plans/pointer-drag-session.md), which GhostGantt uses too; this layer
 * measures the hour size and the zone and turns the reported pixels into a
 * distance. A released drag makes the same request, through the same path, as
 * Save in the editor.
 *
 * With `resizable` (spec "Changing the length") a drag of an event's end edge
 * is the same gesture with another snapped instant, the end.
 */

/** A pointer or touch drag on one timeline event (spec "State model", Dragging). */
export interface SchedulerDragState {
  readonly eventId: SchedulerEventId
  /** A press on the end edge changes the end; a press elsewhere moves. */
  readonly gesture: 'move' | 'resize'
  readonly pointerType: string
  /** Pending until 4 px of movement or a 500 ms touch hold; then active. */
  readonly phase: 'pending' | 'active'
  /** Authoritative times at the press; another cause's change cancels. */
  readonly startMs: number
  readonly endMs: number
  readonly resourceId: SchedulerResourceId | undefined
  /** The resources at the press; other ones, or another order, cancel. */
  readonly resourceIds: string
  /** Title last seen, so an announcement can name an event that left. */
  readonly title: string
  /**
   * The snapped instant while active, in epoch milliseconds: the preview
   * start of a move, or the preview end of a resize.
   */
  readonly previewMs: number | undefined
  /** The resource whose column the pointer is over, for an event it may have. */
  readonly previewResourceId: SchedulerResourceId | undefined
}

/** The preview of the active drag, derived from the current records. */
export interface SchedulerDragPreview {
  readonly id: SchedulerEventId
  readonly interval: SchedulerInterval
  readonly startMs: number
  readonly endMs: number
  readonly resource: SchedulerResource | undefined
  readonly overlaps: readonly string[]
}
/** How far the pointer has moved on the grid. */
interface SchedulerTravel {
  /** Vertical movement in CSS pixels. */
  readonly distance: number
  /** Columns between the press and the pointer. */
  readonly columns: number
}

/*
 * Behavioral inline styles of an event body with a drag target (spec
 * "Touch", "Rendering and customization"): scrolling stays available before
 * activation, and a long press selects no text and opens no callout. Not
 * theming hooks.
 */
export const DRAG_STYLE: Readonly<Record<string, string>> = {
  'touch-action': 'pan-x pan-y',
  'user-select': 'none',
  '-webkit-user-select': 'none',
  '-webkit-touch-callout': 'none',
}

const HOUR_MS = 3_600_000
/** Supported `snapMinutes`; anything else falls back to the default. */
const SNAP_STEPS: ReadonlySet<number> = new Set([1, 5, 10, 15, 30, 60])

export const snapStep = (minutes: number | undefined = 15) =>
  SNAP_STEPS.has(minutes) ? minutes : 15

export interface SchedulerDragOptions {
  /** The axis of the day columns; not set in a timeline. */
  days: ComputedRef<SchedulerDayColumns | undefined>
  /** The columns of a timeline, if it has any. */
  resourceColumns: ComputedRef<readonly SchedulerResource[] | undefined>
  surface: Readonly<Ref<HTMLElement | null>>
  /** What the columns are; see `SchedulerDragState`. */
  resourceIds: ComputedRef<string>
  /** The headings over the columns. */
  head: Readonly<Ref<HTMLElement | null>>
  focusRow: (id: SchedulerEventId) => void
}

export function useSchedulerDrag<TEvent extends SchedulerEvent>(
  scheduler: SchedulerController<TEvent>,
  options: SchedulerDragOptions,
) {
  const {
    props,
    messages,
    timeZone,
    layout,
    resourceOf,
    resourceById,
    isEditable,
    isResizable,
    isReassignable,
    editing,
    outstanding,
    announce,
    dragActive,
  } = scheduler
  const { days, resourceColumns, resourceIds } = options

  /** At most one drag, pending or active (spec "State model"). */
  const drag = shallowRef<SchedulerDragState | null>(null)
  let session: PointerDragSession | null = null
  /** The timeline's movement on screen; set only while a drag is active. */
  let shift: ScreenShift | null = null
  /** Measured at activation (spec "Measurement"). */
  let dragHourSize = 0
  /*
   * Vertical pointer movement plus timeline scroll, minus the timeline's own
   * movement on screen (spec "Dragging"), in CSS pixels.
   */
  let travel: SchedulerTravel = { distance: 0, columns: 0 }
  /*
   * What the shown preview was snapped from, other than the zone (see
   * `snapBasis`). Release reuses the preview only while it is unchanged.
   */
  let previewBasis: string | undefined
  let suppressClick = false
  /** What a discarded drag appends: `moveCanceled`, or `resizeCanceled` for the end edge. */
  function canceledText(gesture: SchedulerDragState['gesture']): string {
    return gesture === 'resize'
      ? messages.value.resizeCanceled
      : messages.value.moveCanceled
  }

  const snapMinutes = () => snapStep(props.snapMinutes)

  /*
   * An editable, non-pending, shown event whose drag range is not empty has
   * one drag target: its whole body (spec "Targets").
   */
  function hasDragTarget(entry: SchedulerEntry<TEvent>): boolean {
    return (
      isEditable(entry.event) &&
      !outstanding.value.has(entry.id) &&
      dragBounds(layout.value, entry.startMs, entry.endMs) !== undefined
    )
  }

  /*
   * The end edge (spec "Changing the length"): on an event that could be
   * dragged, that `resizable` allows, and whose end is inside `range`.
   */
  function hasEndEdge(entry: SchedulerEntry<TEvent>): boolean {
    return (
      hasDragTarget(entry) &&
      isResizable(entry.event) &&
      endInRange(layout.value, entry.endMs)
    )
  }

  /**
   * The snapped instant for the current distance, against the current
   * records: the start of a move, or the end of a resize.
   */
  function snappedPreview(state: SchedulerDragState): number | undefined {
    if (!(dragHourSize > 0)) return undefined
    const { startMs, endMs } = state
    const resize = state.gesture === 'resize'
    const hours = travel.distance / dragHourSize
    if (days.value) {
      return days.value.snap(
        { startMs, endMs, resize },
        { columns: travel.columns, minutes: hours * 60 },
        snapMinutes(),
      )
    }
    const snap = resize ? snapResizeEnd : snapDragStart
    return snap(
      layout.value,
      startMs,
      endMs,
      hours * HOUR_MS,
      snapMinutes(),
      timeZone.value,
    )
  }

  /**
   * The resource of the column that the pointer is over (spec "Resource
   * columns"), or the event's own while it may not change.
   */
  function targetResource(
    state: SchedulerDragState,
    event: TEvent,
  ): SchedulerResource | undefined {
    const own = resourceOf(event)
    const columns = resourceColumns.value ?? []
    const target =
      own &&
      state.gesture === 'move' &&
      isReassignable(event) &&
      columns[columns.indexOf(own) + travel.columns]
    return target && target.acceptsEvents !== false ? target : own
  }

  function updatePreview(): void {
    const state = drag.value
    if (state?.phase !== 'active') return
    const previewMs = snappedPreview(state)
    const event = layout.value.entryById.get(state.eventId)?.event
    if (previewMs === undefined || !event) {
      // The range changed under the drag and left the event no target.
      cancelDrag()
      return
    }
    // Not reactive: it changes every frame, the preview only per target.
    previewBasis = snapBasis(state)
    const previewResourceId = targetResource(state, event)?.id
    if (
      previewMs !== state.previewMs ||
      previewResourceId !== state.previewResourceId
    ) {
      drag.value = { ...state, previewMs, previewResourceId }
    }
  }

  /*
   * The inputs a snapped start depends on besides the display zone (spec
   * "Snapping"): pointer distance, range bounds, the record's start and end
   * (the authoritative-start candidate and the clamp bounds), and the snap
   * step. The zone is left out on purpose: a zone change keeps the preview
   * at the same instant (spec "Display zone").
   */
  function snapBasis(state: SchedulerDragState): string {
    return [
      travel.distance,
      travel.columns,
      dragHourSize,
      layout.value.startMs,
      layout.value.endMs,
      state.startMs,
      state.endMs,
      snapMinutes(),
    ].join('|')
  }

  function stopShift(): void {
    shift?.stop()
    shift = null
  }

  /** Ends a drag silently: no request, no announcement. */
  function cancelDrag(): void {
    session?.dispose()
    session = null
    stopShift()
    drag.value = null
  }

  function finishDrag(
    result: PointerDragResult,
    toTravel: (point: PointerDragPoint) => SchedulerTravel,
  ): void {
    const state = drag.value
    session = null
    // Release uses the scroll positions at that moment, page included.
    shift?.measure()
    const released =
      result.type === 'release' ? toTravel(result.point) : undefined
    stopShift()
    // The preview goes before the request (spec "Release").
    drag.value = null
    if (!state) return
    if (result.type === 'click') {
      // Less movement than the threshold is a click or tap: it focuses the row.
      if (layout.value.entryById.has(state.eventId)) {
        options.focusRow(state.eventId)
      }
      return
    }
    if (state.phase === 'active') {
      suppressClick = true
      // The click, if any, is dispatched with the release; a later one is real.
      setTimeout(() => {
        suppressClick = false
      }, 0)
    }
    if (!released) return
    // The records may have changed in this same task, before the update
    // watcher ran: a changed record cancels and announces, never requests.
    if (endStaleDrag(state, layout.value)) return
    const entry = layout.value.entryById.get(state.eventId)
    if (!entry || !hasDragTarget(entry)) return
    const resize = state.gesture === 'resize'
    if (resize && !hasEndEdge(entry)) return
    // The request is the preview the planner sees (spec "Release"), reused
    // only while everything it was snapped from except the zone is
    // unchanged: a zone change keeps the preview at the same instant, and
    // snapping again in the new zone could pick another target. A final
    // movement no frame reported, or a range, record or snap step changed in
    // this same task, re-snaps against the current inputs instead.
    travel = released
    let previewMs = state.previewMs
    if (previewMs === undefined || snapBasis(state) !== previewBasis) {
      previewMs = snappedPreview(state)
    }
    // An unchanged result ends the drag and calls nothing (spec "Requests").
    if (previewMs === undefined) return
    const moved = previewMs !== (resize ? entry.endMs : entry.startMs)
    const resourceId = targetResource(state, entry.event)?.id
    const reassigned = resourceId !== state.resourceId
    if (!moved && !reassigned) return
    const { event } = entry
    void scheduler.issueRequest(
      event,
      scheduler.buildRequest(
        event,
        // The end edge keeps the start as the exact authoritative instant.
        resize ? event.start : fromAbsolute(previewMs, timeZone.value),
        resize ? previewMs - entry.startMs : exactDuration(event),
        resourceId,
      ),
      // The end edge changes only the length.
      { start: moved && !resize, duration: resize, resource: reassigned },
    )
  }

  /**
   * Primary press on an event body: starts a pending drag, of the end when
   * the press is on the end edge. Focus is unchanged until activation.
   * Presses on the row's buttons are theirs.
   */
  function onRowPointerDown(id: SchedulerEventId, event: PointerEvent): void {
    if (event.button !== 0 || !event.isPrimary) return
    const target = event.target
    if (target instanceof Element && target.closest('button')) return
    if (dragActive() || editing.value !== null || scheduler.isDisposed()) return
    const surface = options.surface.value
    const entry = layout.value.entryById.get(id)
    if (!surface || !entry || !hasDragTarget(entry)) return
    const onEdge =
      target instanceof Element &&
      target.closest('[data-part="end-edge"]') !== null
    // A pending press whose release never arrived is replaced.
    cancelDrag()
    // Mouse and pen: no text selection, native drag, or focus on press.
    // Touch keeps its default so a swipe still scrolls.
    if (event.pointerType !== 'touch') event.preventDefault()
    travel = { distance: 0, columns: 0 }
    dragHourSize = 0
    previewBasis = undefined
    const gesture = onEdge && hasEndEdge(entry) ? 'resize' : 'move'
    drag.value = {
      eventId: id,
      gesture,
      pointerType: event.pointerType,
      phase: 'pending',
      startMs: entry.startMs,
      endMs: entry.endMs,
      resourceId: resourceOf(entry.event)?.id,
      resourceIds: resourceIds.value,
      title: entry.event.title,
      previewMs: undefined,
      previewResourceId: undefined,
    }
    let zone: PointerDragZone | null = null
    /*
     * Sideways movement counts in columns, between the press and the pointer.
     * Without columns, and for an event that keeps its resource, it does
     * nothing: lanes are presentation (spec "Targets").
     */
    let columns: SchedulerColumnSides[] = []
    const toTravel = (point: PointerDragPoint): SchedulerTravel => ({
      distance: point.clientY - event.clientY + point.scrollY - (shift?.y ?? 0),
      columns:
        columnAt(columns, point.clientX + point.scrollX - (shift?.x ?? 0)) -
        columnAt(columns, event.clientX),
    })
    // The last reported point, for a page scroll under a still pointer.
    let last: PointerDragPoint = {
      clientX: event.clientX,
      clientY: event.clientY,
      scrollX: 0,
      scrollY: 0,
    }
    const follow = (point: PointerDragPoint) => {
      last = point
      travel = toTravel(point)
      updatePreview()
    }
    session = startPointerDragSession({
      event,
      container: surface,
      axis:
        days.value ||
        (resourceColumns.value &&
          gesture === 'move' &&
          isReassignable(entry.event))
          ? 'both'
          : 'y',
      canActivate: () => {
        dragHourSize = measureHourSize(surface)
        // Nothing to snap to (for example a hidden or unstyled timeline).
        if (!(dragHourSize > 0)) return false
        zone = measureGridZone(surface)
        columns = measureColumns(options.head.value, surface)
        shift = followScreenShift(surface, () => {
          follow(last)
        })
        return true
      },
      readZone: () => {
        shift?.measure()
        return zone && shift ? shift.moved(zone) : zone
      },
      onActivate: () => {
        const state = drag.value
        if (!state) return
        drag.value = { ...state, phase: 'active' }
        // A drag on an event is a deliberate move into the timeline (spec
        // "Focus behavior"). The row is under the pointer, so it is not
        // scrolled into view while the drag is active.
        scheduler.activeId.value = id
        const row = scheduler.eventElement(id)
        if (row && activeElement() !== row) row.focus({ preventScroll: true })
        updatePreview()
      },
      onMove: follow,
      onFinish: (result) => {
        finishDrag(result, toTravel)
      },
    })
  }

  /* A long press on an editable event opens no callout or context menu. */
  function onRowContextMenu(event: Event): void {
    if (drag.value?.pointerType === 'touch') event.preventDefault()
  }

  /*
   * Source updates during a drag (spec "Source data changes mid-drag"). The
   * active event is looked up by ID on every update. Only an active drag is
   * announced: a pending press has shown nothing yet. `editable` is not part
   * of the layout, so the dragged record's flag is tracked as well.
   */
  const dragEditable = computed(() => {
    const state = drag.value
    const event = state
      ? layout.value.entryById.get(state.eventId)?.event
      : undefined
    return event ? isEditable(event) : undefined
  })
  /* `resizable` is not part of the layout either; only a resize reads it. */
  const dragResizable = computed(() => {
    const state = drag.value
    if (state?.gesture !== 'resize') return undefined
    const event = layout.value.entryById.get(state.eventId)?.event
    return event ? isResizable(event) : undefined
  })
  const dragReassignable = computed(() => {
    const state = drag.value
    const event = state
      ? layout.value.entryById.get(state.eventId)?.event
      : undefined
    return event ? isReassignable(event) : undefined
  })

  watch(
    [layout, dragReassignable, scheduler.bound, dragEditable, dragResizable],
    ([current, reassignable], [previous, previouslyReassignable]) => {
      const state = drag.value
      if (!state) return
      if (endStaleDrag(state, current)) return
      const entry = current.entryById.get(state.eventId)
      if (!entry) return
      // A title change, reorder or other events' change: the drag continues
      // on the same ID.
      if (entry.event.title !== state.title) {
        drag.value = { ...state, title: entry.event.title }
      }
      // A new range moves the clamp bounds. A zone change keeps the preview
      // start as the same instant; its snap targets follow at the next move.
      // An event that must keep its resource goes back to its own column.
      if (
        reassignable !== previouslyReassignable ||
        current.startMs !== previous.startMs ||
        current.endMs !== previous.endMs
      ) {
        updatePreview()
      }
    },
  )
  /**
   * Ends a drag whose record no longer matches the press (spec "Source data
   * changes mid-drag"): removed, its times or its resource changed, or no
   * longer editable. Other resources, or another order of them, end it too.
   * Announces only for an active drag. Returns whether it ended the drag.
   * Used on every update and again at release, because an app can change
   * the record in its own `pointerup` handler before the update is watched.
   */
  function endStaleDrag(
    state: SchedulerDragState,
    current: SchedulerLayout<TEvent>,
  ): boolean {
    const active = state.phase === 'active'
    const entry = current.entryById.get(state.eventId)
    if (!entry) {
      const heldFocus = scheduler.captureFocus()?.id === state.eventId
      cancelDrag()
      if (!active) return true
      if (heldFocus) {
        scheduler.noteRemovedDuringDrag(
          state.eventId,
          canceledText(state.gesture),
        )
      } else {
        announce(messages.value.noLongerShown(state.title))
        announce(canceledText(state.gesture))
      }
      return true
    }
    const change = changeText(
      scheduler,
      entry,
      state.startMs,
      state.endMs,
      state.resourceId,
    )
    if (change !== undefined || resourceIds.value !== state.resourceIds) {
      cancelDrag()
      if (active) {
        announce(change)
        announce(canceledText(state.gesture))
      }
      return true
    }
    if (!isEditable(entry.event)) {
      cancelDrag()
      if (active) announce(messages.value.noLongerEditable(entry.event.title))
      return true
    }
    if (state.gesture === 'resize' && !isResizable(entry.event)) {
      // The event can still be moved; only its length is no longer offered.
      cancelDrag()
      if (active) announce(messages.value.resizeCanceled)
      return true
    }
    return false
  }

  /*
   * A new snap step changes the snap targets: the shown preview is snapped
   * again, so release requests what the row shows.
   */
  watch(snapMinutes, () => {
    updatePreview()
  })

  /** The active drag's preview, with its overlaps at the preview interval. */
  const dragPreview = computed<SchedulerDragPreview | undefined>(() => {
    const state = drag.value
    if (state?.phase !== 'active' || state.previewMs === undefined) {
      return undefined
    }
    const entry = layout.value.entryById.get(state.eventId)
    if (!entry) return undefined
    // A resize keeps the start and its lane; only the end follows.
    const resize = state.gesture === 'resize'
    const startMs = resize ? entry.startMs : state.previewMs
    const endMs = resize
      ? state.previewMs
      : startMs + (entry.endMs - entry.startMs)
    const interval = scheduler.buildRequest(
      entry.event,
      resize ? entry.event.start : fromAbsolute(startMs, timeZone.value),
      endMs - startMs,
      undefined,
    ).proposed
    const resource = resourceById(state.previewResourceId)
    return {
      id: entry.id,
      interval,
      startMs,
      endMs,
      resource,
      overlaps: overlapTitles(scheduler, entry.event, interval, resource?.id),
    }
  })
  function previewOf(id: SchedulerEventId): SchedulerDragPreview | undefined {
    const preview = dragPreview.value
    return preview?.id === id ? preview : undefined
  }

  /** `resize` while the event's end is dragged (`data-gesture`). */
  function previewGesture(id: SchedulerEventId): 'resize' | undefined {
    return previewOf(id) && drag.value?.gesture === 'resize'
      ? 'resize'
      : undefined
  }

  /** Whether a click is the one that ends a drag, which is not one on the row. */
  function takeClick(): boolean {
    const taken = suppressClick
    suppressClick = false
    return taken
  }

  return {
    active: () => drag.value?.phase === 'active',
    cancel: cancelDrag,
    hasDragTarget,
    hasEndEdge,
    previewOf,
    previewGesture,
    takeClick,
    onRowPointerDown,
    onRowContextMenu,
  }
}
