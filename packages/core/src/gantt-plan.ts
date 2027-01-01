import { getDayOfWeek, type CalendarDate } from '@internationalized/date'
import type { GanttChange } from './gantt-changes.js'
import {
  buildGanttHierarchy,
  checkGanttDependencies,
  effectiveGanttSchedule,
  GANTT_DEPENDENCY_EDGES,
  isSameGanttSchedule,
  type GanttDependency,
  type GanttDependencyEdge,
  type GanttHierarchy,
  type GanttSchedule,
  type GanttScheduledDates,
  type GanttTask,
  type GanttTaskId,
} from './gantt-model.js'

/*
 * What people expect from a planning tool, as plain functions beside the chart
 * (docs/components/gantt-spec.md, "Slack, cascades and roll-ups"). The chart
 * itself still calculates no schedule.
 *
 * Dates are counted as whole days from one base date, so that a link is a
 * comparison of two numbers. They become `CalendarDate`s again in the result.
 */

export interface GanttPlanOptions {
  /** The function that the chart takes. Without it every day is worked. */
  readonly isNonWorkingDay?: (date: CalendarDate) => boolean
}

/**
 * Makes an `isNonWorkingDay` function from plain data, for example from the
 * settings of a project in your database.
 */
export function createGanttWorkWeek({
  workdays,
  exceptions = [],
}: {
  /** The days of the week that are worked. 0 is Sunday. */
  readonly workdays: readonly number[]
  /**
   * Holidays, and days that are worked although their day of the week is not.
   * Both dates are included. A later exception wins over an earlier one.
   */
  readonly exceptions?: readonly {
    readonly start: CalendarDate
    readonly finish: CalendarDate
    readonly working: boolean
  }[]
}): (date: CalendarDate) => boolean {
  const worked = new Set(workdays)
  const newestFirst = [...exceptions].reverse()
  return (date) => {
    const exception = newestFirst.find(
      ({ start, finish }) =>
        date.compare(start) >= 0 && date.compare(finish) <= 0,
    )
    // In American English a week starts on Sunday, which makes that day 0.
    return !(exception?.working ?? worked.has(getDayOfWeek(date, 'en-US')))
  }
}

/** New dates for one task. The application decides whether to save them. */
export interface GanttScheduleChange {
  readonly taskId: GanttTaskId
  readonly schedule: GanttScheduledDates
}

/** A link that was not counted. */
export interface GanttPlanProblem {
  readonly dependencyId: string
  /**
   * - `cycle`: it leads to a task in a circle of links, or after one.
   * - `missing-task`: one of its tasks is not in `tasks`.
   * - `unscheduled`: one of its tasks has no dates, nor has any task below it.
   * - `parent-link`: its type has no single answer for a parent.
   */
  readonly reason: 'cycle' | 'missing-task' | 'unscheduled' | 'parent-link'
  /** From `planGantt`: the tasks of the circle, in the order of its links. */
  readonly cycle?: readonly GanttTaskId[]
}

/** A whole plan: the dates of every task, and what moved or stands in the way. */
export interface GanttPlan {
  /** Every task that has dates, parents included. */
  readonly tasks: ReadonlyMap<GanttTaskId, GanttPlannedTask>
  /** The tasks that move, and why. */
  readonly moves: readonly GanttPlannedMove[]
  /** The same moves as changes for the application. */
  readonly changes: readonly GanttChange[]
  readonly conflicts: readonly GanttPlanConflict[]
  /** Links that were not counted. */
  readonly problems: readonly GanttPlanProblem[]
  /** Last finish of all tasks, or `null` without dates. */
  readonly finish: CalendarDate | null
}

