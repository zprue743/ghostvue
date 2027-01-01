import type { CalendarDate } from '@internationalized/date'
import { setGanttTask, type GanttChange } from './gantt-changes.js'
import {
  createCalendar,
  findFollowers,
  isLink,
  readNetwork,
  sortNetwork,
  type GanttPlan,
  type GanttPlanConflict,
  type GanttPlannedMove,
  type GanttPlannedTask,
  type GanttPlanProblem,
  type Leaf,
  type Link,
  type Span,
  type WorkCalendar,
} from './gantt-plan.js'
import {
  isSameGanttSchedule,
  type GanttConstraints,
  type GanttDependencyEdge,
  type GanttProject,
  type GanttScheduledDates,
  type GanttTaskId,
} from './gantt-model.js'

/*
 * The planning rules (docs/components/gantt-spec.md, "Planning rules"). Dates
 * are whole days counted from one base date, as in gantt-plan.ts. The tasks are
 * read once in the order of their links to find the new dates, and again for
 * the earliest dates. They are read once backwards for the latest dates.
 */

/** The first days that the links of a task allow, and the link that asks. */
interface Bounds extends Record<GanttDependencyEdge, number> {
  links: Partial<Record<GanttDependencyEdge, Link>>
}

/** A task while its dates are worked out. */
interface Job {
  readonly leaf: Leaf
  readonly calendar: WorkCalendar
  readonly limits: GanttConstraints
  /** Working days to plan with. */
  work: number
  /** The dates of the plan. */
  now: Span
  /** What the links ask of it in the plan. */
  readonly asked: Bounds
  because?: GanttPlannedMove['because']
  /** The earliest dates, and what the links ask for them. */
  early: Span
  readonly askedEarly: Bounds
  /** The latest dates. */
  late: Span
  float?: { readonly total: number; readonly free: number }
  /** It stays where it is, and links count with its dates. */
  isPinned: boolean
  /** It has no float: it is in a circle, or has no working day. */
  hasNoFloat: boolean
  hasNoWorkday: boolean
}

const none = (): Bounds => ({ start: -Infinity, finish: -Infinity, links: {} })

const isSameSpan = (a: Span, b: Span) =>
  a.start === b.start && a.finish === b.finish

const isFiniteSpan = ({ start, finish }: Span) =>
  Number.isFinite(start) && Number.isFinite(finish)

/** Where `work` working days go that start on the working day `start`. */
const fill = ({ calendar }: Job, start: number, work: number): Span => ({
  start,
  finish: calendar.count(start, work, 1),
})

/**
 * Working days from after `limit` to `finish`. Past the limit is late by at
 * least one day, also when only days off are between them.
 */
const daysPast = (calendar: WorkCalendar, limit: number, finish: number) =>
  finish > limit ? Math.max(1, calendar.between(limit + 1, finish)) : 0

/** The first day that a link allows, given the dates of the tasks before it. */
function askedDay(link: Link, dates: (leaf: Leaf) => Span): number {
  const [edge] = link.edges
  let day = -Infinity
  for (const leaf of link.from) day = Math.max(day, dates(leaf)[edge])
  return day + link.offset
}

/** Adds what a link asks to the tasks after it. */
function ask(
  link: Link,
  dates: (leaf: Leaf) => Span,
  bounds: (leaf: Leaf) => Bounds,
): void {
  const day = askedDay(link, dates)
  const [, edge] = link.edges
  for (const leaf of link.to) {
    const bound = bounds(leaf)
    if (day <= bound[edge]) continue
    bound[edge] = day
    bound.links[edge] = link
  }
}

/** The tasks of a circle that the link is part of, or `undefined`. */
function findCircle(
  link: Link,
  next: ReadonlyMap<Leaf, readonly Link[]>,
): { leaves: Leaf[]; links: Link[] } | undefined {
  const goal = new Set(link.from)
  const via = new Map<Leaf, { link: Link; from: Leaf } | undefined>()
  for (const leaf of link.to) via.set(leaf, undefined)
  // Breadth first, so the circle is a shortest one. The loop adds to its map.
  for (const leaf of via.keys()) {
    if (goal.has(leaf)) {
      const leaves = [leaf]
      const links = [link]
      for (let step = via.get(leaf); step; step = via.get(step.from)) {
        leaves.unshift(step.from)
        links.push(step.link)
      }
      return { leaves, links }
    }
    for (const out of next.get(leaf) ?? []) {
      for (const after of out.to) {
        if (!via.has(after)) via.set(after, { link: out, from: leaf })
      }
    }
  }
  return undefined
}

