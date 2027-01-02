import type {
  SchedulerEvent,
  SchedulerEventId,
  SchedulerResourceId,
} from '@ghostvue/core/scheduler'
import { fromAbsolute } from '@internationalized/date'
import { computed, nextTick, shallowRef, watch } from 'vue'

import { isImeComposing } from './is-ime-composing'
import type { SchedulerContext } from './scheduler-context'
import { instantMs, type SchedulerRecovery } from './scheduler-model'
import { nearestInTime, type PlacedEvent } from './scheduler-rows'
import type { RowModel, SchedulerRowsState } from './scheduler-rows-state'
import { resolveTextDirection } from './text-direction'
import { activeElement } from './use-scheduler-controller'
import { snapStep } from './use-scheduler-drag'
import type { SchedulerRowsWindow } from './use-scheduler-rows-window'

/*
 * The focus and the keys of GhostSchedulerRows (docs/components/
 * scheduler-spec.md#scheduler-0-12-accessibility). The view is one Tab stop: the
 * heading of a row, or an event. Both stay mounted while they have it, so the
 * focus is never on something that a scroll takes away.
 */

/** What can have the focus. */
export type RowTarget =
  | { readonly kind: 'event'; readonly id: SchedulerEventId }
  | { readonly kind: 'heading'; readonly id: SchedulerResourceId }

const toEvent = (id: SchedulerEventId): RowTarget => ({ kind: 'event', id })
const toHeading = (id: SchedulerResourceId): RowTarget => ({
  kind: 'heading',
  id,
})

const CELL = '[data-part="event-cell"], [data-part="resource-heading"]'

const MINUTE = 60_000

/** One press of a key, as with the buttons of the timeline. */
const ZOOM_STEP = 1.5

/**
 * What a key multiplies the zoom with, and 0 for all of the range. By the
 * character, and by the place of the key where `Alt` makes another character of
 * it, as on a Mac.
 */
function zoomFactor({ key, code }: KeyboardEvent): number | undefined {
  const isOneOf = (...names: string[]) =>
    names.includes(key) || names.includes(code)
  if (isOneOf('+', '=', 'Equal', 'NumpadAdd')) return ZOOM_STEP
  if (isOneOf('-', '_', 'Minus', 'NumpadSubtract')) return 1 / ZOOM_STEP
  return isOneOf('0', 'Digit0', 'Numpad0') ? 0 : undefined
}

