import {
  applyGanttChanges,
  isSameGanttSchedule,
  planGantt,
  setGanttTask,
  type GanttChange,
  type GanttChangeRequest,
  type GanttConstraints,
  type GanttPlan,
  type GanttProject,
  type GanttSchedule,
  type GanttTask,
  type GanttTaskId,
} from '@ghostvue/core/gantt'
import type { CalendarDate } from '@internationalized/date'

import { countWorkdays, finishAfter } from './gantt-working-days'

/*
 * What a request becomes with planning
 * (docs/components/gantt-spec.md#gantt-0-12-planning): the changes that a person asked
 * for, with everything that follows from them. `planGantt` has the rules. Here is what
 * the chart adds to them, because only it knows what was asked for.
 */

export type GanttPlanRequestOptions = NonNullable<
  Pick<NonNullable<Parameters<typeof planGantt>[1]>, 'gaps' | 'criticalFloat'>
>

/** A task that does not start on the day that a person asked for. */
export interface GanttHeldTask {
  /** With the dates that were asked for. */
  readonly task: GanttTask
  /** The day on which it starts instead. */
  readonly start: CalendarDate
  /** The task that it waits for. Without it, one of its own limits holds it. */
  readonly predecessor?: GanttTask
}

/** Changes of other fields move nothing. */
const DATE_FIELDS = [
  'schedule',
  'duration',
  'constraints',
  'manual',
  'calendarId',
]

export const startOf = (schedule: GanttSchedule | undefined) =>
  schedule?.kind === 'span'
    ? schedule.start
    : schedule?.kind === 'milestone'
      ? schedule.date
      : undefined

/** The days off that count for a task. */
export const daysOffOf = (
  { calendars, isNonWorkingDay }: GanttProject,
  { calendarId }: GanttTask,
) =>
  calendars?.find(({ id }) => id === calendarId)?.isNonWorkingDay ??
  isNonWorkingDay

/** One `set-task` for each task: what comes later counts, `previous` stays the first. */
function mergeChanges(
  changes: readonly GanttChange[],
  more: readonly GanttChange[],
): readonly GanttChange[] {
  const merged: GanttChange[] = []
  const places = new Map<GanttTaskId, number>()
  for (const change of [...changes, ...more]) {
    const at =
      change.kind === 'set-task' ? places.get(change.taskId) : undefined
    const first = at === undefined ? undefined : merged[at]
    if (
      at === undefined ||
      first?.kind !== 'set-task' ||
      change.kind !== 'set-task'
    ) {
      if (change.kind === 'set-task') places.set(change.taskId, merged.length)
      merged.push(change)
      continue
    }
    merged[at] = {
      ...first,
      values: { ...first.values, ...change.values },
      previous: { ...change.previous, ...first.previous },
    }
  }
  return merged
}