/** One task of a {@link GanttPlan}. */
export interface GanttPlannedTask {
  readonly schedule: GanttScheduledDates
  /** Working days. 0 for a milestone. */
  readonly duration: number
  /** The earliest dates that the links and limits allow. */
  readonly early: GanttScheduledDates
  /** The latest dates that the links and limits allow. */
  readonly late: GanttScheduledDates
  /**
   * Working days it can slip before the plan ends later or a limit breaks.
   * Negative when it is late. `null` in a circle of links, or when its calendar
   * has no working day.
   */
  readonly totalFloat: number | null
  /**
   * Working days it can slip before another task has to move. Never negative.
   * `null` in the same cases as `totalFloat`.
   */
  readonly freeFloat: number | null
  readonly critical: boolean
  /**
   * Working days after its deadline, 0 when it keeps it or has none. At least 1
   * when it is missed, also when only days off are between.
   */
  readonly daysLate: number
}

/** New dates for one task, with the link or rule that asked for them. */
export interface GanttPlannedMove {
  readonly taskId: GanttTaskId
  readonly from: GanttSchedule
  readonly to: GanttScheduledDates
  readonly because:
    | { readonly kind: 'link'; readonly dependencyId: string }
    | { readonly kind: 'constraint' | 'calendar' | 'children' }
}

/** A link or a limit that the dates of the plan break. */
export type GanttPlanConflict =
  /** The task starts or ends too early for this link. */
  | {
      readonly kind: 'link'
      readonly taskId: GanttTaskId
      readonly dependencyId: string
      /** The first dates that would keep the link. */
      readonly allowed: GanttScheduledDates
    }
  /** The task is outside one of its own limits. */
  | { readonly kind: 'constraint'; readonly taskId: GanttTaskId }
  /** Its calendar has no working day near its dates. */
  | { readonly kind: 'calendar'; readonly taskId: GanttTaskId }

export interface Span {
  readonly start: number
  readonly finish: number
}

/** A task without children that has dates: the only kind that moves. */
export interface Leaf extends Span {
  /** Its place among the leaves. */
  readonly index: number
  readonly task: GanttTask
  readonly dates: GanttScheduledDates
}

export interface Link {
  readonly dependency: GanttDependency
  /** The ends that it links. */
  readonly edges: readonly [from: GanttDependencyEdge, to: GanttDependencyEdge]
  /** Days from the one end to the other. A new task starts the day after. */
  readonly offset: number
  readonly from: readonly Leaf[]
  readonly to: readonly Leaf[]
}

export interface WorkCalendar {
  /** The first working day on or after `day`, or with -1 on or before it. */
  readonly nearest: (day: number, step: 1 | -1) => number
  /** The day that makes `work` working days with the working day `day`. */
  readonly count: (day: number, work: number, step: 1 | -1) => number
  /** Working days from `start` to `finish`, both included. */
  readonly between: (start: number, finish: number) => number
}

/** The tasks and links of a plan, as numbers and references. */
interface Network {
  readonly hierarchy: GanttHierarchy
  /** The date of day 0. */
  readonly base: CalendarDate | undefined
  readonly day: (date: CalendarDate) => number
  /** In the order of the rows. */
  readonly leaves: readonly Leaf[]
  /** The tasks without children below a task, or the task itself. */
  readonly below: (id: GanttTaskId) => readonly GanttTask[]
  /** Those of them that have dates. */
  readonly leavesBelow: (id: GanttTaskId) => readonly Leaf[]
  /** The links that can be counted. */
  readonly links: readonly Link[]
  /** Why the others can't. */
  readonly reasons: Map<string, GanttPlanProblem['reason']>
  /** All links with a type of their own ID. */
  readonly checked: readonly GanttDependency[]
}

interface Order {
  /** The links that leave each task. */
  readonly next: ReadonlyMap<Leaf, readonly Link[]>
  /**
   * Tasks and links, each after everything that it waits for. Those in a circle
   * and after one are missing.
   */
  readonly order: readonly (Leaf | Link)[]
}

interface Plan extends Pick<Network, 'day' | 'leaves' | 'below'>, Order {
  readonly calendar: WorkCalendar
  /** Working days in each task. */
  readonly work: ReadonlyMap<Leaf, number>
  readonly problems: readonly {
    readonly link: GanttDependency
    readonly problem: GanttPlanProblem
  }[]
}

/**
 * How far to look for a working day. It ends the search when the application's
 * function answers "day off" for every date; the day then counts as worked.
 */
const SEARCH_DAYS = 3660

