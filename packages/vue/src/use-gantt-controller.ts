import {
  applyGanttChanges,
  buildGanttHierarchy,
  checkGanttDependencies,
  deriveGanttEditIntent,
  effectiveGanttSchedule,
  isSameGanttSchedule,
  isValidGanttRange,
  setGanttTask,
  type GanttChange,
  type GanttHierarchy,
  type GanttProject,
  type GanttRowEntry,
  type GanttDependencyEdge,
  type GanttEditRequest,
  type GanttRange,
  type GanttSchedule,
  type GanttScheduledDates,
  type GanttTask,
  type GanttTaskError,
  type GanttTaskId,
} from '@ghostvue/core/gantt'
import { CalendarDate } from '@internationalized/date'
import { computed, nextTick, onScopeDispose, shallowRef, watch } from 'vue'

import {
  countFullyVisibleDataGridRows,
  intersectDataGridRanges,
  type DataGridVerticalRange,
} from './data-grid-navigation'
import { createGanttId } from './gantt-change-model'
import type { GanttFeatureHooks } from './gantt-features'
import {
  buildDependencyLines,
  canDragAtScale,
  countWorkingDays,
  createGanttDateFormatter,
  drawnDates,
  edgeDay,
  findNonWorkingDays,
  gesturePreview,
  gestureTargets,
  hiddenInAncestor,
  rangeDays,
  layoutBar,
  layoutConnectors,
  nearestEdge,
  nonWorkingRuns,
  progressFill,
  readBaseline,
  readProgress,
  recoveryTarget,
  resolveGanttMessages,
  snapDayOffset,
  timelineLabels,
  visibleGanttRows,
  type GanttBarLayout,
  type GanttConnectorLayout,
  type GanttDependencyLine,
  type GanttGestureTargets,
} from './gantt-model'
import type {
  GanttDateFormatter,
  GanttDependencyDraft,
  GanttDirection,
  GanttGestureKind,
  GanttMessages,
  GanttRowWindow,
  GanttSelectionMode,
  GanttTaskSlotProps,
  GanttTimeScale,
  GhostGanttProps,
} from './ghost-gantt'
import {
  startPointerDragSession,
  type PointerDragPoint,
  type PointerDragSession,
  type PointerDragZone,
} from './pointer-drag-session'
import { followScreenShift, type ScreenShift } from './screen-shift'
import { isImeComposing } from './is-ime-composing'
import { resolveTextDirection } from './text-direction'
import { useControllableState } from './use-controllable-state'
import { useGanttRequests } from './use-gantt-requests'
import type { ConnectableGanttRowWindow } from './use-ghost-gantt-row-window'

/*
 * Internal state, focus, and keyboard layer behind GhostGanttRoot and its parts
 * (docs/components/gantt-spec.md). Not exported (D8): the public way in is
 * `useGhostGantt`.
 *
 * The chart is one scroll surface, the view. In it are the treegrid, which holds
 * all text and the focus, and the timeline, which holds a lane for each row with
 * its bar. Rows and lanes are mounted from the same list and have the same height.
 *
 * Interaction states (spec "State model"): navigation, editing one task ID
 * in the Edit dates dialog, or a pointer or touch gesture (pending or
 * active) on one task ID. Only one is active at a time. The DOM mechanics of
 * a gesture live in the shared `pointer-drag-session.ts`
 * (docs/plans/pointer-drag-session.md); this layer measures the day width
 * and the auto-scroll zone, snaps the reported pixels to day offsets in the
 * chart's direction, previews them, and emits the request.
 *
 * Focus is moved only by a user action on the chart, by `focusTask`, or to
 * restore focus that was inside the chart (a row or the editor) before an
 * update. An update never moves focus into the chart from elsewhere.
 */

export interface GanttControllerOptions {
  /** The data of the application. */
  project: () => GanttProject
  requestChange: () => GhostGanttProps['requestChange']
  features: () => readonly GanttFeatureHooks[]
  linkHandles: () => boolean | undefined
  /** A person drew a link, and `requestChange` is asked for it. */
  onLinkDrawn: () => void
  range: () => GanttRange
  timeScale: () => GanttTimeScale
  /** `isNonWorkingDay` threw. The date counts as worked. */
  onNonWorkingDayError: (error: unknown) => void
  expanded: () => readonly GanttTaskId[] | undefined
  defaultExpanded: () => readonly GanttTaskId[] | 'all'
  selected: () => readonly GanttTaskId[] | undefined
  defaultSelected: () => readonly GanttTaskId[] | undefined
  selectionMode: () => GanttSelectionMode
  taskErrors: () => readonly GanttTaskError[]
  locale: () => string
  dir: () => GanttDirection | undefined
  messages: () => Partial<GanttMessages> | undefined
  onEditRequest: (request: GanttEditRequest) => void
  rowWindow: () => GanttRowWindow | undefined
  startDependency: () => ((link: GanttDependencyDraft) => void) | undefined
  onUpdateExpanded: (expanded: GanttTaskId[]) => void
  onUpdateSelected: (selected: GanttTaskId[]) => void
  /** SSR-stable ID that marks this chart's editor content. */
  editorKey: () => string
}

/** Which date fields the editor shows. */
export type GanttEditorFieldSet = 'span' | 'milestone'

/** An editor field name, matching `GanttMessages['dateRequired']`. */
export type GanttEditorField = 'start' | 'finish' | 'date'

export interface GanttEditorState {
  readonly taskId: GanttTaskId
  readonly fields: GanttEditorFieldSet
  /** Authoritative schedule the draft was last reset from. */
  readonly baseline: GanttSchedule
}

/** A pointer or touch gesture on one task (spec "State model"). */
export interface GanttGestureState {
  readonly taskId: GanttTaskId
  /** `link` draws a dependency and changes no dates. */
  readonly kind: GanttGestureKind | 'link'
  readonly pointerType: string
  /** Pending until the movement threshold or touch hold; then active. */
  readonly phase: 'pending' | 'active'
  /** Authoritative schedule at the press. A different schedule cancels. */
  readonly origin: GanttSchedule
  /** The day of the press, while a task without dates gets its first ones. */
  readonly drawnFrom?: CalendarDate
}

/** What the chart renders in the place of one or more rows. */
export interface GanttMountedRow {
  readonly key: string
  /** Not set for the space of rows that are not mounted. */
  readonly entry?: GanttRowEntry | undefined
  /** Position among the rows that are not collapsed. */
  readonly index: number
  /** Height of the space in pixels. */
  readonly size?: number
}

/** The row under the pointer that a drawn link would end at. */
export interface GanttLinkTarget {
  readonly taskId: GanttTaskId
  readonly edge: GanttDependencyEdge
}

/** Preview dates of the active gesture's task. */
export interface GanttPreview {
  readonly taskId: GanttTaskId
  readonly dates: GanttScheduledDates
}

/*
 * Behavioral inline styles of a bar with gesture targets (spec "Rendering and
 * customization"): scrolling stays available before activation, a long press
 * selects no text and opens no callout. Not theming hooks.
 */
export const GESTURE_STYLE: Readonly<Record<string, string>> = {
  'touch-action': 'pan-x pan-y',
  'user-select': 'none',
  '-webkit-user-select': 'none',
  '-webkit-touch-callout': 'none',
}

const NO_TARGETS: GanttGestureTargets = {
  move: false,
  start: false,
  finish: false,
}

type ElementRef = (value: unknown) => void

