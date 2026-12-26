import { startOfWeek, type CalendarDate } from '@internationalized/date'

import type {
  GanttDateFormatter,
  GanttDependency,
  GanttDependencyTextContext,
  GanttDependencyType,
  GanttEditIntent,
  GanttGestureKind,
  GanttMessages,
  GanttRange,
  GanttSchedule,
  GanttScheduledDates,
  GanttSpan,
  GanttTask,
  GanttTaskDetailsContext,
  GanttTaskId,
  GanttTimeScale,
} from './ghost-gantt'

/*
 * Framework-neutral GhostGantt model (docs/components/gantt-spec.md). Nothing
 * here touches Vue, the DOM, or the clock, so the rules can be tested alone
 * and run identically on the server.
 *
 * Date rules: values are `CalendarDate`s compared with `compare()`. They are
 * never converted to `Date` for layout, so a span never shifts across time
 * zones or DST transitions. Formatting goes through `toDate('UTC')` with
 * `timeZone: 'UTC'` for the same reason.
 */

// ---- Dates ------------------------------------------------------------------

/** Inclusive day count of a span: June 1–3 is 3. */
export function spanDays(start: CalendarDate, finish: CalendarDate): number {
  return finish.compare(start) + 1
}

/** True when two schedules have the same kind and the same dates. */
export function sameSchedule(a: GanttSchedule, b: GanttSchedule): boolean {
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
export function effectiveSchedule(task: GanttTask): GanttSchedule {
  const schedule = task.schedule
  if (schedule.kind === 'span' && schedule.finish.compare(schedule.start) < 0) {
    return { kind: 'unscheduled' }
  }
  return schedule
}

/** True when `range.finish` is not before `range.start`. */
export function isValidRange(range: GanttRange): boolean {
  return range.finish.compare(range.start) >= 0
}

/** Day columns covered by `range`. */
export function rangeDays(range: GanttRange): number {
  return isValidRange(range) ? spanDays(range.start, range.finish) : 0
}

/** One label of the timeline header, in whole day columns. */
export interface GanttTimelineLabel {
  /** First shown date. */
  readonly date: CalendarDate
  /** Day columns from `range.start` to `date`. */
  readonly offset: number
  /** Visible day columns. */
  readonly days: number
  readonly label: string
}

/** The day width is large enough to drop a bar on a chosen date. */
export const canDragAtScale = (scale: GanttTimeScale) =>
  scale === 'day' || scale === 'week'

/*
 * Consecutive units over the range. `next` gives the start of the unit after
 * the one that holds a date; the first and last units are cut to the range.
 */
function timelineUnits(
  range: GanttRange,
  next: (date: CalendarDate) => CalendarDate,
  labelOf: (date: CalendarDate) => string,
): GanttTimelineLabel[] {
  const units: GanttTimelineLabel[] = []
  const end = range.finish.add({ days: 1 })
  let date = range.start
  while (date.compare(end) < 0) {
    const following = earlier(next(date), end)
    units.push({
      date,
      offset: date.compare(range.start),
      days: following.compare(date),
      label: labelOf(date),
    })
    date = following
  }
  return units
}

/**
 * The two label rows of the timeline header (spec "Time scale"). Weeks start
 * on the first day of the week in `locale`, as in GhostCalendar.
 */
export function timelineLabels(
  range: GanttRange,
  scale: GanttTimeScale,
  locale: string,
  quarterLabel: GanttMessages['quarter'],
): { upper: GanttTimelineLabel[]; lower: GanttTimelineLabel[] } {
  const formatted = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, {
      ...options,
      timeZone: 'UTC',
    })
    return (date: CalendarDate) => formatter.format(date.toDate('UTC'))
  }
  const nextMonths = (count: number) => (date: CalendarDate) =>
    date.set({ day: 1 }).add({ months: count - ((date.month - 1) % count) })
  const dayOfMonth = (date: CalendarDate) => String(date.day)

  const wide = !canDragAtScale(scale)
  return {
    upper: wide
      ? timelineUnits(range, nextMonths(12), formatted({ year: 'numeric' }))
      : timelineUnits(
          range,
          nextMonths(1),
          formatted({ month: 'long', year: 'numeric' }),
        ),
    lower:
      scale === 'day'
        ? timelineUnits(range, (date) => date.add({ days: 1 }), dayOfMonth)
        : scale === 'week'
          ? timelineUnits(
              range,
              (date) => startOfWeek(date, locale).add({ days: 7 }),
              dayOfMonth,
            )
          : scale === 'month'
            ? timelineUnits(range, nextMonths(1), formatted({ month: 'short' }))
            : timelineUnits(range, nextMonths(3), (date) =>
                quarterLabel(Math.ceil(date.month / 3) as 1 | 2 | 3 | 4),
              ),
  }
}

