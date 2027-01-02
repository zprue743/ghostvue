import {
  planGantt,
  type GanttConstraints,
  type GanttPlan,
  type GanttPlanConflict,
  type GanttPlannedTask,
  type GanttProject,
  type GanttRowEntry,
  type GanttScheduledDates,
  type GanttTask,
  type GanttTaskId,
} from '@ghostvue/core/gantt'
import type { CalendarDate } from '@internationalized/date'
import {
  computed,
  h,
  onScopeDispose,
  shallowRef,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
  type VNode,
} from 'vue'

import { logGhostCode } from './dev-codes'
import { isEmptyGanttChange } from './gantt-change-model'
import {
  errorText,
  flag,
  position,
  PRESS_THROUGH,
  type GanttContext,
} from './gantt-context'
import { ganttFeatures } from './gantt-features'
import { layoutBar, rangeDays } from './gantt-model'
import {
  daysOffOf,
  planGanttRequest,
  type GanttHeldTask,
} from './gantt-plan-request'
import { countWorkdays, finishAfter } from './gantt-working-days'
import type { GanttDateFormatter, GanttFeature } from './ghost-gantt'

/*
 * Planning on the chart (docs/components/gantt-spec.md#gantt-0-12-planning). The rules
 * are `planGantt`. This adds what follows from a change to each request of the chart,
 * also while someone drags, and draws and says what the plan knows.
 */

/** What the text about a conflict is built from. */
export interface GanttConflictTextContext {
  readonly task: GanttTask
  /**
   * - `link`: the task is too early for a link.
   * - `constraint`: it is outside its own limits.
   * - `calendar`: its calendar has no working day near its dates.
   * - `cycle`: it is in a circle of links.
   */
  readonly kind: GanttPlanConflict['kind'] | 'cycle'
  /** For a link, the task that comes first. For a circle, all its tasks in order. */
  readonly others: readonly GanttTask[]
  /** For a link, the first dates that would keep it. */
  readonly allowed?: GanttScheduledDates
  readonly format: GanttDateFormatter
}

/** Localizable text of {@link useGhostGanttPlanning}. Each member has an English default. */
export interface GhostGanttPlanningMessages {
  /** In the row of a critical task, with `showCritical`. Default: "Critical." */
  critical: string
  /** Total float in working days, with `showFloat`. Default: "4 working days of float." */
  float: (days: number) => string
  /** Default: "Deadline June 14, 2 working days late." */
  deadline: (
    date: CalendarDate,
    daysLate: number,
    format: GanttDateFormatter,
  ) => string
  /**
   * A limit of a task. `startOn` and `finishOn` stand for two limits on the same day.
   * Default: "Starts no earlier than June 8."
   */
  limit: (
    kind: keyof GanttConstraints | 'startOn' | 'finishOn',
    date: CalendarDate,
    format: GanttDateFormatter,
  ) => string
  /** A task that planning does not move. Default: "Set by hand." */
  manual: string
  /** Default: "Conflict: the link from Design allows June 8 at the earliest." */
  conflict: (context: GanttConflictTextContext) => string
  /**
   * In the tooltip of a task that a drag can't bring further. Without `predecessor`,
   * one of its limits holds it. Default: "Waits for Design."
   */
  waits: (predecessor: GanttTask | undefined) => string
  /** Announced for the same. Default: "Build waits for Design. It starts June 4." */
  heldBack: (
    task: GanttTask,
    start: CalendarDate,
    predecessor: GanttTask | undefined,
    format: GanttDateFormatter,
  ) => string
  /**
   * Announced, and without `finish` in the tooltip during a drag. `days` are working
   * days, negative for earlier. Default: "The plan ends June 15, 2 working days later."
   */
  planEnds: (
    days: number,
    finish: CalendarDate | undefined,
    format: GanttDateFormatter,
  ) => string
}

const workdays = (days: number) =>
  `${String(days)} working day${days === 1 ? '' : 's'}`

