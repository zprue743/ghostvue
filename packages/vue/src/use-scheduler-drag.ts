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
import type { PointerDragAxis, PointerDragZone } from './pointer-drag-session'
import { startSchedulerGesture, type SchedulerPoint } from './scheduler-gesture'
import { dragBounds, instantMs } from './scheduler-model'
import {
  activeElement,
  changeText,
  exactDuration,
  overlapTitles,
  type SchedulerController,
} from './use-scheduler-controller'

/*
 * Direct dragging of an event (docs/components/scheduler-spec.md, "Dragging",
 * "Changing the length" and "Changing events"). One drag at a time: which event,
 * whether it has activated, and the snapped instant and the resource of its
 * preview. The view that is dragged on says what a point of the screen means
 * (`SchedulerDragPlane`), so the rules for stale records, requests and messages
 * are here once for all of them. A released drag makes the same request, through
 * the same path, as Save in the editor.
 */

/** Supported `snapMinutes`; anything else falls back to the default. */
const SNAP_STEPS: ReadonlySet<number> = new Set([1, 5, 10, 15, 30, 60])

export const snapStep = (minutes: number | undefined = 15) =>
  SNAP_STEPS.has(minutes) ? minutes : 15

/** A press on an edge changes that end; a press elsewhere moves. */
export type SchedulerGesture = 'move' | 'start' | 'end'

/** A pointer or touch drag on one event (spec "State model", Dragging). */
export interface SchedulerDragState {
  readonly eventId: SchedulerEventId
  readonly gesture: SchedulerGesture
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
   * The snapped instant while active, in epoch milliseconds: the end for the end
   * edge, and the start otherwise.
   */
  readonly previewMs: number | undefined
  /** The resource that the pointer is over, for an event that it may have. */
  readonly previewResourceId: SchedulerResourceId | undefined
  /** Why the application refuses this place. */
  readonly refusal: string | undefined
}

/** The preview of the active drag, derived from the current records. */
export interface SchedulerDragPreview {
  readonly id: SchedulerEventId
  readonly gesture: SchedulerGesture
  readonly interval: SchedulerInterval
  readonly startMs: number
  readonly endMs: number
  readonly resource: SchedulerResource | undefined
  readonly overlaps: readonly string[]
  readonly refusal: string | undefined
}

/** How far a drag has come, in the terms of its view. */
export interface SchedulerTravel {
  /** Along the axis of time. */
  readonly minutes: number
  /** Days to the side, where each has a column. */
  readonly columns: number
  /** What the pointer is over. */
  readonly resourceId: SchedulerResourceId | undefined
}

const NO_TRAVEL: SchedulerTravel = {
  minutes: 0,
  columns: 0,
  resourceId: undefined,
}

/** What a view says about dragging on it. */
export interface SchedulerDragPlane<TEvent extends SchedulerEvent> {
  readonly surface: Readonly<Ref<HTMLElement | null>>
  /** What the columns or rows are. */
  readonly resources: ComputedRef<readonly SchedulerResource[] | undefined>
  /** Wall-clock step in minutes. */
  readonly step: () => number
  /**
   * What a drag follows. `isAcross` when it can also change the resource: a move
   * of an event that may have another one.
   */
  readonly axisOf: (isAcross: boolean) => PointerDragAxis
  /** Whether events are big enough to be dragged. They are, without it. */
  readonly canDrag?: () => boolean
  /**
   * Reads the page when a drag begins to move, and returns how far a point is
   * from the press. Nothing when there is no layout to read.
   */
  readonly measure: (
    surface: HTMLElement,
    press: PointerEvent,
    id: SchedulerEventId,
    isAcross: boolean,
  ) => ((point: SchedulerPoint) => SchedulerTravel) | undefined
  readonly zone: (surface: HTMLElement, isAcross: boolean) => PointerDragZone
  /** The instant that a drag changes, where it is allowed. */
  readonly snap: (
    state: Pick<SchedulerDragState, 'gesture' | 'startMs' | 'endMs'>,
    travel: SchedulerTravel,
  ) => number | undefined
  /** Whether an event that can be resized has this edge here. */
  readonly hasEdge: (
    entry: SchedulerEntry<TEvent>,
    edge: 'start' | 'end',
  ) => boolean
  readonly focusEvent: (id: SchedulerEventId) => void
}