/** Plans the changes of a request. The result has all that move, and the plan. */
export function planGanttRequest(
  project: GanttProject,
  request: GanttChangeRequest,
  options: GanttPlanRequestOptions,
): {
  readonly request: GanttChangeRequest & { readonly plan: GanttPlan }
  readonly held: readonly GanttHeldTask[]
} {
  const closesGaps = options.gaps === 'close'
  let { changes } = request
  let after = applyGanttChanges(project, changes)
  const parents = new Set(after.tasks.map(({ parentId }) => parentId))
  const find = (id: GanttTaskId | null | undefined) =>
    after.tasks.find((task) => task.id === id)

  /** The tasks that may get other dates. Those that wait for them follow. */
  const changed: GanttTaskId[] = []
  /** Parents that lost a task. */
  const left: (GanttTaskId | null)[] = []
  for (const change of changes) {
    switch (change.kind) {
      case 'set-task':
        if (!DATE_FIELDS.some((name) => name in change.values)) break
        // The dates of a parent are those of its tasks, which nobody changed.
        if (parents.has(change.taskId)) left.push(change.taskId)
        else changed.push(change.taskId)
        break
      case 'add-task':
        changed.push(change.task.id)
        break
      case 'remove-task':
        left.push(change.at.parentId)
        break
      case 'move-task':
        // Links of its new parent count for it. Another place alone says nothing.
        if (change.from.parentId === change.to.parentId) break
        changed.push(change.taskId)
        left.push(change.from.parentId)
        break
      case 'add-dependency':
        changed.push(change.dependency.successorId)
        break
      case 'remove-dependency':
        if (closesGaps) changed.push(change.dependency.successorId)
        break
    }
  }

  const run = (more: readonly GanttChange[]) => {
    changes = mergeChanges(changes, more)
    after = applyGanttChanges(project, changes)
    return planGantt(after, { ...options, changed })
  }

  // ---- What was asked for and is not possible as it is

  const asked = changes.flatMap((change) => {
    if (change.kind !== 'set-task') return []
    const task = find(change.taskId)
    const start = startOf(change.values.schedule)
    if (!task || !start || parents.has(task.id) || task.manual) return []
    const from = startOf(change.previous.schedule)
    const { startNoEarlierThan, ...limits } = task.constraints ?? {}
    return {
      id: task.id,
      task,
      start,
      isMoved: from?.compare(start) !== 0,
      keepsFinish:
        change.values.schedule?.kind === 'span' &&
        change.previous.schedule?.kind === 'span' &&
        change.values.schedule.finish.compare(
          change.previous.schedule.finish,
        ) === 0,
      /** With closed gaps, the limit that keeps a task on the day that it got. */
      limitFrom: (date?: CalendarDate): readonly GanttChange[] => {
        const constraints: GanttConstraints = {
          ...limits,
          ...(date && { startNoEarlierThan: date }),
        }
        return closesGaps &&
          !('constraints' in change.values) &&
          (date || startNoEarlierThan)
          ? [
              setGanttTask(task, {
                constraints:
                  Object.keys(constraints).length > 0 ? constraints : null,
              }),
            ]
          : []
      },
    }
  })

  // Without their limits first: that says where the plan would take the tasks.
  let plan = run(
    asked.flatMap((item) => (item.isMoved ? item.limitFrom() : [])),
  )
  const plannedStart = (id: GanttTaskId) =>
    startOf(plan.tasks.get(id)?.schedule)
  const held: GanttHeldTask[] = []
  const limited: [(typeof asked)[number], CalendarDate][] = []
  const fixes: GanttChange[] = []
  const noteHeld = ({ id, task, start: wanted }: (typeof asked)[number]) => {
    const start = plannedStart(id)
    const because = plan.moves.find(({ taskId }) => taskId === id)?.because
    const isOff = daysOffOf(after, task)
    if (
      !start ||
      (because?.kind !== 'link' && because?.kind !== 'constraint') ||
      // The next working day is no reason to say more than the dates.
      (start.compare(wanted) >= 0 &&
        start.compare(finishAfter(wanted, 1, isOff)) <= 0)
    ) {
      return
    }
    const predecessor =
      because.kind === 'link'
        ? find(
            after.dependencies?.find(
              ({ id: of }) => of === because.dependencyId,
            )?.predecessorId,
          )
        : undefined
    held.push({ task, start, ...(predecessor && { predecessor }) })
  }
  for (const item of asked) {
    const start = plannedStart(item.id)
    if (!start) continue
    if (item.isMoved && closesGaps && start.compare(item.start) < 0) {
      limited.push([item, start])
      fixes.push(...item.limitFrom(item.start))
      continue
    }
    noteHeld(item)
    const { schedule } = find(item.id) ?? {}
    if (
      held.at(-1)?.task === item.task &&
      item.keepsFinish &&
      schedule?.kind === 'span' &&
      start.compare(item.start) > 0 &&
      start.compare(schedule.finish) <= 0
    ) {
      // Only the start was asked for, so the finish stays.
      const days = countWorkdays(
        start,
        schedule.finish,
        daysOffOf(after, item.task),
      )
      fixes.push(
        setGanttTask(item.task, {
          schedule: { ...schedule, start },
          ...(item.task.duration !== undefined && {
            duration: Math.max(1, days),
          }),
        }),
      )
    }
  }
  if (fixes.length > 0) plan = run(fixes)
  for (const [item, first] of limited) {
    const start = plannedStart(item.id)
    if (!start) continue
    // A weekend moves the limit too, and where another limit wins it says nothing.
    const isNeeded = start.compare(first) > 0
    changes = mergeChanges(
      changes,
      item.limitFrom(isNeeded ? start : undefined),
    )
    if (start.compare(item.start) < 0) noteHeld(item)
  }

  // ---- All that follows

  const moved = new Set(plan.moves.map(({ taskId }) => taskId))
  const parentsOfLeft: GanttChange[] = []
  const seen = new Set<GanttTaskId>()
  for (const id of [...left, ...changed]) {
    let task = find(id)
    while (task && !seen.has(task.id)) {
      seen.add(task.id)
      const planned = plan.tasks.get(task.id)?.schedule
      if (
        planned &&
        !moved.has(task.id) &&
        !isSameGanttSchedule(task.schedule, planned)
      ) {
        parentsOfLeft.push(setGanttTask(task, { schedule: planned }))
      }
      task = find(task.parentId)
    }
  }
  return {
    request: {
      ...request,
      changes: mergeChanges(changes, [...plan.changes, ...parentsOfLeft]),
      plan,
    },
    held,
  }
}