/** Where a bar or marker sits in the timeline, in whole day columns. */
export type GanttBarLayout =
  | {
      readonly kind: 'span'
      /** Day columns from `range.start` to the first visible day. */
      readonly offset: number
      /** Visible day columns. */
      readonly days: number
      readonly clippedStart: boolean
      readonly clippedFinish: boolean
    }
  | {
      readonly kind: 'milestone'
      /** Day column of the marker's date. */
      readonly offset: number
    }

/**
 * Clips a schedule to the range. `undefined` means no timeline element: the
 * task is unscheduled, wholly outside the range, or the range is invalid.
 */
export function layoutBar(
  schedule: GanttSchedule,
  range: GanttRange,
): GanttBarLayout | undefined {
  if (!isValidRange(range)) return undefined
  if (schedule.kind === 'milestone') {
    if (
      schedule.date.compare(range.start) < 0 ||
      schedule.date.compare(range.finish) > 0
    ) {
      return undefined
    }
    return { kind: 'milestone', offset: schedule.date.compare(range.start) }
  }
  if (schedule.kind !== 'span') return undefined
  const clippedStart = schedule.start.compare(range.start) < 0
  const clippedFinish = schedule.finish.compare(range.finish) > 0
  const first = clippedStart ? range.start : schedule.start
  const last = clippedFinish ? range.finish : schedule.finish
  if (last.compare(first) < 0) return undefined
  return {
    kind: 'span',
    offset: first.compare(range.start),
    days: spanDays(first, last),
    clippedStart,
    clippedFinish,
  }
}

// ---- Non-working days ----------------------------------------------------------------

/** The answers of `isNonWorkingDay` for the range and for every task's dates. */
export interface GanttNonWorkingDays {
  /** Day 0 of `days`. */
  readonly origin: CalendarDate
  /** The days that are not worked, counted from `origin`. */
  readonly days: ReadonlySet<number>
}

/**
 * Asks once for each distinct date. The dates of a drag need no more questions:
 * a preview stays within the task's own dates and the range. A date whose
 * question throws counts as worked.
 */
export function findNonWorkingDays(
  range: GanttRange,
  tasks: readonly GanttTask[],
  isNonWorkingDay: (date: CalendarDate) => boolean,
  onError: (error: unknown) => void,
): GanttNonWorkingDays {
  const origin = range.start
  const asked = new Set<number>()
  const days = new Set<number>()
  const ask = (start: CalendarDate, finish: CalendarDate) => {
    const last = finish.compare(origin)
    for (let day = start.compare(origin); day <= last; day += 1) {
      if (asked.has(day)) continue
      asked.add(day)
      try {
        if (isNonWorkingDay(origin.add({ days: day }))) days.add(day)
      } catch (error) {
        onError(error)
      }
    }
  }
  ask(range.start, range.finish)
  for (const task of tasks) {
    const { schedule } = task
    if (schedule.kind === 'span') ask(schedule.start, schedule.finish)
  }
  return { origin, days }
}

