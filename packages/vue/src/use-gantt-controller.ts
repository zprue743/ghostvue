import { CalendarDate } from '@internationalized/date'
import { computed, nextTick, shallowRef, watch } from 'vue'

import {
  countFullyVisibleDataGridRows,
  intersectDataGridRanges,
  type DataGridVerticalRange,
} from './data-grid-navigation'
import {
  buildDependencyLines,
  buildGanttHierarchy,
  createGanttDateFormatter,
  deriveEditIntent,
  effectiveSchedule,
  hiddenInAncestor,
  isValidRange,
  layoutBar,
  layoutConnectors,
  recoveryTarget,
  resolveGanttMessages,
  sameSchedule,
  uniqueDependencies,
  visibleGanttRows,
  type GanttBarLayout,
  type GanttConnectorLayout,
  type GanttDependencyLine,
  type GanttHierarchy,
  type GanttRowEntry,
} from './gantt-model'
import type {
  GanttDateFormatter,
  GanttDependency,
  GanttDirection,
  GanttEditRequest,
  GanttMessages,
  GanttRange,
  GanttSchedule,
  GanttScheduledDates,
  GanttSelectionMode,
  GanttTask,
  GanttTaskError,
  GanttTaskId,
  GanttTaskSlotProps,
} from './ghost-gantt'
import { isImeComposing } from './is-ime-composing'
import { useControllableState } from './use-controllable-state'

/*
 * Internal state, focus, and keyboard layer behind GhostGantt
 * (docs/components/gantt-spec.md). Not exported (D8): only the component
 * and its types are public.
 *
 * Interaction states (spec "State model"): navigation, or editing one task
 * ID in the Edit dates dialog. Gestures are a later, dependent delivery; the
 * slot `preview` stays `undefined` until then.
 *
 * Focus is moved only by a user action on the chart, by `focusTask`, or to
 * restore focus that was inside the chart (a row or the editor) before an
 * update. An update never moves focus into the chart from elsewhere.
 */

export interface GanttControllerOptions {
  tasks: () => readonly GanttTask[]
  dependencies: () => readonly GanttDependency[]
  range: () => GanttRange
  expanded: () => readonly GanttTaskId[] | undefined
  defaultExpanded: () => readonly GanttTaskId[] | 'all'
  selected: () => readonly GanttTaskId[] | undefined
  selectionMode: () => GanttSelectionMode
  taskErrors: () => readonly GanttTaskError[]
  locale: () => string
  dir: () => GanttDirection | undefined
  messages: () => Partial<GanttMessages> | undefined
  onEditRequest: (request: GanttEditRequest) => void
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

type ElementRef = (value: unknown) => void

/* Accepts native elements and component instances (their root element). */
function toElement(value: unknown): HTMLElement | null {
  if (typeof HTMLElement === 'undefined' || !value) return null
  if (value instanceof HTMLElement) return value
  const root = (value as { $el?: unknown }).$el
  return root instanceof HTMLElement ? root : null
}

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

export function useGanttController(options: GanttControllerOptions) {
  const messages = computed(() => resolveGanttMessages(options.messages()))
  const format = computed<GanttDateFormatter>(() =>
    createGanttDateFormatter(options.locale()),
  )
  const hierarchy = computed(() => buildGanttHierarchy(options.tasks()))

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
  const dependencyData = computed(() =>
    uniqueDependencies(options.dependencies()),
  )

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

  const selectedSet = computed(() => {
    const selected = options.selected()
    return selected === undefined ? null : new Set(selected)
  })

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

  function toggleSelection(id: GanttTaskId): void {
    const selected = options.selected()
    if (selected === undefined) return
    if (options.selectionMode() === 'multiple') {
      options.onUpdateSelected(
        selected.includes(id)
          ? selected.filter((value) => value !== id)
          : [...selected, id],
      )
      return
    }
    if (selected.length === 1 && selected[0] === id) return
    options.onUpdateSelected([id])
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
      options.range(),
    ),
  )
  const hasTimeline = computed(() => isValidRange(options.range()))

  /* The last entry per task wins, so `[...others, entry]` updates replace. */
  const errorsByTask = computed(() => {
    const map = new Map<GanttTaskId, GanttTaskError>()
    for (const entry of options.taskErrors()) map.set(entry.taskId, entry)
    return map
  })

  const getError = (id: GanttTaskId) => errorsByTask.value.get(id)?.message

  const getSchedule = (task: GanttTask) => effectiveSchedule(task)

  const getDatesText = (task: GanttTask) =>
    messages.value.dates(getSchedule(task), format.value)

  const getDependencyLines = (id: GanttTaskId): GanttDependencyLine[] =>
    dependencyLines.value.get(id) ?? []

  const getDependencyText = (line: GanttDependencyLine) =>
    line.direction === 'after'
      ? messages.value.dependencyAfter(line.context)
      : messages.value.dependencyBefore(line.context)

  const getBar = (task: GanttTask): GanttBarLayout | undefined =>
    layoutBar(getSchedule(task), options.range())