const defaultMessages: GhostGanttPlanningMessages = {
  critical: 'Critical.',
  float: (days) =>
    days > 0
      ? `${workdays(days)} of float.`
      : days < 0
        ? `${workdays(-days)} behind.`
        : 'No float.',
  deadline: (date, daysLate, format) =>
    `Deadline ${format(date)}${daysLate > 0 ? `, ${workdays(daysLate)} late` : ''}.`,
  limit: (kind, date, format) =>
    `${kind.startsWith('start') ? 'Starts' : 'Finishes'} ${
      kind.endsWith('On')
        ? 'on'
        : kind.endsWith('EarlierThan')
          ? 'no earlier than'
          : 'no later than'
    } ${format(date)}.`,
  manual: 'Set by hand.',
  conflict({ kind, others, allowed, format }) {
    const titles = others.map(({ title }) => title)
    const day = allowed?.kind === 'span' ? allowed.start : allowed?.date
    return `Conflict: ${
      kind === 'link'
        ? `the link from ${titles.join()} allows ${day ? format(day) : ''} at the earliest`
        : kind === 'cycle'
          ? `${titles.slice(0, -1).join(', ')} and ${titles.slice(-1).join()} wait for each other`
          : kind === 'constraint'
            ? 'its dates are outside its limits'
            : 'its calendar has no working day near its dates'
    }.`
  },
  waits: (predecessor) =>
    predecessor ? `Waits for ${predecessor.title}.` : 'Held by its limits.',
  heldBack: (task, start, predecessor, format) =>
    `${task.title} ${
      predecessor ? `waits for ${predecessor.title}` : 'is held by its limits'
    }. It starts ${format(start)}.`,
  planEnds: (days, finish, format) =>
    `The plan ends ${finish ? `${format(finish)}, ` : ''}${workdays(Math.abs(days))} ${
      days > 0 ? 'later' : 'earlier'
    }.`,
}

export interface UseGhostGanttPlanningOptions {
  /**
   * What happens to free time between linked tasks. `keep` uses it up before a later
   * task moves. `close` also pulls later tasks back to the first date that their links
   * and limits allow. A task that someone drags later then gets the limit
   * `startNoEarlierThan`, so that it stays there.
   * @default 'keep'
   */
  gaps?: MaybeRefOrGetter<'keep' | 'close' | undefined>
  /** Tasks with this much total float or less are critical, in working days. @default 0 */
  criticalFloat?: MaybeRefOrGetter<number | undefined>
  /** Marks critical tasks and links, and makes the others quieter. @default false */
  showCritical?: MaybeRefOrGetter<boolean | undefined>
  /** Draws the total float behind each bar. @default false */
  showFloat?: MaybeRefOrGetter<boolean | undefined>
  /** Text in other words or another language. */
  messages?: MaybeRefOrGetter<Partial<GhostGanttPlanningMessages> | undefined>
}

/** What {@link useGhostGanttPlanning} returns. Pass it to `features`. */
export interface UseGhostGanttPlanningReturn extends GanttFeature {
  /**
   * The plan that is on the screen, also during a drag and until a request is answered.
   * `null` while there is no chart.
   */
  plan: ComputedRef<GanttPlan | null>
  /**
   * Requests what `planGantt` would change now, with the action `replan`. `false` when
   * there is nothing to do, or while another request waits for its answer.
   */
  replan: () => boolean
}

/** Days that the chart adds at a time while tasks move past its end. */
const EXTRA_DAYS = 28

/** In the order in which they are said and drawn. */
const LIMITS = [
  ['startNoEarlierThan', 'start-no-earlier-than'],
  ['startNoLaterThan', 'start-no-later-than'],
  ['finishNoEarlierThan', 'finish-no-earlier-than'],
  ['finishNoLaterThan', 'finish-no-later-than'],
] as const

const finishOf = (dates: GanttScheduledDates) =>
  dates.kind === 'span' ? dates.finish : dates.date

/**
 * Plans the chart: linked tasks move along while someone drags, and `requestChange` gets
 * all of them in one request. Also shows the critical path, float, deadlines, limits and
 * conflicts. Pass what it returns to `features` of one chart.
 *
 * Without `requestChange` it only shows the plan of the data as it is.
 */