/** Runs of non-working days in the range, as day columns. */
export function nonWorkingRuns(
  range: GanttRange,
  { days }: GanttNonWorkingDays,
): { offset: number; days: number }[] {
  const runs: { offset: number; days: number }[] = []
  for (let day = 0; day < rangeDays(range); day += 1) {
    if (!days.has(day)) continue
    const run = runs.at(-1)
    if (run && run.offset + run.days === day) run.days += 1
    else runs.push({ offset: day, days: 1 })
  }
  return runs
}

/** Working days of a span, `undefined` for a milestone or no dates. */
export function countWorkingDays(
  schedule: GanttSchedule,
  { origin, days }: GanttNonWorkingDays,
): number | undefined {
  if (schedule.kind !== 'span') return undefined
  const last = schedule.finish.compare(origin)
  let count = 0
  for (let day = schedule.start.compare(origin); day <= last; day += 1) {
    if (!days.has(day)) count += 1
  }
  return count
}

// ---- Progress and baseline -------------------------------------------------------------

/** `task.progress` held between 0 and 100, `undefined` when it is not a finite number. */
export function readProgress({ progress }: GanttTask): number | undefined {
  return typeof progress === 'number' && Number.isFinite(progress)
    ? Math.min(100, Math.max(0, progress))
    : undefined
}

/**
 * The share of a visible bar that its progress fills, from 0 to 1. Progress is
 * a share of the whole task, so days cut off by the range are filled first.
 */
export function progressFill(
  schedule: GanttSpan,
  bar: { readonly days: number },
  range: GanttRange,
  progress: number,
): number {
  const done = (spanDays(schedule.start, schedule.finish) * progress) / 100
  const hidden = Math.max(0, range.start.compare(schedule.start))
  return Math.min(1, Math.max(0, (done - hidden) / bar.days))
}

/**
 * `task.baseline`, `undefined` for a span that ends before it starts. A record
 * may have had a field of this name before the chart read it, so any other
 * value is left out too.
 */
export function readBaseline({
  baseline,
}: GanttTask): GanttScheduledDates | undefined {
  switch (baseline?.kind) {
    case 'milestone':
      return baseline
    case 'span':
      return baseline.finish.compare(baseline.start) < 0 ? undefined : baseline
    default:
      return undefined
  }
}

// ---- Gestures ----------------------------------------------------------------------

const earlier = (a: CalendarDate, b: CalendarDate) =>
  a.compare(b) <= 0 ? a : b
const later = (a: CalendarDate, b: CalendarDate) => (a.compare(b) >= 0 ? a : b)
const clampDate = (date: CalendarDate, min: CalendarDate, max: CalendarDate) =>
  earlier(later(date, min), max)

/** Inclusive day-offset bounds of a move gesture. */
export interface GanttMoveBounds {
  readonly min: number
  readonly max: number
}

/**
 * Day offsets a move gesture may reach (spec "Range clamping"): with
 * authoritative dates `s`–`f`, `[min(0, range.start − s), max(0, range.finish
 * − f)]`. A task inside the range moves until either date reaches a boundary;
 * a clipped task can move back towards the range but never further out.
 * `undefined` when both bounds are `0`: the body has no move target.
 */
export function moveOffsetBounds(
  schedule: GanttSchedule,
  range: GanttRange,
): GanttMoveBounds | undefined {
  if (!isValidRange(range) || schedule.kind === 'unscheduled') return undefined
  const first = schedule.kind === 'span' ? schedule.start : schedule.date
  const last = schedule.kind === 'span' ? schedule.finish : schedule.date
  const min = Math.min(0, range.start.compare(first))
  const max = Math.max(0, range.finish.compare(last))
  return min === 0 && max === 0 ? undefined : { min, max }
}

/** Which gesture targets a task's timeline element has (spec "Gestures"). */
export interface GanttGestureTargets {
  /** The body moves the task. */
  readonly move: boolean
  /** The start edge resizes; absent on a clipped start or a milestone. */
  readonly start: boolean
  /** The finish edge resizes; absent on a clipped finish or a milestone. */
  readonly finish: boolean
}

