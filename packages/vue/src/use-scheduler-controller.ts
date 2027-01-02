import {
  buildSchedulerRequest,
  findScheduleOverlaps,
  layoutSchedule,
  type SchedulerEntry,
  type SchedulerEvent,
  type SchedulerEventId,
  type SchedulerInterval,
  type SchedulerLayout,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerResourceId,
} from '@ghostvue/core/scheduler'
import type { CalendarDate, ZonedDateTime } from '@internationalized/date'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type {
  GhostSchedulerRootProps,
  SchedulerChange,
  SchedulerMessages,
  SchedulerResource,
  SchedulerSelectedInterval,
  SchedulerView,
} from './ghost-scheduler'
import {
  createSchedulerFormatters,
  inZone,
  instantMs,
  isSchedulerOutcome,
  nextSelection,
  overlapRelation,
  recoveryTarget,
  rememberPosition,
  resolveSchedulerMessages,
  resolveTimeZone,
  type SchedulerOverlapProblem,
  type SchedulerRecovery,
} from './scheduler-model'
import { useControllableState } from './use-controllable-state'

/*
 * Internal state of GhostSchedulerRoot, which every part shares (docs/
 * components/scheduler-spec.md, "State model" and "Parts"). It holds what does
 * not depend on the view or the editor: the layout, the rules for each event,
 * selection, outstanding requests keyed by event ID, late rejection reasons,
 * which event is edited, the remembered row, focus continuity and the status
 * messages. Times stay with the application; every position is read from the
 * current `events`.
 *
 * A view and the built-in editor bring their own state along and register here
 * (`addView`, `addEditor`), so a page loads only the parts that it uses:
 * - `use-scheduler-grid.ts` with `use-scheduler-drag.ts` and
 *   `use-scheduler-draw.ts` for the timeline and the day columns
 * - `use-scheduler-editor.ts` for the draft in the built-in editor
 *
 * The editor, a released drag and `request` of the application all go through
 * `issueRequest`, so they make the same request for the same change.
 */

/** Which parts of an event a request changes, for an editor that reopens it. */
export interface SchedulerRequestEdits {
  readonly start: boolean
  readonly duration: boolean
  readonly resource: boolean
}

interface OutstandingRequest<TEvent extends SchedulerEvent> {
  readonly request: SchedulerRequest
  /** The record when the request was made, for out-of-view announcements. */
  readonly event: TEvent
  /*
   * A reopened pending editor takes them from here, not from the records,
   * which an optimistic update may already show, nor from the field text,
   * which drops seconds.
   */
  readonly edits: SchedulerRequestEdits
}

/** Allows something for every editable event, or for those it names. */
type SchedulerEventRule<TEvent> =
  boolean | ((event: TEvent) => boolean) | undefined

/** What a part that shows one view tells the root about itself. */
export interface SchedulerViewPart<TEvent extends SchedulerEvent> {
  readonly name: SchedulerView
  /** Its named scroll surface: the grid or the agenda region. */
  readonly surface: Readonly<Ref<HTMLElement | null>>
  /** The display order, where it is not by time alone. */
  readonly arrange?: (
    layout: SchedulerLayout<TEvent>,
  ) => SchedulerLayout<TEvent>
  /** Brings an instant of `range` to the top, or to the start of its rows. */
  readonly scrollTo: (instant: ZonedDateTime) => void
  /** Focuses a target, for a view that does not mount everything. */
  readonly focus?: (target: SchedulerRecovery) => boolean
  /**
   * Where the focus goes after an event is gone, by what was shown before.
   * Nothing for the order of the events.
   */
  readonly remember?: (
    id: SchedulerEventId,
  ) => (() => SchedulerRecovery | undefined) | undefined
  /** The resource whose heading an element is. */
  readonly resourceAt?: (element: Element) => SchedulerResourceId | undefined
  /** Whether an event is dragged or a span is drawn now. */
  readonly dragActive?: () => boolean
  /** Ends any drag or drawing silently, also one that has not begun to move. */
  readonly cancelDrag?: () => void
}

/** What the built-in editor tells the root about itself. */
export interface SchedulerEditorPart<TEvent extends SchedulerEvent> {
  /** The status element in the dialog. */
  readonly status: Ref<string>
  /** Whether it shows the outstanding request of its event. */
  readonly isPending: () => boolean
  /**
   * Goes back to the draft, with the reason of a rejection. Returns whether the
   * planner has to look at the draft again.
   */
  readonly rejected: (
    entry: SchedulerEntry<TEvent>,
    reason: string | undefined,
  ) => boolean
}

export interface SchedulerControllerOptions<TEvent extends SchedulerEvent> {
  props: Readonly<GhostSchedulerRootProps<TEvent>>
  locale: () => string
  messages: () => Partial<SchedulerMessages> | undefined
  root: Readonly<Ref<HTMLElement | null>>
  /** Reports an unusable `countsAsOverlap` in development. */
  onOverlapProblem: ((problem: SchedulerOverlapProblem) => void) | undefined
  /** Reports an answer of `checkReschedule` without text in development. */
  onEmptyRefusal: (() => void) | undefined
  onUpdateSelected: (next: SchedulerEventId[]) => void
}

