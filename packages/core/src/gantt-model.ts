import type { CalendarDate } from '@internationalized/date'

/*
 * Vue-free Gantt model (docs/components/gantt-spec.md): the records, what an
 * edit changed, the task hierarchy and the dependencies. Everything here is a
 * pure function of its inputs, so server and client give the same answer.
 *
 * Values are `CalendarDate`s compared with `compare()`. They are never
 * converted to `Date`, so a span never shifts across time zones or clock
 * changes.
 */

// ---- Records and requests ---------------------------------------------------

/** Stable task identity. Never an array index or DOM position. */
export type GanttTaskId = string

/**
 * Calendar dates a task occupies. `finish` is inclusive: June 1–3 occupies
 * three days. A one-day task has `start` equal to `finish` and is still a
 * span, distinct from a milestone.
 */
export interface GanttSpan {
  readonly kind: 'span'
  readonly start: CalendarDate
  readonly finish: CalendarDate
}

/** A zero-duration point on one calendar date. */
export interface GanttMilestone {
  readonly kind: 'milestone'
  readonly date: CalendarDate
}

/** A task without dates. It has a row but no bar. */
export interface GanttUnscheduled {
  readonly kind: 'unscheduled'
}

/** Dates a task can be proposed to have: a span or a milestone. */
export type GanttScheduledDates = GanttSpan | GanttMilestone

/** Every schedule a task can have, including none. */
export type GanttSchedule = GanttScheduledDates | GanttUnscheduled

/** One app-owned row. Read by reference; never cloned or mutated. */
export interface GanttTask {
  /** Unique, stable ID. Identity for focus, selection, gestures, and errors. */
  readonly id: GanttTaskId
  /** Parent task ID, or `null`/omitted for a root row. */
  readonly parentId?: GanttTaskId | null
  /** Plain text title. Row name and announcement subject. */
  readonly title: string
  /**
   * App-supplied dates. A parent's span is supplied by the app (a roll-up or
   * an independently committed window); the chart never derives it.
   */
  readonly schedule: GanttSchedule
  /** Whether Edit dates and gestures are available for this row. @default false */
  readonly editable?: boolean
  /**
   * Completion from 0 to 100, drawn in the bar of a span and described with the
   * row. Omit it when it is not known.
   */
  readonly progress?: number
  /**
   * Dates to compare with, such as the approved plan. Display only: they are
   * drawn beside the task's own dates and described with the row.
   */
  readonly baseline?: GanttScheduledDates
  /**
   * Length in working days, a whole number from 1. Without it the dates give
   * the length. Supply it to keep the length when a calendar changes: planning
   * keeps the start and lets the finish follow. What is shown is always the
   * dates. Ignored for a milestone and a parent.
   */
  readonly duration?: number
  /** Limits that planning keeps. */
  readonly constraints?: GanttConstraints
  /** A date to be reminded of. It never moves or stops a task. */
  readonly deadline?: CalendarDate
  /**
   * Planning never moves the task. Links that it breaks are reported.
   * @default false
   */
  readonly manual?: boolean
  /** ID of an entry in `calendars`. Without it the days of the project count. */
  readonly calendarId?: string
  /** Opaque consumer metadata; the chart never reads it. */
  readonly meta?: Readonly<Record<string, unknown>>
}

/**
 * Dates that planning keeps a task within. Each limit is optional. The same
 * date in both start fields is "must start on".
 */
export interface GanttConstraints {
  readonly startNoEarlierThan?: CalendarDate
  readonly startNoLaterThan?: CalendarDate
  readonly finishNoEarlierThan?: CalendarDate
  readonly finishNoLaterThan?: CalendarDate
}

/** Which edge of the predecessor is linked to which edge of the successor. */
export type GanttDependencyType =
  'finish-to-start' | 'start-to-start' | 'finish-to-finish' | 'start-to-finish'

/** One app-owned link between two tasks. */
export interface GanttDependency {
  /** Unique, stable ID. */
  readonly id: string
  readonly type: GanttDependencyType
  /** Task that comes first. May name a task that is not in `tasks`. */
  readonly predecessorId: GanttTaskId
  /** Task that depends on it. May name a task that is not in `tasks`. */
  readonly successorId: GanttTaskId
  /**
   * Whole calendar days added to the link. Positive is lag, negative is lead.
   * With 0, a finish-to-start successor starts the day after the finish, and
   * the two dates of any other type are the same day. Text only: the chart
   * never checks or moves a date by it.
   * @default 0
   */
  readonly lagDays?: number
}