const NO_TARGETS: GanttGestureTargets = {
  move: false,
  start: false,
  finish: false,
}

const withinRange = (date: CalendarDate, range: GanttRange) =>
  date.compare(range.start) >= 0 && date.compare(range.finish) <= 0

/** Gesture targets of an editable task; callers pass non-editable tasks no targets. */
export function gestureTargets(
  schedule: GanttSchedule,
  range: GanttRange,
): GanttGestureTargets {
  if (!isValidRange(range) || schedule.kind === 'unscheduled') return NO_TARGETS
  const move = moveOffsetBounds(schedule, range) !== undefined
  if (schedule.kind === 'milestone')
    return { move, start: false, finish: false }
  return {
    move,
    start: withinRange(schedule.start, range),
    finish: withinRange(schedule.finish, range),
  }
}

/**
 * Whole-day offset for a horizontal pointer movement (spec "Day snapping").
 * `deltaPixels` is the physical movement plus the chart's horizontal scroll
 * since activation; it is negated in RTL before rounding, so a half day
 * rounds the same way in both directions. Returns `0` (never `-0`) for an
 * unmeasurable day width.
 */
export function snapDayOffset(
  deltaPixels: number,
  dayWidth: number,
  dir: 'ltr' | 'rtl',
): number {
  if (!(dayWidth > 0) || !Number.isFinite(deltaPixels)) return 0
  const logical = dir === 'rtl' ? -deltaPixels : deltaPixels
  const days = Math.round(logical / dayWidth)
  return days === 0 ? 0 : days
}

/**
 * Preview dates of a gesture `offset` days from the authoritative schedule
 * (spec "Day snapping" and "Range clamping"). A move keeps the duration and
 * clamps the offset; a resize moves one edge, clamped to the range and to
 * the other edge (minimum one day). `undefined` when the schedule has no such
 * target.
 */