export function createCalendar(
  base: CalendarDate | undefined,
  isNonWorkingDay: GanttPlanOptions['isNonWorkingDay'],
  /** Where a search ends that finds no working day. By default where it began. */
  nowhere: (day: number, step: 1 | -1) => number = (day) => day,
): WorkCalendar {
  if (!base || !isNonWorkingDay) {
    return {
      nearest: (day) => day,
      count: (day, work, step) => day + (Math.max(work, 1) - 1) * step,
      between: (start, finish) => Math.max(0, finish - start + 1),
    }
  }
  // Working days from the base date up to each day, and back from it. So any
  // stretch is counted with two lookups, and each date is asked for once.
  const after = { sums: [0], step: 1, date: base }
  const before = { sums: [0], step: -1, date: base.subtract({ days: 1 }) }
  const countTo = (day: number): number => {
    const side = day < 0 ? before : after
    const { sums, step } = side
    const index = Math.abs(day)
    while (sums.length <= index) {
      const isOff = isNonWorkingDay(side.date)
      sums.push((sums[sums.length - 1] ?? 0) + (isOff ? 0 : step))
      side.date = side.date.add({ days: step })
    }
    return sums[index] ?? 0
  }
  const isWorked = (day: number): boolean => countTo(day + 1) > countTo(day)
  const nearest = (day: number, step: 1 | -1): number => {
    if (!Number.isFinite(day)) return day
    for (let away = 0; away < SEARCH_DAYS; away += 1) {
      if (isWorked(day + away * step)) return day + away * step
    }
    return nowhere(day, step)
  }
  return {
    nearest,
    count(day, work, step) {
      let current = day
      for (let left = work; left > 1; left -= 1) {
        current = nearest(current + step, step)
      }
      return current
    },
    between: (start, finish) =>
      Math.max(0, countTo(finish + 1) - countTo(start)),
  }
}

export const isLink = (item: Leaf | Link): item is Link => 'dependency' in item

export function readNetwork(
  tasks: readonly GanttTask[],
  dependencies: readonly GanttDependency[],
): Network {
  const hierarchy = buildGanttHierarchy(tasks)

  let base: CalendarDate | undefined
  let baseDay = 0
  const day = (date: CalendarDate): number => {
    const number = date.calendar.toJulianDay(date)
    if (!base) {
      base = date
      baseDay = number
    }
    return number - baseDay
  }
  const leafById = new Map<GanttTaskId, Leaf>()
  for (const { task, hasChildren } of hierarchy.rows) {
    const dates = effectiveGanttSchedule(task)
    if (hasChildren || dates.kind === 'unscheduled') continue
    const [start, finish] =
      dates.kind === 'span'
        ? [dates.start, dates.finish]
        : [dates.date, dates.date]
    leafById.set(task.id, {
      index: leafById.size,
      task,
      dates,
      start: day(start),
      finish: day(finish),
    })
  }

  // Rows are in display order, so the tasks below a parent follow it directly.
  const rowIndex = new Map(hierarchy.rows.map((row, index) => [row.id, index]))
  const known = new Map<GanttTaskId, readonly GanttTask[]>()
  const below = (id: GanttTaskId): readonly GanttTask[] => {
    const cached = known.get(id)
    if (cached) return cached
    const found: GanttTask[] = []
    const first = rowIndex.get(id)
    const row = first === undefined ? undefined : hierarchy.rows[first]
    if (first !== undefined && row) {
      if (!row.hasChildren) found.push(row.task)
      for (let index = first + 1; index < hierarchy.rows.length; index += 1) {
        const next = hierarchy.rows[index]
        if (!next || next.level <= row.level) break
        if (!next.hasChildren) found.push(next.task)
      }
    }
    known.set(id, found)
    return found
  }
  const withDates = new Map<GanttTaskId, readonly Leaf[]>()
  const leavesBelow = (id: GanttTaskId): readonly Leaf[] => {
    let found = withDates.get(id)
    if (!found) {
      const own = leafById.get(id)
      found = own
        ? [own]
        : below(id).flatMap((task) => leafById.get(task.id) ?? [])
      withDates.set(id, found)
    }
    return found
  }

  const reasons = new Map<string, GanttPlanProblem['reason']>()
  const links: Link[] = []
  const checked = checkGanttDependencies(dependencies).dependencies
  for (const dependency of checked) {
    const { id, type, predecessorId, successorId, lagDays = 0 } = dependency
    const predecessor = hierarchy.entries.get(predecessorId)
    const successor = hierarchy.entries.get(successorId)
    if (!predecessor || !successor) {
      reasons.set(id, 'missing-task')
      continue
    }
    // The start of a parent is the earliest one below it, and its finish the
    // latest. Only these combinations ask the same of every task below it.
    if (
      (predecessor.hasChildren &&
        type !== 'finish-to-start' &&
        type !== 'finish-to-finish') ||
      (successor.hasChildren &&
        type !== 'finish-to-start' &&
        type !== 'start-to-start')
    ) {
      reasons.set(id, 'parent-link')
      continue
    }
    const from = leavesBelow(predecessorId)
    const to = leavesBelow(successorId)
    if (from.length === 0 || to.length === 0) {
      reasons.set(id, 'unscheduled')
      continue
    }
    links.push({
      dependency,
      edges: GANTT_DEPENDENCY_EDGES[type],
      offset:
        (Number.isInteger(lagDays) ? lagDays : 0) +
        (type === 'finish-to-start' ? 1 : 0),
      from,
      to,
    })
  }

  const leaves = [...leafById.values()]
  return {
    hierarchy,
    base,
    day,
    leaves,
    below,
    leavesBelow,
    links,
    reasons,
    checked,
  }
}