/** The days off of some tasks or people, where they differ from the project's. */
export interface GanttCalendar {
  readonly id: string
  readonly isNonWorkingDay: (date: CalendarDate) => boolean
}

/** A person, a team, a room or a machine. */
export interface GanttResource {
  readonly id: string
  readonly name: string
  /** ID of an entry in `calendars`. Without it the days of the project count. */
  readonly calendarId?: string
  /** Share of each working day that can be planned. 0.5 is half days. @default 1 */
  readonly availability?: number
}

/** One resource that works on one task. */
export interface GanttAssignment {
  readonly taskId: GanttTaskId
  readonly resourceId: string
  /** Share of each working day. @default 1 */
  readonly share?: number
}

/** All data of one plan, as the planning and change functions take it. */
export interface GanttProject {
  /** Sibling order is array order. */
  readonly tasks: readonly GanttTask[]
  readonly dependencies?: readonly GanttDependency[]
  readonly resources?: readonly GanttResource[]
  readonly assignments?: readonly GanttAssignment[]
  readonly calendars?: readonly GanttCalendar[]
  /** The days that the project does not work. Without it every day is worked. */
  readonly isNonWorkingDay?: (date: CalendarDate) => boolean
}

/** Inclusive visible date range of the timeline. App-owned. */
export interface GanttRange {
  readonly start: CalendarDate
  readonly finish: CalendarDate
}

/**
 * What the planner changed, derived from the authoritative schedule and the
 * proposed dates (see "Intent derivation" in the specification).
 */
export type GanttEditIntent =
  'move' | 'change-start' | 'change-finish' | 'change-dates' | 'schedule'

/** The single proposal emitted for a completed, changed edit. */
export interface GanttEditRequest {
  readonly taskId: GanttTaskId
  readonly intent: GanttEditIntent
  /** Proposed dates; the same `kind` as the authoritative schedule, or a span for `schedule`. */
  readonly proposed: GanttScheduledDates
}

/**
 * App-controlled rejection or validation message for one task. Entries are
 * compared by object identity: a new entry object is a new rejection, even
 * when its message text repeats an earlier one.
 */
export interface GanttTaskError {
  readonly taskId: GanttTaskId
  /** Complete, localized sentence. Shown visibly; announced once per entry object. */
  readonly message: string
}

// ---- Dates ------------------------------------------------------------------

/** True when two schedules have the same kind and the same dates. */
export function isSameGanttSchedule(
  a: GanttSchedule,
  b: GanttSchedule,
): boolean {
  if (a.kind !== b.kind) return false
  if (a.kind === 'span' && b.kind === 'span') {
    return a.start.compare(b.start) === 0 && a.finish.compare(b.finish) === 0
  }
  if (a.kind === 'milestone' && b.kind === 'milestone') {
    return a.date.compare(b.date) === 0
  }
  return true
}

/**
 * The schedule the chart renders. A span whose `finish` is before its `start`
 * is invalid app data and is rendered as unscheduled (with a development
 * warning from the component).
 */
export function effectiveGanttSchedule(task: GanttTask): GanttSchedule {
  const schedule = task.schedule
  if (schedule.kind === 'span' && schedule.finish.compare(schedule.start) < 0) {
    return { kind: 'unscheduled' }
  }
  return schedule
}

/** True when `range.finish` is not before `range.start`. */
export function isValidGanttRange(range: GanttRange): boolean {
  return range.finish.compare(range.start) >= 0
}

// ---- Intent derivation --------------------------------------------------------

/**
 * Intent of a completed edit (spec "Intent derivation"), or `undefined` when
 * the proposal equals the authoritative schedule and nothing is emitted.
 *
 * A proposal of a different kind than a scheduled authoritative value cannot
 * come from the editor (its field set follows the authoritative kind), so it
 * is reported as `change-dates` rather than dropped.
 */