export function gesturePreview(
  schedule: GanttSchedule,
  kind: GanttGestureKind,
  offset: number,
  range: GanttRange,
): GanttScheduledDates | undefined {
  if (schedule.kind === 'unscheduled' || !isValidRange(range)) return undefined
  if (kind === 'move') {
    const bounds = moveOffsetBounds(schedule, range)
    if (!bounds) return undefined
    const days = Math.min(bounds.max, Math.max(bounds.min, offset))
    return schedule.kind === 'milestone'
      ? { kind: 'milestone', date: schedule.date.add({ days }) }
      : {
          kind: 'span',
          start: schedule.start.add({ days }),
          finish: schedule.finish.add({ days }),
        }
  }
  if (schedule.kind !== 'span') return undefined
  const targets = gestureTargets(schedule, range)
  if (kind === 'change-start') {
    if (!targets.start) return undefined
    const start = clampDate(
      schedule.start.add({ days: offset }),
      range.start,
      earlier(schedule.finish, range.finish),
    )
    return { kind: 'span', start, finish: schedule.finish }
  }
  if (!targets.finish) return undefined
  const finish = clampDate(
    schedule.finish.add({ days: offset }),
    later(schedule.start, range.start),
    range.finish,
  )
  return { kind: 'span', start: schedule.start, finish }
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
export function deriveEditIntent(
  authoritative: GanttSchedule,
  proposed: GanttScheduledDates,
): GanttEditIntent | undefined {
  if (authoritative.kind === 'unscheduled') return 'schedule'
  if (sameSchedule(authoritative, proposed)) return undefined
  if (authoritative.kind === 'milestone' || proposed.kind === 'milestone') {
    return authoritative.kind === proposed.kind ? 'move' : 'change-dates'
  }
  const startShift = proposed.start.compare(authoritative.start)
  const finishShift = proposed.finish.compare(authoritative.finish)
  if (startShift !== 0 && finishShift === 0) return 'change-start'
  if (startShift === 0 && finishShift !== 0) return 'change-finish'
  return startShift === finishShift ? 'move' : 'change-dates'
}

// ---- Hierarchy ------------------------------------------------------------------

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
 * Rows not hidden by a collapsed ancestor, in display order. `expanded` may
 * hold IDs that are not parents or not in `tasks`; they are ignored here.
 */
export function visibleGanttRows(
  hierarchy: GanttHierarchy,
  expanded: ReadonlySet<GanttTaskId>,
): GanttRowEntry[] {
  const visible: GanttRowEntry[] = []
  const shown = new Set<GanttTaskId>()
  for (const entry of hierarchy.rows) {
    const parent = entry.parentId
    if (parent === null || (shown.has(parent) && expanded.has(parent))) {
      visible.push(entry)
      shown.add(entry.id)
    }
  }
  return visible
}

/**
 * The visible, collapsed ancestor row that hides `id`: the outermost
 * collapsed ancestor, since every ancestor above it is expanded. `undefined`
 * when the task is visible or not in the hierarchy.
 */
export function hiddenInAncestor(
  hierarchy: GanttHierarchy,
  expanded: ReadonlySet<GanttTaskId>,
  id: GanttTaskId,
): GanttRowEntry | undefined {
  let outermost: GanttRowEntry | undefined
  let current = hierarchy.entries.get(id)
  while (current && current.parentId !== null) {
    const parent = hierarchy.entries.get(current.parentId)
    if (!parent) break
    if (!expanded.has(parent.id)) outermost = parent
    current = parent
  }
  return outermost
}

// ---- Dependencies ------------------------------------------------------------------

/** One line of a row's Dependencies cell. */
export interface GanttDependencyLine {
  readonly dependency: GanttDependency
  /** `after` for an incoming link, `before` for an outgoing one. */
  readonly direction: 'after' | 'before'
  readonly context: GanttDependencyTextContext
  /** The other endpoint is not in `tasks`. */
  readonly dangling: boolean
}

/** Each type's edge of the predecessor and of the successor. */
const DEPENDENCY_EDGES: Readonly<
  Record<GanttDependencyType, readonly [from: GanttEdge, to: GanttEdge]>
> = {
  'finish-to-start': ['finish', 'start'],
  'start-to-start': ['start', 'start'],
  'finish-to-finish': ['finish', 'finish'],
  'start-to-finish': ['start', 'finish'],
}

type GanttEdge = 'start' | 'finish'

/** What the chart draws from `dependencies`, and what it had to leave out. */
export interface GanttDependencyData {
  /** First dependency per ID, without those of an unknown type. */
  readonly dependencies: readonly GanttDependency[]
  readonly duplicateIds: readonly string[]
  readonly unknownTypes: readonly { id: string; type: string }[]
  /** Lags that are not whole numbers. They count as 0. */
  readonly badLags: readonly { id: string; lagDays: number }[]
}

export function uniqueDependencies(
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
    if (!Object.hasOwn(DEPENDENCY_EDGES, type)) {
      unknownTypes.push({ id, type })
      continue
    }
    if (!Number.isInteger(lagDays)) badLags.push({ id, lagDays })
    unique.push(dependency)
  }
  return { dependencies: unique, duplicateIds, unknownTypes, badLags }
}

/**
 * Dependencies cell lines per task, in `dependencies` array order, built in
 * O(n + m). A link with both endpoints missing produces nothing.
 */