export function useSchedulerDrag<TEvent extends SchedulerEvent>(
  scheduler: SchedulerController<TEvent>,
  plane: SchedulerDragPlane<TEvent>,
) {
  const {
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

  /** The resources by ID and order, and what they take, but not by title. */
  const resourceIds = computed(() =>
    JSON.stringify(
      plane.resources.value?.map(({ id, acceptsEvents }) => [
        id,
        acceptsEvents,
      ]),
    ),
  )

  /** At most one drag, pending or active (spec "State model"). */
  const drag = shallowRef<SchedulerDragState | null>(null)
  let session: ReturnType<typeof startSchedulerGesture> | undefined
  let travel = NO_TRAVEL
  /*
   * What the shown preview was snapped from, other than the zone (see
   * `snapBasis`). Release reuses the preview only while it is unchanged.
   */
  let previewBasis: string | undefined
  let suppressClick = false

  /*
   * An editable, non-pending, shown event whose drag range is not empty has
   * one drag target: its whole body (spec "Targets").
   */
  function hasDragTarget(entry: SchedulerEntry<TEvent>): boolean {
    return (
      plane.canDrag?.() !== false &&
      isEditable(entry.event) &&
      !outstanding.value.has(entry.id) &&
      dragBounds(layout.value, entry.startMs, entry.endMs) !== undefined
    )
  }

  /*
   * An edge (spec "Changing the length"): on an event that could be dragged,
   * that `resizable` allows, and where the view has one.
   */
  const hasEdge = (entry: SchedulerEntry<TEvent>, edge: 'start' | 'end') =>
    plane.hasEdge(entry, edge) &&
    hasDragTarget(entry) &&
    isResizable(entry.event)

  /** Whether a drag can change the resource too. */
  const isAcross = (gesture: SchedulerGesture, event: TEvent) =>
    gesture === 'move' &&
    resourceOf(event) !== undefined &&
    isReassignable(event)

  /**
   * The resource that the pointer is over (spec "Resource columns"), or the
   * event's own while it may not change or the other one takes no events.
   */
  function targetResource(
    state: SchedulerDragState,
    event: TEvent,
  ): SchedulerResource | undefined {
    const own = resourceOf(event)
    const target = isAcross(state.gesture, event)
      ? resourceById(travel.resourceId)
      : undefined
    return target && target.acceptsEvents !== false ? target : own
  }

  /** The request for a place, also for the one where the event is. */
  function requestAt(
    { gesture }: SchedulerDragState,
    event: TEvent,
    ms: number,
    resourceId: SchedulerResourceId | undefined,
  ) {
    const own = exactDuration(event)
    const startMs = instantMs(event.start)
    return scheduler.buildRequest(
      event,
      // The end edge keeps the start as the exact authoritative instant.
      gesture === 'end' ? event.start : fromAbsolute(ms, timeZone.value),
      gesture === 'move'
        ? own
        : gesture === 'end'
          ? ms - startMs
          : startMs + own - ms,
      resourceId,
    )
  }

  const isMoved = (
    { gesture, startMs, endMs }: SchedulerDragState,
    ms: number,
  ) => ms !== (gesture === 'end' ? endMs : startMs)

  /** What `checkReschedule` says about a place, but not about the own one. */
  function refusalAt(
    state: SchedulerDragState,
    event: TEvent,
    ms: number,
    resourceId: SchedulerResourceId | undefined,
  ): string | undefined {
    return isMoved(state, ms) || resourceId !== state.resourceId
      ? scheduler.refusalOf(requestAt(state, event, ms, resourceId), event)
      : undefined
  }

  function updatePreview(): void {
    const state = drag.value
    if (state?.phase !== 'active') return
    const previewMs = plane.snap(state, travel)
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
      drag.value = {
        ...state,
        previewMs,
        previewResourceId,
        refusal: refusalAt(state, event, previewMs, previewResourceId),
      }
    }
  }

  /*
   * The inputs a snapped instant depends on besides the display zone (spec
   * "Snapping"): pointer distance, range bounds, the record's start and end
   * (the authoritative candidate and the clamp bounds), and the snap step. The
   * zone is left out on purpose: a zone change keeps the preview at the same
   * instant (spec "Display zone").
   */
  const snapBasis = (state: SchedulerDragState) =>
    [
      travel.minutes,
      travel.columns,
      travel.resourceId,
      layout.value.startMs,
      layout.value.endMs,
      state.startMs,
      state.endMs,
      plane.step(),
    ].join('|')

  /** Ends a drag silently: no request, no announcement. */
  function cancelDrag(): void {
    session?.stop()
    session = undefined
    drag.value = null
  }

  function finishDrag(
    type: string,
    released: SchedulerTravel | undefined,
  ): void {
    const state = drag.value
    session = undefined
    // The preview goes before the request (spec "Release").
    drag.value = null
    if (!state) return
    if (type === 'click') {
      // Less movement than the threshold is a click or tap: it focuses the event.
      if (layout.value.entryById.has(state.eventId))
        plane.focusEvent(state.eventId)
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
    const { gesture } = state
    // The request is the preview the planner sees (spec "Release"), reused
    // only while everything it was snapped from except the zone is
    // unchanged: a zone change keeps the preview at the same instant, and
    // snapping again in the new zone could pick another target. A final
    // movement no frame reported, or a range, record or snap step changed in
    // this same task, re-snaps against the current inputs instead.
    travel = released
    const { event } = entry
    let { previewMs } = state
    if (previewMs === undefined || snapBasis(state) !== previewBasis) {
      previewMs = plane.snap(state, travel)
    }
    // An unchanged result ends the drag and calls nothing (spec "Requests").
    if (previewMs === undefined) return
    const resourceId = targetResource(state, event)?.id
    const moved = isMoved(state, previewMs)
    const reassigned = resourceId !== state.resourceId
    if (!moved && !reassigned) return
    const refusal =
      previewMs === state.previewMs && resourceId === state.previewResourceId
        ? state.refusal
        : refusalAt(state, event, previewMs, resourceId)
    if (refusal !== undefined) {
      announce(refusal)
      return
    }
    void scheduler.issueRequest(
      event,
      requestAt(state, event, previewMs, resourceId),
      {
        start: moved && gesture !== 'end',
        duration: gesture !== 'move',
        resource: reassigned,
      },
    )
  }

  /**
   * Primary press on an event body: starts a pending drag, of an end when the
   * press is on its edge. Focus is unchanged until activation. Presses on the
   * buttons of the event are theirs.
   */
  function onRowPointerDown(id: SchedulerEventId, event: PointerEvent): void {
    if (event.button !== 0 || !event.isPrimary) return
    const target = event.target
    if (target instanceof Element && target.closest('button')) return
    if (dragActive() || editing.value !== null || scheduler.isDisposed()) return
    const surface = plane.surface.value
    const entry = layout.value.entryById.get(id)
    if (!surface || !entry || !hasDragTarget(entry)) return
    const edge = (['start', 'end'] as const).find(
      (name) =>
        target instanceof Element &&
        target.closest(`[data-part="${name}-edge"]`) &&
        hasEdge(entry, name),
    )
    // A pending press whose release never arrived is replaced.
    cancelDrag()
    // Mouse and pen: no text selection, native drag, or focus on press.
    // Touch keeps its default so a swipe still scrolls.
    if (event.pointerType !== 'touch') event.preventDefault()
    travel = NO_TRAVEL
    previewBasis = undefined
    const kind = edge ?? 'move'
    const across = isAcross(kind, entry.event)
    drag.value = {
      eventId: id,
      gesture: kind,
      pointerType: event.pointerType,
      phase: 'pending',
      startMs: entry.startMs,
      endMs: entry.endMs,
      resourceId: resourceOf(entry.event)?.id,
      resourceIds: resourceIds.value,
      title: entry.event.title,
      previewMs: undefined,
      previewResourceId: undefined,
      refusal: undefined,
    }
    let toTravel: ReturnType<typeof plane.measure>
    session = startSchedulerGesture({
      event,
      surface,
      axis: plane.axisOf(across),
      canActivate: () => {
        toTravel = plane.measure(surface, event, id, across)
        return toTravel !== undefined
      },
      zone: () => plane.zone(surface, across),
      onActivate: () => {
        const state = drag.value
        if (!state) return
        drag.value = { ...state, phase: 'active' }
        // A drag on an event is a deliberate move into the view (spec "Focus
        // behavior"). The event is under the pointer, so it is not scrolled
        // into view while the drag is active.
        scheduler.activeId.value = id
        const row = scheduler.eventElement(id)
        if (row && activeElement() !== row) row.focus({ preventScroll: true })
      },
      onMove: (point) => {
        travel = toTravel?.(point) ?? NO_TRAVEL
        // Rows also report a pointer that rests, when they were laid out again.
        const state = drag.value
        if (state && snapBasis(state) !== previewBasis) updatePreview()
      },
      onFinish: (type, point) => {
        finishDrag(type, point && toTravel?.(point))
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
   * announced: a pending press has shown nothing yet. What the dragged event
   * allows is not part of the layout, so it is tracked as well.
   */
  const allowed = computed(() => {
    const state = drag.value
    const event = state && layout.value.entryById.get(state.eventId)?.event
    return event
      ? [
          isEditable(event),
          state.gesture !== 'move' && isResizable(event),
          isReassignable(event),
        ].join()
      : undefined
  })

  watch([layout, allowed], ([current, rules], [previous, previousRules]) => {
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
    // An event that must keep its resource goes back to its own.
    if (
      rules !== previousRules ||
      current.startMs !== previous.startMs ||
      current.endMs !== previous.endMs
    ) {
      updatePreview()
    }
  })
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
    const entry = current.entryById.get(state.eventId)
    /** Says why, but only about what was visible. */
    const end = (...reasons: (string | undefined)[]): true => {
      cancelDrag()
      if (state.phase === 'active') for (const text of reasons) announce(text)
      return true
    }
    const canceled =
      state.gesture === 'move'
        ? messages.value.moveCanceled
        : messages.value.resizeCanceled
    if (!entry) {
      if (
        state.phase !== 'active' ||
        scheduler.captureFocus()?.id !== state.eventId
      )
        return end(messages.value.noLongerShown(state.title), canceled)
      scheduler.noteRemovedDuringDrag(state.eventId, canceled)
      return end()
    }
    const change = changeText(
      scheduler,
      entry,
      state.startMs,
      state.endMs,
      state.resourceId,
    )
    if (change !== undefined || resourceIds.value !== state.resourceIds)
      return end(change, canceled)
    if (!isEditable(entry.event))
      return end(messages.value.noLongerEditable(entry.event.title))
    // The event can still be moved; only its length is no longer offered.
    return state.gesture !== 'move' && !isResizable(entry.event)
      ? end(canceled)
      : false
  }

  /*
   * A new snap step changes the snap targets: the shown preview is snapped
   * again, so release requests what the row shows.
   */
  watch(plane.step, updatePreview)

  /** The active drag's preview, with its overlaps at the preview interval. */
  const dragPreview = computed<SchedulerDragPreview | undefined>(() => {
    const state = drag.value
    if (state?.phase !== 'active' || state.previewMs === undefined) {
      return undefined
    }
    const entry = layout.value.entryById.get(state.eventId)
    if (!entry) return undefined
    const resource = resourceById(state.previewResourceId)
    const { event } = entry
    const interval = requestAt(
      state,
      event,
      state.previewMs,
      undefined,
    ).proposed
    return {
      id: entry.id,
      gesture: state.gesture,
      interval,
      startMs: instantMs(interval.start),
      endMs: instantMs(interval.end),
      resource,
      overlaps: overlapTitles(scheduler, event, interval, resource?.id),
      refusal: state.refusal,
    }
  })
  function previewOf(id: SchedulerEventId): SchedulerDragPreview | undefined {
    const preview = dragPreview.value
    return preview?.id === id ? preview : undefined
  }

  /** `resize` while an edge of the event is dragged (`data-gesture`). */
  function previewGesture(id: SchedulerEventId): 'resize' | undefined {
    const preview = previewOf(id)
    return preview && preview.gesture !== 'move' ? 'resize' : undefined
  }

  /** Whether a click is the one that ends a drag, which is not one on the row. */
  function takeClick(): boolean {
    const taken = suppressClick
    suppressClick = false
    return taken
  }

  return {
    resourceIds,
    active: () => drag.value?.phase === 'active',
    cancel: cancelDrag,
    /** Works the preview out again, where something moved below the pointer. */
    follow: () => session?.follow(),
    hasDragTarget,
    hasEdge,
    preview: dragPreview,
    previewOf,
    previewGesture,
    takeClick,
    onRowPointerDown,
    onRowContextMenu,
  }
}

export type SchedulerDrag<TEvent extends SchedulerEvent> = ReturnType<
  typeof useSchedulerDrag<TEvent>
>