/** All links that are part of a circle, with the tasks of the circle. */
function findCircles(
  leaves: readonly Leaf[],
  links: readonly Link[],
): ReadonlyMap<Link, readonly Leaf[]> {
  const circles = new Map<Link, readonly Leaf[]>()
  const reached = new Set(sortNetwork(leaves, links).order)
  // What is before or after all circles has no part in one.
  const back = links
    .filter((link) => !reached.has(link))
    .map((link) => ({ ...link, from: link.to, to: link.from, link }))
  const reachedBack = new Set(sortNetwork(leaves, back).order)
  const left = back.flatMap((item) => (reachedBack.has(item) ? [] : item.link))
  if (left.length === 0) return circles

  const { next } = sortNetwork([], left)
  const row = new Map(leaves.map((leaf, index) => [leaf, index]))
  for (const link of left) {
    if (circles.has(link)) continue
    const circle = findCircle(link, next)
    if (!circle) continue
    // Each circle starts with its first row, whichever link it was found from.
    const rows = circle.leaves.map((leaf) => row.get(leaf) ?? 0)
    const first = rows.indexOf(Math.min(...rows))
    const ordered = [
      ...circle.leaves.slice(first),
      ...circle.leaves.slice(0, first),
    ]
    for (const part of circle.links) {
      if (!circles.has(part)) circles.set(part, ordered)
    }
  }
  return circles
}

/**
 * Plans a project: which tasks have to move so that links, limits and working
 * days hold, why, what stands in the way, and how much room is left.
 *
 * It saves nothing and never changes its input. `changes` holds the new dates
 * for {@link applyGanttChanges}. With `changed: []` nothing moves, and the
 * answer describes the dates as they are.
 */
