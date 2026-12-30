import {
  buildSchedulerRequest,
  classifyTypedTime,
  findScheduleOverlaps,
  layoutSchedule,
  type SchedulerEntry,
  type SchedulerEvent,
  type SchedulerEventId,
  type SchedulerInterval,
  type SchedulerLayout,
  type SchedulerOutcome,
  type SchedulerOverlapPredicate,
  type SchedulerRequest,
  type SchedulerResourceId,
  type SchedulerTypedTime,
} from '@ghostvue/core/scheduler'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  watch,
  type Ref,
} from 'vue'
import {
  fromAbsolute,
  toCalendarDate,
  toCalendarDateTime,
  toTime,
  type CalendarDate,
  type Time,
  type ZonedDateTime,
} from '@internationalized/date'

import { logGhostCode } from './dev-codes'
import type {
  SchedulerCreateContext,
  SchedulerEventSlotProps,
  SchedulerMessages,
  SchedulerResource,
  SchedulerSelectionMode,
  SchedulerView,
} from './ghost-scheduler'
import { isImeComposing } from './is-ime-composing'
import {
  clipToRange,
  createSchedulerFormatters,
  defaultFormatTime,
  defaultParseTime,
  dragBounds,
  endInRange,
  inZone,
  instantMs,
  isSchedulerOutcome,
  nextSelection,
  orderByColumn,
  overlapRelation,
  recoveryTarget,
  rememberPosition,
  resolveSchedulerMessages,
  resolveTimeZone,
  snapDragStart,
  snapResizeEnd,
  startsOutsideRange,
  usesTwentyFourHourClock,
  type SchedulerOverlapProblem,
  type SchedulerRecovery,
  type SchedulerRememberedPosition,
} from './scheduler-model'
import {
  dayPieces,
  layoutDayAxis,
  placeInDays,
  snapInDays,
  type SchedulerDayPiece,
} from './scheduler-days'
import {
  columnAt,
  measureColumns,
  measureGridZone,
  measureHourSize,
  type SchedulerColumnSides,
} from './scheduler-measure'
import {
  startPointerDragSession,
  type PointerDragPoint,
  type PointerDragResult,
  type PointerDragSession,
  type PointerDragZone,
} from './pointer-drag-session'
import { useControllableState } from './use-controllable-state'
import { useSchedulerDraw } from './use-scheduler-draw'
import { followScreenShift, type ScreenShift } from './screen-shift'

/*
 * Internal state machine behind GhostScheduler (docs/components/
 * scheduler-spec.md, "State model"). It owns only interaction state: the one
 * editor's draft, outstanding requests keyed by event ID, late rejection
 * reasons, the remembered timeline row and the status messages. Times stay
 * with the application; every position is read from the current `events`.
 * The composable stays internal in the first delivery (spec S12).
 *
 * Direct dragging (spec "Dragging") keeps one drag at a time here: which
 * event, whether it has activated, and its snapped preview start. The
 * listeners, capture and auto-scroll of a gesture live in the shared
 * `pointer-drag-session.ts` (docs/plans/pointer-drag-session.md), which
 * GhostGantt uses too; this layer measures the hour size and the zone and
 * turns the reported pixels into a distance. A released drag makes the same
 * request, through the same path, as Save in the editor.
 *
 * With `resizable` (spec "Changing the length") a drag of an event's end
 * edge is the same gesture with another snapped instant, the end, and the
 * editor holds the length as a second draft beside the start. Both send
 * their change through the same request.
 *
 * With `startCreate` (spec "Drawing a new event") a press beside the events
 * draws a span. `use-scheduler-draw.ts` owns that gesture; this layer only
 * keeps the two from running at once.
 */

export type SchedulerEditorField = 'date' | 'time' | 'occurrence' | 'duration'

export interface SchedulerFieldErrors {
  readonly date?: string | undefined
  readonly time?: string | undefined
  readonly occurrence?: string | undefined
  readonly duration?: string | undefined
}

export interface SchedulerEditorState {
  readonly eventId: SchedulerEventId
  /** Editing holds an editable draft; Pending shows the requested start. */
  readonly phase: 'editing' | 'pending'
  /**
   * Until the planner edits a field, the draft stands for the authoritative
   * start instant exactly (spec "Typed times"); Save then calls nothing.
   */
  readonly untouched: boolean
  readonly date: CalendarDate | null
  readonly timeText: string
  readonly occurrence: 'first' | 'second' | undefined
  /** The draft's classification at the last blur, date commit or zone change. */
  readonly typed: SchedulerTypedTime | undefined
  /** Duration field text: the event's elapsed whole minutes until edited. */
  readonly durationText: string
  /**
   * The length is a draft of its own (spec "Changing the length"). Until the
   * planner edits it, it stands for the event's exact elapsed duration, with
   * its seconds, and follows another cause's change.
   */
  readonly durationEdited: boolean
  /**
   * The length the previews use, read when the field was left; `undefined`
   * after an edit to a value Save would refuse. Typing does not change it.
   */
  readonly durationMs: number | undefined
  /**
   * The resource is a draft of its own too (spec "Resource columns"). Until
   * the planner chooses one, it stands for the event's own and follows it.
   */
  readonly resourceId: SchedulerResourceId | undefined
  readonly resourceEdited: boolean
  /*
   * `durationMs` is a length the editor kept, not one read from typed
   * minutes: a reopened pending request's, which may have seconds. Any input
   * in the field clears it, so typed minutes always mean whole minutes.
   */
  readonly durationRetained?: boolean | undefined
  readonly errors: SchedulerFieldErrors
  /** The rejection reason shown in the editor's alert. */
  readonly error: string | undefined
  /** Authoritative times last seen, to tell another cause's change. */
  readonly seenStartMs: number
  readonly seenEndMs: number
  readonly seenResourceId: SchedulerResourceId | undefined
  /** Title last seen, so an announcement can name an event that left. */
  readonly title: string
  /** Bumped to re-create the date picker after its value is rewritten. */
  readonly dateKey: number
  /**
   * The requested start while pending. Kept on the editor, not read from the
   * outstanding request, because settlement removes that entry before the
   * render that applies a zone change made in the same tick.
   */
  readonly requested?: ZonedDateTime | undefined
}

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
interface SchedulerDragPreview {
  readonly id: SchedulerEventId
  readonly interval: SchedulerInterval
  readonly startMs: number
  readonly endMs: number
  readonly resource: SchedulerResource | undefined
  readonly overlaps: readonly string[]
}

/** One block of an event: the part of it that one column shows. */
export interface SchedulerPiece {
  /** The day or the resource; not set in a timeline without resources. */
  readonly column?: number
  /** Minutes on the axis. */
  readonly offset: number
  readonly length: number
  readonly lane: number
  readonly lanes: number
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

/** Supported `snapMinutes`; anything else falls back to the default. */
const SNAP_STEPS: ReadonlySet<number> = new Set([1, 5, 10, 15, 30, 60])

const HOUR_MS = 3_600_000
const MINUTE_MS = 60_000

/* The longest length the Duration field accepts: 31 days (spec "Changing the length"). */
const MAX_DURATION_MINUTES = 44_640

/* The digits 0 to 9, with spaces around them. */
const DURATION_TEXT = /^\s*(\d+)\s*$/

/** The Duration field's minutes in milliseconds, if Save would accept them. */
function readDuration(text: string): number | undefined {
  const match = DURATION_TEXT.exec(text)
  if (!match) return undefined
  const minutes = Number(match[1])
  return minutes >= 1 && minutes <= MAX_DURATION_MINUTES
    ? minutes * MINUTE_MS
    : undefined
}

/*
 * The edited length Save uses: the kept length while it is retained and the
 * field has had no input since, otherwise the typed whole minutes.
 */
function editedDuration(state: SchedulerEditorState): number | undefined {
  return state.durationRetained === true && state.durationMs !== undefined
    ? state.durationMs
    : readDuration(state.durationText)
}

function exactDuration(event: SchedulerEvent): number {
  return instantMs(event.end) - instantMs(event.start)
}

/** An unedited length: the event's exact duration, written in whole minutes. */
function durationFields(
  event: SchedulerEvent,
): Pick<
  SchedulerEditorState,
  'durationText' | 'durationEdited' | 'durationMs' | 'durationRetained'
> {
  const duration = exactDuration(event)
  return {
    durationText: String(Math.floor(duration / MINUTE_MS)),
    durationEdited: false,
    durationMs: duration,
    durationRetained: false,
  }
}

interface OutstandingRequest<TEvent extends SchedulerEvent> {
  readonly token: number
  readonly request: SchedulerRequest
  /** The record when the request was made, for out-of-view announcements. */
  readonly event: TEvent
  /*
   * Which of the drafts the request changed. A reopened pending editor
   * takes them from here, not from the records, which an optimistic update
   * may already show, nor from the field text, which drops seconds.
   */
  readonly edits: RequestEdits
}

/** Which drafts a request changed. */
interface RequestEdits {
  readonly start: boolean
  readonly duration: boolean
  readonly resource: boolean
}

/** A focus target resolved by ID at the moment focus moves. */
type FocusTarget = SchedulerRecovery

/** Allows something for every editable event, or for those it names. */
type SchedulerEventRule<TEvent> =
  boolean | ((event: TEvent) => boolean) | undefined

export interface SchedulerControllerOptions<TEvent extends SchedulerEvent> {
  events: () => readonly TEvent[]
  timeZone: () => string
  range: () => SchedulerInterval
  view: () => SchedulerView
  resources: () => readonly SchedulerResource[] | undefined
  eventResource: () =>
    ((event: TEvent) => SchedulerResourceId | undefined) | undefined
  countsAsOverlap: () => SchedulerOverlapPredicate<TEvent> | undefined
  /** Reports an unusable `countsAsOverlap` in development. */
  onOverlapProblem: ((problem: SchedulerOverlapProblem) => void) | undefined
  requestReschedule: () =>
    | ((
        request: SchedulerRequest,
      ) => SchedulerOutcome | PromiseLike<SchedulerOutcome>)
    | undefined
  resizable: () => SchedulerEventRule<TEvent>
  reassignable: () => SchedulerEventRule<TEvent>
  selectedEvents: () => readonly SchedulerEventId[] | undefined
  defaultSelectedEvents: () => readonly SchedulerEventId[] | undefined
  selectionMode: () => SchedulerSelectionMode
  snapMinutes: () => number
  startCreate: () =>
    | ((interval: SchedulerInterval, context: SchedulerCreateContext) => void)
    | undefined
  locale: () => string
  parseTime: () => ((text: string) => Time | undefined) | undefined
  formatTime: () => ((time: Time) => string) | undefined
  messages: () => Partial<SchedulerMessages> | undefined
  root: Readonly<Ref<HTMLElement | null>>
  /** The current view's named scroll surface: the grid or the agenda region. */
  surface: Readonly<Ref<HTMLElement | null>>
  /** The headings over the columns. */
  head: Readonly<Ref<HTMLElement | null>>
  onUpdateSelected: (next: SchedulerEventId[]) => void
  /**
   * Whether the open editor's Date field holds text its picker has not
   * committed (unreadable or unconfirmed). The picker emits no value for it,
   * so only the component can tell.
   */
  uncommittedDate: () => boolean
  /** Whether the open editor's calendar is open, which makes the editor inert. */
  calendarOpen: () => boolean
}

/*
 * Runs after the browser has painted the current DOM once. A live region that
 * becomes exposed and gets its text in one frame is not announced, so text
 * for it waits for the frame after.
 */
function afterNextPaint(callback: () => void): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(callback)
  })
}