export function buildDependencyLines(
  hierarchy: GanttHierarchy,
  dependencies: readonly GanttDependency[],
  expanded: ReadonlySet<GanttTaskId>,
): Map<GanttTaskId, GanttDependencyLine[]> {
  const lines = new Map<GanttTaskId, GanttDependencyLine[]>()
  const push = (id: GanttTaskId, line: GanttDependencyLine) => {
    const list = lines.get(id)
    if (list) list.push(line)
    else lines.set(id, [line])
  }
  const contextFor = (
    dependency: GanttDependency,
    otherId: GanttTaskId,
  ): GanttDependencyTextContext => ({
    dependency,
    other: hierarchy.byId.get(otherId),
    otherId,
    otherHiddenIn: hiddenInAncestor(hierarchy, expanded, otherId)?.task,
  })
  for (const dependency of dependencies) {
    const { predecessorId, successorId } = dependency
    if (hierarchy.byId.has(successorId)) {
      push(successorId, {
        dependency,
        direction: 'after',
        context: contextFor(dependency, predecessorId),
        dangling: !hierarchy.byId.has(predecessorId),
      })
    }
    if (hierarchy.byId.has(predecessorId)) {
      push(predecessorId, {
        dependency,
        direction: 'before',
        context: contextFor(dependency, successorId),
        dangling: !hierarchy.byId.has(successorId),
      })
    }
  }
  return lines
}

/** Geometry of one connector, in day columns and visible-row indexes. */
export interface GanttConnectorLayout {
  readonly dependency: GanttDependency
  /** Day column position of the predecessor's linked edge (or marker centre). */
  readonly fromDay: number
  readonly fromRow: number
  /** Day column position of the successor's linked edge (or marker centre). */
  readonly toDay: number
  readonly toRow: number
}

/** Where an edge is drawn. A milestone has one date, so one place, for both. */
function edgeDay(
  schedule: GanttScheduledDates,
  edge: GanttEdge,
  range: GanttRange,
): number {
  if (schedule.kind === 'milestone') {
    return schedule.date.compare(range.start) + 0.5
  }
  return edge === 'start'
    ? schedule.start.compare(range.start)
    : schedule.finish.compare(range.start) + 1
}

/**
 * Connectors for links whose endpoints are both visible and scheduled, from
 * the predecessor's edge to the successor's edge that the type names. Positions
 * use the unclipped dates, so a connector to a clipped bar points past the range
 * edge rather than to the clip. Overlapping or backwards links are laid out
 * as supplied.
 */
export function layoutConnectors(
  visibleRows: readonly GanttRowEntry[],
  dependencies: readonly GanttDependency[],
  range: GanttRange,
  /** The schedule drawn for a task; a gesture preview substitutes its dates. */
  scheduleOf: (task: GanttTask) => GanttSchedule = effectiveSchedule,
): GanttConnectorLayout[] {
  if (!isValidRange(range)) return []
  const rowIndex = new Map<GanttTaskId, number>()
  visibleRows.forEach((entry, index) => rowIndex.set(entry.id, index))
  const result: GanttConnectorLayout[] = []
  for (const dependency of dependencies) {
    const fromRow = rowIndex.get(dependency.predecessorId)
    const toRow = rowIndex.get(dependency.successorId)
    if (fromRow === undefined || toRow === undefined) continue
    const from = visibleRows[fromRow]
    const to = visibleRows[toRow]
    if (!from || !to) continue
    const fromSchedule = scheduleOf(from.task)
    const toSchedule = scheduleOf(to.task)
    if (
      fromSchedule.kind === 'unscheduled' ||
      toSchedule.kind === 'unscheduled'
    )
      continue
    const [fromEdge, toEdge] = DEPENDENCY_EDGES[dependency.type]
    const fromDay = edgeDay(fromSchedule, fromEdge, range)
    const toDay = edgeDay(toSchedule, toEdge, range)
    result.push({ dependency, fromDay, fromRow, toDay, toRow })
  }
  return result
}

// ---- Focus recovery --------------------------------------------------------------

/**
 * Where focus goes when the focused row's task is removed (spec "Recovery
 * after removal"): the next visible row after the removed row's previous
 * position, else the previous visible row, else `null` for the empty chart.
 * `previousOrder` is the visible order before the update.
 */