export function planGantt(
  project: GanttProject,
  options: {
    /**
     * The tasks that changed. Only they and what follows from them can move.
     * Omit for all tasks.
     */
    readonly changed?: readonly GanttTaskId[]
    /**
     * What happens to free time between tasks. `keep` uses it up before a later
     * task moves. `close` also pulls later tasks back to the first date that
     * their links and limits allow.
     * @default 'keep'
     */
    readonly gaps?: 'keep' | 'close'
    /** Critical at this much total float or less. @default 0 */
    readonly criticalFloat?: number
  } = {},
): GanttPlan {
  const { changed, gaps = 'keep', criticalFloat = 0 } = options
  const network = readNetwork(project.tasks, project.dependencies ?? [])
  const { hierarchy, base, leaves, below, leavesBelow, reasons } = network
  const { rows } = hierarchy

  // ---- Calendars and dates

  const day = network.day
  const nowhere = (_: number, step: 1 | -1) => step * Infinity
  const projectCalendar = createCalendar(base, project.isNonWorkingDay, nowhere)
  const calendars = new Map<string, WorkCalendar>()
  for (const { id, isNonWorkingDay } of project.calendars ?? []) {
    if (!calendars.has(id)) {
      calendars.set(id, createCalendar(base, isNonWorkingDay, nowhere))
    }
  }
  const calendarOf = (id: string | undefined): WorkCalendar => {
    const own = id === undefined ? undefined : calendars.get(id)
    return own ?? projectCalendar
  }

  const known = new Map<number, CalendarDate>()
  /** The date of a day, in the calendar system of `like`. */
  const date = (number: number, like: CalendarDate): CalendarDate => {
    if (like.calendar.identifier !== base?.calendar.identifier) {
      return like.add({ days: number - day(like) })
    }
    let found = known.get(number)
    if (!found) known.set(number, (found = base.add({ days: number })))
    return found
  }
  const toDates = (leaf: Leaf, span: Span): GanttScheduledDates => {
    const { dates } = leaf
    return isSameSpan(leaf, span)
      ? dates
      : dates.kind === 'milestone'
        ? { kind: 'milestone', date: date(span.start, dates.date) }
        : {
            kind: 'span',
            start: date(span.start, dates.start),
            finish: date(span.finish, dates.finish),
          }
  }

  // ---- Links

  const all = sortNetwork(leaves, network.links)
  const circles =
    all.order.length < leaves.length + network.links.length
      ? findCircles(leaves, network.links)
      : new Map<Link, readonly Leaf[]>()
  for (const { dependency } of circles.keys()) {
    reasons.set(dependency.id, 'cycle')
  }
  const links = network.links.filter((link) => !circles.has(link))
  const { next, order } = circles.size > 0 ? sortNetwork(leaves, links) : all

  const circleEnds = [...circles.keys()]
  const before = new Set(circleEnds.flatMap(({ from }) => from))
  const inCircle = new Set(
    circleEnds.flatMap(({ to }) => to.filter((leaf) => before.has(leaf))),
  )

  // ---- Tasks

  /** The first and the last start that the limits of a task allow. */
  const limitStart = (
    { calendar, limits }: Pick<Job, 'calendar' | 'limits'>,
    work: number,
  ): { earliest: number; latest: number } => {
    const { startNoEarlierThan, startNoLaterThan } = limits
    const { finishNoEarlierThan, finishNoLaterThan } = limits
    const nearest = (limit: CalendarDate | undefined, step: 1 | -1) =>
      limit ? calendar.nearest(day(limit), step) : step * -Infinity
    return {
      earliest: Math.max(
        nearest(startNoEarlierThan, 1),
        calendar.count(nearest(finishNoEarlierThan, 1), work, -1),
      ),
      latest: Math.min(
        nearest(startNoLaterThan, -1),
        calendar.count(nearest(finishNoLaterThan, -1), work, -1),
      ),
    }
  }

  const createJob = (leaf: Leaf): Job => {
    const { task, dates, start, finish } = leaf
    const calendar = calendarOf(task.calendarId)
    const limits = task.constraints ?? {}
    // A task that is only on days off keeps its number of days.
    const work =
      dates.kind === 'milestone'
        ? 1
        : calendar.between(start, finish) || finish - start + 1
    // A limit can also bring it back to a working day before its dates.
    const hasNoWorkday =
      !Number.isFinite(calendar.nearest(start, 1)) &&
      !Number.isFinite(limitStart({ calendar, limits }, work).latest)
    const now = { start, finish }
    return {
      leaf,
      calendar,
      limits,
      work,
      now,
      asked: none(),
      early: now,
      askedEarly: none(),
      late: now,
      isPinned: task.manual === true || hasNoWorkday || inCircle.has(leaf),
      hasNoFloat: hasNoWorkday || inCircle.has(leaf),
      hasNoWorkday,
    }
  }
  const jobs: Job[] = []
  const job = (leaf: Leaf): Job => (jobs[leaf.index] ??= createJob(leaf))

  const named =
    changed &&
    new Set(changed.flatMap((id) => below(id).map((task) => task.id)))
  const followers = named && findFollowers({ leaves, next }, named)
  const isNamed = ({ task }: Leaf): boolean => !named || named.has(task.id)
  const canMove = (leaf: Leaf): boolean =>
    isNamed(leaf) || followers?.has(leaf.task.id) === true

  /** Compares with the limits as they are written, also those on a day off. */
  const breaksLimit = ({ limits, now }: Job): boolean => {
    const { startNoEarlierThan, startNoLaterThan } = limits
    const { finishNoEarlierThan, finishNoLaterThan } = limits
    return (
      (!!startNoEarlierThan && now.start < day(startNoEarlierThan)) ||
      (!!startNoLaterThan && now.start > day(startNoLaterThan)) ||
      (!!finishNoEarlierThan && now.finish < day(finishNoEarlierThan)) ||
      (!!finishNoLaterThan && now.finish > day(finishNoLaterThan))
    )
  }

  /** The first start that the links of a task allow. */
  const linkStart = (
    { calendar }: Job,
    { start, finish }: Span,
    work: number,
  ): number =>
    Math.max(
      calendar.nearest(start, 1),
      calendar.count(calendar.nearest(finish, 1), work, -1),
    )

  // ---- New dates

  const place = (item: Job): void => {
    const { leaf, calendar, asked, now } = item
    const { dates } = leaf
    const { duration } = leaf.task
    let { work } = item
    if (
      dates.kind === 'span' &&
      duration !== undefined &&
      Number.isInteger(duration) &&
      duration > 0
    ) {
      work = duration
    }
    const limit = limitStart(item, work)
    const linked = linkStart(item, asked, work)
    const keepsLinks = now.start >= asked.start && now.finish >= asked.finish
    const isFree = gaps === 'keep' || linked === -Infinity
    const ownStart = calendar.nearest(now.start, 1)
    if (
      // Nobody touched it and nothing asks for other dates. It can then also
      // stay on a day off, with a limit on that day.
      !isNamed(leaf) &&
      isFree &&
      work === item.work &&
      keepsLinks &&
      !breaksLimit(item)
    ) {
      return
    }

    const own = isFree ? ownStart : -Infinity
    const wanted = Math.max(own, limit.earliest, linked)
    const start = Math.min(wanted, limit.latest)
    const span = fill(item, start, work)
    if (!isFiniteSpan(span)) {
      // Its calendar ends before a date that works.
      item.isPinned = item.hasNoFloat = item.hasNoWorkday = true
      return
    }
    item.work = work
    if (isSameSpan(span, now)) return
    item.now = span
    const link =
      calendar.nearest(asked.start, 1) === linked
        ? asked.links.start
        : asked.links.finish
    item.because =
      limit.latest < wanted
        ? { kind: 'constraint' }
        : link && linked === start && !(keepsLinks && linked === own)
          ? { kind: 'link', dependencyId: link.dependency.id }
          : limit.earliest === start && limit.earliest !== own
            ? { kind: 'constraint' }
            : { kind: 'calendar' }
  }
  const planned = (leaf: Leaf): Span => job(leaf).now
  for (const item of order) {
    if (isLink(item)) ask(item, planned, (leaf) => job(leaf).asked)
    else if (!job(item).isPinned && canMove(item)) place(job(item))
  }

  let end = -Infinity
  let last: Leaf | undefined
  for (const leaf of leaves) {
    if (planned(leaf).finish <= end) continue
    end = planned(leaf).finish
    last = leaf
  }

  // ---- Earliest dates

  const beforeNext = (leaf: Leaf): Span =>
    job(leaf).isPinned ? planned(leaf) : job(leaf).early
  for (const entry of order) {
    if (isLink(entry)) {
      ask(entry, beforeNext, (leaf) => job(leaf).askedEarly)
      continue
    }
    const item = job(entry)
    const { now, work } = item
    const limit = limitStart(item, work)
    const first = Math.max(
      limit.earliest,
      linkStart(item, item.askedEarly, work),
    )
    // When nothing comes before it, it can begin where it is.
    const own = first === -Infinity ? now.start : first
    const start = Math.min(own, limit.latest)
    const span =
      item.hasNoFloat || start === now.start ? now : fill(item, start, work)
    item.early = isFiniteSpan(span) ? span : now
  }

  // ---- Latest dates

  /** The latest dates that end by `finish` and start by `start`. */
  const latest = (item: Job, { start, finish }: Span): Span => {
    const { calendar, work, now } = item
    const first = Math.min(
      calendar.nearest(start, -1),
      calendar.count(calendar.nearest(finish, -1), work, -1),
    )
    const span = fill(item, first, work)
    // Where it is now is also a place that it can keep. That matters when it
    // begins or ends on a day off, where a moved task is never put.
    return now.start <= start && now.finish <= finish
      ? {
          start: Math.max(span.start, now.start),
          finish: Math.max(span.finish, now.finish),
        }
      : span
  }
  /** What the links that leave a task allow, given the dates after them. */
  const room = (leaf: Leaf, dates: (leaf: Leaf) => Span): Span => {
    let start = Infinity
    let finish = end
    for (const { edges, offset, to } of next.get(leaf) ?? []) {
      let limit = Infinity
      for (const after of to) limit = Math.min(limit, dates(after)[edges[1]])
      limit -= offset
      if (edges[0] === 'finish') finish = Math.min(finish, limit)
      else start = Math.min(start, limit)
    }
    return { start, finish }
  }
  const float = ({ calendar, now }: Job, { finish }: Span): number =>
    finish < now.finish
      ? 0 - daysPast(calendar, finish, now.finish)
      : calendar.between(now.finish + 1, finish)

  // A deadline also counts for the tasks below the one that has it.
  const deadlines = new Map<GanttTaskId, number>()
  for (const { id, parentId, task } of rows) {
    const above = parentId === null ? undefined : deadlines.get(parentId)
    deadlines.set(
      id,
      Math.min(
        above ?? Infinity,
        task.deadline ? day(task.deadline) : Infinity,
      ),
    )
  }

  const afterLast = (leaf: Leaf): Span =>
    job(leaf).isPinned ? planned(leaf) : job(leaf).late
  for (let index = order.length - 1; index >= 0; index -= 1) {
    const leaf = order[index]
    if (!leaf || isLink(leaf)) continue
    const item = job(leaf)
    item.late = item.now
    if (item.hasNoFloat) continue
    const { startNoLaterThan, finishNoLaterThan } = item.limits
    const links = room(leaf, afterLast)
    const span = latest(item, {
      start: Math.min(
        links.start,
        startNoLaterThan ? day(startNoLaterThan) : Infinity,
      ),
      finish: Math.min(
        links.finish,
        finishNoLaterThan ? day(finishNoLaterThan) : Infinity,
        deadlines.get(leaf.task.id) ?? Infinity,
      ),
    })
    if (!isFiniteSpan(span)) continue
    const free = latest(item, room(leaf, planned))
    item.late = span
    item.float = {
      total: float(item, span),
      free: isFiniteSpan(free) ? Math.max(0, float(item, free)) : 0,
    }
  }

  // ---- Result

  const tasks = new Map<GanttTaskId, GanttPlannedTask>()
  const moves: GanttPlannedMove[] = []
  const changes: GanttChange[] = []
  for (const { id, task, hasChildren } of rows) {
    const parts = leavesBelow(id)
    const [only] = parts
    if (!only) continue

    /** The dates of the task, or from the first to the last below a parent. */
    const around = (key: 'now' | 'early' | 'late'): GanttScheduledDates => {
      if (!hasChildren) return toDates(only, job(only)[key])
      const dates = (leaf: Leaf): Span => job(leaf)[key]
      let first = only
      let final = only
      for (const leaf of parts) {
        if (dates(leaf).start < dates(first).start) first = leaf
        if (dates(leaf).finish > dates(final).finish) final = leaf
      }
      const start = toDates(first, dates(first))
      const finish = toDates(final, dates(final))
      return {
        kind: 'span',
        start: start.kind === 'span' ? start.start : start.date,
        finish: finish.kind === 'span' ? finish.finish : finish.date,
      }
    }
    const schedule = around('now')
    const calendar = calendarOf(task.calendarId)
    let first = Infinity
    let final = -Infinity
    let total = Infinity
    let free = Infinity
    for (const leaf of parts) {
      first = Math.min(first, planned(leaf).start)
      final = Math.max(final, planned(leaf).finish)
      const room = job(leaf).float
      if (!room) continue
      total = Math.min(total, room.total)
      free = Math.min(free, room.free)
    }
    const totalFloat = total === Infinity ? null : total
    tasks.set(id, {
      schedule,
      duration:
        schedule.kind === 'milestone' ? 0 : calendar.between(first, final),
      early: around('early'),
      late: around('late'),
      totalFloat,
      freeFloat: free === Infinity ? null : free,
      critical: totalFloat !== null && totalFloat <= criticalFloat,
      daysLate: task.deadline
        ? daysPast(calendar, day(task.deadline), final)
        : 0,
    })

    const because = hasChildren
      ? parts.some(canMove) && { kind: 'children' as const }
      : job(only).because
    if (!because || isSameGanttSchedule(task.schedule, schedule)) continue
    moves.push({ taskId: id, from: task.schedule, to: schedule, because })
    changes.push(
      setGanttTask(task, {
        schedule,
        // A task that has a length keeps it in step with its dates.
        ...(!hasChildren &&
          schedule.kind === 'span' &&
          task.duration !== undefined && { duration: job(only).work }),
      }),
    )
  }

  // ---- What stands in the way

  const conflicts: GanttPlanConflict[] = []
  for (const leaf of leaves) {
    const item = job(leaf)
    const taskId = leaf.task.id
    if (item.hasNoWorkday) conflicts.push({ kind: 'calendar', taskId })
    if (breaksLimit(item)) conflicts.push({ kind: 'constraint', taskId })
  }
  for (const link of links) {
    const asked = askedDay(link, planned)
    const [, edge] = link.edges
    for (const leaf of link.to) {
      const item = job(leaf)
      const { now, work } = item
      if (now[edge] >= asked) continue
      const start = linkStart(item, { ...none(), [edge]: asked }, work)
      const span = fill(item, start, work)
      conflicts.push({
        kind: 'link',
        taskId: leaf.task.id,
        dependencyId: link.dependency.id,
        allowed: toDates(leaf, isFiniteSpan(span) ? span : now),
      })
    }
  }

  const circleOf = new Map(
    [...circles].map(([link, found]) => [
      link.dependency.id,
      found.map(({ task }) => task.id),
    ]),
  )
  return {
    tasks,
    moves,
    changes,
    conflicts,
    problems: network.checked.flatMap(({ id }): GanttPlanProblem[] => {
      const reason = reasons.get(id)
      const cycle = circleOf.get(id)
      return reason
        ? [{ dependencyId: id, reason, ...(cycle && { cycle }) }]
        : []
    }),
    finish: last
      ? date(
          end,
          last.dates.kind === 'span' ? last.dates.finish : last.dates.date,
        )
      : null,
  }
}