const activeDocument = () => (typeof document === 'undefined' ? null : document)

function scrollNearest(element: HTMLElement): void {
  if (typeof element.scrollIntoView === 'function') {
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}

function focusAndReveal(element: HTMLElement): void {
  if (activeDocument()?.activeElement !== element) {
    element.focus({ preventScroll: true })
  }
  scrollNearest(element)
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

/*
 * The hour size PageUp and PageDown page by, measured at the keypress with
 * the drag's probe. An unregistered custom property computes to its
 * specified text, so parsing that text would read `3rem` as 3 and miss a
 * `calc()`; the probe resolves both as the stylesheet does. Unlike a drag,
 * the page keys keep working when the variable does not resolve, at the
 * documented 48 pixel fallback.
 */
function hourSizePx(surface: HTMLElement): number {
  const size = measureHourSize(surface)
  return Number.isFinite(size) && size > 0 ? size : 48
}

export function useSchedulerController<TEvent extends SchedulerEvent>(
  options: SchedulerControllerOptions<TEvent>,
) {
  const twentyFourHour = computed(() =>
    usesTwentyFourHourClock(options.locale()),
  )
  const messages = computed(() =>
    resolveSchedulerMessages(options.messages(), options.locale()),
  )
  const timeZone = computed(() => resolveTimeZone(options.timeZone()))
  const formatters = computed(() =>
    createSchedulerFormatters({
      locale: options.locale(),
      timeZone: timeZone.value,
      messages: messages.value,
      range: options.range(),
    }),
  )
  const format = computed(() => formatters.value.format)
  /** Nothing without `eventResource`, which would leave every event out. */
  const resources = computed(() =>
    options.eventResource() ? options.resources() : undefined,
  )
  /** The resources by ID and order, not by title. */
  const resourceIds = computed(() =>
    JSON.stringify(resources.value?.map(({ id }) => id)),
  )
  // A draft and a drag preview ask the relation that the layout used, so an
  // error is reported once for all three.
  const schedule = computed(() => {
    const counts = overlapRelation(
      options.countsAsOverlap(),
      options.onOverlapProblem,
    )
    const eventResource = options.eventResource()
    const columnByResource = new Map(
      resources.value?.map(({ id }, column) => [id, column]),
    )
    /** The place of each event's resource among the resources. */
    const columns = new Map<SchedulerEventId, number>()
    const unknown: SchedulerEventId[] = []
    const events =
      eventResource && resources.value
        ? options.events().filter((event) => {
            const column = columnByResource.get(eventResource(event) ?? '')
            if (column === undefined) unknown.push(event.id)
            else if (!columns.has(event.id)) columns.set(event.id, column)
            return column !== undefined
          })
        : options.events()
    const columnOf = ({ id }: { id: SchedulerEventId }) => columns.get(id) ?? 0
    const layout = layoutSchedule(
      events,
      options.range(),
      timeZone.value,
      // Events of different resources do not overlap, in any view.
      (a, b) => columnOf(a) === columnOf(b) && counts(a, b),
    )
    return {
      counts,
      columns,
      columnOf,
      unknown,
      layout:
        columns.size > 0 && options.view() === 'timeline'
          ? orderByColumn(layout, columnOf)
          : layout,
    }
  })
  const layout = computed<SchedulerLayout<TEvent>>(() => schedule.value.layout)
  /** The columns of the timeline; `days` has its own. */
  const resourceColumns = computed(() =>
    options.view() === 'timeline' ? resources.value : undefined,
  )
  const resourceOf = (event: SchedulerEvent): SchedulerResource | undefined =>
    resources.value?.[schedule.value.columns.get(event.id) ?? -1]
  const resourceById = (id: SchedulerResourceId | undefined) =>
    resources.value?.find((resource) => resource.id === id)
  /** The shared axis of the day columns; not set in the other views. */
  const days = computed(() =>
    options.view() === 'days'
      ? layoutDayAxis(layout.value, timeZone.value)
      : undefined,
  )
  /*
   * Each day column is laid out on its own, so an event takes a lane only
   * beside the events that its column shows. Events of different resources
   * share the column, so they do not cover each other either.
   */
  const columnEntries = computed(() =>
    days.value?.columns.map(
      ({ parts }) =>
        layoutSchedule(
          layout.value.entries.map((entry) => entry.event),
          {
            start: fromAbsolute(parts[0]?.startMs ?? 0, timeZone.value),
            end: fromAbsolute(
              parts[parts.length - 1]?.endMs ?? 0,
              timeZone.value,
            ),
          },
          timeZone.value,
          (a, b) => {
            const { columnOf, counts } = schedule.value
            return columnOf(a) !== columnOf(b) || counts(a, b)
          },
        ).entryById,
    ),
  )
  const bound = computed(() => options.requestReschedule() !== undefined)
  const parseTime = (text: string) =>
    (options.parseTime() ?? defaultParseTime)(text)
  const formatTime = (time: Time) => {
    const custom = options.formatTime()
    return custom ? custom(time) : defaultFormatTime(time, twentyFourHour.value)
  }

  /** Reschedule is offered when `requestReschedule` is bound and `editable` is true. */
  function isEditable(event: SchedulerEvent): boolean {
    return bound.value && event.editable === true
  }

  function allows(rule: SchedulerEventRule<TEvent>, event: TEvent): boolean {
    if (!isEditable(event)) return false
    return typeof rule === 'function' ? rule(event) : rule === true
  }

  /** An editable event whose length `resizable` allows to change. */
  const isResizable = (event: TEvent) => allows(options.resizable(), event)

  /** An editable event whose resource `reassignable` allows to change. */
  const isReassignable = (event: TEvent) =>
    resources.value !== undefined && allows(options.reassignable(), event)

  /*
   * Events have a selection state with `selectedEvents` or
   * `defaultSelectedEvents`. Without a default the scheduler keeps none, so
   * unbinding `selectedEvents` turns it off.
   */
  const defaultSelected = options.defaultSelectedEvents()
  const keptSelection =
    defaultSelected &&
    useControllableState<readonly SchedulerEventId[]>({
      prop: options.selectedEvents,
      defaultValue: defaultSelected,
      onChange: (next) => {
        options.onUpdateSelected([...next])
      },
    })
  const selectedIds = computed(() =>
    keptSelection ? keptSelection.value : options.selectedEvents(),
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
    const next = nextSelection(selected, id, options.selectionMode())
    if (keptSelection) keptSelection.value = next
    else options.onUpdateSelected(next)
  }

  const editor = shallowRef<SchedulerEditorState | null>(null)
  const outstanding = shallowRef<
    ReadonlyMap<SchedulerEventId, OutstandingRequest<TEvent>>
  >(new Map())
  const lateErrors = shallowRef<ReadonlyMap<SchedulerEventId, string>>(
    new Map(),
  )
  /** At most one drag, pending or active (spec "State model"). */
  const drag = shallowRef<SchedulerDragState | null>(null)
  /** A drag of an event, or a span being drawn: one gesture at a time. */
  const dragActive = () => drag.value?.phase === 'active' || draw.active.value
  const lifecycle = { disposed: false }
  // A call, so a check after an await reads the current value.
  const isDisposed = () => lifecycle.disposed
  let requestSeq = 0

  // ---- Status elements -------------------------------------------------------------

  const rootStatus = shallowRef('')
  const editorStatus = shallowRef('')
  let queued: { readonly text: string; readonly note: boolean }[] = []
  let flushScheduled = false
  /*
   * The draft's out-of-range note as last written to the editor's status
   * element, with the whole status text that held it, so a note that no
   * longer applies can be removed without touching a later message.
   */
  let statusNote: { readonly note: string; readonly text: string } | null = null
  /** Bumped to discard a note that still waits for the calendar to close. */
  let noteSeq = 0

  function write(target: typeof rootStatus, message: string): void {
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
   * (spec "Async behavior"). While the editor is open they go through its
   * own status element, because a modal dialog hides the rest of the page
   * from some screen readers.
   */
  function announce(message: string | undefined): void {
    if (message !== undefined) enqueue(message, false)
  }

  function enqueue(text: string, note: boolean): void {
    if (text.length === 0 || isDisposed()) return
    queued.push({ text, note })
    if (flushScheduled) return
    flushScheduled = true
    void nextTick(() => {
      flushScheduled = false
      // A note that stopped applying before it was written is dropped.
      const current = queued.filter(
        (message) => !message.note || message.text === draftNote.value,
      )
      queued = []
      if (isDisposed() || current.length === 0) return
      const combined = current.map((message) => message.text).join(' ')
      const written = current.find((message) => message.note)
      if (written) statusNote = { note: written.text, text: combined }
      write(editor.value ? editorStatus : rootStatus, combined)
    })
  }

  /*
   * The out-of-range note, sent once through the editor's status element
   * (spec "Out-of-range draft note", "Announcement"). A date chosen in the
   * calendar commits while the calendar still keeps the editor inert, so
   * that note waits until the editor has been painted interactive again.
   */
  function announceNote(note: string): void {
    dropUnsentNote()
    if (!options.calendarOpen()) {
      enqueue(note, true)
      return
    }
    const seq = noteSeq
    afterNextPaint(() => {
      if (seq === noteSeq) enqueue(note, true)
    })
  }

  /** An outcome or a closed editor makes a note that was not sent yet moot. */
  function dropUnsentNote(): void {
    noteSeq += 1
    queued = queued.filter((message) => !message.note)
  }

  // ---- Elements --------------------------------------------------------------------

  function eventElements(part: string): HTMLElement[] {
    const root = options.root.value
    if (!root) return []
    // Looked up in the DOM by ID, not through refs: a reorder or a view
    // change can recreate the element, and function refs settle after the patch.
    return [
      ...root.querySelectorAll<HTMLElement>(
        `[data-part="${part}"][data-event-id]`,
      ),
    ].filter((element) => element.closest('[data-ghost-scheduler]') === root)
  }

  function eventElement(id: SchedulerEventId): HTMLElement | null {
    const part = options.view() === 'agenda' ? 'item' : 'row'
    return (
      eventElements(part).find(
        (element) => element.dataset['eventId'] === id,
      ) ?? null
    )
  }

  function childPart(
    element: HTMLElement | null,
    part: string,
  ): HTMLElement | null {
    return element?.querySelector<HTMLElement>(`[data-part="${part}"]`) ?? null
  }

  /*
   * An event's focus target (spec "Focus behavior"): its row in the
   * timeline; in the agenda its Reschedule button, else its Select toggle,
   * else its list item.
   */
  function focusTargetOf(id: SchedulerEventId): HTMLElement | null {
    const element = eventElement(id)
    if (!element || options.view() !== 'agenda') return element
    return (
      childPart(element, 'reschedule-button') ??
      childPart(element, 'select-button') ??
      element
    )
  }

  function dayElement(key: string): HTMLElement | null {
    const root = options.root.value
    if (!root) return null
    for (const element of root.querySelectorAll<HTMLElement>(
      '[data-part="day"][data-day]',
    )) {
      if (element.dataset['day'] === key) return element
    }
    return null
  }

  function resolveTarget(target: FocusTarget | null): HTMLElement | null {
    if (!target) return null
    switch (target.kind) {
      case 'event':
        return focusTargetOf(target.id)
      case 'day':
        return dayElement(target.key) ?? options.surface.value
      case 'surface':
        return options.view() !== 'agenda'
          ? (tabTargetElement() ?? options.surface.value)
          : options.surface.value
    }
  }

  function tabTargetElement(): HTMLElement | null {
    const id = tabTargetId.value
    return id === null ? null : eventElement(id)
  }

  // ---- Timeline roving focus ---------------------------------------------------------

  /** Remembered row: the timeline's Tab target while it is shown. */
  const activeId = shallowRef<SchedulerEventId | null>(null)

  const tabTargetId = computed<SchedulerEventId | null>(() => {
    const id = activeId.value
    if (id !== null && layout.value.entryById.has(id)) return id
    return layout.value.entries[0]?.id ?? null
  })

  function focusRow(id: SchedulerEventId): void {
    activeId.value = id
    const row = eventElement(id)
    if (row) focusAndReveal(row)
  }

  function onRowFocus(id: SchedulerEventId, event: FocusEvent): void {
    if (event.target === event.currentTarget) activeId.value = id
  }

  /*
   * PageDown and PageUp move by one visible height of the axis (spec "Keyboard
   * interaction"), measured at the keypress, in minutes.
   */
  function visibleMinutes(): number {
    const surface = options.surface.value
    if (!surface) return 0
    return (surface.clientHeight / hourSizePx(surface)) * 60
  }

  /** Where the row of an event starts. Without columns, all are in one. */
  function rowPlace(entry: SchedulerEntry<TEvent>): {
    readonly column: number
    readonly at: number
  } {
    if (resourceColumns.value) {
      return { column: schedule.value.columnOf(entry), at: entry.offset }
    }
    const axis = days.value
    const place =
      axis && placeInDays(axis, Math.max(entry.startMs, layout.value.startMs))
    return place
      ? { column: place.column, at: place.offset }
      : { column: 0, at: entry.startMs / MINUTE_MS }
  }

  /*
   * ArrowRight and ArrowLeft go to the next or previous column that has rows,
   * to the one whose start is nearest on the axis (spec "Keyboard and screen
   * readers"). Display order puts the earlier one first, so it wins a tie.
   */
  function besideRow(entry: SchedulerEntry<TEvent>, toEnd: boolean): number {
    const from = rowPlace(entry)
    let best = entry.index
    let bestColumn = toEnd ? Infinity : -Infinity
    let distance = Infinity
    for (const candidate of layout.value.entries) {
      const { column, at } = rowPlace(candidate)
      if (toEnd ? column <= from.column : column >= from.column) continue
      if (toEnd ? column > bestColumn : column < bestColumn) continue
      const away = Math.abs(at - from.at)
      if (column === bestColumn && away >= distance) continue
      best = candidate.index
      bestColumn = column
      distance = away
    }
    return best
  }

  function onRowKeydown(
    entry: SchedulerEntry<TEvent>,
    event: KeyboardEvent,
  ): void {
    // Keys from the row's buttons bubble here; only the row's own count.
    if (event.target !== event.currentTarget) return
    if (event.defaultPrevented || isImeComposing(event)) return
    if (dragActive()) {
      // The row keys wait for the drag; `Escape` cancels it from the
      // session's own listener, and Tab still leaves.
      if (event.key !== 'Tab') event.preventDefault()
      return
    }
    if (event.altKey || event.metaKey) return
    const entries = layout.value.entries
    const index = entry.index
    const go = (target: number) => {
      const next = entries[Math.max(0, Math.min(entries.length - 1, target))]
      if (next) focusRow(next.id)
    }
    const ctrl = event.ctrlKey
    switch (event.key) {
      case 'ArrowDown':
        if (ctrl) return
        go(index + 1)
        break
      case 'ArrowUp':
        if (ctrl) return
        go(index - 1)
        break
      case 'ArrowRight':
      case 'ArrowLeft': {
        const columns = days.value?.columns ?? resourceColumns.value ?? []
        if (ctrl || columns.length < 2) return
        const rtl =
          getComputedStyle(event.currentTarget as HTMLElement).direction ===
          'rtl'
        go(besideRow(entry, (event.key === 'ArrowLeft') === rtl))
        break
      }
      case 'Home':
        go(0)
        break
      case 'End':
        go(entries.length - 1)
        break
      case 'PageDown':
      case 'PageUp': {
        if (ctrl) return
        const down = event.key === 'PageDown'
        const { column, at } = rowPlace(entry)
        const same = entries.filter(
          (candidate) => rowPlace(candidate).column === column,
        )
        // Away from the current row, so the first match is the nearest.
        const ahead = down
          ? same.filter((candidate) => candidate.index > index)
          : same.filter((candidate) => candidate.index < index).reverse()
        const height = visibleMinutes()
        const target =
          ahead.find(
            (candidate) => Math.abs(rowPlace(candidate).at - at) >= height,
          ) ?? ahead[ahead.length - 1]
        go(target?.index ?? index)
        break
      }
      case 'Enter':
      case 'F2':
        if (ctrl || event.shiftKey) return
        if (!isEditable(entry.event)) return
        openReschedule(entry.id)
        break
      case ' ':
        if (ctrl || !selectable.value) return
        toggleSelection(entry.id)
        break
      default:
        return
    }
    event.preventDefault()
  }

  /** A click on an event body only focuses its row (spec "Select toggle"). */
  function onRowClick(id: SchedulerEventId, event: MouseEvent): void {
    const target = event.target
    if (target instanceof Element && target.closest('button')) return
    if (suppressClick) {
      // The click that ends an activated drag is not a click on the row;
      // focus is already there, and revealing it would scroll the timeline
      // back from where the planner dropped.
      suppressClick = false
      return
    }
    focusRow(id)
  }

  // ---- Editor ----------------------------------------------------------------------

  let returnTarget: FocusTarget | null = null

  /** Read by the dialog content when it restores focus on close. */
  function editorReturnElement(): HTMLElement | null {
    return resolveTarget(returnTarget)
  }

  function closeEditor(target: FocusTarget | null): void {
    dropUnsentNote()
    returnTarget = target
    editor.value = null
    editorStatus.value = ''
    void nextTick(() => {
      const element = resolveTarget(target)
      if (element) {
        if (target?.kind === 'event' && options.view() !== 'agenda') {
          activeId.value = target.id
        }
        focusAndReveal(element)
      }
    })
  }

  /** The draft fields for an instant, written in the display zone. */
  function draftFor(instant: ZonedDateTime): {
    date: CalendarDate
    timeText: string
  } {
    const local = inZone(instant, timeZone.value)
    const time = toTime(local)
    return {
      date: toCalendarDate(local),
      // Whole minutes; an untouched draft never reads this text back.
      timeText: formatTime(time.set({ second: 0, millisecond: 0 })),
    }
  }

  /** An unedited resource: the event's own. */
  const resourceFields = (event: SchedulerEvent) => ({
    resourceId: resourceOf(event)?.id,
    resourceEdited: false,
  })

  /** Whether the chosen resource has left `resources`. */
  const choiceLeft = (state: SchedulerEditorState) =>
    state.resourceEdited &&
    resources.value !== undefined &&
    !resourceById(state.resourceId)

  /*
   * A draft whose start is the authoritative one. An edited length in `kept`
   * is kept with its error, and so is an edited resource, because the drafts
   * are separate (spec "Changing the length"); otherwise they are the event's
   * own.
   */
  function untouchedState(
    base: Pick<SchedulerEditorState, 'eventId' | 'error' | 'title' | 'dateKey'>,
    event: SchedulerEvent,
    kept?: SchedulerEditorState,
  ): SchedulerEditorState {
    const start = inZone(event.start, timeZone.value)
    const draft = draftFor(start)
    const keepDuration = kept?.durationEdited === true
    return {
      ...base,
      phase: 'editing',
      untouched: true,
      date: draft.date,
      timeText: draft.timeText,
      occurrence: undefined,
      typed: undefined,
      ...(keepDuration
        ? {
            durationText: kept.durationText,
            durationEdited: true,
            durationMs: kept.durationMs,
            durationRetained: kept.durationRetained,
          }
        : durationFields(event)),
      ...(kept?.resourceEdited === true
        ? { resourceId: kept.resourceId, resourceEdited: true }
        : resourceFields(event)),
      errors:
        keepDuration && kept.errors.duration !== undefined
          ? { duration: kept.errors.duration }
          : {},
      seenStartMs: instantMs(event.start),
      seenEndMs: instantMs(event.end),
      seenResourceId: resourceOf(event)?.id,
      dateKey: base.dateKey + 1,
    }
  }

  function openReschedule(id: SchedulerEventId): boolean {
    if (editor.value || isDisposed()) return false
    // The editor does not open while a drag is active (spec "State model").
    if (dragActive()) return false
    const entry = layout.value.entryById.get(id)
    if (!entry || !isEditable(entry.event)) return false
    // A press that never activated (its release was lost outside the
    // window, for example) yields to the keyboard.
    cancelDrag()
    editorStatus.value = ''
    returnTarget = { kind: 'event', id }
    const request = outstanding.value.get(id)
    if (request) {
      // One outstanding request per event: reopen it as pending, with the
      // requested start and length.
      const { proposed } = request.request
      const requestedMs = instantMs(proposed.end) - instantMs(proposed.start)
      editor.value = draftAt(
        {
          eventId: id,
          phase: 'pending',
          // An unedited start stays the authoritative instant, with its
          // seconds, so a retry after a rejection does not move it.
          untouched: !request.edits.start,
          date: null,
          timeText: '',
          occurrence: undefined,
          typed: undefined,
          durationText: String(Math.floor(requestedMs / MINUTE_MS)),
          durationEdited: request.edits.duration && isResizable(entry.event),
          durationMs: requestedMs,
          durationRetained: true,
          resourceId: request.request.resource?.proposed,
          resourceEdited: request.edits.resource && isReassignable(entry.event),
          errors: {},
          error: undefined,
          seenStartMs: entry.startMs,
          seenEndMs: entry.endMs,
          seenResourceId: resourceOf(entry.event)?.id,
          title: entry.event.title,
          dateKey: 0,
          requested: request.request.proposed.start,
        },
        request.request.proposed.start,
        entry.event,
      )
      return true
    }
    const state = untouchedState(
      {
        eventId: id,
        error: lateErrors.value.get(id),
        title: entry.event.title,
        dateKey: 0,
      },
      entry.event,
    )
    editor.value = classify(state, entry.event)
    return true
  }

  /*
   * Classifies the draft (spec "Typed times"): on Start time blur, on a
   * committed date, and when the zone changes. A repeated reading shows the
   * occurrence field; its choice is kept while the reading is unchanged, and
   * preselected only for the authoritative instant's own reading. A skipped
   * reading shows its gap at once. An unreadable time waits for Save.
   */
  function classify(
    state: SchedulerEditorState,
    event: SchedulerEvent,
  ): SchedulerEditorState {
    const text = state.timeText.trim()
    if (state.date === null || text.length === 0) {
      return { ...state, typed: undefined, occurrence: undefined }
    }
    const time = parseTime(text)
    if (!time) return { ...state, typed: undefined, occurrence: undefined }
    const typed = classifyTypedTime(
      state.date,
      time.set({ second: 0, millisecond: 0 }),
      timeZone.value,
    )
    let occurrence: 'first' | 'second' | undefined
    let occurrenceError = state.errors.occurrence
    if (typed.kind === 'repeated') {
      const previous = state.typed
      const sameReading =
        previous?.kind === 'repeated' &&
        previous.first.compare(typed.first) === 0
      occurrence = sameReading ? state.occurrence : undefined
      if (!sameReading) {
        occurrenceError = undefined
        // The authoritative instant's own reading keeps its occurrence.
        const start = event.start
        if (typed.first.compare(start) === 0) occurrence = 'first'
        else if (typed.second.compare(start) === 0) occurrence = 'second'
      }
    } else {
      occurrenceError = undefined
    }
    // The text parsed, so only a skipped reading is still a Start time error.
    const timeError =
      typed.kind === 'skipped'
        ? messages.value.skippedTime(typed.gap, format.value)
        : undefined
    return {
      ...state,
      typed,
      occurrence,
      errors: {
        ...state.errors,
        time: timeError,
        occurrence: occurrenceError,
      },
    }
  }

  function editorEvent(): TEvent | undefined {
    const state = editor.value
    return state ? layout.value.entryById.get(state.eventId)?.event : undefined
  }

  /*
   * Applies a planner's commit and announces the out-of-range note it shows.
   * A field commit also announces a changed text; an occurrence choice only
   * the first appearance, because each arrow key in the group would otherwise
   * talk over the radio's own reading. Every other change of the note comes
   * from the application and is silent.
   */
  function commitDraft(
    next: SchedulerEditorState,
    source: 'field' | 'occurrence',
  ): void {
    const before = draftNote.value
    editor.value = next
    const after = draftNote.value
    if (after === undefined || after === before) return
    if (source === 'field' || before === undefined) announceNote(after)
  }

  function setDraftDate(value: unknown): void {
    const state = editor.value
    const event = editorEvent()
    if (state?.phase !== 'editing' || !event) return
    const date =
      value !== null &&
      typeof value === 'object' &&
      'calendar' in value &&
      !('start' in value)
        ? (value as CalendarDate)
        : null
    commitDraft(
      classify(
        {
          ...state,
          untouched: false,
          date,
          errors: { ...state.errors, date: undefined },
        },
        event,
      ),
      'field',
    )
  }

  function setDraftTimeText(text: string): void {
    const state = editor.value
    if (state?.phase !== 'editing' || state.timeText === text) return
    // Typing does not classify, so nothing changes while the planner is mid-entry.
    editor.value = { ...state, untouched: false, timeText: text }
  }

  function onTimeBlur(): void {
    const state = editor.value
    const event = editorEvent()
    if (state?.phase !== 'editing' || !event) return
    // An emptied field clears the reading, its occurrence and its previews;
    // the required-time error itself waits for Save.
    commitDraft(classify(state, event), 'field')
  }

  function setDraftDurationText(text: string): void {
    const state = editor.value
    if (state?.phase !== 'editing' || state.durationText === text) return
    // Typing does not update the previews; leaving the field does.
    editor.value = {
      ...state,
      durationEdited: true,
      durationRetained: false,
      durationText: text,
    }
  }

  /** Leaving the Duration field updates the end preview and the overlap note. */
  function onDurationBlur(): void {
    const state = editor.value
    // A retained length stays exact until the field gets input.
    if (
      state?.phase !== 'editing' ||
      !state.durationEdited ||
      state.durationRetained === true
    ) {
      return
    }
    const durationMs = readDuration(state.durationText)
    // A usable value clears an earlier error, as a readable time does; an
    // unusable one is reported only on Save.
    const errors =
      durationMs !== undefined && state.errors.duration !== undefined
        ? { ...state.errors, duration: undefined }
        : state.errors
    if (durationMs !== state.durationMs || errors !== state.errors) {
      commitDraft({ ...state, durationMs, errors }, 'field')
    }
  }

  function setOccurrence(value: unknown): void {
    const state = editor.value
    if (state?.phase !== 'editing') return
    if (value !== 'first' && value !== 'second') return
    commitDraft(
      {
        ...state,
        untouched: false,
        occurrence: value,
        errors: { ...state.errors, occurrence: undefined },
      },
      'occurrence',
    )
  }

  function setDraftResource(resourceId: SchedulerResourceId): void {
    const state = editor.value
    if (state?.phase !== 'editing') return
    editor.value = { ...state, resourceId, resourceEdited: true }
  }

  /** Asks the component to focus a field after the next render. */
  const fieldFocusRequests = shallowRef<{
    field: SchedulerEditorField
    seq: number
  }>({ field: 'date', seq: 0 })

  function focusField(field: SchedulerEditorField): void {
    fieldFocusRequests.value = { field, seq: fieldFocusRequests.value.seq + 1 }
  }

  /**
   * Save (spec "Editor"). `dateProblem` is the Date field's own state read
   * from the picker after the blur commit from pressing Save has rendered.
   */
  function save(dateProblem: 'unreadable' | 'unconfirmed' | undefined): void {
    const state = editor.value
    if (state?.phase !== 'editing') return
    const entry = layout.value.entryById.get(state.eventId)
    if (!entry) return
    if (!isEditable(entry.event)) {
      // Last-moment guard before any other outcome of Save.
      closeEditor({ kind: 'event', id: state.eventId })
      announce(messages.value.noLongerEditable(entry.event.title))
      return
    }
    // The length counts only while `resizable` allows this event.
    const durationEdited = state.durationEdited && isResizable(entry.event)
    // So does the resource.
    const resourceEdited = state.resourceEdited && isReassignable(entry.event)
    // Date text the picker could not commit is an edit too, even though the
    // picker emitted no value for it, so it is validated below.
    const startUntouched = state.untouched && dateProblem === undefined
    if (startUntouched && !durationEdited && !resourceEdited) {
      // The draft is the authoritative instant itself: nothing to request.
      closeEditor({ kind: 'event', id: state.eventId })
      return
    }
    const text = messages.value
    const errors: {
      date?: string
      time?: string
      occurrence?: string
      duration?: string
    } = {}
    // An untouched start is the authoritative instant, with its seconds.
    let classified: SchedulerEditorState = state
    let time: Time | undefined
    if (!startUntouched) {
      if (dateProblem === 'unreadable') errors.date = text.dateUnreadable
      else if (dateProblem === 'unconfirmed') errors.date = text.dateUnconfirmed
      else if (state.date === null) errors.date = text.dateRequired
      const timeText = state.timeText.trim()
      time = timeText.length > 0 ? parseTime(timeText) : undefined
      if (timeText.length === 0) errors.time = text.timeRequired
      else if (!time) errors.time = text.timeUnreadable
      // Without a readable date and time the draft names no reading, so no
      // earlier classification (occurrence field, previews) is kept.
      classified = { ...state, typed: undefined, occurrence: undefined }
      if (errors.date === undefined && time && state.date !== null) {
        classified = classify(state, entry.event)
        const typed = classified.typed
        if (typed?.kind === 'skipped') {
          errors.time = text.skippedTime(typed.gap, format.value)
        } else if (typed?.kind === 'repeated' && !classified.occurrence) {
          errors.occurrence = text.occurrenceRequired(
            time.set({ second: 0, millisecond: 0 }),
            format.value,
          )
        }
      }
    }
    // Checked last, and only when edited, so an event of 30 seconds or 40
    // days can still be moved (spec "Changing the length").
    const durationMs = durationEdited
      ? editedDuration(state)
      : exactDuration(entry.event)
    if (durationEdited) {
      classified = { ...classified, durationMs }
      if (durationMs === undefined) errors.duration = text.durationUnreadable
    }
    const first = (['date', 'time', 'occurrence', 'duration'] as const).find(
      (field) => errors[field] !== undefined,
    )
    if (first) {
      editor.value = { ...classified, errors }
      focusField(first)
      return
    }
    const typed = classified.typed
    const instant = startUntouched
      ? entry.event.start
      : typed?.kind === 'unique'
        ? typed.instant
        : typed?.kind === 'repeated'
          ? classified.occurrence === 'second'
            ? typed.second
            : typed.first
          : undefined
    if (!instant || durationMs === undefined) return
    const ownResource = resourceOf(entry.event)?.id
    const resourceId = resourceEdited ? state.resourceId : ownResource
    // A request is made when the start, the end or the resource differs (spec
    // "Requests").
    if (
      instant.compare(entry.event.start) === 0 &&
      durationMs === exactDuration(entry.event) &&
      resourceId === ownResource
    ) {
      closeEditor({ kind: 'event', id: state.eventId })
      return
    }
    const requestReschedule = options.requestReschedule()
    if (!requestReschedule) return
    const request = withResource(
      buildSchedulerRequest(entry.event, instant, timeZone.value, durationMs),
      entry.event,
      resourceId,
    )
    // `Enter` in Start time reaches Save without a blur, so this is also the
    // commit that can show the note. The request is never held back for it.
    commitDraft(
      {
        ...classified,
        phase: 'pending',
        requested: request.proposed.start,
        error: undefined,
        errors: {},
      },
      'field',
    )
    issueRequest(entry.event, request, requestReschedule, {
      start: !startUntouched,
      duration: durationEdited,
      resource: resourceEdited,
    })
  }

  /** The request with the resources of an event that has one. */
  function withResource(
    request: SchedulerRequest,
    event: TEvent,
    proposed: SchedulerResourceId | undefined,
  ): SchedulerRequest {
    const original = resourceOf(event)?.id
    return original === undefined || proposed === undefined
      ? request
      : { ...request, resource: { original, proposed } }
  }

  /*
   * The one path that calls `requestReschedule`, for Save and for a released
   * drag, so both make the same request for the same start (spec
   * "Requests"). The request becomes the event's one outstanding request,
   * and its earlier late rejection is cleared.
   */
  function issueRequest(
    event: TEvent,
    request: SchedulerRequest,
    requestReschedule: (
      request: SchedulerRequest,
    ) => SchedulerOutcome | PromiseLike<SchedulerOutcome>,
    edits: RequestEdits,
  ): void {
    const id = request.eventId
    const token = (requestSeq += 1)
    outstanding.value = withEntry(outstanding.value, id, {
      token,
      request,
      event,
      edits,
    })
    lateErrors.value = withEntry(lateErrors.value, id, undefined)
    let result: SchedulerOutcome | PromiseLike<SchedulerOutcome>
    try {
      result = requestReschedule(request)
    } catch (error) {
      void settle(id, token, undefined, error, true)
      return
    }
    // A synchronous outcome is handled like an immediately settled promise.
    Promise.resolve(result).then(
      (value) => settle(id, token, value, undefined, false),
      (error: unknown) => settle(id, token, undefined, error, true),
    )
  }

  /** Positions remembered when a pending editor's event left the shown set. */
  const remembered = new Map<SchedulerEventId, SchedulerRememberedPosition>()

  function findRecord(id: SchedulerEventId): TEvent | undefined {
    return options.events().find((event) => event.id === id)
  }

  async function settle(
    id: SchedulerEventId,
    token: number,
    value: unknown,
    error: unknown,
    failed: boolean,
  ): Promise<void> {
    if (isDisposed()) return
    const request = outstanding.value.get(id)
    if (request?.token !== token) return
    const outcome = !failed && isSchedulerOutcome(value) ? value : undefined
    if (process.env.NODE_ENV !== 'production' && !outcome) {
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
    if (isDisposed()) return
    const entry = layout.value.entryById.get(id)
    const current = editor.value
    const state =
      current?.eventId === id && current.phase === 'pending' ? current : null
    const position = remembered.get(id)
    remembered.delete(id)
    // Only the outcome is announced when it settles with the commit.
    if (state) dropUnsentNote()
    const recovery = (): FocusTarget =>
      position
        ? recoveryTarget(position, layout.value, options.view())
        : { kind: 'surface' }

    if (outcome?.status === 'accepted') {
      const { original, proposed, resource } = request.request
      if (process.env.NODE_ENV !== 'production') {
        const record = findRecord(id)
        if (
          record &&
          instantMs(record.start) === instantMs(original.start) &&
          instantMs(record.end) === instantMs(original.end) &&
          resourceOf(record)?.id === resource?.original
        ) {
          logGhostCode('GHOST105', { id })
        }
      }
      if (state) {
        closeEditor(entry ? { kind: 'event', id } : recovery())
      }
      const text = messages.value
      if (!entry) {
        announce(text.movedOutOfView(request.event.title))
        return
      }
      // The resource is read from the record, as the times are.
      const { event, overlaps } = entry
      const now = resourceOf(event)
      announce(
        resource && now && now.id !== resource.original
          ? text.reassigned(event, now, overlaps, format.value)
          : // A request that kept the start changed only the length.
            (proposed.start.compare(original.start) === 0
              ? text.resized
              : text.moved)(event, overlaps, format.value),
      )
      return
    }

    // `canceled` follows the rules of a rejection, without a reason to show or
    // announce (spec "Series and the `canceled` outcome").
    const reason =
      outcome?.status === 'canceled'
        ? undefined
        : outcome?.status === 'rejected'
          ? outcome.message
          : messages.value.requestFailed(entry?.event ?? request.event)
    if (state && !entry) {
      closeEditor(recovery())
      announce(reason)
      announce(messages.value.noLongerShown(state.title))
      return
    }
    if (state && entry && !isEditable(entry.event)) {
      // Read-only or unbound while the request was outstanding: the editor
      // closes, and the reason stays on the event, since the editor that
      // showed it is gone.
      lateErrors.value = withEntry(lateErrors.value, id, reason)
      closeEditor({ kind: 'event', id })
      announce(reason)
      return
    }
    if (state && entry) {
      // Rejection while open: back to Editing with the draft. Times seen now
      // are the authoritative ones; changes made while pending are not
      // another cause's change.
      // An unedited length is the restored record's own; an edit that
      // `resizable` no longer allows was discarded with its field.
      const durationDraft =
        state.durationEdited && isResizable(entry.event)
          ? {}
          : durationFields(entry.event)
      const choiceGone = choiceLeft(state)
      const resourceDraft =
        state.resourceEdited && isReassignable(entry.event) && !choiceGone
          ? {}
          : resourceFields(entry.event)
      // An unedited start is retried as the authoritative instant, so its
      // fields must not keep showing the start that was requested.
      const startMoved =
        state.untouched &&
        state.requested !== undefined &&
        instantMs(state.requested) !== entry.startMs
      const next: SchedulerEditorState = {
        ...state,
        ...durationDraft,
        ...resourceDraft,
        phase: 'editing',
        requested: undefined,
        error: reason,
        seenStartMs: entry.startMs,
        seenEndMs: entry.endMs,
        seenResourceId: resourceOf(entry.event)?.id,
        title: entry.event.title,
      }
      editor.value = startMoved
        ? classify(
            {
              ...next,
              ...draftFor(entry.event.start),
              typed: undefined,
              occurrence: undefined,
              dateKey: state.dateKey + 1,
            },
            entry.event,
          )
        : next
      announce(reason)
      if (choiceGone) announce(messages.value.reviewDraft)
      return
    }
    if (entry) {
      // A late rejection stays on the event until its next request.
      lateErrors.value = withEntry(lateErrors.value, id, reason)
    }
    announce(reason)
  }

  /** Cancel while editing, Close while pending: a request stays outstanding. */
  function dismissEditor(): void {
    const state = editor.value
    if (!state) return
    if (layout.value.entryById.has(state.eventId)) {
      closeEditor({ kind: 'event', id: state.eventId })
      return
    }
    // A pending editor whose event left the shown set (spec S15).
    const position = remembered.get(state.eventId)
    remembered.delete(state.eventId)
    closeEditor(
      position
        ? recoveryTarget(position, layout.value, options.view())
        : { kind: 'surface' },
    )
    announce(messages.value.noLongerShown(state.title))
  }

  // ---- Drawing -----------------------------------------------------------------------

  const draw = useSchedulerDraw({
    layout,
    days,
    resources: resourceColumns,
    resourceIds,
    timeZone,
    surface: options.surface,
    head: options.head,
    view: options.view,
    snapMinutes: () => snapMinutes(),
    startCreate: options.startCreate,
    begin: () => {
      if (dragActive() || editor.value || isDisposed()) return false
      // A pending press whose release never arrived is replaced.
      cancelDrag()
      return true
    },
  })

  // ---- Dragging ----------------------------------------------------------------------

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
  /*
   * A dragged event whose row held focus and left the shown set: the focus
   * watcher announces `noLongerShown` with its recovery and appends
   * `moveCanceled` (`resizeCanceled` for the end edge) for it, so the
   * removal is announced once.
   */
  let removedDuringDrag: {
    readonly id: SchedulerEventId
    readonly gesture: SchedulerDragState['gesture']
  } | null = null

  /** What a discarded drag appends: `moveCanceled`, or `resizeCanceled` for the end edge. */
  function canceledText(gesture: SchedulerDragState['gesture']): string {
    return gesture === 'resize'
      ? messages.value.resizeCanceled
      : messages.value.moveCanceled
  }

  const snapMinutes = () => {
    const value = options.snapMinutes()
    return SNAP_STEPS.has(value) ? value : 15
  }

  /*
   * An editable, non-pending, shown event in the grid whose drag range
   * is not empty has one drag target: its whole body (spec "Targets").
   */
  function hasDragTarget(entry: SchedulerEntry<TEvent>): boolean {
    return (
      options.view() !== 'agenda' &&
      isEditable(entry.event) &&
      !outstanding.value.has(entry.id) &&
      dragBounds(layout.value, entry.startMs, entry.endMs) !== undefined
    )
  }

  function dragStyle(
    entry: SchedulerEntry<TEvent>,
  ): Readonly<Record<string, string>> | undefined {
    return hasDragTarget(entry) ? DRAG_STYLE : undefined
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
      return snapInDays(
        days.value,
        layout.value,
        { startMs, endMs, resize },
        { columns: travel.columns, minutes: hours * 60 },
        snapMinutes(),
        timeZone.value,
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
    return state.gesture === 'move' && isReassignable(event)
      ? (resourceColumns.value?.[
          schedule.value.columnOf(event) + travel.columns
        ] ?? own)
      : own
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

  /** Ends any drag or drawing silently: no request, no announcement. */
  function cancelDrag(): void {
    draw.cancel()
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
      if (layout.value.entryById.has(state.eventId)) focusRow(state.eventId)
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
    const requestReschedule = options.requestReschedule()
    if (!requestReschedule) return
    issueRequest(
      entry.event,
      withResource(
        resize
          ? // The start is kept as the exact authoritative instant.
            buildSchedulerRequest(
              entry.event,
              entry.event.start,
              timeZone.value,
              previewMs - entry.startMs,
            )
          : buildSchedulerRequest(
              entry.event,
              fromAbsolute(previewMs, timeZone.value),
              timeZone.value,
            ),
        entry.event,
        resourceId,
      ),
      requestReschedule,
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
    if (dragActive() || editor.value || isDisposed()) return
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
        activeId.value = id
        const row = eventElement(id)
        if (row && activeDocument()?.activeElement !== row) {
          row.focus({ preventScroll: true })
        }
        updatePreview()
      },
      onMove: follow,
      onFinish: (result) => {
        finishDrag(result, toTravel)
      },
    })
  }

  /*
   * Bound on every event body with a drag target so the browser does not
   * treat touch over it as passive scrolling; it blocks scrolling only while
   * a drag is active.
   */
  function onRowTouchMove(event: TouchEvent): void {
    if (dragActive() && event.cancelable) event.preventDefault()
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
    [
      layout,
      () => options.view(),
      dragReassignable,
      bound,
      dragEditable,
      dragResizable,
    ],
    (
      [current, view, reassignable],
      [previous, previousView, previouslyReassignable],
    ) => {
      const state = drag.value
      if (!state) return
      if (view !== previousView) {
        // A change of the view cancels without an announcement.
        cancelDrag()
        return
      }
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
   * What another cause changed on an event since `startMs`, `endMs` and
   * `resourceId` were seen, or `undefined` when all are the same. Supplying
   * `resources` or taking them away changes no event.
   */
  function changeText(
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
      const heldFocus = captureFocus()?.id === state.eventId
      cancelDrag()
      if (!active) return true
      if (heldFocus) {
        removedDuringDrag = { id: state.eventId, gesture: state.gesture }
      } else {
        announce(messages.value.noLongerShown(state.title))
        announce(canceledText(state.gesture))
      }
      return true
    }
    const change = changeText(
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
    const interval = buildSchedulerRequest(
      entry.event,
      resize ? entry.event.start : fromAbsolute(startMs, timeZone.value),
      timeZone.value,
      endMs - startMs,
    ).proposed
    const resource = resourceById(state.previewResourceId)
    return {
      id: entry.id,
      interval,
      startMs,
      endMs,
      resource,
      overlaps: overlapTitles(entry.event, interval, resource?.id),
    }
  })

  /** Titles of what an event would overlap at a proposed time and resource. */
  function overlapTitles(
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

  function previewOf(id: SchedulerEventId): SchedulerDragPreview | undefined {
    const preview = dragPreview.value
    return preview?.id === id ? preview : undefined
  }

  /**
   * The parts of an interval that the grid shows, by column. In resource
   * columns, one without a resource is in all of them.
   */
  function placesOf(
    interval: SchedulerInterval,
    resourceId?: SchedulerResourceId,
  ): readonly (Omit<SchedulerDayPiece, 'column'> & { column?: number })[] {
    if (days.value) {
      return dayPieces(
        days.value,
        instantMs(interval.start),
        instantMs(interval.end),
      )
    }
    const place = clipToRange(layout.value, interval)
    if (!place) return []
    return (
      resourceColumns.value?.flatMap(({ id }, column) =>
        id === (resourceId ?? id) ? [{ ...place, column }] : [],
      ) ?? [place]
    )
  }

  /** The resource that an event shows: the proposed one while it is dragged. */
  const shownResource = ({ id, event }: SchedulerEntry<TEvent>) =>
    previewOf(id)?.resource ?? resourceOf(event)

  /*
   * The blocks of an event, at its preview while it is dragged. The first one
   * is its row, and the others go on in later day columns. Lanes do not change
   * during a drag (spec "Preview").
   */
  function piecesOf(entry: SchedulerEntry<TEvent>): SchedulerPiece[] {
    const preview = previewOf(entry.id)
    const { lane, lanes } =
      columnEntries.value
        ?.find((entries) => entries.has(entry.id))
        ?.get(entry.id) ?? entry
    return placesOf(
      preview?.interval ?? entry.event,
      shownResource(entry)?.id,
    ).map((place) => {
      const own = preview
        ? undefined
        : columnEntries.value?.[place.column ?? 0]?.get(entry.id)
      return { ...place, lane: own?.lane ?? lane, lanes: own?.lanes ?? lanes }
    })
  }

  /** Overlap titles of the shown times, or of the preview while dragged. */
  function overlapsOf(entry: SchedulerEntry<TEvent>): readonly string[] {
    return previewOf(entry.id)?.overlaps ?? entry.overlaps
  }

  const isPreviewing = (id: SchedulerEventId) => previewOf(id) !== undefined

  /** `resize` while the event's end is dragged (`data-gesture`). */
  function previewGesture(id: SchedulerEventId): 'resize' | undefined {
    return isPreviewing(id) && drag.value?.gesture === 'resize'
      ? 'resize'
      : undefined
  }

  // ---- Record changes ----------------------------------------------------------------

  /*
   * Tracks the editor's own event: another cause's time change, removal,
   * and becoming read-only (spec "State model"). Changes while the event's
   * own request is outstanding are rendered but never announced.
   */
  /*
   * `layoutSchedule` does not read `editable`, so making the open editor's
   * record read-only in place would not recompute the layout. Track it too.
   */
  const editorEditable = computed(() => {
    const state = editor.value
    const event = state
      ? layout.value.entryById.get(state.eventId)?.event
      : undefined
    return event ? isEditable(event) : undefined
  })

  watch(
    [layout, bound, timeZone, editorEditable],
    ([current, , zone], [previous, , previousZone]) => {
      // A late rejection is dropped with its event.
      if (
        [...lateErrors.value.keys()].some((id) => !current.entryById.has(id))
      ) {
        const next = new Map(lateErrors.value)
        for (const id of next.keys()) {
          if (!current.entryById.has(id)) next.delete(id)
        }
        lateErrors.value = next
      }

      const state = editor.value
      if (!state) return
      const entry = current.entryById.get(state.eventId)
      if (state.phase === 'pending') {
        if (!entry && !remembered.has(state.eventId)) {
          // Stays open in its pending state; the outcome decides (spec S15).
          const position = rememberPosition(previous, state.eventId)
          if (position) remembered.set(state.eventId, position)
        } else if (entry) {
          remembered.delete(state.eventId)
        }
        const requested = state.requested
        const record =
          entry?.event ??
          outstanding.value.get(state.eventId)?.event ??
          findRecord(state.eventId)
        if (zone !== previousZone && requested && record) {
          // The fields show the requested start; a zone change rewrites them
          // and keeps that instant (spec "Display zone"), so Save after a
          // rejection proposes the same instant again, even when the outcome
          // settled in the same tick as the zone change.
          editor.value = draftAt(state, requested, record)
        }
        return
      }
      if (!entry) {
        // The editor owned focus: recover against the order before the update.
        const position = rememberPosition(previous, state.eventId)
        closeEditor(
          position
            ? recoveryTarget(position, current, options.view())
            : { kind: 'surface' },
        )
        announce(messages.value.noLongerShown(state.title))
        announce(messages.value.moveCanceled)
        return
      }
      if (!isEditable(entry.event)) {
        closeEditor({ kind: 'event', id: state.eventId })
        announce(messages.value.noLongerEditable(entry.event.title))
        return
      }
      let next: SchedulerEditorState =
        entry.event.title === state.title
          ? state
          : { ...state, title: entry.event.title }
      const change = changeText(
        entry,
        state.seenStartMs,
        state.seenEndMs,
        state.seenResourceId,
      )
      const seenResourceId = resourceOf(entry.event)?.id
      if (seenResourceId !== state.seenResourceId) {
        next = { ...next, seenResourceId }
        if (!next.resourceEdited) {
          next = { ...next, ...resourceFields(entry.event) }
        }
      }
      if (change !== undefined) {
        // Another cause changed the times or the resource (spec S14). The
        // start, the length and the resource are separate drafts: each
        // unedited one follows the change, and each edited one is kept (spec
        // "Changing the length").
        next = { ...next, seenStartMs: entry.startMs, seenEndMs: entry.endMs }
        if (state.untouched) {
          next = classify(
            untouchedState(
              {
                eventId: state.eventId,
                error: state.error,
                title: entry.event.title,
                dateKey: state.dateKey,
              },
              entry.event,
              state,
            ),
            entry.event,
          )
        } else if (zone !== previousZone) {
          // An edited start is kept; when the zone changed in the same
          // update, it is rewritten in the new zone like any other change
          // of zone, so its fields never show old-zone readings.
          next = rewriteForZone(next, entry.event, previousZone)
        }
        if (!next.durationEdited) {
          next = { ...next, ...durationFields(entry.event) }
        }
        announce(change)
      } else if (zone !== previousZone) {
        next = rewriteForZone(next, entry.event, previousZone)
      }
      const choiceGone = choiceLeft(next)
      if (choiceGone) next = { ...next, ...resourceFields(entry.event) }
      if (
        choiceGone ||
        (change !== undefined &&
          (!state.untouched || state.durationEdited || state.resourceEdited))
      ) {
        announce(messages.value.reviewDraft)
      }
      if (next !== state) editor.value = next
    },
  )

  /*
   * Display-zone change in an open editor (spec "Display zone"): an
   * untouched draft follows the authoritative start; an edited, valid draft
   * keeps its instant and is rewritten in the new zone; an incomplete or
   * invalid draft keeps its text, is classified again in the new zone, and
   * is checked again at the next Save.
   */
  function rewriteForZone(
    state: SchedulerEditorState,
    event: SchedulerEvent,
    previousZone: string,
  ): SchedulerEditorState {
    if (options.uncommittedDate()) {
      // Date text the picker could not commit is an edit (see save), and the
      // draft it leaves is invalid: keep every field as typed, so the Date
      // field is not re-created and its text survives, and classify the
      // reading again in the new zone. Save checks it again.
      return classify({ ...state, untouched: false }, event)
    }
    if (state.untouched) {
      return classify(
        untouchedState(
          {
            eventId: state.eventId,
            error: state.error,
            title: state.title,
            dateKey: state.dateKey,
          },
          event,
          state,
        ),
        event,
      )
    }
    const instant = draftInstant(state, previousZone)
    // An incomplete or invalid draft keeps its text; its reading is
    // classified again in the new zone, so a repeated or skipped reading
    // shows the new zone's occurrences or gap rather than the old ones.
    if (!instant) return classify(state, event)
    return draftAt(state, instant, event)
  }

  /*
   * The draft fields for one instant in the current display zone, classified,
   * with the occurrence that names that instant when its reading is repeated.
   * Used for a valid draft and for a pending editor's requested start, so a
   * zone change never changes the instant the fields stand for.
   */
  function draftAt(
    state: SchedulerEditorState,
    instant: ZonedDateTime,
    event: SchedulerEvent,
  ): SchedulerEditorState {
    const draft = draftFor(instant)
    const rewritten: SchedulerEditorState = {
      ...state,
      date: draft.date,
      timeText: draft.timeText,
      typed: undefined,
      occurrence: undefined,
      dateKey: state.dateKey + 1,
    }
    const classified = classify(rewritten, event)
    if (classified.typed?.kind === 'repeated') {
      return {
        ...classified,
        occurrence:
          classified.typed.first.compare(instant) === 0 ? 'first' : 'second',
      }
    }
    return classified
  }

  /** The instant an edited draft names in a zone, if it names exactly one. */
  function draftInstant(
    state: SchedulerEditorState,
    zone: string,
  ): ZonedDateTime | undefined {
    if (state.date === null) return undefined
    const time = parseTime(state.timeText.trim())
    if (!time) return undefined
    const typed = classifyTypedTime(
      state.date,
      time.set({ second: 0, millisecond: 0 }),
      zone,
    )
    if (typed.kind === 'unique') return typed.instant
    if (typed.kind === 'repeated' && state.occurrence) {
      return state.occurrence === 'first' ? typed.first : typed.second
    }
    return undefined
  }

  // ---- Editor derived state -----------------------------------------------------------

  const editorEntry = computed(() => {
    const state = editor.value
    return state ? layout.value.entryById.get(state.eventId) : undefined
  })

  /** The record the editor names: shown, or remembered while pending. */
  const editorRecord = computed<TEvent | undefined>(() => {
    const state = editor.value
    if (!state) return undefined
    return (
      editorEntry.value?.event ??
      outstanding.value.get(state.eventId)?.event ??
      findRecord(state.eventId)
    )
  })

  /** Whether the editor shows the Duration field (spec "Changing the length"). */
  const editorResizable = computed(() => {
    const event = editorRecord.value
    return event ? isResizable(event) : false
  })

  /** The same for the Resource field (spec "Resource columns"). */
  const editorReassignable = computed(() => {
    const event = editorRecord.value
    return event ? isReassignable(event) : false
  })

  /*
   * When `resizable` or `reassignable` stops allowing the event, the field and
   * any edit in it go away and the start is kept. Focus in the field moves to
   * Start time, so it is not left on a removed control.
   */
  function dropField(
    allowed: boolean,
    field: string,
    own: (
      state: SchedulerEditorState,
      event: TEvent,
    ) => Partial<SchedulerEditorState>,
  ): void {
    const state = editor.value
    const event = editorRecord.value
    // Also while pending: the request already made is unchanged, but the
    // draft a rejection returns to must not keep the discarded edit.
    if (allowed || !state || !event) return
    const active = activeDocument()?.activeElement
    const inField =
      active instanceof HTMLElement &&
      active.closest(`[data-scheduler-part="${field}-field"]`) !== null
    editor.value = { ...state, ...own(state, event) }
    // A pending editor's fields are disabled, so focus is on its buttons.
    if (inField && state.phase === 'editing') focusField('time')
  }
  watch(editorResizable, (allowed) => {
    dropField(allowed, 'duration', (state, event) => ({
      ...durationFields(event),
      errors: { ...state.errors, duration: undefined },
    }))
  })
  watch(editorReassignable, (allowed) => {
    dropField(allowed, 'resource', (_, event) => resourceFields(event))
  })

  /** The proposed interval while the draft names one instant and a usable length. */
  const draftProposal = computed<SchedulerInterval | undefined>(() => {
    const state = editor.value
    const event = editorRecord.value
    if (!state || !event) return undefined
    if (state.phase === 'pending') {
      return outstanding.value.get(state.eventId)?.request.proposed
    }
    const instant = state.untouched
      ? inZone(event.start, timeZone.value)
      : draftInstantFromTyped(state)
    if (!instant) return undefined
    // An unedited length is the event's exact one, which follows changes.
    const durationMs =
      state.durationEdited && editorResizable.value
        ? state.durationMs
        : exactDuration(event)
    if (durationMs === undefined) return undefined
    return buildSchedulerRequest(event, instant, timeZone.value, durationMs)
      .proposed
  })

  function draftInstantFromTyped(
    state: SchedulerEditorState,
  ): ZonedDateTime | undefined {
    const typed = state.typed
    if (!typed || typed.kind === 'skipped') return undefined
    if (typed.kind === 'unique') return typed.instant
    if (!state.occurrence) return undefined
    return state.occurrence === 'first' ? typed.first : typed.second
  }

  const draftOverlapTitles = computed<string[]>(() => {
    const proposal = draftProposal.value
    const event = editorRecord.value
    if (!proposal || !event) return []
    return overlapTitles(event, proposal, editor.value?.resourceId)
  })

  /*
   * The proposed interval while its start is outside `range` (spec "When the
   * note appears"). While pending it reads the editor's own requested start:
   * settlement removes the outstanding request before the next render, and an
   * optimistic update can make the authoritative start equal to it.
   */
  const draftOutsideRange = computed<SchedulerInterval | undefined>(() => {
    const state = editor.value
    const event = editorRecord.value
    if (!state || !event) return undefined
    let proposed = draftProposal.value
    if (state.phase === 'pending') {
      // A request for only a new length proposes no other start.
      if (state.untouched) return undefined
      proposed = state.requested
        ? buildSchedulerRequest(event, state.requested, timeZone.value).proposed
        : undefined
    } else if (proposed?.start.compare(event.start) === 0) {
      // Save would request nothing.
      return undefined
    }
    return proposed &&
      startsOutsideRange(layout.value, instantMs(proposed.start))
      ? proposed
      : undefined
  })

  /** The note's text while it applies; the editor renders and announces it. */
  const draftNote = computed(() => {
    const proposed = draftOutsideRange.value
    return proposed
      ? messages.value.draftOutsideRange(proposed, format.value)
      : undefined
  })

  /*
   * The status element never keeps a note that no longer applies: a screen
   * reader that reads through the dialog would find it. Emptying it is not
   * announced, and a later message there is left alone.
   */
  watch(draftNote, (note) => {
    if (statusNote === null || statusNote.note === note) return
    if (editorStatus.value === statusNote.text) editorStatus.value = ''
    statusNote = null
  })

  /** The typed time named by the occurrence field, for its label. */
  const occurrenceTime = computed<Time | undefined>(() => {
    const typed = editor.value?.typed
    if (typed?.kind !== 'repeated') return undefined
    const wall = toCalendarDateTime(typed.first)
    return toTime(wall)
  })

  // ---- Focus continuity, recovery and view changes ---------------------------------------

  interface CapturedFocus {
    readonly kind: 'event' | 'surface' | 'day'
    readonly id: SchedulerEventId | undefined
    readonly element: HTMLElement
    readonly inContent: boolean
    readonly view: SchedulerView
  }

  let captured: CapturedFocus | null = null

  /*
   * Which events show a Reschedule button. `layoutSchedule` does not read
   * `editable`, so a focused button that goes away without a time change
   * (`editable` set in place, or `requestReschedule` unbound) is tracked here.
   */
  const rescheduleButtons = computed(() =>
    layout.value.entries.map((entry) => isEditable(entry.event)).join(),
  )

  function captureFocus(): CapturedFocus | null {
    const root = options.root.value
    const active = activeDocument()?.activeElement
    if (!root || !(active instanceof HTMLElement) || !root.contains(active)) {
      return null
    }
    const view = options.view()
    const owner = active.closest<HTMLElement>(
      '[data-part="row"][data-event-id], [data-part="item"][data-event-id]',
    )
    const id = owner?.dataset['eventId']
    if (owner && id !== undefined) {
      const isButton =
        active.dataset['part'] === 'reschedule-button' ||
        active.dataset['part'] === 'select-button'
      return {
        kind: 'event',
        id,
        element: active,
        inContent: active !== owner && !isButton,
        view,
      }
    }
    if (active.closest('[data-part="day"]')) {
      return {
        kind: 'day',
        id: undefined,
        element: active,
        inContent: false,
        view,
      }
    }
    if (active === options.surface.value) {
      return {
        kind: 'surface',
        id: undefined,
        element: active,
        inContent: false,
        view,
      }
    }
    return null
  }

  watch(
    [layout, () => options.view(), rescheduleButtons],
    () => {
      captured = captureFocus()
    },
    { flush: 'pre' },
  )

  watch(
    [layout, () => options.view(), rescheduleButtons],
    ([current, view], [previous, previousView]) => {
      const focus = captured
      captured = null
      const removedDrag = removedDuringDrag
      removedDuringDrag = null
      const removedActive =
        activeId.value !== null &&
        !current.entryById.has(activeId.value) &&
        previous.entryById.has(activeId.value)
      if (removedActive && activeId.value !== null) {
        // Focus elsewhere: removal only updates the remembered row.
        const position = rememberPosition(previous, activeId.value)
        const target = position
          ? recoveryTarget(position, current, 'timeline')
          : undefined
        activeId.value = target?.kind === 'event' ? target.id : null
      }
      // The editor owns focus while it is open.
      if (!focus || editor.value) return
      if (view !== previousView) {
        // View change (spec "Focus behavior").
        if (focus.kind === 'event' && focus.id !== undefined) {
          if (current.entryById.has(focus.id)) {
            const target = focusTargetOf(focus.id)
            if (target) {
              if (view !== 'agenda') activeId.value = focus.id
              focusAndReveal(target)
            }
          }
          return
        }
        const target =
          view !== 'agenda'
            ? (tabTargetElement() ?? options.surface.value)
            : options.surface.value
        if (target) focusAndReveal(target)
        return
      }
      if (
        focus.kind === 'surface' &&
        view !== 'agenda' &&
        previous.entries.length === 0 &&
        current.entries.length > 0
      ) {
        // The empty grid was the Tab stop and held focus. Rows replace it as
        // the stop and the grid loses its tabindex, so focus follows the new
        // roving stop (spec "Entry"); left on the grid, the row keys would
        // have no target. Nothing was removed, so nothing is announced.
        const target = tabTargetElement()
        if (target) focusAndReveal(target)
        return
      }
      if (focus.kind !== 'event' || focus.id === undefined) return
      if (current.entryById.has(focus.id)) {
        // Focus continuity by ID: a reorder, time change or read-only event
        // can recreate, detach or remove the focused element.
        if (focus.inContent && focus.element.isConnected) {
          if (activeDocument()?.activeElement !== focus.element) {
            focusAndReveal(focus.element)
          }
          return
        }
        const owner = eventElement(focus.id)
        const target =
          focus.element.isConnected && owner?.contains(focus.element)
            ? focus.element
            : focusTargetOf(focus.id)
        if (target && activeDocument()?.activeElement !== target) {
          focusAndReveal(target)
        }
        return
      }
      // An event that held focus left: recover once, against the old order.
      const position = rememberPosition(previous, focus.id)
      const title = previous.entryById.get(focus.id)?.event.title ?? focus.id
      const target = resolveTarget(
        position
          ? recoveryTarget(position, current, view)
          : { kind: 'surface' },
      )
      if (target) {
        const id = target.dataset['eventId']
        if (view !== 'agenda' && id !== undefined) activeId.value = id
        focusAndReveal(target)
      }
      announce(messages.value.noLongerShown(title))
      // A drag of that event was discarded (spec "Removal mid-drag").
      if (removedDrag?.id === focus.id) {
        announce(canceledText(removedDrag.gesture))
      }
    },
    { flush: 'post' },
  )

  // ---- Slot props and text ---------------------------------------------------------------

  /** With `day`, the text under that date's heading: it leaves out this date. */
  const intervalText = (interval: SchedulerInterval, day?: CalendarDate) =>
    day === undefined
      ? format.value.interval(interval)
      : formatters.value.dayInterval(interval, day)

  /** The date that a day column's heading names, when there are several. */
  function columnDate(column = -1): CalendarDate | undefined {
    const columns = days.value?.columns ?? []
    return columns.length > 1 ? columns[column]?.date : undefined
  }

  /**
   * The Time cell text: the proposed times while the event is dragged (spec
   * "Preview"). `day` is as for `intervalText`.
   */
  function timeText(entry: SchedulerEntry<TEvent>, day?: CalendarDate): string {
    const interval = previewOf(entry.id)?.interval ?? entry.event
    return messages.value.eventTime(
      intervalText(interval, day),
      format.value.duration(interval),
    )
  }

  /** Pending text while a request is outstanding, otherwise a late rejection. */
  function statusText(id: SchedulerEventId): string | undefined {
    if (outstanding.value.has(id)) return messages.value.pending
    return lateErrors.value.get(id)
  }

  function slotProps(
    entry: SchedulerEntry<TEvent>,
    view: SchedulerView,
  ): SchedulerEventSlotProps<TEvent> {
    return {
      event: entry.event,
      view,
      preview: view !== 'agenda' ? previewOf(entry.id)?.interval : undefined,
      resource: shownResource(entry),
      overlaps: view !== 'agenda' ? overlapsOf(entry) : entry.overlaps,
      selected: isSelected(entry.id),
      pending: outstanding.value.has(entry.id),
      rescheduleError: lateErrors.value.get(entry.id),
    }
  }

  // ---- Exposed ---------------------------------------------------------------------------

  function focusEvent(id: SchedulerEventId): boolean {
    if (editor.value || dragActive() || !layout.value.entryById.has(id)) {
      return false
    }
    const target = focusTargetOf(id)
    if (!target) return false
    if (options.view() !== 'agenda') activeId.value = id
    focusAndReveal(target)
    return true
  }

  /*
   * Moves only the current view's own scroll surface. `scrollIntoView` would
   * also scroll the page to a scheduler below the fold.
   */
  function scrollToTime(instant: ZonedDateTime): boolean {
    const { validRange, startMs, endMs } = layout.value
    const ms = instantMs(instant)
    if (!validRange || !(ms >= startMs && ms < endMs) || dragActive()) {
      return false
    }
    const surface = options.surface.value
    if (!surface) return true
    let anchor: HTMLElement | null
    let offset = 0
    const place = days.value && placeInDays(days.value, ms)
    if (options.view() !== 'agenda') {
      anchor = childPart(surface, 'axis')
      const hours = place ? place.offset / 60 : (ms - startMs) / HOUR_MS
      offset = hours * measureHourSize(surface)
    } else {
      const day = toCalendarDate(inZone(instant, timeZone.value)).toString()
      anchor = childPart(dayElement(day), 'day-heading')
    }
    if (anchor) {
      // Whole pixels: WebKit drops a fraction, which would stop 1px short.
      surface.scrollTop = Math.round(
        surface.scrollTop +
          anchor.getBoundingClientRect().top +
          offset -
          surface.getBoundingClientRect().top -
          surface.clientTop,
      )
    }
    if (place) {
      // The first column is beside the hour labels when nothing is scrolled.
      const sides = measureColumns(options.head.value, surface)
      surface.scrollLeft = Math.round(
        (sides[place.column]?.left ?? 0) - (sides[0]?.left ?? 0),
      )
    }
    return true
  }

  onBeforeUnmount(() => {
    // Outstanding outcomes are ignored after unmount, and a drag releases
    // its listeners, capture and auto-scroll without a request.
    lifecycle.disposed = true
    cancelDrag()
  })

  return {
    messages,
    format,
    timeZone,
    layout,
    bound,
    isEditable,
    selectable,
    isSelected,
    toggleSelection,
    editor,
    editorEntry,
    editorRecord,
    editorResizable,
    editorReassignable,
    setDraftResource,
    draftProposal,
    draftOverlapTitles,
    draftNote,
    occurrenceTime,
    outstanding,
    lateErrors,
    rootStatus,
    editorStatus,
    fieldFocusRequests,
    tabTargetId,
    onRowFocus,
    onRowKeydown,
    onRowClick,
    onRowPointerDown,
    onRowTouchMove,
    drawable: draw.enabled,
    drawnInterval: draw.interval,
    drawnContext: draw.context,
    onSurfacePointerDown: draw.onPointerDown,
    onSurfaceContextMenu: draw.onContextMenu,
    onRowContextMenu,
    dragStyle,
    resources,
    resourceById,
    resourceColumns,
    shownResource,
    unknownResources: computed(() => schedule.value.unknown),
    days,
    placesOf,
    piecesOf,
    overlapsOf,
    isPreviewing,
    previewGesture,
    hasEndEdge,
    openReschedule,
    setDraftDate,
    setDraftTimeText,
    onTimeBlur,
    setDraftDurationText,
    onDurationBlur,
    setOccurrence,
    save,
    dismissEditor,
    editorReturnElement,
    focusEvent,
    scrollToTime,
    announce,
    intervalText,
    columnDate,
    timeText,
    statusText,
    slotProps,
  }
}