export function deriveGanttEditIntent(
  authoritative: GanttSchedule,
  proposed: GanttScheduledDates,
): GanttEditIntent | undefined {
  if (authoritative.kind === 'unscheduled') return 'schedule'
  if (isSameGanttSchedule(authoritative, proposed)) return undefined
  if (authoritative.kind === 'milestone' || proposed.kind === 'milestone') {
    return authoritative.kind === proposed.kind ? 'move' : 'change-dates'
  }
  const startShift = proposed.start.compare(authoritative.start)
  const finishShift = proposed.finish.compare(authoritative.finish)
  if (startShift !== 0 && finishShift === 0) return 'change-start'
  if (startShift === 0 && finishShift !== 0) return 'change-finish'
  return startShift === finishShift ? 'move' : 'change-dates'
}

// ---- Hierarchy --------------------------------------------------------------

/** One task in depth-first display order. */
export interface GanttRowEntry {
  readonly task: GanttTask
  readonly id: GanttTaskId
  /** 1-based level. */
  readonly level: number
  /** Effective parent: `null` for a root, an orphan, or a task in a cycle. */
  readonly parentId: GanttTaskId | null
  /** 1-based position among its effective siblings. */
  readonly posInSet: number
  readonly setSize: number
  /** True when at least one task has this row as its effective parent. */
  readonly hasChildren: boolean
}

/** Data problems the component reports as development warnings. */
export interface GanttHierarchyProblems {
  /** Task IDs that occur more than once (first occurrence wins). */
  readonly duplicateIds: readonly GanttTaskId[]
  /** Tasks whose `parentId` names no task; they render at the root. */
  readonly missingParents: readonly {
    id: GanttTaskId
    parentId: GanttTaskId
  }[]
  /** Tasks whose parent chain loops back to them; they render at the root. */
  readonly cyclicParents: readonly {
    id: GanttTaskId
    parentId: GanttTaskId
  }[]
}

export interface GanttHierarchy {
  /** First task for each ID. */
  readonly byId: ReadonlyMap<GanttTaskId, GanttTask>
  /** Every task (first occurrence per ID) in depth-first order. */
  readonly rows: readonly GanttRowEntry[]
  readonly entries: ReadonlyMap<GanttTaskId, GanttRowEntry>
  /** IDs of tasks with at least one child, in display order. */
  readonly parentIds: readonly GanttTaskId[]
  readonly problems: GanttHierarchyProblems
}

/**
 * Builds the depth-first hierarchy in O(n): root tasks in array order, each
 * followed by its children in array order. A missing or cyclic `parentId`
 * renders the row at the root. Every task in a cycle becomes a root, so the
 * remaining tasks attached to it keep their place under it.
 */
export function buildGanttHierarchy(
  tasks: readonly GanttTask[],
): GanttHierarchy {
  const byId = new Map<GanttTaskId, GanttTask>()
  const duplicateIds: GanttTaskId[] = []
  for (const task of tasks) {
    if (byId.has(task.id)) duplicateIds.push(task.id)
    else byId.set(task.id, task)
  }
  const unique = [...byId.values()]

  const missingParents: { id: GanttTaskId; parentId: GanttTaskId }[] = []
  const declaredParent = new Map<GanttTaskId, GanttTaskId | null>()
  for (const task of unique) {
    const parentId = task.parentId ?? null
    if (parentId !== null && !byId.has(parentId)) {
      missingParents.push({ id: task.id, parentId })
      declaredParent.set(task.id, null)
    } else {
      declaredParent.set(task.id, parentId)
    }
  }

  // Each task has at most one parent pointer, so cycles are found by walking
  // each chain once and marking the nodes that close a loop (O(n) overall).
  const cyclic = new Set<GanttTaskId>()
  const state = new Map<GanttTaskId, 'visiting' | 'done'>()
  for (const task of unique) {
    const path: GanttTaskId[] = []
    let current: GanttTaskId | null = task.id
    while (current !== null && !state.has(current)) {
      state.set(current, 'visiting')
      path.push(current)
      current = declaredParent.get(current) ?? null
    }
    if (current !== null && state.get(current) === 'visiting') {
      const loopStart = path.indexOf(current)
      for (const id of path.slice(loopStart)) cyclic.add(id)
    }
    for (const id of path) state.set(id, 'done')
  }
  const cyclicParents: { id: GanttTaskId; parentId: GanttTaskId }[] = []
  for (const task of unique) {
    if (cyclic.has(task.id)) {
      cyclicParents.push({ id: task.id, parentId: task.parentId ?? '' })
    }
  }

  const effectiveParent = (id: GanttTaskId): GanttTaskId | null =>
    cyclic.has(id) ? null : (declaredParent.get(id) ?? null)

  const children = new Map<GanttTaskId | null, GanttTask[]>()
  for (const task of unique) {
    const parent = effectiveParent(task.id)
    const list = children.get(parent)
    if (list) list.push(task)
    else children.set(parent, [task])
  }

  const rows: GanttRowEntry[] = []
  const entries = new Map<GanttTaskId, GanttRowEntry>()
  const parentIds: GanttTaskId[] = []
  // Iterative depth-first walk, so a deep hierarchy cannot overflow the stack.
  const stack: { tasks: GanttTask[]; index: number; level: number }[] = [
    { tasks: children.get(null) ?? [], index: 0, level: 1 },
  ]
  while (stack.length > 0) {
    const frame = stack[stack.length - 1]
    if (!frame || frame.index >= frame.tasks.length) {
      stack.pop()
      continue
    }
    const task = frame.tasks[frame.index]
    frame.index += 1
    if (!task) continue
    const own = children.get(task.id)
    const entry: GanttRowEntry = {
      task,
      id: task.id,
      level: frame.level,
      parentId: effectiveParent(task.id),
      posInSet: frame.index,
      setSize: frame.tasks.length,
      hasChildren: own !== undefined && own.length > 0,
    }
    rows.push(entry)
    entries.set(task.id, entry)
    if (own && own.length > 0) {
      parentIds.push(task.id)
      stack.push({ tasks: own, index: 0, level: frame.level + 1 })
    }
  }

  return {
    byId,
    rows,
    entries,
    parentIds,
    problems: { duplicateIds, missingParents, cyclicParents },
  }
}