/**
 * Kahn's algorithm over tasks and links. A link is an entry of its own, so one
 * between two large parents costs their sum and not their product.
 */
export function sortNetwork(
  leaves: readonly Leaf[],
  links: readonly Link[],
): Order {
  const waiting = new Map<Leaf | Link, number>()
  const next = new Map<Leaf, Link[]>()
  for (const link of links) {
    waiting.set(link, link.from.length)
    for (const leaf of link.from) {
      const out = next.get(leaf)
      if (out) out.push(link)
      else next.set(leaf, [link])
    }
    for (const leaf of link.to) waiting.set(leaf, (waiting.get(leaf) ?? 0) + 1)
  }
  const order: (Leaf | Link)[] = leaves.filter((leaf) => !waiting.has(leaf))
  // The loop appends to the array that it walks.
  for (const item of order) {
    for (const after of isLink(item) ? item.to : (next.get(item) ?? [])) {
      const left = (waiting.get(after) ?? 0) - 1
      waiting.set(after, left)
      if (left === 0) order.push(after)
    }
  }
  return { next, order }
}

function readPlan(
  tasks: readonly GanttTask[],
  dependencies: readonly GanttDependency[],
  { isNonWorkingDay }: GanttPlanOptions,
): Plan {
  const network = readNetwork(tasks, dependencies)
  const { base, day, leaves, below, links, reasons, checked } = network
  const calendar = createCalendar(base, isNonWorkingDay)
  const { next, order } = sortNetwork(leaves, links)
  const reached = new Set(order)
  for (const link of links) {
    if (link.to.some((leaf) => !reached.has(leaf))) {
      reasons.set(link.dependency.id, 'cycle')
    }
  }
  return {
    calendar,
    day,
    leaves,
    below,
    next,
    order,
    work: new Map(
      leaves.map((leaf) => [leaf, calendar.between(leaf.start, leaf.finish)]),
    ),
    problems: checked.flatMap((link) => {
      const reason = reasons.get(link.id)
      return reason
        ? [{ link, problem: { dependencyId: link.id, reason } }]
        : []
    }),
  }
}