/* Accepts native elements and component instances (their root element). */
function toElement(value: unknown): HTMLElement | null {
  if (typeof HTMLElement === 'undefined' || !value) return null
  if (value instanceof HTMLElement) return value
  const root = (value as { $el?: unknown }).$el
  return root instanceof HTMLElement ? root : null
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

const activeDocument = () => (typeof document === 'undefined' ? null : document)

function clipsContent(element: Element): boolean {
  return getComputedStyle(element).overflowY !== 'visible'
}

function innerVerticalRange(element: Element): DataGridVerticalRange {
  const top = element.getBoundingClientRect().top + element.clientTop
  return { top, bottom: top + element.clientHeight }
}

function scrollNearest(element: HTMLElement | null | undefined): void {
  if (element && typeof element.scrollIntoView === 'function') {
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}

const findHeader = (container: HTMLElement | null) =>
  container?.querySelector<HTMLElement>(':scope > [data-part="header"]')

const isSticky = (element: Element) =>
  getComputedStyle(element).position === 'sticky'

/*
 * The visible timeline, in client coordinates: the view's padding box minus the
 * sticky table, which covers its inline-start side, and the header. Read at
 * activation and then moved with the view (`screen-shift.ts`); the table does not
 * move while the chart scrolls horizontally. A gesture on dates uses only the
 * left and right edges (`axis: 'x'`).
 */
function measureTimelineZone(
  view: HTMLElement,
  table: HTMLElement | null,
  direction: GanttDirection,
): PointerDragZone {
  const box = view.getBoundingClientRect()
  let left = box.left + view.clientLeft
  let right = left + view.clientWidth
  let top = box.top + view.clientTop
  const bottom = top + view.clientHeight
  const header = findHeader(table)
  if (header && isSticky(header)) top = header.getBoundingClientRect().bottom
  if (table && isSticky(table)) {
    const rect = table.getBoundingClientRect()
    if (direction === 'ltr') left = Math.max(left, rect.right)
    else right = Math.min(right, rect.left)
  }
  return { left, right, top, bottom }
}

/** Room for the edge of a bar between it and the table when it is revealed. */
const REVEAL_SPACE = 24

export function useGanttController(options: GanttControllerOptions) {
  const messages = computed(() => resolveGanttMessages(options.messages()))
  const format = computed<GanttDateFormatter>(() =>
    createGanttDateFormatter(options.locale()),
  )

  // ---- Data and changes -------------------------------------------------------------

  const requests = useGanttRequests({
    project: options.project,
    requestChange: options.requestChange,
    features: options.features,
    messages: () => messages.value,
    format: () => format.value,
    announce: (message) => {
      announceOwn(message)
    },
    findError: (id) => errorsByTask.value.get(id),
    onStart: () => {
      cancelGesture()
    },
    onRename: renameRows,
  })
  /* Each on its own, so that what reads one is not computed for the others. */
  const tasks = computed(() => requests.project.value.tasks)
  const links = computed(() => requests.project.value.dependencies ?? [])
  const isNonWorkingDay = computed(() => requests.project.value.isNonWorkingDay)
  /** The days that are drawn. */
  const range = computed(() =>
    options
      .features()
      .reduce((days, hooks) => hooks.range?.(days) ?? days, options.range()),
  )

  const hierarchy = computed(() => buildGanttHierarchy(tasks.value))

  /*
   * The hierarchy reads only IDs and parents. Applications may also change a
   * task's schedule or `editable` in place on a reactive array, so the
   * watchers that react to date and editability changes read both fields
   * through this signature too. It is O(n) per change, never per frame.
   */
  const taskStateSignature = computed(() => {
    const parts: string[] = []
    for (const entry of hierarchy.value.rows) {
      const schedule = entry.task.schedule
      const dates =
        schedule.kind === 'span'
          ? `${schedule.start.toString()}/${schedule.finish.toString()}`
          : schedule.kind === 'milestone'
            ? schedule.date.toString()
            : ''
      parts.push(
        `${entry.id}\u0000${schedule.kind}\u0000${dates}\u0000${entry.task.editable ? '1' : '0'}`,
      )
    }
    return parts.join('\u0001')
  })
  const dependencyData = computed(() => checkGanttDependencies(links.value))

  // ---- Expansion and selection ----------------------------------------------------

  const initialExpanded = (): readonly GanttTaskId[] => {
    const value = options.defaultExpanded()
    return value === 'all' ? hierarchy.value.parentIds : value
  }
  const expandedIds = useControllableState<readonly GanttTaskId[]>({
    prop: options.expanded,
    defaultValue: initialExpanded(),
    onChange: (next) => {
      options.onUpdateExpanded([...next])
    },
  })
  const expandedSet = computed(() => new Set(expandedIds.value))

  const visibleRows = computed(() =>
    visibleGanttRows(hierarchy.value, expandedSet.value),
  )
  const visibleIndex = computed(() => {
    const map = new Map<GanttTaskId, number>()
    visibleRows.value.forEach((entry, index) => map.set(entry.id, index))
    return map
  })
  /* Stable per-task index into the full hierarchy, for SSR-stable IDs. */
  const hierarchyIndex = computed(() => {
    const map = new Map<GanttTaskId, number>()
    hierarchy.value.rows.forEach((entry, index) => map.set(entry.id, index))
    return map
  })
  /** "1.2" for the second child of the first task. */
  const numbers = computed(() => {
    const map = new Map<GanttTaskId, string>()
    for (const { id, parentId, posInSet } of hierarchy.value.rows) {
      const parent = parentId === null ? undefined : map.get(parentId)
      map.set(
        id,
        parent === undefined
          ? String(posInSet)
          : `${parent}.${String(posInSet)}`,
      )
    }
    return map
  })

  /*
   * Rows have a selection state with `selected` or `defaultSelected`. Without
   * a default the chart keeps none, so unbinding `selected` turns it off.
   */
  const defaultSelected = options.defaultSelected()
  const keptSelection =
    defaultSelected &&
    useControllableState<readonly GanttTaskId[]>({
      prop: options.selected,
      defaultValue: defaultSelected,
      onChange: (next) => {
        options.onUpdateSelected([...next])
      },
    })
  const selectedIds = computed(() =>
    keptSelection ? keptSelection.value : options.selected(),
  )
  const selectedSet = computed(() =>
    selectedIds.value === undefined ? null : new Set(selectedIds.value),
  )
  const selectable = computed(() => selectedSet.value !== null)

  function isExpanded(entry: GanttRowEntry): boolean | undefined {
    return entry.hasChildren ? expandedSet.value.has(entry.id) : undefined
  }

  function isSelected(id: GanttTaskId): boolean | undefined {
    const set = selectedSet.value
    return set === null ? undefined : set.has(id)
  }

  function setExpanded(id: GanttTaskId, expand: boolean): void {
    const current = expandedIds.value
    if (current.includes(id) === expand) return
    expandedIds.value = expand
      ? [...current, id]
      : current.filter((value) => value !== id)
  }

  function setSelected(next: GanttTaskId[]): void {
    if (keptSelection) keptSelection.value = next
    else options.onUpdateSelected(next)
  }

  function toggleSelection(id: GanttTaskId): void {
    const selected = selectedIds.value
    if (selected === undefined) return
    if (options.selectionMode() === 'multiple') {
      setSelected(
        selected.includes(id)
          ? selected.filter((value) => value !== id)
          : [...selected, id],
      )
      return
    }
    if (selected.length === 1 && selected[0] === id) return
    setSelected([id])
  }

  // ---- Derived content --------------------------------------------------------------

  const dependencyLines = computed(() =>
    buildDependencyLines(
      hierarchy.value,
      dependencyData.value.dependencies,
      expandedSet.value,
    ),
  )
  const connectors = computed<GanttConnectorLayout[]>(() =>
    layoutConnectors(
      visibleRows.value,
      dependencyData.value.dependencies,
      range.value,
      drawnSchedule,
    ),
  )
  const hasTimeline = computed(() => isValidGanttRange(range.value))
  /** The two rows of the timeline's header. */
  const units = computed(() =>
    timelineLabels(
      range.value,
      options.timeScale(),
      options.locale(),
      messages.value.quarter,
    ),
  )

  /* The last entry per task wins, so `[...others, entry]` updates replace. */
  const errorsByTask = computed(() => {
    const map = new Map<GanttTaskId, GanttTaskError>()
    for (const entry of options.taskErrors()) map.set(entry.taskId, entry)
    return map
  })

  const getError = requests.getError

  const getSchedule = (task: GanttTask) => effectiveGanttSchedule(task)

  /*
   * While a gesture is active its task is drawn, and its Dates cell reads,
   * at the preview dates; nothing else changes (spec "Preview").
   */
  const preview = shallowRef<GanttPreview | null>(null)
  const gesture = shallowRef<GanttGestureState | null>(null)

  /**
   * The request that a release would send now, with the tasks that follow. Computed
   * from the data and not kept, so an update during the drag counts at once.
   */
  const draft = computed(() => {
    const shown = preview.value
    const task = shown && hierarchy.value.byId.get(shown.taskId)
    return task
      ? requests.complete('edit', [changeDates(task, shown.dates)])
      : null
  })
  const draftDates = computed(() => {
    const dates = new Map<GanttTaskId, GanttScheduledDates>()
    for (const change of draft.value?.changes ?? []) {
      const schedule = change.kind === 'set-task' && change.values.schedule
      if (schedule && schedule.kind !== 'unscheduled') {
        dates.set(change.taskId, schedule)
      }
    }
    return dates
  })

  /** New dates, and the `duration` that they mean when the task has one. */
  function changeDates(
    task: GanttTask,
    schedule: GanttScheduledDates,
  ): GanttChange {
    if (task.duration === undefined || schedule.kind !== 'span') {
      return setGanttTask(task, { schedule })
    }
    const calendar = options
      .project()
      .calendars?.find(({ id }) => id === task.calendarId)
    const isOff = calendar?.isNonWorkingDay ?? isNonWorkingDay.value
    const days = countWorkingDays(
      schedule,
      findNonWorkingDays(
        schedule,
        [],
        isOff ?? (() => false),
        options.onNonWorkingDayError,
      ),
    )
    return setGanttTask(task, { schedule, duration: Math.max(1, days ?? 1) })
  }

  const getPreview = (id: GanttTaskId) => draftDates.value.get(id)

  function drawnSchedule(task: GanttTask): GanttSchedule {
    return getPreview(task.id) ?? getSchedule(task)
  }

  const getDatesText = (task: GanttTask) =>
    messages.value.dates(drawnSchedule(task), format.value)

  // ---- Working days, progress and baseline ------------------------------------------

  /*
   * One pass over the range and the tasks, so a date is asked about once. State
   * that the function reads, such as holidays that load later, runs it again; a
   * drag preview or a change of scale does not.
   */
  const nonWorkingDays = computed(() => {
    const isOff = isNonWorkingDay.value
    return (
      isOff &&
      findNonWorkingDays(
        range.value,
        tasks.value,
        isOff,
        options.onNonWorkingDayError,
      )
    )
  })
  /** Shaded runs. A day is too narrow for them in the other scales. */
  const shadedDays = computed(() =>
    nonWorkingDays.value && canDragAtScale(options.timeScale())
      ? nonWorkingRuns(range.value, nonWorkingDays.value)
      : [],
  )

  function detailsText(task: GanttTask): string {
    const schedule = drawnSchedule(task)
    const workingDays =
      nonWorkingDays.value && countWorkingDays(schedule, nonWorkingDays.value)
    const progress = readProgress(task)
    const baseline = readBaseline(task)
    const isPlain =
      workingDays === undefined && progress === undefined && !baseline
    return [
      isPlain
        ? ''
        : messages.value.taskDetails({
            task,
            schedule,
            workingDays,
            progress,
            baseline,
            format: format.value,
          }),
      ...options.features().map((hooks) => hooks.details?.(task)),
    ]
      .filter(Boolean)
      .join(' ')
  }

  /* One pass for each change: a row's text is read by its cell and its ID list. */
  const detailsByTask = computed(
    () =>
      new Map(
        mountedRows.value.flatMap(({ entry }) =>
          entry ? [[entry.id, detailsText(entry.task)]] : [],
        ),
      ),
  )
  /** The details text, or `''` for a task that has none. */
  const getDetailsText = (id: GanttTaskId) => detailsByTask.value.get(id) ?? ''

  /** Filled share of a task's visible bar, `0` without progress. */
  function getProgressFill(task: GanttTask, bar: { days: number }): number {
    const schedule = drawnSchedule(task)
    const progress = readProgress(task)
    return schedule.kind === 'span' && progress !== undefined
      ? progressFill(schedule, bar, range.value, progress)
      : 0
  }

  function getBaselineBar(task: GanttTask): GanttBarLayout | undefined {
    const baseline = readBaseline(task)
    return baseline && layoutBar(baseline, range.value)
  }

  const getDependencyLines = (id: GanttTaskId): GanttDependencyLine[] =>
    dependencyLines.value.get(id) ?? []

  const getDependencyText = (line: GanttDependencyLine) =>
    line.direction === 'after'
      ? messages.value.dependencyAfter(line.context)
      : messages.value.dependencyBefore(line.context)

  const getBar = (task: GanttTask): GanttBarLayout | undefined =>
    layoutBar(drawnSchedule(task), range.value)

  /** Whether people can give the task dates. */
  const canEditDates = (task: GanttTask) =>
    Boolean(task.editable) &&
    !options.features().some((hooks) => hooks.isFixed?.(task))

  /* A day is only a few pixels wide in the other scales (D10). */
  const canDrag = (task: GanttTask) =>
    canEditDates(task) && canDragAtScale(options.timeScale())

  /* Targets follow the authoritative dates, so a preview never adds one. */
  const getGestureTargets = (task: GanttTask): GanttGestureTargets =>
    canDrag(task) ? gestureTargets(getSchedule(task), range.value) : NO_TARGETS

  /* A task without dates has no bar to press: its empty timeline cell is. */
  const canDraw = (task: GanttTask) =>
    canDrag(task) &&
    hasTimeline.value &&
    getSchedule(task).kind === 'unscheduled'

  function getGestureStyle(
    task: GanttTask,
  ): Record<string, string> | undefined {
    const targets = getGestureTargets(task)
    return targets.move || targets.start || targets.finish || canDraw(task)
      ? GESTURE_STYLE
      : undefined
  }

  const isPreviewing = (id: GanttTaskId) => preview.value?.taskId === id

  function getSlotProps(entry: GanttRowEntry): GanttTaskSlotProps {
    return {
      task: entry.task,
      level: entry.level,
      expanded: isExpanded(entry),
      selected: isSelected(entry.id),
      preview: getPreview(entry.id),
      error: getError(entry.id),
    }
  }

  // ---- Status element ---------------------------------------------------------------

  const statusMessage = shallowRef('')

  /*
   * Messages raised in one tick are written as one status message: the
   * chart's own (outcomes, removal, refresh) first, then any the application
   * sent through `announce()`. An application usually calls `announce()` from
   * its `edit-request` handler right after supplying revised tasks, before
   * the chart has seen the update; combining keeps "Build: June 4 to June 8."
   * from overwriting its "Review and Launch moved." in the same update.
   */
  const pendingOwn: string[] = []
  const pendingApp: string[] = []
  let flushScheduled = false

  function writeStatus(message: string): void {
    if (statusMessage.value === message) {
      // Live regions ignore identical text; clear it first.
      statusMessage.value = ''
      void nextTick(() => {
        statusMessage.value = message
      })
    } else {
      statusMessage.value = message
    }
  }

  function queueAnnouncement(message: string, source: 'own' | 'app'): void {
    if (message.length === 0) return
    ;(source === 'own' ? pendingOwn : pendingApp).push(message)
    if (flushScheduled) return
    flushScheduled = true
    void nextTick(() => {
      flushScheduled = false
      const combined = [...pendingOwn, ...pendingApp].join(' ')
      pendingOwn.length = 0
      pendingApp.length = 0
      writeStatus(combined)
    })
  }

  const announceOwn = (message: string) => {
    queueAnnouncement(message, 'own')
  }

  /** Public `announce()`: sends an application message through the status element. */
  function announce(message: string): void {
    queueAnnouncement(message, 'app')
  }

  // ---- Element registry -------------------------------------------------------------

  /** The element that scrolls. */
  const viewElement = shallowRef<HTMLElement | null>(null)
  const treegridElement = shallowRef<HTMLElement | null>(null)
  /** As wide as the days of the range, and no wider. */
  const plotElement = shallowRef<HTMLElement | null>(null)
  const rowElements = new Map<GanttTaskId, HTMLElement>()
  const laneElements = new Map<GanttTaskId, HTMLElement>()
  const barElements = new Map<GanttTaskId, HTMLElement>()
  /** The task of a row or lane. */
  const owners = new WeakMap<Element, GanttTaskId>()

  const viewRef: ElementRef = (value) => {
    viewElement.value = toElement(value)
  }
  const treegridRef: ElementRef = (value) => {
    treegridElement.value = toElement(value)
  }
  const plotRef: ElementRef = (value) => {
    plotElement.value = toElement(value)
  }

  /*
   * Vue calls the newest ref callback with `null` on unmount. A keyed move can
   * mount another element for the ID first, so only the element this
   * callback registered is removed.
   */
  function registry(
    map: Map<GanttTaskId, HTMLElement>,
    onChange?: (id: GanttTaskId, element: HTMLElement | null) => void,
  ) {
    return (id: GanttTaskId): ElementRef => {
      let registered: HTMLElement | null = null
      return (value) => {
        const element = toElement(value)
        if (element) {
          registered = element
          const isNew = map.get(id) !== element
          map.set(id, element)
          if (isNew) onChange?.(id, element)
          return
        }
        if (registered && map.get(id) === registered) {
          map.delete(id)
          onChange?.(id, null)
        }
        registered = null
      }
    }
  }
  const rowRef = registry(rowElements, (id, element) => {
    virtual?.setElement(id, element)
    adopt(id, element)
  })
  const laneRef = registry(laneElements, adopt)
  const barRef = registry(barElements)

  // ---- A row and its lane as one -----------------------------------------------------

  /*
   * A row and its lane are two elements, so `:hover` and `:focus-visible` of one
   * say nothing about the other. Both marks are on both elements. They are
   * written to the elements and are not state: rendering all rows each time the
   * pointer crosses a row is slow.
   */
  const marked = new Map<string, GanttTaskId>()

  function adopt(id: GanttTaskId, element: HTMLElement | null): void {
    if (!element) return
    owners.set(element, id)
    for (const [name, owner] of marked) {
      if (owner === id) element.setAttribute(name, '')
    }
  }

  function mark(
    name: 'data-gantt-hover' | 'data-gantt-focus',
    id: GanttTaskId | undefined,
  ): void {
    const previous = marked.get(name)
    if (previous === id) return
    for (const elements of [rowElements, laneElements]) {
      if (previous !== undefined) elements.get(previous)?.removeAttribute(name)
      if (id !== undefined) elements.get(id)?.setAttribute(name, '')
    }
    if (id === undefined) marked.delete(name)
    else marked.set(name, id)
  }

  /** The task whose row or lane an event happened in. */
  function ownerOf(target: EventTarget | null): GanttTaskId | undefined {
    let element = target instanceof Element ? target : null
    while (element && element !== viewElement.value) {
      const id = owners.get(element)
      if (id !== undefined) return id
      element = element.parentElement
    }
    return undefined
  }

  const onViewPointerover = (event: PointerEvent) => {
    mark('data-gantt-hover', ownerOf(event.target))
  }
  const onViewPointerleave = () => {
    mark('data-gantt-hover', undefined)
  }
  /*
   * A press beside the table focuses the row, as one in the table does by itself.
   * A bar that can be dragged takes its press before.
   */
  const onViewMousedown = (event: MouseEvent) => {
    const { target } = event
    const id = ownerOf(target)
    if (id === undefined || event.defaultPrevented) return
    if (target instanceof Node && rowElements.get(id)?.contains(target)) return
    event.preventDefault()
    moveFocusTo(id, false)
  }
  /* Also after a key: it can turn a focus that came from the pointer visible. */
  const onViewFocus = () => {
    const focused = activeDocument()?.activeElement
    mark(
      'data-gantt-focus',
      focused?.getAttribute('role') === 'row' &&
        focused.matches(':focus-visible')
        ? owners.get(focused)
        : undefined,
    )
  }
  const onViewFocusout = () => {
    mark('data-gantt-focus', undefined)
  }

  // ---- Navigation and focus ----------------------------------------------------------

  /** Remembered row: the Tab target while it is visible. */
  const activeId = shallowRef<GanttTaskId | null>(null)

  const tabTargetId = computed<GanttTaskId | null>(() => {
    const id = activeId.value
    if (id !== null && visibleIndex.value.has(id)) return id
    return visibleRows.value[0]?.id ?? null
  })

  // ---- Rows that are mounted ----------------------------------------------------------

  /*
   * A window is connected once, because it belongs to this component. Its rows are
   * looked up in the data and mounted when they are needed: a row without an element
   * is out of view, not removed.
   */
  const rowWindow = options.rowWindow() as ConnectableGanttRowWindow | undefined
  const rowIds = computed(() => visibleRows.value.map(({ id }) => id))
  const virtual = rowWindow?.connect({
    rows: () => rowIds.value,
    // A row that is dragged stays, also when the focus goes on from it.
    active: () => gesture.value?.taskId ?? tabTargetId.value ?? undefined,
    getStandIn: (id) =>
      hiddenInAncestor(hierarchy.value, expandedSet.value, id)?.id,
    getInset() {
      const header = findHeader(treegridElement.value)
      return header && isSticky(header) ? header.offsetHeight : 0
    },
  })
  /** The window, unless the application takes it away again. */
  const usedWindow = computed(() => options.rowWindow() && virtual)
  const lateWindow = () => options.rowWindow() !== undefined && !virtual

  /** Rows to render in order, and with a window the space of the others. */
  const mountedRows = computed((): readonly GanttMountedRow[] => {
    const entries = visibleRows.value
    return (
      usedWindow.value?.rows.value.map((row) =>
        row.type === 'space'
          ? { key: `space:${row.key}`, index: -1, size: row.size }
          : {
              key: `task:${row.key}`,
              index: row.index,
              entry: entries[row.index],
            },
      ) ??
      entries.map((entry, index) => ({ key: `task:${entry.id}`, index, entry }))
    )
  })

  /** Connectors whose line crosses a mounted row. */
  const mountedConnectors = computed(() => {
    if (!usedWindow.value) return connectors.value
    return connectors.value.filter(({ fromRow, toRow }) =>
      mountedRows.value.some(
        ({ index }) =>
          index >= Math.min(fromRow, toRow) &&
          index <= Math.max(fromRow, toRow),
      ),
    )
  })

  function focusWithin(element: HTMLElement | null): boolean {
    const focused = activeDocument()?.activeElement
    return Boolean(element && focused && element.contains(focused))
  }

  /** Real focus on a row (or the empty chart for `null`), revealing it. */
  function moveFocusTo(id: GanttTaskId | null, reveals = true): void {
    if (id === null) {
      activeId.value = null
      treegridElement.value?.focus({ preventScroll: true })
      return
    }
    activeId.value = id
    const row = rowElements.get(id)
    if (!row) {
      if (usedWindow.value) focusOnceMounted(id, reveals)
      return
    }
    const isTaken = options
      .features()
      .some((hooks) => hooks.focusTask?.(id, row))
    if (!isTaken) row.focus({ preventScroll: true })
    if (!reveals) return
    // An active gesture owns horizontal scrolling (spec "Reveal").
    if (gesture.value?.phase === 'active') return
    // Reveal: the row vertically, then the start of its bar (spec "Reveal").
    scrollNearest(row.querySelector<HTMLElement>('[data-part="title"]') ?? row)
    revealBar(id)
  }

  /*
   * The browser takes a bar under the sticky table for visible, and
   * `scroll-padding` for the table would also move the chart for the focused row,
   * which is in the table.
   */
  function revealBar(id: GanttTaskId): void {
    const view = viewElement.value
    const bar = barElements.get(id)
    if (!view || !bar) return
    scrollNearest(bar)
    const direction = readDirection()
    const zone = measureTimelineZone(view, treegridElement.value, direction)
    const box = bar.getBoundingClientRect()
    const [covered, rest] =
      direction === 'rtl'
        ? [box.right - zone.right, box.left - zone.left]
        : [zone.left - box.left, zone.right - box.right]
    // A bar that fills the visible timeline stays as it is.
    if (covered <= 0 || rest < 0 || typeof view.scrollBy !== 'function') return
    const distance = covered + REVEAL_SPACE
    view.scrollBy({ left: direction === 'rtl' ? distance : -distance })
  }

  /* The active row is always mounted, so the next render brings it. */
  function focusOnceMounted(id: GanttTaskId, reveals: boolean): void {
    const from = activeDocument()?.activeElement
    void nextTick(() => {
      const doc = activeDocument()
      const focused = doc?.activeElement
      // The application may have focused something else in the same update.
      if (focused !== from && focused !== doc?.body) return
      if (activeId.value === id && rowElements.has(id)) moveFocusTo(id, reveals)
    })
  }

  function readDirection(): GanttDirection {
    // Read at keypress only, so hydration never depends on layout.
    return resolveTextDirection(treegridElement.value, options.dir())
  }

  /* Rows fully visible in the view and every clipping ancestor. */
  function measurePageStep(): number {
    const doc = activeDocument()
    if (!treegridElement.value || !doc) return 1
    const clips: DataGridVerticalRange[] = []
    for (
      let element: Element | null = treegridElement.value;
      element && element !== doc.body && element !== doc.documentElement;
      element = element.parentElement
    ) {
      if (clipsContent(element)) clips.push(innerVerticalRange(element))
    }
    clips.push({ top: 0, bottom: doc.documentElement.clientHeight })
    const visible = intersectDataGridRanges(
      { top: -Infinity, bottom: Infinity },
      clips,
    )
    // Sticky header rows cover the top of the scrollport.
    const header = findHeader(treegridElement.value)
    if (header) {
      const box = header.getBoundingClientRect()
      if (box.bottom > visible.top && box.top <= visible.top) {
        visible.top = box.bottom
      }
    }
    const rows = mountedRows.value.filter(({ entry }) => entry)
    const count = countFullyVisibleDataGridRows(
      rows.length,
      (index) => {
        const id = rows[index]?.entry?.id
        const element = id === undefined ? undefined : rowElements.get(id)
        if (!element) return { top: Infinity, bottom: Infinity }
        const box = element.getBoundingClientRect()
        return { top: box.top, bottom: box.bottom }
      },
      visible,
    )
    return Math.max(1, count)
  }

  function onRowKeydown(entry: GanttRowEntry, event: KeyboardEvent): void {
    // Keys from the Edit dates button bubble here; only the row's own count.
    if (event.target !== event.currentTarget) return
    if (event.defaultPrevented || isImeComposing(event)) return
    if (event.altKey || event.metaKey) return
    const rows = visibleRows.value
    const index = visibleIndex.value.get(entry.id)
    if (index === undefined) return
    const go = (target: number) => {
      const next = rows[Math.max(0, Math.min(rows.length - 1, target))]
      if (next) moveFocusTo(next.id)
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
      case 'Home':
        go(0)
        break
      case 'End':
        go(rows.length - 1)
        break
      case 'PageDown':
        if (ctrl) return
        go(index + measurePageStep())
        break
      case 'PageUp':
        if (ctrl) return
        go(index - measurePageStep())
        break
      case 'ArrowRight':
      case 'ArrowLeft': {
        if (ctrl) return
        const inward =
          (event.key === 'ArrowRight') === (readDirection() === 'ltr')
        if (inward) {
          if (!entry.hasChildren) break
          if (!expandedSet.value.has(entry.id)) setExpanded(entry.id, true)
          else {
            const child = rows[index + 1]
            if (child?.parentId === entry.id) moveFocusTo(child.id)
          }
        } else if (entry.hasChildren && expandedSet.value.has(entry.id)) {
          setExpanded(entry.id, false)
        } else if (entry.parentId !== null) {
          moveFocusTo(entry.parentId)
        }
        break
      }
      case 'Enter':
      case 'F2':
        if (ctrl || event.shiftKey) return
        if (!canEditDates(entry.task)) return
        openEditor(entry.id)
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

  function onRowFocus(id: GanttTaskId, event: FocusEvent): void {
    if (event.target === event.currentTarget) activeId.value = id
  }

  function onToggleClick(entry: GanttRowEntry, event: MouseEvent): void {
    event.preventDefault()
    setExpanded(entry.id, !expandedSet.value.has(entry.id))
    moveFocusTo(entry.id)
  }

  function focusTask(id: GanttTaskId): boolean {
    if (!visibleIndex.value.has(id)) return false
    // With a window, a row may have to mount first.
    if (!rowElements.has(id) && !(usedWindow.value && treegridElement.value)) {
      return false
    }
    moveFocusTo(id)
    return true
  }

  // ---- Edit dates editor ----------------------------------------------------------------

  const editor = shallowRef<GanttEditorState | null>(null)
  const draftStart = shallowRef<CalendarDate | null>(null)
  const draftFinish = shallowRef<CalendarDate | null>(null)
  const draftDate = shallowRef<CalendarDate | null>(null)
  const fieldErrors = shallowRef<Partial<Record<GanttEditorField, string>>>({})
  const editorNotice = shallowRef('')

  /** Where focus goes when the editor closes; `null` for the empty chart. */
  let editorReturnId: GanttTaskId | null = null

  const editorTask = computed(() => {
    const state = editor.value
    return state ? hierarchy.value.byId.get(state.taskId) : undefined
  })

  const fieldSetFor = (schedule: GanttSchedule): GanttEditorFieldSet =>
    schedule.kind === 'milestone' ? 'milestone' : 'span'

  function resetDraft(schedule: GanttSchedule): void {
    draftStart.value = schedule.kind === 'span' ? schedule.start : null
    draftFinish.value = schedule.kind === 'span' ? schedule.finish : null
    draftDate.value = schedule.kind === 'milestone' ? schedule.date : null
    fieldErrors.value = {}
  }

  function openEditor(id: GanttTaskId): void {
    const task = hierarchy.value.byId.get(id)
    if (!task || !canEditDates(task) || editor.value) return
    if (gesture.value?.phase === 'active' || !requests.canStart()) return
    // A press that never activated (its release was lost outside the
    // window, for example) yields to the keyboard.
    cancelGesture()
    const schedule = getSchedule(task)
    activeId.value = id
    resetDraft(schedule)
    editorNotice.value = ''
    editor.value = {
      taskId: id,
      fields: fieldSetFor(schedule),
      baseline: schedule,
    }
  }

  /** The row to return to: the task's row, or the collapsed ancestor that hides it. */
  function returnRowFor(id: GanttTaskId): GanttTaskId | null {
    if (visibleIndex.value.has(id)) return id
    const ancestor = hiddenInAncestor(hierarchy.value, expandedSet.value, id)
    return ancestor?.id ?? tabTargetId.value
  }

  /**
   * Closes the editor and puts focus on `returnTo` once the dialog is gone.
   * The returned promise resolves after focus has moved, so a request is
   * emitted with the chart already in navigation state (D2).
   */
  async function closeEditor(returnTo: GanttTaskId | null): Promise<void> {
    editorReturnId = returnTo
    editor.value = null
    editorNotice.value = ''
    fieldErrors.value = {}
    await nextTick()
    moveFocusTo(returnTo)
  }

  /** Element the dialog restores focus to on close. */
  function editorReturnElement(): HTMLElement | null {
    return editorReturnId === null
      ? treegridElement.value
      : (rowElements.get(editorReturnId) ?? null)
  }

  function setDraft(field: GanttEditorField, value: unknown): void {
    const date = value instanceof CalendarDate ? value : null
    if (field === 'start') draftStart.value = date
    else if (field === 'finish') draftFinish.value = date
    else draftDate.value = date
    // Field errors stay until the next Save. Clearing them on commit (which
    // happens on blur) would shift the layout between pressing and releasing
    // the Save button, so the click would miss it.
  }

  function validateDraft(
    state: GanttEditorState,
  ): GanttScheduledDates | undefined {
    const text = messages.value
    const errors: Partial<Record<GanttEditorField, string>> = {}
    if (state.fields === 'milestone') {
      const date = draftDate.value
      if (!date) {
        fieldErrors.value = { date: text.dateRequired('date') }
        return undefined
      }
      fieldErrors.value = {}
      return { kind: 'milestone', date }
    }
    const start = draftStart.value
    const finish = draftFinish.value
    if (!start) errors.start = text.dateRequired('start')
    if (!finish) errors.finish = text.dateRequired('finish')
    if (start && finish && finish.compare(start) < 0) {
      errors.finish = text.finishBeforeStart
    }
    fieldErrors.value = errors
    if (!start || !finish || Object.keys(errors).length > 0) return undefined
    return { kind: 'span', start, finish }
  }

  /** Save: validate structurally, close, return focus, then emit if changed. */
  async function saveEditor(): Promise<void> {
    const state = editor.value
    const task = editorTask.value
    if (!state || !task) return
    const proposed = validateDraft(state)
    if (!proposed) return
    if (!requests.canStart()) {
      // The application asked for another change while the dialog was open.
      editorNotice.value = messages.value.pending
      return
    }
    await closeEditor(returnRowFor(state.taskId))
    emitRequest(task, proposed)
  }

  /**
   * Asks the application once when `proposed` differs from the task's authoritative
   * dates. The editor and gestures share this path, so the same dates always
   * produce the same request (spec "edit-request" and "Changes").
   */
  function emitRequest(task: GanttTask, proposed: GanttScheduledDates): void {
    const intent = deriveGanttEditIntent(getSchedule(task), proposed)
    if (intent === undefined) return
    if (requests.isOn()) {
      void requests.request('edit', [changeDates(task, proposed)])
      return
    }
    const request: GanttEditRequest = { taskId: task.id, intent, proposed }
    outstanding.set(task.id, { snapshot: errorsByTask.value.get(task.id) })
    options.onEditRequest(request)
  }

  function cancelEditor(): void {
    const state = editor.value
    if (!state) return
    void closeEditor(returnRowFor(state.taskId))
  }

  function onEditButtonClick(id: GanttTaskId): void {
    openEditor(id)
  }

  // ---- Gestures ---------------------------------------------------------------------------

  let session: PointerDragSession | null = null
  /** The view's movement on screen; set only while a gesture is active. */
  let shift: ScreenShift | null = null

  const gestureAllowed = (
    targets: GanttGestureTargets,
    kind: GanttGestureKind,
  ) =>
    kind === 'move'
      ? targets.move
      : kind === 'change-start'
        ? targets.start
        : targets.finish

  /* The days of the range in the task's lane, read at activation. */
  const measureLane = (id: GanttTaskId) =>
    laneElements.get(id)?.getBoundingClientRect()

  /** Where `clientX` is in a lane, in day columns from `range.start`. */
  const dayColumnAt = (
    clientX: number,
    box: DOMRect,
    direction: GanttDirection,
  ) =>
    ((direction === 'rtl' ? box.right - clientX : clientX - box.left) /
      box.width) *
    rangeDays(range.value)

  function datesAt(state: GanttGestureState, days: number) {
    if (state.kind === 'link') return undefined
    return state.drawnFrom
      ? drawnDates(state.drawnFrom, days, options.range())
      : gesturePreview(state.origin, state.kind, days, options.range())
  }

  function setPreview(days: number): void {
    const state = gesture.value
    if (state?.phase !== 'active') return
    const dates = datesAt(state, days)
    if (!dates) return
    const current = preview.value
    if (
      current?.taskId === state.taskId &&
      isSameGanttSchedule(current.dates, dates)
    ) {
      return
    }
    preview.value = { taskId: state.taskId, dates }
  }

  function stopShift(): void {
    shift?.stop()
    shift = null
  }

  /** Ends any gesture silently, or with one announcement. */
  function cancelGesture(announcement?: string): void {
    session?.dispose()
    session = null
    stopShift()
    clearGesture()
    if (announcement !== undefined) announceOwn(announcement)
  }

  function clearGesture(): void {
    gesture.value = null
    preview.value = null
    link.value = null
    linkTarget.value = null
  }

  /** What a gesture does with the pointer; `startGesture` does the rest. */
  interface GestureHandlers {
    readonly axis: 'x' | 'both'
    /** At activation, with the lane on screen: what to add to the state. */
    readonly activate: (box: DOMRect) => Partial<GanttGestureState>
    /** At activation, then for each change of the pointer or of a scroll position. */
    readonly follow: (point: PointerDragPoint) => void
    /** Reads the release. What it returns runs once the preview is gone. */
    readonly release: (
      point: PointerDragPoint,
    ) => (state: GanttGestureState) => void
  }

  /**
   * Starts a pending gesture with a primary press on one of its targets. Focus
   * is unchanged until activation.
   */
  function startGesture(
    event: PointerEvent,
    pressed: Pick<GanttGestureState, 'taskId' | 'kind' | 'origin'>,
    direction: GanttDirection,
    handlers: GestureHandlers,
  ): void {
    const container = viewElement.value
    if (!container) return
    // A pending press whose release never arrived is replaced.
    cancelGesture()
    // An edge sits inside the body; its press is not also a move.
    event.stopPropagation()
    // Mouse and pen: no text selection, native drag, or focus on press.
    // Touch keeps its default so a swipe still scrolls.
    if (event.pointerType !== 'touch') event.preventDefault()
    gesture.value = {
      ...pressed,
      pointerType: event.pointerType,
      phase: 'pending',
    }
    let added: Partial<GanttGestureState> = {}
    let zone: PointerDragZone | null = null
    // The last reported point, for a page scroll under a still pointer.
    let last: PointerDragPoint = {
      clientX: event.clientX,
      clientY: event.clientY,
      scrollX: 0,
      scrollY: 0,
    }
    const follow = (point: PointerDragPoint) => {
      last = point
      handlers.follow(point)
    }
    session = startPointerDragSession({
      event,
      container,
      axis: handlers.axis,
      canActivate: () => {
        const box = measureLane(pressed.taskId)
        // Nothing to snap to (for example a hidden or unstyled timeline).
        if (!box || !(box.width > 0)) return false
        added = handlers.activate(box)
        zone = measureTimelineZone(container, treegridElement.value, direction)
        shift = followScreenShift(container, () => {
          follow(last)
        })
        return true
      },
      readZone: () => {
        shift?.measure()
        return zone && shift ? shift.moved(zone) : zone
      },
      onActivate: () => {
        const state = gesture.value
        if (!state) return
        gesture.value = { ...state, ...added, phase: 'active' }
        // A pointer gesture on a row is a deliberate move into the chart.
        moveFocusTo(state.taskId)
        follow(last)
      },
      onMove: follow,
      onFinish: (result) => {
        const state = gesture.value
        session = null
        // Release uses the scroll positions at that moment, page included.
        shift?.measure()
        const finish =
          result.type === 'release' ? handlers.release(result.point) : undefined
        stopShift()
        // The preview goes before the request (spec "Release").
        clearGesture()
        if (!state) return
        if (result.type === 'click') {
          // Less movement than the threshold is a click: it focuses the row.
          if (visibleIndex.value.has(state.taskId)) moveFocusTo(state.taskId)
          return
        }
        finish?.(state)
      },
    })
  }

  const canPress = (event: PointerEvent) =>
    event.button === 0 &&
    event.isPrimary &&
    gesture.value?.phase !== 'active' &&
    !editor.value &&
    !requests.pending.value

  /**
   * Primary press on a gesture target: the body (`move`), an edge, or the empty
   * lane of a task without dates (`move` too, which is also how its
   * cancellation is announced).
   */
  function onGesturePointerDown(
    id: GanttTaskId,
    kind: GanttGestureKind,
    event: PointerEvent,
  ): void {
    if (!canPress(event)) return
    const task = hierarchy.value.byId.get(id)
    if (!task) return
    const drawing = canDraw(task)
    if (!drawing && !gestureAllowed(getGestureTargets(task), kind)) return
    // Read once at the press, for both snapping and the sticky-cell side.
    const direction = readDirection()
    let dayWidth = 0
    // For drawing: where the press is, in day columns from `range.start`.
    let pressed: number | undefined
    // The offset last previewed; the session reports per pixel.
    let shownDays: number | undefined
    const toDays = (point: PointerDragPoint) =>
      snapDayOffset(
        point.clientX - event.clientX + point.scrollX - (shift?.x ?? 0),
        dayWidth,
        direction,
        pressed,
      )
    startGesture(
      event,
      { taskId: id, kind, origin: getSchedule(task) },
      direction,
      {
        axis: 'x',
        activate: (box) => {
          const days = range.value
          dayWidth = box.width / rangeDays(days)
          if (!drawing) return {}
          // The edges belong to the first and the last day. In RTL a press on the
          // left edge is otherwise in the day after the range.
          pressed = clamp(
            dayColumnAt(event.clientX, box, direction),
            0,
            rangeDays(days) - 1e-6,
          )
          return {
            drawnFrom: days.start.add({ days: Math.floor(pressed) }),
          }
        },
        follow: (point) => {
          // Moves within one day keep the preview, as whole-day reports did.
          const days = toDays(point)
          if (days === shownDays) return
          shownDays = days
          setPreview(days)
        },
        release: (point) => {
          const days = toDays(point)
          return (state) => {
            const current = hierarchy.value.byId.get(id)
            if (!current) return
            // A schedule the app changed in its own `pointerup` handler is not yet
            // seen by the update watcher (spec "Source data changes mid-gesture").
            if (endChangedGesture(state, current)) return
            if (!canEditDates(current)) return
            const proposed = datesAt(state, days)
            if (proposed) emitRequest(current, proposed)
          }
        },
      },
    )
  }

  // ---- Drawing links ------------------------------------------------------------------------

  /** The handle a link is drawn from; set only while that gesture is active. */
  const link = shallowRef<GanttLinkTarget | null>(null)
  const linkTarget = shallowRef<GanttLinkTarget | null>(null)

  const hasDates = (id: GanttTaskId | undefined) => {
    const task = id === undefined ? undefined : hierarchy.value.byId.get(id)
    return task !== undefined && getSchedule(task).kind !== 'unscheduled'
  }

  /** Where the line starts, in the units of the connectors. */
  const linkStart = computed(() => {
    const from = link.value
    const row = from ? visibleIndex.value.get(from.taskId) : undefined
    const task = from && hierarchy.value.byId.get(from.taskId)
    const schedule = task && getSchedule(task)
    return !from ||
      row === undefined ||
      schedule?.kind === undefined ||
      schedule.kind === 'unscheduled'
      ? undefined
      : { day: edgeDay(schedule, from.edge, range.value), row }
  })

  /*
   * The line's end is written to the element and is not state: it changes with
   * every movement of the pointer, and rendering all rows for each is slow.
   */
  let linkElement: HTMLElement | null = null
  let linkEnd = { day: 0, row: 0 }
  function placeLinkEnd(): void {
    linkElement?.style.setProperty('--ghost-gantt-to-day', String(linkEnd.day))
    linkElement?.style.setProperty('--ghost-gantt-to-row', String(linkEnd.row))
  }
  const linkRef: ElementRef = (value) => {
    linkElement = toElement(value)
    placeLinkEnd()
  }

  /* The task whose row or lane is at a point, under anything drawn over it. */
  function taskAt(x: number, y: number): GanttTaskId | undefined {
    for (const element of viewElement.value?.ownerDocument.elementsFromPoint(
      x,
      y,
    ) ?? []) {
      // The header covers rows that are scrolled under it.
      if (element.matches('[data-part="header"]')) return undefined
      const id = owners.get(element)
      if (id !== undefined) return id
    }
    return undefined
  }

  /** Primary press on a handle beside a bar or milestone. */
  function onLinkPointerDown(
    id: GanttTaskId,
    edge: GanttDependencyEdge,
    event: PointerEvent,
  ): void {
    const task = hierarchy.value.byId.get(id)
    if (!canPress(event) || !task) return
    const direction = readDirection()
    const follow = ({ clientX, clientY }: PointerDragPoint) => {
      const box = measureLane(id)
      const index = visibleIndex.value.get(id)
      if (!box || index === undefined) return
      const day = dayColumnAt(clientX, box, direction)
      // Kept on the chart, or the line would make it longer and scroll for ever.
      linkEnd = {
        day: clamp(day, 0, rangeDays(range.value)),
        row:
          clamp(
            index + (clientY - box.top) / box.height,
            0,
            visibleRows.value.length,
          ) - 0.5,
      }
      placeLinkEnd()
      const over = taskAt(clientX, clientY)
      const target =
        over !== undefined && over !== id
          ? hierarchy.value.byId.get(over)
          : undefined
      const schedule = target && getSchedule(target)
      const next =
        !target || !schedule || schedule.kind === 'unscheduled'
          ? null
          : {
              taskId: target.id,
              edge: nearestEdge(schedule, day, range.value),
            }
      const shown = linkTarget.value
      if (shown?.taskId !== next?.taskId || shown?.edge !== next?.edge) {
        linkTarget.value = next
      }
    }
    startGesture(
      event,
      { taskId: id, kind: 'link', origin: getSchedule(task) },
      direction,
      {
        axis: 'both',
        activate: () => ({}),
        follow: (point) => {
          link.value ??= { taskId: id, edge }
          follow(point)
        },
        release: (point) => {
          follow(point)
          const target = linkTarget.value
          return () => {
            if (!target || !hasDates(id)) return
            addLink({
              predecessorId: id,
              successorId: target.taskId,
              type: `${edge}-to-${target.edge}`,
            })
          }
        },
      },
    )
  }

  function addLink(drawn: GanttDependencyDraft): void {
    if (!requests.isOn()) {
      options.startDependency()?.(drawn)
      return
    }
    options.onLinkDrawn()
    const isThere = links.value.some(
      ({ predecessorId, successorId, type }) =>
        predecessorId === drawn.predecessorId &&
        successorId === drawn.successorId &&
        type === drawn.type,
    )
    if (isThere) return
    const own = options.features().find((hooks) => hooks.createId)?.createId
    const dependency = { id: (own ?? createGanttId)(), ...drawn }
    // The same request as from a cell of the task that waits.
    void requests.request('link', [
      { kind: 'add-dependency', dependency, beforeId: null },
    ])
  }

  const hasLinkHandles = computed(() => {
    const isOn = requests.isOn()
    return (
      (isOn || options.startDependency() !== undefined) &&
      (options.linkHandles() ??
        (options.startDependency() !== undefined ||
          options.features().some((hooks) => hooks.hasLinkColumn?.())))
    )
  })

  /** The ends of a drawn bar or milestone that have a handle. */
  function getLinkEdges(
    task: GanttTask,
    bar: GanttBarLayout,
  ): readonly GanttDependencyEdge[] {
    if (!hasLinkHandles.value || !hasDates(task.id)) return []
    if (bar.kind === 'milestone') return ['start', 'finish']
    const edges: GanttDependencyEdge[] = []
    if (!bar.clippedStart) edges.push('start')
    if (!bar.clippedFinish) edges.push('finish')
    return edges
  }

  const getLinkTarget = (id: GanttTaskId) =>
    linkTarget.value?.taskId === id ? linkTarget.value.edge : undefined

  // ---- Time scale ---------------------------------------------------------------------------

  /* Where a day of a range is drawn, from the view's left edge. */
  function measureTimeline(range: GanttRange) {
    const container = viewElement.value
    const plot = plotElement.value
    const days = rangeDays(range)
    if (!container || !plot || days === 0) return undefined
    const box = plot.getBoundingClientRect()
    const dayWidth = box.width / days
    if (!(dayWidth > 0)) return undefined
    const rtl = readDirection() === 'rtl'
    const from = container.getBoundingClientRect().left
    const start = (rtl ? box.right : box.left) - from
    const step = rtl ? -dayWidth : dayWidth
    const zone = measureTimelineZone(
      container,
      treegridElement.value,
      rtl ? 'rtl' : 'ltr',
    )
    return {
      container,
      xOf: (day: number) => start + day * step,
      dayAt: (x: number) => (x - start) / step,
      /* The visible part of the timeline, beside the table. */
      left: Math.max(zone.left, box.left) - from,
      right: Math.min(zone.right, box.right) - from,
    }
  }

  /*
   * Keeps the place in time when the scale changes (spec "Time scale"): the
   * start of the remembered row's bar when it is in view, else the date in
   * the middle of the visible timeline. Measured before the update renders and
   * applied right after, so nothing is painted in between. The range before the
   * update is a copy, because an application often changes both at once.
   */
  watch(
    () => ({ scale: options.timeScale(), range: { ...range.value } }),
    (current, { scale, range: before }) => {
      const state = gesture.value
      // Drawing a link or first dates ends when the days it is drawn over change.
      if (
        (state?.kind === 'link' || state?.drawnFrom) &&
        (current.range.start.compare(before.start) !== 0 ||
          current.range.finish.compare(before.finish) !== 0)
      ) {
        cancelGesture()
      }
      if (current.scale === scale) return
      // The drag measured the old day width when it began.
      cancelGesture()
      const place = measureTimeline(before)
      if (!place) return
      const task =
        activeId.value !== null && visibleIndex.value.has(activeId.value)
          ? hierarchy.value.byId.get(activeId.value)
          : undefined
      const bar = task && layoutBar(getSchedule(task), before)
      let day =
        bar?.kind === 'milestone'
          ? bar.offset + 0.5
          : bar?.clippedStart
            ? undefined
            : bar?.offset
      if (
        day === undefined ||
        place.xOf(day) < place.left ||
        place.xOf(day) > place.right
      ) {
        day = place.dayAt((place.left + place.right) / 2)
      }
      const x = place.xOf(day)
      const shown = day - current.range.start.compare(before.start)
      void nextTick(() => {
        const after = measureTimeline(current.range)
        // Relative and instant: the same sign in both directions, and no
        // consumer `scroll-behavior` animates it.
        if (!after || typeof after.container.scrollBy !== 'function') return
        after.container.scrollBy({
          left: after.xOf(shown) - x,
          behavior: 'instant',
        })
        finishBarTransitions(after.container)
      })
    },
  )

  /*
   * Bars may animate a date change, but at a new scale every bar has a new
   * place, and one that slides there leaves the place the scroll just kept.
   */
  function finishBarTransitions(container: HTMLElement): void {
    if (typeof container.getAnimations !== 'function') return
    for (const animation of container.getAnimations({ subtree: true })) {
      // Duck typed: the chart can be in a frame with its own constructors.
      const effect = animation.effect as KeyframeEffect | null
      if (
        'transitionProperty' in animation &&
        effect?.target?.parentElement?.matches('[data-part="lane"]')
      ) {
        animation.finish()
      }
    }
  }

  /*
   * Bound on every editable bar so touch input over it is not treated as
   * passive scrolling by the browser; it blocks scrolling only while a
   * gesture on this chart is active.
   */
  function onGestureTouchMove(event: TouchEvent): void {
    if (gesture.value?.phase === 'active' && event.cancelable) {
      event.preventDefault()
    }
  }

  /* A long press on an editable bar opens no callout or context menu. */
  function onGestureContextMenu(event: Event): void {
    if (gesture.value?.pointerType === 'touch') event.preventDefault()
  }

  onScopeDispose(() => {
    cancelGesture()
  })

  /**
   * Ends a gesture whose task's schedule no longer matches the press (spec
   * "Source data changes mid-gesture"), announcing only an active one.
   * Returns whether it ended the gesture. Used on every update and again at
   * release, because an app can change the task in its own `pointerup`
   * handler before the update is watched.
   */
  function endChangedGesture(
    state: GanttGestureState,
    task: GanttTask,
  ): boolean {
    if (state.kind === 'link') return false
    if (isSameGanttSchedule(getSchedule(task), state.origin)) return false
    cancelGesture(
      state.phase === 'active'
        ? messages.value.changedDuringEdit(task, state.kind, format.value)
        : undefined,
    )
    return true
  }

  /*
   * Source updates while a gesture is pending or active (spec "Source data
   * changes mid-gesture"). Only an active gesture is announced: a pending
   * press has shown nothing yet. `recovered` is the removed task whose row
   * held focus; focus recovery announces that one, so it is not repeated.
   */
  function reconcileGesture(
    current: GanttHierarchy,
    previous: GanttHierarchy,
    visibleNow: ReadonlySet<GanttTaskId>,
    recovered: GanttTaskId | null,
  ): void {
    const state = gesture.value
    if (!state) return
    if (state.kind === 'link') {
      // Either task without a row or dates ends it. Other changes do not.
      const target = linkTarget.value
      for (const id of target
        ? [state.taskId, target.taskId]
        : [state.taskId]) {
        if (!visibleNow.has(id) || !hasDates(id)) cancelGesture()
      }
      return
    }
    const active = state.phase === 'active'
    const task = current.byId.get(state.taskId)
    if (!task) {
      const title = previous.byId.get(state.taskId)?.title ?? state.taskId
      cancelGesture(
        active && recovered !== state.taskId
          ? messages.value.noLongerShown(title)
          : undefined,
      )
      return
    }
    if (endChangedGesture(state, task)) return
    if (!canEditDates(task) || !visibleNow.has(state.taskId)) {
      cancelGesture(
        active ? messages.value.canceled(task.title, state.kind) : undefined,
      )
    }
    // Otherwise only its title, position, siblings, or other tasks changed:
    // the gesture continues on the same ID.
  }

  // ---- Outstanding requests and announcements ------------------------------------------

  /*
   * One outstanding record per task (spec "Rejection and acceptance"). Its
   * snapshot is the task's error entry object when the request was emitted:
   * a later, different entry object is the rejection.
   */
  const outstanding = new Map<
    GanttTaskId,
    { snapshot: GanttTaskError | undefined }
  >()

  /* Entries present at setup, including server-rendered ones, are never announced. */
  let knownErrors = new Set<GanttTaskError>(options.taskErrors())
  let knownSchedules = new Map<GanttTaskId, GanttSchedule>(
    hierarchy.value.rows.map((entry) => [entry.id, getSchedule(entry.task)]),
  )

  watch(
    // A copy, so entries added to a reactive array in place are seen too.
    [hierarchy, () => [...options.taskErrors()], taskStateSignature],
    ([current, errors]) => {
      const byTask = new Map<GanttTaskId, string[]>()
      const add = (id: GanttTaskId, message: string) => {
        const list = byTask.get(id)
        if (list) list.push(message)
        else byTask.set(id, [message])
      }
      const latestError = new Map<GanttTaskId, GanttTaskError>()
      for (const entry of errors) latestError.set(entry.taskId, entry)
      for (const entry of errors) {
        if (!knownErrors.has(entry) && current.byId.has(entry.taskId)) {
          add(entry.taskId, entry.message)
        }
      }
      for (const [id, record] of outstanding) {
        const task = current.byId.get(id)
        if (!task) {
          outstanding.delete(id)
          continue
        }
        const previous = knownSchedules.get(id)
        if (previous && !isSameGanttSchedule(previous, getSchedule(task))) {
          add(id, messages.value.scheduleUpdated(task, format.value))
          outstanding.delete(id)
          continue
        }
        const entry = latestError.get(id)
        if (entry && entry !== record.snapshot) outstanding.delete(id)
      }
      knownErrors = new Set(errors)
      knownSchedules = new Map(
        current.rows.map((entry) => [entry.id, getSchedule(entry.task)]),
      )
      // One update resolving several tasks makes one message, in display order.
      const parts: string[] = []
      for (const entry of current.rows)
        parts.push(...(byTask.get(entry.id) ?? []))
      if (parts.length > 0) announceOwn(parts.join(' '))
    },
  )

  // ---- Source updates: focus recovery and the open editor -----------------------------------

  /*
   * Runs before the DOM is patched, while focus is still on the old row or in
   * the editor, and decides where focus belongs once the update renders.
   */
  watch(
    [hierarchy, visibleRows, taskStateSignature],
    ([current, rows], [previous, previousRows]) => {
      const state = editor.value
      const remembered = activeId.value
      const rowHadFocus =
        remembered !== null && focusWithin(rowElements.get(remembered) ?? null)
      // An update scrolls to the row that takes over only from one in view.
      const reveals =
        remembered === null || (usedWindow.value?.isInView(remembered) ?? true)
      const visibleNow = new Set(rows.map((entry) => entry.id))
      const previousOrder = previousRows.map((entry) => entry.id)

      // Focus recovery below announces a removed task whose row held focus.
      reconcileGesture(
        current,
        previous,
        visibleNow,
        rowHadFocus && !current.byId.has(remembered) ? remembered : null,
      )

      // The open editor: removal, read-only, and external date changes.
      if (state) {
        const task = current.byId.get(state.taskId)
        if (!task) {
          // The modal editor owned focus: recover and announce (spec "Recovery
          // after removal"), against the pre-update order.
          const title = previous.byId.get(state.taskId)?.title ?? state.taskId
          void closeEditor(
            recoveryTarget(previousOrder, state.taskId, visibleNow),
          )
          announceOwn(messages.value.noLongerShown(title))
        } else if (!canEditDates(task)) {
          void closeEditor(returnRowForIn(current, rows, state.taskId))
        } else {
          refreshEditor(state, task)
        }
      }

      const [first] = rows
      if (
        first &&
        previousRows.length === 0 &&
        activeDocument()?.activeElement === treegridElement.value
      ) {
        // The empty chart held the focus until there was a row to take it.
        void nextTick(() => {
          moveFocusTo(first.id, false)
        })
      }

      if (remembered === null || visibleNow.has(remembered)) {
        if (rowHadFocus) {
          // A keyed re-mount can drop focus; put it back on the same task.
          void nextTick(() => {
            if (!focusWithin(rowElements.get(remembered) ?? null)) {
              moveFocusTo(remembered, !usedWindow.value)
            }
          })
        }
        return
      }

      if (current.byId.has(remembered)) {
        // Hidden by a collapsing ancestor: remember (and focus) that ancestor.
        const ancestor = hiddenInAncestor(
          current,
          expandedSet.value,
          remembered,
        )
        const target = ancestor?.id ?? rows[0]?.id ?? null
        activeId.value = target
        if (rowHadFocus)
          void nextTick(() => {
            moveFocusTo(target, reveals)
          })
        return
      }

      const target = recoveryTarget(previousOrder, remembered, visibleNow)
      activeId.value = target
      if (rowHadFocus) {
        // The outcome of a request says it better.
        if (!requests.isOwnId(remembered)) {
          const title = previous.byId.get(remembered)?.title ?? remembered
          announceOwn(messages.value.noLongerShown(title))
        }
        void nextTick(() => {
          moveFocusTo(target, reveals)
        })
      }
    },
  )

  /** Rows whose tasks were saved under other IDs stay what they were. */
  function renameRows(saved: (id: GanttTaskId) => GanttTaskId): void {
    const before = activeId.value
    const id = before === null ? null : saved(before)
    if (before !== null && id !== before) {
      const hadFocus = focusWithin(rowElements.get(before) ?? null)
      activeId.value = id
      if (hadFocus) {
        void nextTick(() => {
          moveFocusTo(activeId.value, false)
        })
      }
    }
    const isRenamed = (value: GanttTaskId) => saved(value) !== value
    if (expandedIds.value.some(isRenamed)) {
      expandedIds.value = expandedIds.value.map(saved)
    }
    const selected = selectedIds.value
    if (selected?.some(isRenamed)) setSelected(selected.map(saved))
  }

  function returnRowForIn(
    current: GanttHierarchy,
    rows: readonly GanttRowEntry[],
    id: GanttTaskId,
  ): GanttTaskId | null {
    if (rows.some((entry) => entry.id === id)) return id
    const ancestor = hiddenInAncestor(current, expandedSet.value, id)
    return ancestor?.id ?? rows[0]?.id ?? null
  }

  /* D3: an external date change resets the draft and keeps the editor open. */
  function refreshEditor(state: GanttEditorState, task: GanttTask): void {
    const schedule = getSchedule(task)
    if (isSameGanttSchedule(schedule, state.baseline)) return
    const fields = fieldSetFor(schedule)
    const doc = activeDocument()
    const focusedField =
      doc?.activeElement instanceof HTMLElement
        ? doc.activeElement.closest<HTMLElement>('[data-gantt-field]')?.dataset[
            'ganttField'
          ]
        : undefined
    resetDraft(schedule)
    editor.value = { taskId: state.taskId, fields, baseline: schedule }
    const notice = messages.value.editorRefreshed(task, format.value)
    editorNotice.value = notice
    announceOwn(notice)
    if (fields !== state.fields && focusedField !== undefined) {
      // The focused field was replaced: focus the new set's first field.
      void nextTick(() => {
        activeDocument()
          ?.querySelector<HTMLElement>(
            `[data-gantt-editor="${editorKey.value}"] [data-gantt-field] input`,
          )
          ?.focus()
      })
    }
  }

  /** Marks this chart's editor so field lookups never reach another chart's. */
  const editorKey = computed(options.editorKey)

  /** What the chart shows, with a drag as if it was released now. */
  const shown = computed(() =>
    draft.value
      ? applyGanttChanges(requests.project.value, draft.value.changes)
      : requests.project.value,
  )

  return {
    messages,
    format,
    requests,
    shown,
    draft,
    range,
    hierarchy,
    visibleRows,
    mountedRows,
    usedWindow,
    lateWindow,
    hierarchyIndex,
    numbers,
    mountedConnectors,
    hasTimeline,
    units,
    statusMessage,
    tabTargetId,
    editor,
    editorTask,
    editorNotice,
    editorKey,
    draftStart,
    draftFinish,
    draftDate,
    fieldErrors,
    isExpanded,
    isSelected,
    selectable,
    getError,
    getDatesText,
    getBaselineBar,
    getDependencyLines,
    getDependencyText,
    getDetailsText,
    getProgressFill,
    shadedDays,
    getBar,
    canEditDates,
    canDrag,
    canDraw,
    getGestureTargets,
    getGestureStyle,
    isPreviewing,
    getSlotProps,
    viewElement,
    viewRef,
    treegridElement,
    treegridRef,
    plotElement,
    plotRef,
    rowRef,
    laneRef,
    barRef,
    onViewPointerover,
    onViewPointerleave,
    onViewMousedown,
    onViewFocus,
    onViewFocusout,
    readDirection,
    selectedIds,
    moveFocusTo,
    onRowKeydown,
    onRowFocus,
    setExpanded,
    onToggleClick,
    onEditButtonClick,
    onGesturePointerDown,
    hasLinkHandles,
    getLinkEdges,
    getLinkTarget,
    linkStart,
    linkRef,
    onLinkPointerDown,
    onGestureTouchMove,
    onGestureContextMenu,
    setDraft,
    saveEditor,
    cancelEditor,
    editorReturnElement,
    focusTask,
    announce,
    dependencyProblems: dependencyData,
  }
}

export type GanttController = ReturnType<typeof useGanttController>