export function useGhostGanttPlanning(
  options: UseGhostGanttPlanningOptions = {},
): UseGhostGanttPlanningReturn {
  const chart = shallowRef<GanttContext | null>(null)
  const rules = computed(() => ({
    gaps: toValue(options.gaps) ?? 'keep',
    criticalFloat: toValue(options.criticalFloat) ?? 0,
  }))

  /** The data on the screen without a drag. A question that throws says "worked". */
  const project = computed((): GanttProject => {
    const context = chart.value
    if (!context) return { tasks: [] }
    const data = context.gantt.requests.project.value
    const guard =
      (isOff: (date: CalendarDate) => boolean) => (date: CalendarDate) => {
        try {
          return isOff(date)
        } catch (error) {
          if (process.env.NODE_ENV !== 'production') {
            context.warnOnce('non-working-day', () => {
              logGhostCode('GHOST081', { error: errorText(error) })
            })
          }
          return false
        }
      }
    return {
      ...data,
      ...(data.isNonWorkingDay && {
        isNonWorkingDay: guard(data.isNonWorkingDay),
      }),
      ...(data.calendars && {
        calendars: data.calendars.map((calendar) => ({
          ...calendar,
          isNonWorkingDay: guard(calendar.isNonWorkingDay),
        })),
      }),
    }
  })
  /** The plan of that data, in which nothing moves. */
  const base = computed(() =>
    planGantt(project.value, { ...rules.value, changed: [] }),
  )
  /** The request of a drag, or the one that waits for its answer. */
  const request = computed(() => {
    const gantt = chart.value?.gantt
    return gantt?.draft.value ?? gantt?.requests.pending.value
  })
  const plan = computed(() =>
    chart.value ? (request.value?.plan ?? base.value) : null,
  )

  /** What only the chart knows about the plan of a request. */
  const notes = new WeakMap<
    GanttPlan,
    {
      readonly held: readonly GanttHeldTask[]
      /** Where the plan ended before. */
      readonly finish: CalendarDate | null
    }
  >()

  /** Set while `replan` sends what it already planned. */
  let repair: GanttPlan | undefined

  function replan(): boolean {
    const requests = chart.value?.gantt.requests
    if (!requests) return false
    const next = planGantt(project.value, rules.value)
    if (next.changes.length === 0) return false
    const canAsk = requests.isOn() && !requests.pending.value
    repair = next
    void requests.request('replan', next.changes)
    repair = undefined
    return canAsk
  }

  return ganttFeatures.create(
    'useGhostGanttPlanning',
    { plan, replan },
    (context) => {
      const { gantt } = context
      chart.value = context
      onScopeDispose(() => {
        chart.value = null
      })

      const messages = computed((): GhostGanttPlanningMessages => {
        const given: readonly [string, unknown][] = Object.entries(
          toValue(options.messages) ?? {},
        )
        return Object.assign(
          { ...defaultMessages },
          Object.fromEntries(given.filter(([, message]) => message != null)),
        )
      })
      const showsCritical = () => toValue(options.showCritical) === true
      const showsFloat = () => toValue(options.showFloat) === true
      const findPlanned = (id: GanttTaskId): GanttPlannedTask | undefined =>
        plan.value?.tasks.get(id)
      const isCritical = (id: GanttTaskId) => findPlanned(id)?.critical === true
      const parentIds = computed(() => new Set(gantt.hierarchy.value.parentIds))

      /** What to say about each task with a conflict, and the links that are one. */
      const conflicts = computed(() => {
        const { byId } = gantt.hierarchy.value
        const found = (ids: readonly (GanttTaskId | undefined)[]) =>
          ids.flatMap((id) => (id === undefined ? [] : (byId.get(id) ?? [])))
        const tasks = new Map<
          GanttTaskId,
          Omit<GanttConflictTextContext, 'task' | 'format'>[]
        >()
        const links = new Set<string>()
        const before = new Map(
          gantt.dependencyProblems.value.dependencies.map((link) => [
            link.id,
            link.predecessorId,
          ]),
        )
        const add = (
          id: GanttTaskId,
          text: Omit<GanttConflictTextContext, 'task' | 'format'>,
        ) => {
          tasks.set(id, [...(tasks.get(id) ?? []), text])
        }
        for (const conflict of plan.value?.conflicts ?? []) {
          const { kind, taskId } = conflict
          if (kind !== 'link') {
            add(taskId, { kind, others: [] })
            continue
          }
          const { dependencyId, allowed } = conflict
          links.add(dependencyId)
          const others = found([before.get(dependencyId)])
          add(taskId, { kind, others, allowed })
        }
        const circles = new Set<string>()
        for (const { dependencyId, cycle } of plan.value?.problems ?? []) {
          if (!cycle) continue
          links.add(dependencyId)
          // Each link of a circle is a problem, and the circle is one.
          const key = cycle.join('\u0000')
          if (circles.has(key)) continue
          circles.add(key)
          for (const id of cycle) {
            add(id, { kind: 'cycle', others: found(cycle) })
          }
        }
        return { tasks, links }
      })

      function planEnds(
        next: GanttPlan | undefined,
        format: GanttDateFormatter,
        withDate: boolean,
      ): string {
        const before = next && notes.get(next)?.finish
        const after = next?.finish
        const order = before && after ? after.compare(before) : 0
        if (!before || !after || order === 0) return ''
        const [from, to] = order > 0 ? [before, after] : [after, before]
        const days = countWorkdays(
          from.add({ days: 1 }),
          to,
          project.value.isNonWorkingDay,
        )
        return messages.value.planEnds(
          Math.max(1, days) * Math.sign(order),
          withDate ? after : undefined,
          format,
        )
      }

      /** What a person should know about a task, for its row and its tooltip. */
      function describe(
        task: GanttTask,
      ): { readonly text: string; readonly isWarning?: boolean }[] {
        const planned = findPlanned(task.id)
        const text = messages.value
        const format = gantt.format.value
        const { constraints = {}, deadline } = task
        const isLeaf = !parentIds.value.has(task.id)
        const limits = (isLeaf ? LIMITS : []).flatMap(([name], at) => {
          const date = constraints[name]
          // The limit before or after it, on the same edge.
          const other = constraints[LIMITS[at ^ 1]?.[0] ?? name]
          const isSame = date && other?.compare(date) === 0
          if (!date || (isSame && at % 2 === 1)) return []
          const edge = at < 2 ? 'startOn' : 'finishOn'
          return text.limit(isSame ? edge : name, date, format)
        })
        return [
          ...(showsCritical() && planned?.critical
            ? [{ text: text.critical }]
            : []),
          ...(showsFloat() && typeof planned?.totalFloat === 'number'
            ? [{ text: text.float(planned.totalFloat) }]
            : []),
          ...(deadline && planned
            ? [
                {
                  text: text.deadline(deadline, planned.daysLate, format),
                  ...(planned.daysLate > 0 && { isWarning: true }),
                },
              ]
            : []),
          ...limits.map((limit) => ({ text: limit })),
          ...(isLeaf && task.manual ? [{ text: text.manual }] : []),
          ...(conflicts.value.tasks.get(task.id) ?? []).map((conflict) => ({
            text: text.conflict({ ...conflict, task, format }),
            isWarning: true,
          })),
        ]
      }

      /** How many times `EXTRA_DAYS` the moving tasks need after the range. */
      const extra = computed(() => {
        let days = 0
        for (const change of request.value?.changes ?? []) {
          const schedule = change.kind === 'set-task' && change.values.schedule
          if (!schedule || schedule.kind === 'unscheduled') continue
          const finish = finishOf(schedule)
          days = Math.max(days, finish.compare(context.props.range.finish))
        }
        return Math.ceil(days / EXTRA_DAYS)
      })

      function draw({ task, hasChildren }: GanttRowEntry): VNode[] {
        const range = gantt.range.value
        const planned = findPlanned(task.id)
        const drawn: VNode[] = []
        const add = (
          part: string,
          offset: number,
          attrs?: Readonly<Record<string, unknown>>,
          days?: number,
        ) => {
          if (offset < 0 || offset > rangeDays(range)) return
          drawn.push(
            h('span', {
              'data-part': part,
              ...attrs,
              style: [position(offset, days), PRESS_THROUGH],
            }),
          )
        }
        const float = planned?.totalFloat ?? 0
        if (planned && float > 0 && showsFloat()) {
          const start = finishOf(planned.schedule).add({ days: 1 })
          const finish = finishAfter(
            start,
            float,
            daysOffOf(project.value, task),
          )
          const tail = layoutBar({ kind: 'span', start, finish }, range)
          if (tail?.kind === 'span') {
            const isCut = flag(tail.clippedFinish)
            add(
              'float',
              tail.offset,
              { 'data-clipped-finish': isCut },
              tail.days,
            )
          }
        }
        // After its day, which still keeps it.
        const { constraints = {}, deadline } = task
        if (deadline) add('deadline', deadline.compare(range.start) + 1)
        for (const [name, kind] of hasChildren ? [] : LIMITS) {
          const day = constraints[name]?.compare(range.start)
          if (day === undefined) continue
          // Around the days that it allows: before the first, and after the last.
          const isLast = name.endsWith('LaterThan')
          add('constraint', day + (isLast ? 1 : 0), { 'data-kind': kind })
        }
        return drawn
      }

      return {
        complete(asked) {
          const finish = base.value.finish
          if (repair) {
            notes.set(repair, { held: [], finish })
            return { ...asked, plan: repair }
          }
          if (asked.changes.every(isEmptyGanttChange)) return asked
          const next = planGanttRequest(project.value, asked, rules.value)
          notes.set(next.request.plan, { held: next.held, finish })
          return next.request
        },
        moved(task, dates) {
          const { schedule } = task
          if (dates.kind !== 'span' || schedule.kind !== 'span') return dates
          const isOff = daysOffOf(project.value, task)
          const days = countWorkdays(schedule.start, schedule.finish, isOff)
          // A task that is only on days off keeps its number of days.
          return days > 0
            ? { ...dates, finish: finishAfter(dates.start, days, isOff) }
            : dates
        },
        isFixed: ({ id }) => parentIds.value.has(id),
        outcome({ request: { plan: next }, format }) {
          const held = (next && notes.get(next)?.held) ?? []
          return [
            ...held.map(({ task, start, predecessor }) =>
              messages.value.heldBack(task, start, predecessor, format),
            ),
            planEnds(next, format, true),
          ]
            .filter(Boolean)
            .join(' ')
        },
        plan: () => plan.value,
        range: (range) =>
          extra.value > 0
            ? {
                start: range.start,
                finish: range.finish.add({ days: extra.value * EXTRA_DAYS }),
              }
            : range,
        rowAttrs: ({ id, task, hasChildren }) => ({
          'data-gantt-critical': flag(showsCritical() && isCritical(id)),
          'data-gantt-noncritical': flag(showsCritical() && !isCritical(id)),
          'data-gantt-late': flag((findPlanned(id)?.daysLate ?? 0) > 0),
          'data-gantt-conflict': flag(conflicts.value.tasks.has(id)),
          'data-gantt-manual': flag(!hasChildren && task.manual === true),
        }),
        linkAttrs({ id, predecessorId, successorId }) {
          const critical = isCritical(predecessorId) && isCritical(successorId)
          return {
            'data-gantt-critical': flag(showsCritical() && critical),
            'data-gantt-noncritical': flag(showsCritical() && !critical),
            'data-gantt-conflict': flag(conflicts.value.links.has(id)),
          }
        },
        details: (task) =>
          describe(task)
            .map(({ text }) => text)
            .join(' '),
        tooltip(task) {
          const next = gantt.draft.value?.plan
          const held = (next && notes.get(next)?.held) ?? []
          const ends = gantt.isPreviewing(task.id)
            ? planEnds(next, gantt.format.value, false)
            : ''
          return [
            ...held
              .filter(({ task: { id } }) => id === task.id)
              .map(({ predecessor }) => ({
                text: messages.value.waits(predecessor),
                isWarning: true,
              })),
            ...(ends ? [{ text: ends }] : []),
            ...describe(task),
          ]
        },
        lane: draw,
      }
    },
  )
}