  function getSlotProps(entry: GanttRowEntry): GanttTaskSlotProps {
    return {
      task: entry.task,
      level: entry.level,
      expanded: isExpanded(entry),
      selected: isSelected(entry.id),
      preview: undefined,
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

  let treegridElement: HTMLElement | null = null
  const rowElements = new Map<GanttTaskId, HTMLElement>()
  const barElements = new Map<GanttTaskId, HTMLElement>()

  const treegridRef: ElementRef = (value) => {
    treegridElement = toElement(value)
  }

  /*
   * Vue calls the newest ref callback with `null` on unmount. A keyed move can
   * mount another element for the ID first, so only the element this
   * callback registered is removed.
   */
  function registry(map: Map<GanttTaskId, HTMLElement>) {
    return (id: GanttTaskId): ElementRef => {
      let registered: HTMLElement | null = null
      return (value) => {
        const element = toElement(value)
        if (element) {
          registered = element
          map.set(id, element)
          return
        }
        if (registered && map.get(id) === registered) map.delete(id)
        registered = null
      }
    }
  }
  const rowRef = registry(rowElements)
  const barRef = registry(barElements)

  // ---- Navigation and focus ----------------------------------------------------------

  /** Remembered row: the Tab target while it is visible. */
  const activeId = shallowRef<GanttTaskId | null>(null)

  const tabTargetId = computed<GanttTaskId | null>(() => {
    const id = activeId.value
    if (id !== null && visibleIndex.value.has(id)) return id
    return visibleRows.value[0]?.id ?? null
  })

  function focusWithin(element: HTMLElement | null): boolean {
    const focused = activeDocument()?.activeElement
    return Boolean(element && focused && element.contains(focused))
  }

  /** Real focus on a row (or the empty chart for `null`), revealing it. */
  function moveFocusTo(id: GanttTaskId | null): void {
    if (id === null) {
      activeId.value = null
      treegridElement?.focus({ preventScroll: true })
      return
    }
    activeId.value = id
    const row = rowElements.get(id)
    if (!row) return
    row.focus({ preventScroll: true })
    // Reveal: the row vertically, then the start of its bar (spec "Reveal").
    scrollNearest(row.querySelector<HTMLElement>('[data-part="title"]') ?? row)
    scrollNearest(barElements.get(id))
  }

  function readDirection(): GanttDirection {
    const explicit = options.dir()
    if (explicit) return explicit
    // Read at keypress only, so hydration never depends on layout.
    return treegridElement &&
      getComputedStyle(treegridElement).direction === 'rtl'
      ? 'rtl'
      : 'ltr'
  }

  /* Rows fully visible in the treegrid and every clipping ancestor. */
  function measurePageStep(): number {
    const doc = activeDocument()
    if (!treegridElement || !doc) return 1
    const clips: DataGridVerticalRange[] = []
    for (
      let element: Element | null = treegridElement;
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
    const header = treegridElement.querySelector('[data-part="header"]')
    if (header) {
      const box = header.getBoundingClientRect()
      if (box.bottom > visible.top && box.top <= visible.top) {
        visible.top = box.bottom
      }
    }
    const rows = visibleRows.value
    const count = countFullyVisibleDataGridRows(
      rows.length,
      (index) => {
        const entry = rows[index]
        const element = entry && rowElements.get(entry.id)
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
        if (!entry.task.editable) return
        openEditor(entry.id)
        break
      case ' ':
        if (ctrl || selectedSet.value === null) return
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
    if (!visibleIndex.value.has(id) || !rowElements.has(id)) return false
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
    if (!task?.editable || editor.value) return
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
      ? treegridElement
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
    const authoritative = getSchedule(task)
    const intent = deriveEditIntent(authoritative, proposed)
    await closeEditor(returnRowFor(state.taskId))
    if (intent === undefined) return
    const request: GanttEditRequest = { taskId: state.taskId, intent, proposed }
    outstanding.set(state.taskId, {
      snapshot: errorsByTask.value.get(state.taskId),
    })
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
    [hierarchy, () => options.taskErrors(), taskStateSignature],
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
        if (previous && !sameSchedule(previous, getSchedule(task))) {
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
      const visibleNow = new Set(rows.map((entry) => entry.id))
      const previousOrder = previousRows.map((entry) => entry.id)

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
        } else if (!task.editable) {
          void closeEditor(returnRowForIn(current, rows, state.taskId))
        } else {
          refreshEditor(state, task)
        }
      }

      if (remembered === null || visibleNow.has(remembered)) {
        if (rowHadFocus) {
          // A keyed re-mount can drop focus; put it back on the same task.
          void nextTick(() => {
            if (!focusWithin(rowElements.get(remembered) ?? null)) {
              moveFocusTo(remembered)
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
            moveFocusTo(target)
          })
        return
      }

      const target = recoveryTarget(previousOrder, remembered, visibleNow)
      activeId.value = target
      if (rowHadFocus) {
        const title = previous.byId.get(remembered)?.title ?? remembered
        announceOwn(messages.value.noLongerShown(title))
        void nextTick(() => {
          moveFocusTo(target)
        })
      }
    },
  )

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
    if (sameSchedule(schedule, state.baseline)) return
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

  return {
    messages,
    format,
    hierarchy,
    visibleRows,
    hierarchyIndex,
    connectors,
    hasTimeline,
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
    getError,
    getDatesText,
    getDependencyLines,
    getDependencyText,
    getBar,
    getSlotProps,
    treegridRef,
    rowRef,
    barRef,
    onRowKeydown,
    onRowFocus,
    onToggleClick,
    onEditButtonClick,
    setDraft,
    saveEditor,
    cancelEditor,
    editorReturnElement,
    focusTask,
    announce,
    dependencyProblems: computed(() => dependencyData.value.duplicateIds),
  }
}

export type GanttController = ReturnType<typeof useGanttController>