/** The successors of the tasks in `from`, theirs, and so on. */
export function findFollowers(
  { leaves, next }: Pick<Plan, 'leaves' | 'next'>,
  from: ReadonlySet<GanttTaskId>,
): ReadonlySet<GanttTaskId> {
  const followers = new Set<GanttTaskId>()
  const seen = new Set<Link>()
  const queue = leaves.filter(({ task }) => from.has(task.id))
  // The loop appends to the array that it walks.
  for (const leaf of queue) {
    for (const link of next.get(leaf) ?? []) {
      if (seen.has(link)) continue
      seen.add(link)
      for (const after of link.to) {
        if (followers.has(after.task.id)) continue
        followers.add(after.task.id)
        queue.push(after)
      }
    }
  }
  return followers
}

/**
 * Moves the successors of a delayed task later, until no link is broken. It
 * never moves a task earlier and never changes `tasks`: the application decides
 * what to do with the changes.
 *
 * A moved task starts on the first working day that keeps all its links, and
 * keeps its number of working days. Only tasks without children move. Use
 * {@link rollUpGanttParents} for the parents afterwards.
 */
export function pushGanttSuccessors(
  tasks: readonly GanttTask[],
  dependencies: readonly GanttDependency[],
  options: GanttPlanOptions & {
    /** Look only at successors of these tasks, and at theirs. Omit for all tasks. */
    readonly from?: readonly GanttTaskId[]
  } = {},
): {
  /** In the order of the rows. */
  readonly changes: readonly GanttScheduleChange[]
  readonly problems: readonly GanttPlanProblem[]
} {
  const plan = readPlan(tasks, dependencies, options)
  const { nearest, count } = plan.calendar
  const from =
    options.from &&
    new Set(options.from.flatMap((id) => plan.below(id).map((t) => t.id)))
  const followers = from && findFollowers(plan, from)

  const minStart = new Map<Leaf, number>()
  const minFinish = new Map<Leaf, number>()
  const moved = new Map<Leaf, Span>()
  for (const item of plan.order) {
    if (isLink(item)) {
      const [from, to] = item.edges
      const ends = item.from.map((leaf) => (moved.get(leaf) ?? leaf)[from])
      const day = Math.max(...ends) + item.offset
      const limits = to === 'start' ? minStart : minFinish
      for (const leaf of item.to) {
        limits.set(leaf, Math.max(limits.get(leaf) ?? day, day))
      }
      continue
    }
    if (followers && !followers.has(item.task.id)) continue
    const start = minStart.get(item) ?? item.start
    const finish = minFinish.get(item)
    const isEarly = finish !== undefined && item.finish < finish
    if (item.start >= start && !isEarly) continue
    const work = plan.work.get(item) ?? 0
    const length = item.finish - item.start
    let first = nearest(start, 1)
    if (finish !== undefined) {
      // The working days end on or after `finish` exactly when they start on or
      // after the day that is `work` working days before it.
      first = Math.max(
        first,
        work > 0
          ? count(nearest(finish, 1), work, -1)
          : nearest(finish - length, 1),
      )
    }
    moved.set(item, {
      start: first,
      finish: work > 0 ? count(first, work, 1) : first + length,
    })
  }

  return {
    changes: plan.leaves.flatMap((leaf) => {
      const span = moved.get(leaf)
      if (!span) return []
      const { dates, task } = leaf
      // From the task's own dates, so that they keep its calendar system.
      const schedule: GanttScheduledDates =
        dates.kind === 'milestone'
          ? {
              kind: 'milestone',
              date: dates.date.add({ days: span.start - leaf.start }),
            }
          : {
              kind: 'span',
              start: dates.start.add({ days: span.start - leaf.start }),
              finish: dates.finish.add({ days: span.finish - leaf.finish }),
            }
      return [{ taskId: task.id, schedule }]
    }),
    problems: plan.problems
      .filter(
        ({ link }) =>
          !from ||
          plan
            .below(link.predecessorId)
            .some(({ id }) => from.has(id) || followers?.has(id)) ||
          plan.below(link.successorId).some(({ id }) => followers?.has(id)),
      )
      .map(({ problem }) => problem),
  }
}

/**
 * The span of each parent, from the earliest start to the latest finish below
 * it. Only those that differ from the parent's own dates, in the order of the
 * rows. A parent with no dates below it is left as it is.
 */