export function recoveryTarget(
  previousOrder: readonly GanttTaskId[],
  removedId: GanttTaskId,
  nextVisible: ReadonlySet<GanttTaskId>,
): GanttTaskId | null {
  const index = previousOrder.indexOf(removedId)
  if (index !== -1) {
    for (let next = index + 1; next < previousOrder.length; next += 1) {
      const id = previousOrder[next]
      if (id !== undefined && nextVisible.has(id)) return id
    }
    for (let previous = index - 1; previous >= 0; previous -= 1) {
      const id = previousOrder[previous]
      if (id !== undefined && nextVisible.has(id)) return id
    }
  }
  const [first] = nextVisible
  return first ?? null
}

// ---- Text ----------------------------------------------------------------------------

/**
 * Month and day in `locale`, formatted in UTC from the date's UTC midnight,
 * so no viewing time zone can shift it.
 */
export function createGanttDateFormatter(locale: string): GanttDateFormatter {
  const formatter = new Intl.DateTimeFormat(locale, {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
  return (date) => formatter.format(date.toDate('UTC'))
}

/** "June 1 to June 3", "June 7", "June 9", or "not scheduled". */
function briefDates(
  schedule: GanttSchedule,
  format: GanttDateFormatter,
): string {
  if (schedule.kind === 'milestone') return format(schedule.date)
  if (schedule.kind === 'unscheduled') return 'not scheduled'
  return schedule.start.compare(schedule.finish) === 0
    ? format(schedule.start)
    : `${format(schedule.start)} to ${format(schedule.finish)}`
}

/** "1 day" or "3 days". */
const countOf = (count: number, unit: string) =>
  `${String(count)} ${unit}${count === 1 ? '' : 's'}`

const gestureWord = (gesture: GanttGestureKind) =>
  gesture === 'move' ? 'Move' : 'Resize'

function endpointName(context: GanttDependencyTextContext): string {
  return context.other
    ? context.other.title
    : `a missing task, ${context.otherId},`
}

/** "finish-to-start", or "finish-to-start, 2 days lag". */
function linkText({ type, lagDays = 0 }: GanttDependency): string {
  if (lagDays === 0 || !Number.isInteger(lagDays)) return type
  return `${type}, ${countOf(Math.abs(lagDays), 'day')} ${lagDays > 0 ? 'lag' : 'lead'}`
}

/** "finishes" or "starts": the edge that the link names at one end. */
function edgeVerb({ type }: GanttDependency, end: 'from' | 'to'): string {
  const [from, to] = DEPENDENCY_EDGES[type]
  return (end === 'from' ? from : to) === 'start' ? 'starts' : 'finishes'
}

function endpointNotes(context: GanttDependencyTextContext): string {
  const link = linkText(context.dependency)
  if (!context.other) return ` (${link}; not in this schedule)`
  let notes = ` (${link})`
  if (effectiveSchedule(context.other).kind === 'unscheduled') {
    notes += ' (not scheduled)'
  }
  if (context.otherHiddenIn) {
    notes += ` (hidden in ${context.otherHiddenIn.title})`
  }
  return notes
}

/** "June 1 to June 3, 3 days", or "June 9" for a milestone. */
const datesWithLength = (
  dates: GanttScheduledDates,
  format: GanttDateFormatter,
): string =>
  dates.kind === 'span'
    ? `${briefDates(dates, format)}, ${countOf(spanDays(dates.start, dates.finish), 'day')}`
    : format(dates.date)

function taskDetails(context: GanttTaskDetailsContext): string {
  const { workingDays, progress, baseline, format } = context
  const sentences: string[] = []
  if (workingDays !== undefined) {
    sentences.push(`${countOf(workingDays, 'working day')}.`)
  }
  if (progress !== undefined) {
    // Rounded down, so that 99.6 is not read as complete.
    sentences.push(`${String(Math.floor(progress))}% complete.`)
  }
  if (baseline) sentences.push(`Baseline ${datesWithLength(baseline, format)}.`)
  return sentences.join(' ')
}

/** English defaults for every {@link GanttMessages} member. */
export const defaultGanttMessages: GanttMessages = {
  columnTask: 'Task',
  columnDates: 'Dates',
  columnDependencies: 'Dependencies',
  editDates: (task) => `Edit dates: ${task.title}`,
  editDatesButton: (task) => `Edit dates for ${task.title}`,
  editDatesButtonLabel: 'Edit dates',
  fieldStart: 'Start',
  fieldFinish: 'Finish',
  fieldDate: 'Date',
  save: 'Save',
  cancel: 'Cancel',
  dateRequired: (field) =>
    field === 'start'
      ? 'Enter a start date.'
      : field === 'finish'
        ? 'Enter a finish date.'
        : 'Enter a date.',
  finishBeforeStart: 'Finish must be on or after start.',
  dates: (schedule, format) => {
    if (schedule.kind === 'unscheduled') return 'Not scheduled'
    if (schedule.kind === 'milestone') {
      return `Milestone, ${format(schedule.date)}`
    }
    return datesWithLength(schedule, format)
  },
  taskDetails,
  quarter: (quarter) => `Q${String(quarter)}`,
  dependencyBefore: (context) =>
    `Before ${endpointName(context)} ${edgeVerb(context.dependency, 'to')}${endpointNotes(context)}`,
  dependencyAfter: (context) =>
    `After ${endpointName(context)} ${edgeVerb(context.dependency, 'from')}${endpointNotes(context)}`,
  changedDuringEdit: (task, gesture, format) =>
    `${task.title} changed to ${briefDates(effectiveSchedule(task), format)}. ${gestureWord(gesture)} canceled.`,
  editorRefreshed: (task, format) =>
    `${task.title} changed to ${briefDates(effectiveSchedule(task), format)}. Review the dates and save again.`,
  noLongerShown: (title) => `${title} is no longer shown.`,
  canceled: (_title, gesture) => `${gestureWord(gesture)} canceled.`,
  scheduleUpdated: (task, format) =>
    `${task.title}: ${briefDates(effectiveSchedule(task), format)}.`,
}

/** Defaults merged with consumer overrides; `undefined` members keep the default. */
export function resolveGanttMessages(
  overrides: Partial<GanttMessages> | undefined,
): GanttMessages {
  if (!overrides) return defaultGanttMessages
  const d = defaultGanttMessages
  return {
    columnTask: overrides.columnTask ?? d.columnTask,
    columnDates: overrides.columnDates ?? d.columnDates,
    columnDependencies: overrides.columnDependencies ?? d.columnDependencies,
    editDates: overrides.editDates ?? d.editDates,
    editDatesButton: overrides.editDatesButton ?? d.editDatesButton,
    editDatesButtonLabel:
      overrides.editDatesButtonLabel ?? d.editDatesButtonLabel,
    fieldStart: overrides.fieldStart ?? d.fieldStart,
    fieldFinish: overrides.fieldFinish ?? d.fieldFinish,
    fieldDate: overrides.fieldDate ?? d.fieldDate,
    save: overrides.save ?? d.save,
    cancel: overrides.cancel ?? d.cancel,
    taskDetails: overrides.taskDetails ?? d.taskDetails,
    dateRequired: overrides.dateRequired ?? d.dateRequired,
    finishBeforeStart: overrides.finishBeforeStart ?? d.finishBeforeStart,
    dates: overrides.dates ?? d.dates,
    quarter: overrides.quarter ?? d.quarter,
    dependencyBefore: overrides.dependencyBefore ?? d.dependencyBefore,
    dependencyAfter: overrides.dependencyAfter ?? d.dependencyAfter,
    changedDuringEdit: overrides.changedDuringEdit ?? d.changedDuringEdit,
    editorRefreshed: overrides.editorRefreshed ?? d.editorRefreshed,
    noLongerShown: overrides.noLongerShown ?? d.noLongerShown,
    canceled: overrides.canceled ?? d.canceled,
    scheduleUpdated: overrides.scheduleUpdated ?? d.scheduleUpdated,
  }
}