/** What held the focus before an update. */
export interface CapturedFocus<TEvent extends SchedulerEvent> {
  readonly kind: 'event' | 'surface' | 'day' | 'heading'
  readonly id?: SchedulerEventId
  /** Of a heading. */
  readonly resourceId?: SchedulerResourceId
  readonly element: HTMLElement
  readonly inContent?: boolean
  readonly view: SchedulerViewPart<TEvent> | undefined
}

export type SchedulerController<TEvent extends SchedulerEvent> = ReturnType<
  typeof useSchedulerController<TEvent>
>

const activeDocument = () => (typeof document === 'undefined' ? null : document)

/** The focused element, on a page that has one. */
export const activeElement = () => activeDocument()?.activeElement ?? null

export function focusAndReveal(element: HTMLElement): void {
  if (activeElement() !== element) element.focus({ preventScroll: true })
  if (typeof element.scrollIntoView === 'function') {
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}

/** The first element of a part inside another one. */
export function childPart(
  element: HTMLElement | null,
  part: string,
): HTMLElement | null {
  return element?.querySelector<HTMLElement>(`[data-part="${part}"]`) ?? null
}

/*
 * Moves only the surface of a view. `scrollIntoView` would also scroll the
 * page to a scheduler below the fold.
 */
export function scrollToTop(
  surface: HTMLElement,
  anchor: HTMLElement | null,
  offset = 0,
): void {
  if (!anchor) return
  // Whole pixels: WebKit drops a fraction, which would stop 1px short.
  surface.scrollTop = Math.round(
    surface.scrollTop +
      anchor.getBoundingClientRect().top +
      offset -
      surface.getBoundingClientRect().top -
      surface.clientTop,
  )
}

export function exactDuration(event: SchedulerInterval): number {
  return instantMs(event.end) - instantMs(event.start)
}

function withEntry<V>(
  map: ReadonlyMap<SchedulerEventId, V>,
  id: SchedulerEventId,
  value: V | undefined,
): ReadonlyMap<SchedulerEventId, V> {
  const next = new Map(map)
  if (value === undefined) next.delete(id)
  else next.set(id, value)
  return next
}

/** Titles of what an event would overlap at a proposed time and resource. */
export function overlapTitles<TEvent extends SchedulerEvent>(
  { layout, schedule, resourceOf }: SchedulerController<TEvent>,
  event: TEvent,
  interval: SchedulerInterval,
  resourceId: SchedulerResourceId | undefined,
): string[] {
  return findScheduleOverlaps(
    layout.value,
    event,
    interval,
    (moved, other) =>
      resourceOf(other)?.id === resourceId &&
      schedule.value.counts(moved, other),
  ).map(({ title }) => title)
}

/**
 * What another cause changed on an event since `startMs`, `endMs` and
 * `resourceId` were seen, or `undefined` when all are the same. Supplying
 * `resources` or taking them away changes no event.
 */
export function changeText<TEvent extends SchedulerEvent>(
  { messages, format, resourceOf }: SchedulerController<TEvent>,
  entry: SchedulerEntry<TEvent>,
  startMs: number,
  endMs: number,
  resourceId: SchedulerResourceId | undefined,
): string | undefined {
  const { event } = entry
  const resource = resourceOf(event)
  if (resource && resourceId !== undefined && resource.id !== resourceId) {
    return messages.value.reassignedElsewhere(event, resource, format.value)
  }
  return entry.startMs !== startMs || entry.endMs !== endMs
    ? messages.value.changedElsewhere(event, format.value)
    : undefined
}

export function useSchedulerController<TEvent extends SchedulerEvent>(
  options: SchedulerControllerOptions<TEvent>,
) {
  const { props } = options
  const messages = computed(() =>
    resolveSchedulerMessages(options.messages(), options.locale()),
  )
  const timeZone = computed(() => resolveTimeZone(props.timeZone))
  const formatters = computed(() =>
    createSchedulerFormatters({
      locale: options.locale(),
      timeZone: timeZone.value,
      messages: messages.value,
      range: props.range,
    }),
  )
  const format = computed(() => formatters.value.format)

  // ---- Parts -------------------------------------------------------------------------

  const views = shallowRef<readonly SchedulerViewPart<TEvent>[]>([])
  /** The view in the page: the first one in the root. */
  const view = computed(() => views.value[0])
  let editorPart: SchedulerEditorPart<TEvent> | null = null
  /** Where the last view was scrolled to, if it was a grid. */
  let gridScroll: Pick<HTMLElement, 'scrollLeft' | 'scrollTop'> | null = null

  /**
   * Called in the `setup` of a view. Returns whether it is the one that shows,
   * because the focus, the keys and the status belong to one view at a time.
   */
  function addView(part: SchedulerViewPart<TEvent>): ComputedRef<boolean> {
    views.value = [...views.value, part]
    // Before another view in the same place is set up. In `onScopeDispose`, the
    // component around it would track what this reads, and render again.
    onBeforeUnmount(() => {
      if (view.value === part) {
        part.cancelDrag?.()
        const { value: surface } = part.surface
        gridScroll =
          surface && !isAgenda() && part.name !== 'rows'
            ? { scrollLeft: surface.scrollLeft, scrollTop: surface.scrollTop }
            : null
        // The next view gets the focus, and here the element is still there.
        captured = captureFocus()
      }
      views.value = views.value.filter((other) => other !== part)
    })
    return computed(() => view.value === part)
  }

  /** The same for the built-in editor. */
  function addEditor(part: SchedulerEditorPart<TEvent>): void {
    editorPart = part
    onBeforeUnmount(() => {
      editorPart = null
      // An editor that is taken out while it is open gives the focus back.
      closeEditor()
    })
  }

  // ---- Layout ------------------------------------------------------------------------

  /** Nothing without `eventResource`, which would leave every event out. */
  const resources = computed(() =>
    props.eventResource ? props.resources : undefined,
  )
  // A draft and a drag preview ask the relation that the layout used, so an
  // error is reported once for all three.
  const schedule = computed(() => {
    const counts = overlapRelation(
      props.countsAsOverlap,
      options.onOverlapProblem,
    )
    const { eventResource } = props
    const columnByResource = new Map(
      resources.value?.map(({ id }, column) => [id, column]),
    )
    /** The place of each event's resource among the resources. */
    const columns = new Map<SchedulerEventId, number>()
    const unknown: SchedulerEventId[] = []
    const events =
      eventResource && resources.value
        ? props.events.filter((event) => {
            const column = columnByResource.get(eventResource(event) ?? '')
            if (column === undefined) unknown.push(event.id)
            else if (!columns.has(event.id)) columns.set(event.id, column)
            return column !== undefined
          })
        : props.events
    const columnOf = ({ id }: { id: SchedulerEventId }) => columns.get(id) ?? 0
    return {
      counts,
      columns,
      columnOf,
      unknown,
      /** In time order. */
      layout: layoutSchedule(
        events,
        props.range,
        timeZone.value,
        // Events of different resources do not overlap, in any view.
        (a, b) => columnOf(a) === columnOf(b) && counts(a, b),
      ),
    }
  })
  /** In the order of the view. */
  const layout = computed<SchedulerLayout<TEvent>>(() => {
    const inTime = schedule.value.layout
    return view.value?.arrange?.(inTime) ?? inTime
  })
  const resourceOf = (event: SchedulerEvent): SchedulerResource | undefined =>
    resources.value?.[schedule.value.columns.get(event.id) ?? -1]
  const resourceById = (id: SchedulerResourceId | undefined) =>
    resources.value?.find((resource) => resource.id === id)
  /** The resources that an event can have. Its own also when it takes none. */
  const resourceChoices = (event: SchedulerEvent | undefined) =>
    resources.value?.filter(
      (resource) =>
        resource.acceptsEvents !== false ||
        (event && resource === resourceOf(event)),
    ) ?? []
  /** Without its resource, an interval would seem to be in all of them. */
  const isKnown = ({ resourceId }: SchedulerSelectedInterval) =>
    resourceId === undefined ||
    !resources.value ||
    resourceById(resourceId) !== undefined
  const selectedInterval = computed(() =>
    props.selectedInterval && isKnown(props.selectedInterval)
      ? props.selectedInterval
      : undefined,
  )

  /** Whether `range` shows an instant. */
  function inRange(instant: ZonedDateTime): boolean {
    const { validRange, startMs, endMs } = schedule.value.layout
    const ms = instantMs(instant)
    return validRange && ms >= startMs && ms < endMs
  }

  // ---- Rules for an event ------------------------------------------------------------

  const bound = computed(() => props.requestReschedule !== undefined)

  /** Reschedule is offered when `requestReschedule` is bound and `editable` is true. */
  function isEditable(event: SchedulerEvent): boolean {
    return bound.value && event.editable === true
  }

  function allows(rule: SchedulerEventRule<TEvent>, event: TEvent): boolean {
    if (!isEditable(event)) return false
    return typeof rule === 'function' ? rule(event) : rule === true
  }

  /** An editable event whose length `resizable` allows to change. */
  const isResizable = (event: TEvent) => allows(props.resizable, event)

  /** An editable event whose resource `reassignable` allows to change. */
  const isReassignable = (event: TEvent) =>
    resources.value !== undefined && allows(props.reassignable, event)

  // ---- Selection ---------------------------------------------------------------------

  /*
   * Events have a selection state with `selectedEvents` or
   * `defaultSelectedEvents`. Without a default the scheduler keeps none, so
   * unbinding `selectedEvents` turns it off.
   */
  const defaultSelected = props.defaultSelectedEvents
  const keptSelection =
    defaultSelected &&
    useControllableState<readonly SchedulerEventId[]>({
      prop: () => props.selectedEvents,
      defaultValue: defaultSelected,
      onChange: (next) => {
        options.onUpdateSelected([...next])
      },
    })
  const selectedIds = computed(() =>
    keptSelection ? keptSelection.value : props.selectedEvents,
  )
  const selectedSet = computed(() =>
    selectedIds.value === undefined ? null : new Set(selectedIds.value),
  )
  const selectable = computed(() => selectedSet.value !== null)

  function isSelected(id: SchedulerEventId): boolean | undefined {
    const set = selectedSet.value
    return set === null ? undefined : set.has(id)
  }

  /** `Space` on a row and the Select toggles share this rule. */
  function toggleSelection(id: SchedulerEventId): void {
    const selected = selectedIds.value
    if (selected === undefined) return
    const next = nextSelection(selected, id, props.selectionMode ?? 'single')
    if (keptSelection) keptSelection.value = next
    else options.onUpdateSelected(next)
  }

  // ---- State -------------------------------------------------------------------------

  /** The event whose editor should be open. */
  const editing = shallowRef<SchedulerEventId | null>(null)
  const outstanding = shallowRef<
    ReadonlyMap<SchedulerEventId, OutstandingRequest<TEvent>>
  >(new Map())
  /*
   * The same events until their outcome is handled, one tick later. What
   * happens to the edited event in between still belongs to the request.
   */
  const unsettled = new Set<SchedulerEventId>()
  const lateErrors = shallowRef<ReadonlyMap<SchedulerEventId, string>>(
    new Map(),
  )
  const isPending = (id: SchedulerEventId) => outstanding.value.has(id)
  const dragActive = () => view.value?.dragActive?.() === true
  const lifecycle = { disposed: false }
  // A call, so a check after an await reads the current value.
  const isDisposed = () => lifecycle.disposed

  // ---- Status element ----------------------------------------------------------------

  const status = shallowRef('')
  let queued: { readonly text: string; readonly applies: () => boolean }[] = []
  let flushScheduled = false

  function write(target: Ref<string>, message: string): void {
    if (target.value === message) {
      // Live regions ignore identical text; clear it first.
      target.value = ''
      void nextTick(() => {
        target.value = message
      })
    } else {
      target.value = message
    }
  }

  /*
   * Messages raised in one tick become one status message, in the order
   * they were raised, so outcomes that settle together are read together
   * (spec "Async behavior"). While the built-in editor is open they go through
   * its own status element, because a modal dialog hides the rest of the page
   * from some screen readers. One that stopped to apply before it was written
   * is dropped.
   */
  function announce(
    message: string | undefined,
    applies: () => boolean = () => true,
  ): void {
    if (!message || isDisposed()) return
    queued.push({ text: message, applies })
    if (flushScheduled) return
    flushScheduled = true
    void nextTick(() => {
      flushScheduled = false
      const current = queued.filter((waiting) => waiting.applies())
      queued = []
      if (isDisposed() || current.length === 0) return
      write(
        (editing.value === null ? undefined : editorPart?.status) ?? status,
        current.map(({ text }) => text).join(' '),
      )
    })
  }

  // ---- Elements ----------------------------------------------------------------------

  /*
   * Looked up in the DOM, not through refs: a reorder or another view can
   * recreate the element, and function refs settle after the patch.
   */
  function findPart(
    part: string,
    key: 'eventId' | 'day',
    value: string,
  ): HTMLElement | null {
    const root = options.root.value
    for (const element of root?.querySelectorAll<HTMLElement>(
      `[data-part="${part}"]`,
    ) ?? []) {
      if (
        element.dataset[key] === value &&
        element.closest('[data-ghost-scheduler]') === root
      )
        return element
    }
    return null
  }

  const isAgenda = () => view.value?.name === 'agenda'

  /** The part that an event is in the view. */
  const eventPart = () => {
    const name = view.value?.name
    return name === 'agenda' ? 'item' : name === 'rows' ? 'event-cell' : 'row'
  }

  const eventElement = (id: SchedulerEventId) =>
    findPart(eventPart(), 'eventId', id)

  const dayElement = (key: string) => findPart('day', 'day', key)

  /*
   * An event's focus target (spec "Focus behavior"): its row in the
   * timeline; in the agenda its Reschedule button, else its Select toggle,
   * else its list item.
   */
  function focusTargetOf(id: SchedulerEventId): HTMLElement | null {
    const element = eventElement(id)
    if (!isAgenda()) return element
    return (
      childPart(element, 'reschedule-button') ??
      childPart(element, 'select-button') ??
      element
    )
  }

  function resolveTarget(target: SchedulerRecovery): HTMLElement | null {
    const surface = view.value?.surface.value ?? null
    switch (target.kind) {
      case 'event':
        return focusTargetOf(target.id)
      case 'day':
        return dayElement(target.key) ?? surface
      case 'heading': {
        // Another view has no headings: the first event of the resource.
        const entry = layout.value.entries.find(
          ({ event }) => resourceOf(event)?.id === target.id,
        )
        return entry ? focusTargetOf(entry.id) : surface
      }
      case 'surface':
        return isAgenda() || tabTargetId.value === null
          ? surface
          : (eventElement(tabTargetId.value) ?? surface)
    }
  }

  /** Focuses a target, which becomes the Tab stop of a grid. */
  function focusTarget(target: SchedulerRecovery): boolean {
    if (view.value?.focus) return view.value.focus(target)
    const element = resolveTarget(target)
    if (!element) return false
    const id = element.dataset['eventId']
    if (!isAgenda() && id !== undefined) activeId.value = id
    focusAndReveal(element)
    return true
  }

  /** The row that the grid remembers: its Tab stop while it is shown. */
  const activeId = shallowRef<SchedulerEventId | null>(null)

  const tabTargetId = computed<SchedulerEventId | null>(() => {
    const id = activeId.value
    if (id !== null && layout.value.entryById.has(id)) return id
    return layout.value.entries[0]?.id ?? null
  })

  // ---- Editing -----------------------------------------------------------------------

  let returnTarget: SchedulerRecovery = { kind: 'surface' }
  /*
   * The edited event, when it left the shown set while its request was
   * outstanding: editing goes on, and the outcome decides (spec S15).
   */
  let left: {
    readonly title: string
    readonly recover: () => SchedulerRecovery
  } | null = null

  /** Read by the dialog of the built-in editor when it restores focus. */
  const editorReturnElement = () => resolveTarget(returnTarget)

  const SURFACE: SchedulerRecovery = { kind: 'surface' }

  /**
   * Called when an event left the shown set, with the layout before that. What
   * it returns is worked out later, from what is shown by then.
   */
  function remember(
    previous: SchedulerLayout<TEvent>,
    id: SchedulerEventId,
  ): () => SchedulerRecovery {
    const position = rememberPosition(previous, id)
    const recover = view.value?.remember?.(id)
    return () =>
      recover?.() ??
      (position
        ? recoveryTarget(position, layout.value, view.value?.name ?? 'timeline')
        : SURFACE)
  }

  function openReschedule(id: SchedulerEventId): boolean {
    if (editing.value !== null || isDisposed()) return false
    // The editor does not open while a drag is active (spec "State model").
    if (dragActive()) return false
    const entry = layout.value.entryById.get(id)
    if (!entry || !isEditable(entry.event)) return false
    // A press that never activated (its release was lost outside the
    // window, for example) yields to the keyboard.
    view.value?.cancelDrag?.()
    returnTarget = { kind: 'event', id }
    left = null
    editing.value = id
    return true
  }

  function endEditing(target: SchedulerRecovery): void {
    returnTarget = target
    editing.value = null
    void nextTick(() => {
      if (!isDisposed()) focusTarget(target)
    })
  }

  /**
   * Cancel while editing, Close while pending, and `closeEditor` of an
   * application: a request stays outstanding.
   */
  function closeEditor(): void {
    const id = editing.value
    if (id === null || isDisposed()) return
    if (layout.value.entryById.has(id)) {
      endEditing({ kind: 'event', id })
      return
    }
    endEditing(left?.recover() ?? SURFACE)
    if (left) announce(messages.value.noLongerShown(left.title))
  }

  // ---- Requests ----------------------------------------------------------------------

  /** The request for a change, with the resources of an event that has one. */
  function buildRequest(
    event: TEvent,
    start: ZonedDateTime,
    durationMs: number,
    resourceId: SchedulerResourceId | undefined,
  ): SchedulerRequest {
    const request = buildSchedulerRequest(
      event,
      start,
      timeZone.value,
      durationMs,
    )
    const original = resourceOf(event)?.id
    return original === undefined || resourceId === undefined
      ? request
      : { ...request, resource: { original, proposed: resourceId } }
  }

  /*
   * The one path that calls `requestReschedule`, so the editor, a released
   * drag and `request` make the same request for the same change (spec
   * "Requests"). The request becomes the event's one outstanding request,
   * and its earlier late rejection is cleared. Resolves after the outcome has
   * been handled.
   */
  function issueRequest(
    event: TEvent,
    request: SchedulerRequest,
    edits: SchedulerRequestEdits,
  ): Promise<SchedulerOutcome> {
    const { requestReschedule } = props
    if (!requestReschedule) return Promise.resolve({ status: 'canceled' })
    const id = request.eventId
    const waiting = { request, event, edits }
    outstanding.value = withEntry(outstanding.value, id, waiting)
    unsettled.add(id)
    lateErrors.value = withEntry(lateErrors.value, id, undefined)
    let result: SchedulerOutcome | PromiseLike<SchedulerOutcome>
    try {
      result = requestReschedule(request)
    } catch (error) {
      return settle(waiting, undefined, error, true)
    }
    // A synchronous outcome is handled like an immediately settled promise.
    return Promise.resolve(result).then(
      (value) => settle(waiting, value, undefined, false),
      (error: unknown) => settle(waiting, undefined, error, true),
    )
  }

  async function settle(
    waiting: OutstandingRequest<TEvent>,
    value: unknown,
    error: unknown,
    failed: boolean,
  ): Promise<SchedulerOutcome> {
    const { request } = waiting
    const id = request.eventId
    const answer = !failed && isSchedulerOutcome(value) ? value : undefined
    const outcomeFor = (event: TEvent): SchedulerOutcome =>
      answer ?? {
        status: 'rejected',
        message: messages.value.requestFailed(event),
      }
    if (isDisposed()) return outcomeFor(waiting.event)
    if (process.env.NODE_ENV !== 'production' && !answer) {
      logGhostCode('GHOST106', {
        id,
        problem: failed
          ? `threw or rejected (${error instanceof Error ? error.message : 'not an Error'})`
          : 'resolved with a value that is not a SchedulerOutcome',
      })
    }
    outstanding.value = withEntry(outstanding.value, id, undefined)

    // Acceptance means the records are updated: read times after the DOM
    // update that renders them. A restore applied in the same tick as a
    // rejection is visible by then too (spec S15).
    await nextTick()
    unsettled.delete(id)
    const entry = layout.value.entryById.get(id)
    const outcome = outcomeFor(entry?.event ?? waiting.event)
    if (isDisposed()) return outcome
    const text = messages.value
    const isEdited = editing.value === id
    /** The built-in editor shows this request, and closes or takes the reason. */
    const inEditor = isEdited && editorPart?.isPending() === true
    const canStay = entry !== undefined && isEditable(entry.event)
    const title = left?.title ?? waiting.event.title
    const stopEditing = () => {
      endEditing(entry ? { kind: 'event', id } : (left?.recover() ?? SURFACE))
    }

    if (outcome.status === 'accepted') {
      const { original, proposed, resource } = request
      if (process.env.NODE_ENV !== 'production') {
        const record = props.events.find((event) => event.id === id)
        if (
          record &&
          instantMs(record.start) === instantMs(original.start) &&
          instantMs(record.end) === instantMs(original.end) &&
          resourceOf(record)?.id === resource?.original
        ) {
          logGhostCode('GHOST105', { id })
        }
      }
      if (inEditor || (isEdited && !canStay)) stopEditing()
      if (!entry) {
        announce(text.movedOutOfView(waiting.event.title))
        return outcome
      }
      // The resource is read from the record, as the times are.
      const { event, overlaps } = entry
      const now = resourceOf(event)
      announce(
        resource && now && now.id !== resource.original
          ? text.reassigned(event, now, overlaps, format.value)
          : // A request that kept one end changed only the other one.
            (proposed.start.compare(original.start) === 0 ||
              proposed.end.compare(original.end) === 0
              ? text.resized
              : text.moved)(event, overlaps, format.value),
      )
      return outcome
    }

    // `canceled` follows the rules of a rejection, without a reason to show or
    // announce (spec "Series and the `canceled` outcome").
    const reason = outcome.status === 'rejected' ? outcome.message : undefined
    if (isEdited && !canStay) stopEditing()
    if (inEditor && canStay) {
      const review = editorPart?.rejected(entry, reason)
      announce(reason)
      if (review) announce(text.reviewDraft)
      return outcome
    }
    // A late rejection stays on the event until its next request, and so does
    // one that closed the editor because the event became read-only.
    if (entry) lateErrors.value = withEntry(lateErrors.value, id, reason)
    announce(reason)
    if (isEdited && !entry) announce(text.noLongerShown(title))
    return outcome
  }

  /** Why the application refuses a request that was not made yet. */
  function refusalOf(
    request: SchedulerRequest,
    event: TEvent,
  ): string | undefined {
    const reason = props.checkReschedule?.(request, event)
    if (reason !== '') return reason
    options.onEmptyRefusal?.()
    return undefined
  }

  /** What a change asks for, by all rules of a drag and the editor. */
  function plan(
    id: SchedulerEventId,
    change: SchedulerChange,
  ): Parameters<typeof issueRequest> | undefined {
    const event = layout.value.entryById.get(id)?.event
    if (!event || !isEditable(event) || outstanding.value.has(id))
      return undefined
    const ownResource = resourceOf(event)?.id
    const { start = event.start, end, resourceId = ownResource } = change
    const own = exactDuration(event)
    const durationMs = end ? exactDuration({ start, end }) : own
    const edits: SchedulerRequestEdits = {
      start: start.compare(event.start) !== 0,
      duration: durationMs !== own,
      resource: resourceId !== ownResource,
    }
    if (
      isDisposed() ||
      !(durationMs > 0) ||
      !(edits.start || edits.duration || edits.resource) ||
      (edits.duration && !isResizable(event)) ||
      (edits.resource &&
        !(
          isReassignable(event) &&
          resourceChoices(event).some(({ id }) => id === resourceId)
        ))
    )
      return undefined
    return [event, buildRequest(event, start, durationMs, resourceId), edits]
  }

  /** `request` of the application. */
  function request(
    id: SchedulerEventId,
    change: SchedulerChange,
  ): Promise<SchedulerOutcome> {
    const planned = plan(id, change)
    return planned
      ? issueRequest(...planned)
      : Promise.resolve({ status: 'canceled' })
  }

  /** `check` of the application, for a change that `request` would ask for. */
  function check(
    id: SchedulerEventId,
    change: SchedulerChange,
  ): string | undefined {
    const planned = plan(id, change)
    return planned && refusalOf(planned[1], planned[0])
  }

  // ---- Record changes ----------------------------------------------------------------

  /*
   * `layoutSchedule` does not read `editable`, so making the edited event
   * read-only in place would not recompute the layout. Track it too.
   */
  const editedStays = computed(() => {
    const event = layout.value.entryById.get(editing.value ?? '')?.event
    return event !== undefined && isEditable(event)
  })

  watch([layout, editedStays], ([current], [previous]) => {
    // A late rejection is dropped with its event.
    const shown = [...lateErrors.value].filter(([id]) =>
      current.entryById.has(id),
    )
    if (shown.length < lateErrors.value.size) lateErrors.value = new Map(shown)

    const id = editing.value
    if (id === null) return
    const entry = current.entryById.get(id)
    const title = (entry ?? previous.entryById.get(id))?.event.title ?? id
    if (unsettled.has(id)) {
      if (entry) left = null
      else left ??= { title, recover: remember(previous, id) }
      return
    }
    if (!entry) {
      // The editor owned focus: recover against the order before the update.
      endEditing(remember(previous, id)())
      announce(messages.value.noLongerShown(title))
      announce(messages.value.moveCanceled)
    } else if (!isEditable(entry.event)) {
      endEditing({ kind: 'event', id })
      announce(messages.value.noLongerEditable(title))
    }
  })

  // ---- Focus continuity, recovery and view changes -----------------------------------

  let captured: CapturedFocus<TEvent> | null = null
  /*
   * A drag ended because its event left, and the row of that event held the
   * focus: the watcher below appends this to what it says about the removal, so
   * the removal is announced once.
   */
  let removedDuringDrag: {
    readonly id: SchedulerEventId
    readonly text: string
  } | null = null

  /*
   * Which events show a Reschedule button. `layoutSchedule` does not read
   * `editable`, so a focused button that goes away without a time change
   * (`editable` set in place, or `requestReschedule` unbound) is tracked here.
   */
  const rescheduleButtons = computed(() =>
    layout.value.entries.map((entry) => isEditable(entry.event)).join(),
  )

  function captureFocus(): CapturedFocus<TEvent> | null {
    const active = activeElement()
    if (
      !(active instanceof HTMLElement) ||
      !options.root.value?.contains(active)
    ) {
      return null
    }
    const element = active
    const owner = active.closest<HTMLElement>(
      '[data-part="row"][data-event-id], [data-part="item"][data-event-id], [data-part="event-cell"]',
    )
    const id = owner?.dataset['eventId']
    if (id !== undefined) {
      const isButton =
        active.dataset['part'] === 'reschedule-button' ||
        active.dataset['part'] === 'select-button'
      return {
        kind: 'event',
        id,
        element,
        inContent: active !== owner && !isButton,
        view: view.value,
      }
    }
    const resourceId = view.value?.resourceAt?.(active)
    if (resourceId !== undefined)
      return { kind: 'heading', resourceId, element, view: view.value }
    if (active.closest('[data-part="day"]')) {
      return { kind: 'day', element, view: view.value }
    }
    return active === view.value?.surface.value
      ? { kind: 'surface', element, view: view.value }
      : null
  }

  watch(
    [layout, view, rescheduleButtons],
    () => {
      // A view that was just taken out has captured the focus that went with it.
      captured =
        captureFocus() ??
        (activeElement() === activeDocument()?.body ? captured : null)
    },
    { flush: 'pre' },
  )

  watch(
    [layout, view, rescheduleButtons],
    ([current, shownView], [previous]) => {
      const removedActive = activeId.value
      if (
        removedActive !== null &&
        !current.entryById.has(removedActive) &&
        previous.entryById.has(removedActive)
      ) {
        // Focus elsewhere: removal only updates the remembered row.
        const position = rememberPosition(previous, removedActive)
        const target =
          shownView?.remember?.(removedActive)?.() ??
          (position && recoveryTarget(position, current, 'timeline'))
        activeId.value = target?.kind === 'event' ? target.id : null
      }
      // The next view may come later, for example when it is loaded on demand.
      if (!shownView) return
      const focus = captured
      captured = null
      const removedDrag = removedDuringDrag
      removedDuringDrag = null
      // The editor owns focus while it is open.
      if (!focus || editing.value !== null) return
      const { id } = focus
      if (focus.view !== shownView) {
        // View change (spec "Focus behavior").
        if (focus.resourceId !== undefined)
          focusTarget({ kind: 'heading', id: focus.resourceId })
        else if (id === undefined) focusTarget(SURFACE)
        else if (current.entryById.has(id)) focusTarget({ kind: 'event', id })
        return
      }
      if (
        focus.kind === 'surface' &&
        !isAgenda() &&
        previous.entries.length === 0 &&
        current.entries.length > 0
      ) {
        // The empty grid was the Tab stop and held focus. Rows replace it as
        // the stop and the grid loses its tabindex, so focus follows the new
        // roving stop (spec "Entry"); left on the grid, the row keys would
        // have no target. Nothing was removed, so nothing is announced.
        focusTarget({ kind: 'surface' })
        return
      }
      if (id === undefined) return
      if (current.entryById.has(id)) {
        // Focus continuity by ID: a reorder, time change or read-only event
        // can recreate, detach or remove the focused element.
        const { element } = focus
        const stays =
          element.isConnected &&
          (focus.inContent === true ||
            eventElement(id)?.contains(element) === true)
        const target = stays ? element : focusTargetOf(id)
        if (target && activeElement() !== target) focusAndReveal(target)
        return
      }
      // An event that held focus left: recover once, against the old order.
      focusTarget(remember(previous, id)())
      announce(
        messages.value.noLongerShown(
          previous.entryById.get(id)?.event.title ?? id,
        ),
      )
      // A drag of that event was discarded (spec "Removal mid-drag").
      if (removedDrag?.id === id) announce(removedDrag.text)
    },
    { flush: 'post' },
  )

  // ---- Text --------------------------------------------------------------------------

  /** With `day`, the text under that date's heading: it leaves out this date. */
  const intervalText = (interval: SchedulerInterval, day?: CalendarDate) =>
    day === undefined
      ? format.value.interval(interval)
      : formatters.value.dayInterval(interval, day)

  /** The text of an event's times. `day` is as for `intervalText`. */
  const timeText = (interval: SchedulerInterval, day?: CalendarDate) =>
    messages.value.eventTime(
      intervalText(interval, day),
      format.value.duration(interval),
    )

  /** Pending text while a request is outstanding, otherwise a late rejection. */
  function statusText(id: SchedulerEventId): string | undefined {
    if (outstanding.value.has(id)) return messages.value.pending
    return lateErrors.value.get(id)
  }

  // ---- Exposed -----------------------------------------------------------------------

  function focusEvent(id: SchedulerEventId): boolean {
    return (
      editing.value === null &&
      !dragActive() &&
      layout.value.entryById.has(id) &&
      focusTarget({ kind: 'event', id })
    )
  }

  function scrollToTime(instant: ZonedDateTime): boolean {
    if (!inRange(instant) || dragActive()) return false
    view.value?.scrollTo(inZone(instant, timeZone.value))
    return true
  }

  onBeforeUnmount(() => {
    // Outstanding outcomes are ignored after unmount, and a drag releases
    // its listeners, capture and auto-scroll without a request.
    lifecycle.disposed = true
    view.value?.cancelDrag?.()
  })

  return {
    props,
    locale: options.locale,
    messages,
    format,
    timeZone,
    views,
    view,
    addView,
    addEditor,
    hasEditor: () => editorPart !== null,
    gridScroll: () => gridScroll,
    schedule,
    layout,
    resources,
    resourceOf,
    resourceById,
    resourceChoices,
    isKnown,
    selectedInterval,
    inRange,
    bound,
    isEditable,
    isResizable,
    isReassignable,
    selectable,
    isSelected,
    toggleSelection,
    editing,
    outstanding,
    isPending,
    lateErrors,
    status,
    announce,
    eventElement,
    dayElement,
    activeId,
    tabTargetId,
    dragActive,
    isDisposed,
    openReschedule,
    endEditing,
    closeEditor,
    editorReturnElement,
    buildRequest,
    issueRequest,
    refusalOf,
    request,
    check,
    captureFocus,
    /** See `removedDuringDrag`. */
    noteRemovedDuringDrag: (id: SchedulerEventId, text: string) => {
      removedDuringDrag = { id, text }
    },
    intervalText,
    timeText,
    statusText,
    focusEvent,
    scrollToTime,
  }
}