export function useSchedulerRowsFocus(
  scheduler: SchedulerContext<SchedulerEvent>,
  state: SchedulerRowsState,
  getWindow: () => SchedulerRowsWindow,
) {
  const { axis, models, rowById, surface, timeline } = state
  const { layout, activeId } = scheduler

  // ---- The Tab stop ------------------------------------------------------------------

  /** The heading that is the Tab stop, if none of the events is. */
  const activeHeading = shallowRef<RowTarget>()
  /** What has the focus now. */
  const focused = shallowRef<RowTarget>()

  const resourceIdOf = (target: RowTarget) =>
    target.kind === 'event' ? state.resourceIdOf(target.id) : target.id
  /** The row of a target. Nothing in a closed group. */
  const rowOf = (target: RowTarget | undefined) =>
    target && rowById.value.get(resourceIdOf(target) ?? '')

  const tabStop = computed(() => {
    const { value: id } = activeId
    return [
      activeHeading.value,
      id === null ? undefined : toEvent(id),
      ...models.value.slice(0, 1).map((row) => toHeading(row.id)),
    ].find(rowOf)
  })

  function activate(target: RowTarget): void {
    if (target.kind === 'event') {
      activeHeading.value = undefined
      activeId.value = target.id
    } else activeHeading.value = target
  }

  // ---- Elements ----------------------------------------------------------------------

  /** What a cell stands for. Nothing for another element. */
  function targetAt(element: Element | null): RowTarget | undefined {
    const cell = element?.closest<HTMLElement>(CELL)
    if (!cell || !surface.value?.contains(cell)) return undefined
    const { eventId } = cell.dataset
    if (eventId !== undefined) return toEvent(eventId)
    const index = Number(cell.parentElement?.getAttribute('aria-rowindex'))
    const row = models.value[index - 1]
    return row && toHeading(row.id)
  }

  function elementOf(target: RowTarget): HTMLElement | null {
    if (target.kind === 'event') return scheduler.eventElement(target.id)
    const index = (rowOf(target)?.index ?? -1) + 1
    return (
      surface.value?.querySelector<HTMLElement>(
        `[aria-rowindex="${String(index)}"] > [data-part="resource-heading"]`,
      ) ?? null
    )
  }

  /** Focuses a cell of a row that is shown, also one that is not mounted yet. */
  function moveTo(target: RowTarget): void {
    const go = () => {
      const element = elementOf(target)
      element?.focus({ preventScroll: true })
      if (element) show(target)
      return element
    }
    activate(target)
    if (!go()) void nextTick(go)
  }

  /** Brings a cell into view. */
  function show(target: RowTarget): void {
    const row = rowOf(target)
    if (!row) return
    getWindow().reveal(row, row.events[placeIn(row, target)])
  }
  /** Which event of the row it is. -1 for its heading. */
  const placeIn = ({ events }: RowModel, { kind, id }: RowTarget) =>
    kind === 'event' ? events.findIndex(({ entry }) => entry.id === id) : -1

  /** `focusEvent`, the editor, and a recovery. */
  function focus(target: SchedulerRecovery): boolean {
    if (!surface.value) return false
    if (target.kind === 'event') {
      const id = state.resourceIdOf(target.id)
      if (id === undefined) return false
      state.reveal(id)
    }
    const stop = 'id' in target && rowOf(target) ? target : tabStop.value
    if (stop) moveTo(stop)
    else surface.value.focus({ preventScroll: true })
    return true
  }

  function onFocusin(event: FocusEvent): void {
    const cell = event.target as Element
    const target = targetAt(cell)
    focused.value = target
    if (!target) return
    activate(target)
    // Before the browser does it, which does not know of the headings.
    if (cell.matches(':focus-visible')) show(target)
  }

  function onFocusout(event: FocusEvent): void {
    if (!targetAt(event.relatedTarget as Element | null))
      focused.value = undefined
  }

  // ---- Keys --------------------------------------------------------------------------

  /** The time that up and down remember, in milliseconds. */
  let run: number | undefined
  const endRun = () => {
    run = undefined
  }

  function onKeydown(event: KeyboardEvent): void {
    const cell = event.target as HTMLElement
    const current = targetAt(cell)
    // Keys from the buttons in a cell come here too.
    if (!current || !cell.matches(CELL)) return
    if (event.defaultPrevented || isImeComposing(event)) return
    if (scheduler.dragActive()) {
      if (event.key !== 'Tab') event.preventDefault()
      return
    }
    // While the next cell is being mounted, the focus is still on the last one.
    const from = tabStop.value ?? current
    const row = rowOf(from)
    if (!row) return
    if (handleKey(event, from, row)) event.preventDefault()
  }

  function handleKey(
    event: KeyboardEvent,
    from: RowTarget,
    row: RowModel,
  ): boolean {
    const { key } = event
    const isCtrl = event.ctrlKey || event.metaKey
    const isVertical =
      (key === 'ArrowDown' || key === 'ArrowUp') && !isCtrl && !event.altKey
    const isPage = key === 'PageDown' || key === 'PageUp'
    const isEdge = isCtrl && (key === 'Home' || key === 'End')
    const at = placeIn(row, from)
    const placed = row.events[at]

    if ((isVertical || isPage || isEdge) && !event.altKey) {
      if (isPage && isCtrl) return false
      if (placed) run ??= placed.entry.startMs
      const last = models.value.length - 1
      const step = isPage
        ? Math.max(1, getWindow().visibleRows().length - 1)
        : 1
      const isForward = key === 'ArrowDown' || key === 'PageDown'
      const index = isEdge
        ? key === 'Home'
          ? 0
          : last
        : Math.max(0, Math.min(last, row.index + (isForward ? step : -step)))
      const next = models.value[index]
      if (!next || next === row) return true
      const nearest =
        run === undefined ? undefined : nearestInTime(next.events, run)
      moveTo(nearest ? toEvent(nearest.entry.id) : toHeading(next.id))
      return true
    }
    // A key that is only held down with others ends nothing.
    if (!['Shift', 'Control', 'Alt', 'Meta'].includes(key)) endRun()

    const isCreate = key === 'Insert' || (key === 'Enter' && isCtrl)
    if (isCreate) return !event.altKey && create(row, placed)
    if (event.altKey) return !isCtrl && zoom(event, placed)
    if (isCtrl) return false

    const moveToEvent = (next: PlacedEvent | undefined) => {
      if (next) moveTo(toEvent(next.entry.id))
    }
    switch (key) {
      case 'ArrowRight':
      case 'ArrowLeft': {
        const isRtl = resolveTextDirection(surface.value) === 'rtl'
        const isForward = (key === 'ArrowRight') !== isRtl
        if (placed) {
          if (isForward) moveToEvent(row.events[at + 1])
          else if (at > 0) moveToEvent(row.events[at - 1])
          else moveTo(toHeading(row.id))
        } else if (row.expanded === !isForward) {
          state.setOpen(row.id, isForward)
        } else if (isForward) {
          moveToEvent(row.events[0])
        } else if (row.node.parent) {
          moveTo(toHeading(row.node.parent.resource.id))
        }
        return true
      }
      case 'Home':
        if (placed) moveTo(toHeading(row.id))
        return true
      case 'End':
        moveToEvent(row.events.at(-1))
        return true
      case 'Enter':
      case 'F2':
        if (event.shiftKey) return false
        if (placed) return scheduler.openReschedule(placed.entry.id)
        if (row.expanded !== undefined) state.setOpen(row.id, !row.expanded)
        return true
      case ' ':
        if (placed) {
          if (!scheduler.selectable.value) return false
          scheduler.toggleSelection(placed.entry.id)
        }
        // Otherwise it would scroll.
        return true
      default:
        return false
    }
  }

  // ---- A new event -------------------------------------------------------------------

  /** After an event, or in the middle of the view. */
  function create(row: RowModel, placed: PlacedEvent | undefined): boolean {
    const { startCreate } = scheduler.props
    const { validRange, startMs, endMs } = layout.value
    if (
      !startCreate ||
      !validRange ||
      row.node.resource.acceptsEvents === false
    )
      return false
    const length = state.createMinutes * MINUTE
    const { timeZone } = scheduler
    let start = placed?.entry.endMs
    if (start === undefined) {
      const { from, to } = getWindow().visibleTime()
      const middle = timeline.value.dateAt((from + to) / 2)
      // By the clock: each step divides an hour.
      const over =
        (middle.minute % snapStep(scheduler.props.snapMinutes)) * MINUTE
      start = instantMs(middle) - over - (instantMs(middle) % MINUTE)
    }
    start = Math.max(startMs, Math.min(endMs - length, start))
    startCreate(
      {
        start: fromAbsolute(start, timeZone.value),
        end: fromAbsolute(Math.min(endMs, start + length), timeZone.value),
      },
      { resourceId: row.id },
    )
    return true
  }

  // ---- Zoom --------------------------------------------------------------------------

  /** Where the last key goes to, while the zoom is still on its way. */
  let goal: number | undefined
  let isAnnounced = true

  function zoom(event: KeyboardEvent, placed: PlacedEvent | undefined) {
    const factor = zoomFactor(event)
    if (factor === undefined || !state.isZoomable()) return false
    isAnnounced = false
    getWindow().waitForRest()
    if (factor > 0) {
      goal = (goal ?? axis.zoom.value) * factor
      axis.zoomTo(goal, anchorOf(placed))
    } else {
      goal = undefined
      axis.fit(scheduler.props.range.start, scheduler.props.range.end)
    }
    return true
  }

  /** The start of the event with the focus stays in place, if it is in view. */
  function anchorOf(placed: PlacedEvent | undefined): { clientX?: number } {
    const box = placed && scheduler.eventElement(placed.entry.id)
    const bounds = surface.value?.getBoundingClientRect()
    if (!box || !bounds) return {}
    const { left, right } = box.getBoundingClientRect()
    const clientX = resolveTextDirection(surface.value) === 'rtl' ? right : left
    return clientX > bounds.left && clientX < bounds.right ? { clientX } : {}
  }

  /** What is in view now, once after the keys of a zoom. */
  function onRest(): void {
    goal = undefined
    if (isAnnounced) return
    isAnnounced = true
    const { from, to } = getWindow().visibleTime()
    const { dateAt } = timeline.value
    scheduler.announce(
      state.messages.value.zoomed(
        { start: dateAt(from), end: dateAt(to) },
        scheduler.format.value,
      ),
    )
  }

  // ---- Something that had the focus goes away --------------------------------------------

  /*
   * The rows as people last saw them, which a recovery goes by: a change of the
   * data is over before anything asks where an event was.
   */
  const look = () => ({ models: models.value, nodes: state.nodeById.value })
  let seen = look()

  /** The heading of a row, or of the closest group around it that is shown. */
  function nearestHeading(
    id: SchedulerResourceId | undefined,
  ): RowTarget | undefined {
    let node =
      id === undefined
        ? undefined
        : (state.nodeById.value.get(id) ?? seen.nodes.get(id))
    for (; node; node = node.parent) {
      const heading = toHeading(node.resource.id)
      if (rowOf(heading)) return heading
    }
    return undefined
  }

  /**
   * Where the focus goes after an event is gone: the next one in its row, the
   * previous one, the heading, and the heading of the group. Nothing when the
   * whole row is gone without a group.
   */
  function remember(
    id: SchedulerEventId,
  ): (() => SchedulerRecovery | undefined) | undefined {
    const event = toEvent(id)
    const row = seen.models.find((seenRow) => placeIn(seenRow, event) >= 0)
    if (!row) return undefined
    const at = placeIn(row, event)
    const order = [
      ...row.events.slice(at + 1),
      ...row.events.slice(0, at).reverse(),
    ].map(({ entry }) => toEvent(entry.id))
    return () =>
      order.find((other) => rowOf(other)?.id === row.id) ??
      nearestHeading(row.id)
  }

  /*
   * The focus on a heading, and on an event in a group that closes. The
   * controller does the rest, which depends on the events only.
   */
  let held: RowTarget | undefined
  watch(
    models,
    () => {
      held = surface.value?.contains(activeElement())
        ? focused.value
        : undefined
    },
    { flush: 'pre' },
  )
  watch(
    models,
    () => {
      void nextTick(() => {
        seen = look()
      })
      const target = held
      held = undefined
      if (!target || scheduler.editing.value !== null) return
      if (target.kind === 'event' && !layout.value.entryById.has(target.id))
        return
      if (surface.value?.contains(activeElement())) return
      focus(
        rowOf(target)
          ? target
          : (nearestHeading(resourceIdOf(target)) ?? { kind: 'surface' }),
      )
    },
    { flush: 'post' },
  )

  /** Closes or opens a group with its button, which leaves the focus there. */
  function toggle(row: RowModel): void {
    endRun()
    state.setOpen(row.id, row.expanded === false)
    moveTo(toHeading(row.id))
  }

  return {
    tabStop,
    focused,
    rowOf,
    targetAt,
    focus,
    remember,
    onFocusin,
    onFocusout,
    onKeydown,
    onRest,
    endRun,
    toggle,
    focusResource: (id: SchedulerResourceId) =>
      scheduler.editing.value === null &&
      !scheduler.dragActive() &&
      rowById.value.has(id) &&
      focus(toHeading(id)),
  }
}

export type SchedulerRowsFocus = ReturnType<typeof useSchedulerRowsFocus>