/**
 * Numbers each task by its place in the tree: "1", "1.1", "1.2", "2". The
 * numbers follow from the order of `tasks` and their parents, so they change
 * when a task moves. Don't save them as IDs.
 */
export function numberGanttTasks(
  tasks: readonly GanttTask[],
): ReadonlyMap<GanttTaskId, string> {
  const numbers = new Map<GanttTaskId, string>()
  // A parent comes before the tasks below it.
  for (const { id, parentId, posInSet } of buildGanttHierarchy(tasks).rows) {
    const above = parentId === null ? undefined : numbers.get(parentId)
    numbers.set(id, `${above ? `${above}.` : ''}${String(posInSet)}`)
  }
  return numbers
}

// ---- Dependencies -----------------------------------------------------------

/** The edge of a task that a dependency links. */
export type GanttDependencyEdge = 'start' | 'finish'

/** The edge of the predecessor and of the successor that each type links. */
export const GANTT_DEPENDENCY_EDGES: Readonly<
  Record<
    GanttDependencyType,
    readonly [from: GanttDependencyEdge, to: GanttDependencyEdge]
  >
> = {
  'finish-to-start': ['finish', 'start'],
  'start-to-start': ['start', 'start'],
  'finish-to-finish': ['finish', 'finish'],
  'start-to-finish': ['start', 'finish'],
}

/** What the chart draws from `dependencies`, and what it had to leave out. */
export interface GanttDependencyData {
  /** First dependency per ID, without those of an unknown type. */
  readonly dependencies: readonly GanttDependency[]
  readonly duplicateIds: readonly string[]
  readonly unknownTypes: readonly { id: string; type: string }[]
  /** Lags that are not whole numbers. They count as 0. */
  readonly badLags: readonly { id: string; lagDays: number }[]
}

/**
 * Sorts out dependencies that the chart cannot draw: repeated ids and unknown
 * types. An end that names no task is allowed, and is not reported here.
 */
export function checkGanttDependencies(
  dependencies: readonly GanttDependency[],
): GanttDependencyData {
  const seen = new Set<string>()
  const unique: GanttDependency[] = []
  const duplicateIds: string[] = []
  const unknownTypes: { id: string; type: string }[] = []
  const badLags: { id: string; lagDays: number }[] = []
  for (const dependency of dependencies) {
    if (seen.has(dependency.id)) {
      duplicateIds.push(dependency.id)
      continue
    }
    seen.add(dependency.id)
    const { id, type, lagDays = 0 } = dependency
    if (!Object.hasOwn(GANTT_DEPENDENCY_EDGES, type)) {
      unknownTypes.push({ id, type })
      continue
    }
    if (!Number.isInteger(lagDays)) badLags.push({ id, lagDays })
    unique.push(dependency)
  }
  return { dependencies: unique, duplicateIds, unknownTypes, badLags }
}