export function rollUpGanttParents(
  tasks: readonly GanttTask[],
): readonly GanttScheduleChange[] {
  const { rows, entries } = buildGanttHierarchy(tasks)
  const spans = new Map<
    GanttTaskId,
    { start: CalendarDate; finish: CalendarDate }
  >()
  for (const { task, hasChildren, parentId } of rows) {
    const dates = effectiveGanttSchedule(task)
    if (hasChildren || dates.kind === 'unscheduled') continue
    const [start, finish] =
      dates.kind === 'span'
        ? [dates.start, dates.finish]
        : [dates.date, dates.date]
    let above = parentId
    while (above !== null) {
      const span = spans.get(above)
      spans.set(above, {
        start: span && span.start.compare(start) <= 0 ? span.start : start,
        finish: span && span.finish.compare(finish) >= 0 ? span.finish : finish,
      })
      above = entries.get(above)?.parentId ?? null
    }
  }
  return rows.flatMap(({ task }) => {
    const span = spans.get(task.id)
    if (!span) return []
    const schedule: GanttScheduledDates = { kind: 'span', ...span }
    return isSameGanttSchedule(task.schedule, schedule)
      ? []
      : [{ taskId: task.id, schedule }]
  })
}

/**
 * How many working days each task can slip before `finish` moves. 0 or less is
 * critical. It is negative when the task already finishes too late. Tasks with
 * children, without dates, in a circle or after one are not in the map.
 *
 * The count is exact when every task begins and ends on a working day. A task
 * can show a day too many when it has two links to the same task, one for its
 * start and one for its finish, and that task is planned to end on a day off.
 */
export function findGanttSlack(
  tasks: readonly GanttTask[],
  dependencies: readonly GanttDependency[],
  options: GanttPlanOptions & {
    /** The date to keep. Default: the latest finish of all tasks without children. */
    readonly finish?: CalendarDate
  } = {},
): {
  readonly slack: ReadonlyMap<GanttTaskId, number>
  readonly problems: readonly GanttPlanProblem[]
} {
  const plan = readPlan(tasks, dependencies, options)
  const { nearest, count, between } = plan.calendar
  const end = options.finish
    ? plan.day(options.finish)
    : plan.leaves.reduce((day, leaf) => Math.max(day, leaf.finish), -Infinity)

  const maxStart = new Map<Leaf, number>()
  const maxFinish = new Map<Leaf, number>()
  const latest = new Map<Leaf, Span>()
  for (const item of [...plan.order].reverse()) {
    if (isLink(item)) {
      const [from, to] = item.edges
      // A task in a circle has none. The link is one of the problems.
      const ends = item.to.flatMap((leaf) => latest.get(leaf)?.[to] ?? [])
      if (ends.length === 0) continue
      const day = Math.min(...ends) - item.offset
      const limits = from === 'finish' ? maxFinish : maxStart
      for (const leaf of item.from) {
        limits.set(leaf, Math.min(limits.get(leaf) ?? day, day))
      }
      continue
    }
    const work = plan.work.get(item) ?? 0
    const length = item.finish - item.start
    const finish = Math.min(end, maxFinish.get(item) ?? end)
    const start = maxStart.get(item) ?? finish
    const first =
      work > 0
        ? Math.min(nearest(start, -1), count(nearest(finish, -1), work, -1))
        : nearest(Math.min(start, finish - length), -1)
    const last = work > 0 ? count(first, work, 1) : first + length
    // Where it is now is also a place that it can keep. That matters when it
    // begins or ends on a day off, where a moved task is never put.
    const holds = item.start <= start && item.finish <= finish
    latest.set(item, {
      start: holds ? Math.max(first, item.start) : first,
      finish: holds ? Math.max(last, item.finish) : last,
    })
  }

  const slack = new Map<GanttTaskId, number>()
  for (const leaf of plan.leaves) {
    const span = latest.get(leaf)
    if (!span) continue
    slack.set(
      leaf.task.id,
      span.finish < leaf.finish
        ? 0 - between(span.finish + 1, leaf.finish)
        : between(leaf.finish + 1, span.finish),
    )
  }
  return { slack, problems: plan.problems.map(({ problem }) => problem) }
}
