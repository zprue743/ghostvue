/** @vitest-environment node */

import { CalendarDate, isWeekend } from '@internationalized/date'
import { describe, expect, it } from 'vitest'

import {
  findGanttSlack,
  GANTT_DEPENDENCY_EDGES,
  pushGanttSuccessors,
  rollUpGanttParents,
  type GanttDependency,
  type GanttDependencyType,
  type GanttSchedule,
  type GanttScheduleChange,
  type GanttTask,
} from './gantt.js'

const FIRST = new CalendarDate(2027, 6, 1)
const june = (day: number) => FIRST.add({ days: day - 1 })
const span = (start: number, finish = start): GanttSchedule => ({
  kind: 'span',
  start: june(start),
  finish: june(finish),
})
const milestone = (day: number): GanttSchedule => ({
  kind: 'milestone',
  date: june(day),
})
const unscheduled: GanttSchedule = { kind: 'unscheduled' }
const task = (
  id: string,
  schedule: GanttSchedule,
  parentId?: string,
): GanttTask => ({
  id,
  title: id,
  schedule,
  ...(parentId ? { parentId } : {}),
})
const link = (
  predecessorId: string,
  successorId: string,
  type: GanttDependencyType = 'finish-to-start',
  lagDays = 0,
): GanttDependency => ({
  id: `${predecessorId}>${successorId}`,
  type,
  predecessorId,
  successorId,
  lagDays,
})
const weekends = (date: CalendarDate) => isWeekend(date, 'en-US')

/** Days in June, so that a failure is easy to read: `[start, finish]`. */
function days(schedule: GanttSchedule): readonly number[] {
  if (schedule.kind === 'unscheduled') return []
  const [start, finish] =
    schedule.kind === 'span'
      ? [schedule.start, schedule.finish]
      : [schedule.date, schedule.date]
  return [start.compare(FIRST) + 1, finish.compare(FIRST) + 1]
}
const read = (changes: readonly GanttScheduleChange[]) =>
  Object.fromEntries(
    changes.map(({ taskId, schedule }) => [taskId, days(schedule)]),
  )
function apply(
  tasks: readonly GanttTask[],
  changes: readonly GanttScheduleChange[],
): GanttTask[] {
  const byId = new Map(changes.map((change) => [change.taskId, change]))
  return tasks.map((entry) => {
    const change = byId.get(entry.id)
    return change ? { ...entry, schedule: change.schedule } : entry
  })
}

/* The cascade of the specification (trace 3). Weekends are off. */
const PLAN = [
  task('design', span(1, 3)),
  task('build', span(4, 9)),
  task('docs', span(4, 7)),
  task('review', span(10)),
  task('launch', milestone(11)),
]
const LINKS = [
  link('design', 'build'),
  link('design', 'docs'),
  link('build', 'review'),
  link('review', 'launch'),
  link('docs', 'launch'),
]
const LATE = apply(PLAN, [{ taskId: 'design', schedule: span(1, 7) as never }])

describe('pushGanttSuccessors', () => {
  it('moves everything after a delay, over the weekend', () => {
    const { changes, problems } = pushGanttSuccessors(LATE, LINKS, {
      isNonWorkingDay: weekends,
      from: ['design'],
    })
    expect(read(changes)).toEqual({
      build: [8, 11],
      docs: [8, 9],
      review: [14, 14],
      launch: [15, 15],
    })
    expect(problems).toEqual([])
    // A milestone stays one.
    expect(changes.at(-1)?.schedule.kind).toBe('milestone')
  })

  it.each([
    ['finish-to-start', 2, [6, 7]],
    ['finish-to-start', -1, [3, 4]],
    ['start-to-start', 3, [4, 5]],
    ['finish-to-finish', 2, [4, 5]],
    ['start-to-finish', 5, [5, 6]],
  ] as const)('keeps a %s link with a lag of %i', (type, lag, expected) => {
    const tasks = [task('a', span(1, 3)), task('b', span(1, 2))]
    const { changes } = pushGanttSuccessors(tasks, [link('a', 'b', type, lag)])
    expect(read(changes)).toEqual({ b: expected })
  })

  it('leaves a task alone when its links hold, also on a day off', () => {
    const tasks = [task('a', span(1, 3)), task('b', span(5, 8))]
    expect(
      pushGanttSuccessors(tasks, [link('a', 'b')], {
        isNonWorkingDay: weekends,
      }).changes,
    ).toEqual([])
  })

  it('looks only at what follows `from`', () => {
    const tasks = [
      task('a', span(1, 3)),
      task('b', span(1)),
      task('x', span(1, 3)),
      task('y', span(1)),
    ]
    const links = [link('a', 'b'), link('x', 'y'), link('x', 'gone')]
    const result = pushGanttSuccessors(tasks, links, { from: ['a'] })
    expect(read(result.changes)).toEqual({ b: [4, 4] })
    expect(result.problems).toEqual([])
    expect(pushGanttSuccessors(tasks, links, { from: ['x'] }).problems).toEqual(
      [{ dependencyId: 'x>gone', reason: 'missing-task' }],
    )
  })

  it('ends when every day is a day off', () => {
    const tasks = [task('a', span(1, 3)), task('b', span(1, 2))]
    const { changes } = pushGanttSuccessors(tasks, [link('a', 'b')], {
      isNonWorkingDay: () => true,
    })
    expect(read(changes)).toEqual({ b: [4, 5] })
  })

  it('uses the tasks below a parent, not the dates of the parent', () => {
    const tasks = [
      // Its own dates are out of date on purpose.
      task('phase', span(1, 30)),
      task('one', span(1, 4), 'phase'),
      task('two', span(2, 6), 'phase'),
      task('next', span(1)),
      task('after', unscheduled),
      task('early', span(3), 'after'),
      task('late', span(12), 'after'),
    ]
    const { changes, problems } = pushGanttSuccessors(tasks, [
      link('phase', 'next'),
      link('phase', 'after'),
    ])
    expect(read(changes)).toEqual({ next: [7, 7], early: [7, 7] })
    expect(problems).toEqual([])
  })

  it.each([
    ['start-to-start', 'phase', 'a'],
    ['start-to-finish', 'phase', 'a'],
    ['finish-to-finish', 'a', 'phase'],
    ['start-to-finish', 'a', 'phase'],
    ['start-to-start', 'phase', 'other'],
    ['finish-to-finish', 'phase', 'other'],
  ] as const)('reports %s from %s to %s', (type, from, to) => {
    const tasks = [
      task('phase', unscheduled),
      task('one', span(9), 'phase'),
      task('other', unscheduled),
      task('two', span(9), 'other'),
      task('a', span(1)),
    ]
    const { changes, problems } = pushGanttSuccessors(tasks, [
      link(from, to, type, 20),
    ])
    expect(changes).toEqual([])
    expect(problems).toEqual([
      { dependencyId: `${from}>${to}`, reason: 'parent-link' },
    ])
  })

  it.each([
    ['one task', [link('a', 'a')], ['a>a', 'a>d']],
    ['two', [link('a', 'b'), link('b', 'a')], ['a>b', 'b>a', 'a>d']],
    [
      'three',
      [link('a', 'b'), link('b', 'c'), link('c', 'a')],
      ['a>b', 'b>c', 'c>a', 'a>d'],
    ],
  ])('reports a circle of %s and what follows it', (_, circle, ids) => {
    const tasks = ['a', 'b', 'c', 'd', 'free'].map((id) => task(id, span(1)))
    const links = [...circle, link('a', 'd'), link('d', 'free')]
    const expected = [...ids, 'd>free'].map((dependencyId) => ({
      dependencyId,
      reason: 'cycle',
    }))
    const pushed = pushGanttSuccessors(tasks, links)
    expect(pushed.changes.map((change) => change.taskId)).not.toContain('a')
    expect(pushed.changes.map((change) => change.taskId)).not.toContain('free')
    expect(pushed.problems).toEqual(expected)
    const { slack, problems } = findGanttSlack(tasks, links)
    expect(slack.has('a') || slack.has('d') || slack.has('free')).toBe(false)
    expect(problems).toEqual(expected)
  })

  it('reports a circle through a parent', () => {
    const tasks = [
      task('phase', span(1, 5)),
      task('one', span(1, 2), 'phase'),
      task('two', span(3, 5), 'phase'),
      task('x', span(1)),
    ]
    const links = [link('phase', 'x'), link('x', 'one')]
    const { changes, problems } = pushGanttSuccessors(tasks, links)
    expect(changes).toEqual([])
    expect(problems.map((problem) => problem.reason)).toEqual([
      'cycle',
      'cycle',
    ])
    expect([...findGanttSlack(tasks, links).slack]).toEqual([['two', 0]])
  })

  it('reports links to tasks that are missing or have no dates', () => {
    const tasks = [
      task('a', span(1)),
      task('b', unscheduled),
      task('phase', span(1, 2)),
      task('c', unscheduled, 'phase'),
    ]
    const links = [link('a', 'gone'), link('a', 'b'), link('phase', 'a')]
    expect(pushGanttSuccessors(tasks, links)).toEqual({
      changes: [],
      problems: [
        { dependencyId: 'a>gone', reason: 'missing-task' },
        { dependencyId: 'a>b', reason: 'unscheduled' },
        { dependencyId: 'phase>a', reason: 'unscheduled' },
      ],
    })
  })
})

describe('rollUpGanttParents', () => {
  it('spans everything below a parent and leaves out what already fits', () => {
    const tasks = [
      task('release', span(1, 5)),
      task('phase', unscheduled, 'release'),
      task('one', span(3, 4), 'phase'),
      task('launch', milestone(9), 'phase'),
      task('none', unscheduled, 'phase'),
      task('fits', span(6, 7)),
      task('two', span(6, 7), 'fits'),
      task('empty', span(1, 2)),
      task('three', unscheduled, 'empty'),
    ]
    expect(read(rollUpGanttParents(tasks))).toEqual({
      release: [3, 9],
      phase: [3, 9],
    })
  })
})

describe('findGanttSlack', () => {
  it('counts the working days that each task can slip', () => {
    const { slack } = findGanttSlack(PLAN, LINKS, { isNonWorkingDay: weekends })
    expect(Object.fromEntries(slack)).toEqual({
      design: 0,
      build: 0,
      docs: 3,
      review: 0,
      launch: 0,
    })
  })

  it('is negative past `finish`, and not for a broken link with room', () => {
    const tasks = [task('a', span(1, 3)), task('b', span(2, 3))]
    const links = [link('a', 'b')]
    expect([
      ...findGanttSlack(tasks, links, { finish: june(10) }).slack.values(),
    ]).toEqual([5, 7])
    expect([
      ...findGanttSlack(tasks, links, { finish: june(4) }).slack.values(),
    ]).toEqual([-1, 1])
  })

  it('counts from where a task is, also when that is a day off', () => {
    // Build ends on Saturday June 5. It can only be moved to end on Friday or
    // Monday, but it may stay where it is.
    const tasks = [
      task('design', span(1, 2)),
      task('build', span(3, 5)),
      task('launch', milestone(5)),
    ]
    const links = [
      link('design', 'build', 'start-to-start'),
      link('build', 'launch', 'finish-to-finish'),
    ]
    const { slack } = findGanttSlack(tasks, links, {
      isNonWorkingDay: weekends,
    })
    expect(Object.fromEntries(slack)).toEqual({
      design: 2,
      build: 0,
      launch: 0,
    })
  })

  it('marks every task on two equally long paths', () => {
    const tasks = [
      task('a', span(1)),
      task('b', span(2, 4)),
      task('c', span(2, 4)),
      task('d', span(5)),
    ]
    const links = [
      link('a', 'b'),
      link('a', 'c'),
      link('b', 'd'),
      link('c', 'd'),
    ]
    expect([...findGanttSlack(tasks, links).slack.values()]).toEqual([
      0, 0, 0, 0,
    ])
  })
})

/*
 * Random plans, compared with a slow and obvious second implementation: it
 * writes a link of a parent out for each pair of tasks below it, and tries one
 * day after the other.
 */
function randomPlans(seed: number) {
  let state = seed
  /** A whole number from 0 to below `limit` (mulberry32). */
  const pick = (limit: number): number => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)
    return ((mixed ^ (mixed >>> 14)) >>> 0) % limit
  }
  const types = Object.keys(GANTT_DEPENDENCY_EDGES) as GanttDependencyType[]
  return {
    pick,
    /**
     * `circles`: links in both directions, so some plans have circles.
     * `worked`: every task begins and ends on a working day.
     */
    plan(circles: boolean, worked = false) {
      const holidays = new Set([pick(30), pick(30)])
      const isOff = (date: CalendarDate) =>
        weekends(date) || holidays.has(date.compare(FIRST))
      const place = (day: number): number =>
        worked && isOff(june(day)) ? place(day + 1) : day
      const tasks: GanttTask[] = []
      const size = 3 + pick(8)
      for (let index = 0; index < size; index += 1) {
        const start = place(1 + pick(20))
        const kind = pick(10)
        const schedule =
          kind === 0
            ? unscheduled
            : kind === 1
              ? milestone(start)
              : span(start, place(start + pick(7)))
        const parent = index > 0 && pick(3) > 0 ? pick(index) : undefined
        tasks.push(
          task(
            String(index),
            schedule,
            parent === undefined ? undefined : String(parent),
          ),
        )
      }
      // A link to a later row, or it closes a circle through a parent.
      const links = Array.from({ length: pick(size + 2) }, (_, index) => {
        const a = pick(size)
        const b = pick(size)
        const [from, to] = circles || a < b ? [a, b] : [b, a]
        return {
          ...link(
            String(from),
            String(to),
            types[pick(types.length)],
            pick(6) - 2,
          ),
          id: String(index),
        }
      })
      return { tasks, links, isOff }
    },
  }
}

interface Pair {
  readonly id: string
  readonly from: string
  readonly to: string
  readonly type: GanttDependencyType
  readonly lag: number
}

function writeOut(
  tasks: readonly GanttTask[],
  links: readonly GanttDependency[],
) {
  const childrenOf = (id: string) => tasks.filter((t) => t.parentId === id)
  const leavesOf = (id: string): string[] => {
    const children = childrenOf(id)
    return children.length > 0 ? children.flatMap((t) => leavesOf(t.id)) : [id]
  }
  const dates = new Map(
    tasks
      .filter((t) => childrenOf(t.id).length === 0)
      .flatMap((t) => {
        const [start, finish] = days(t.schedule)
        return start === undefined || finish === undefined
          ? []
          : [[t.id, { start, finish }] as const]
      }),
  )
  const pairs = links.flatMap(
    ({ id, predecessorId, successorId, type, lagDays = 0 }): Pair[] => {
      const isParent = (taskId: string) => childrenOf(taskId).length > 0
      if (isParent(predecessorId) && type.startsWith('start')) return []
      if (isParent(successorId) && type.endsWith('finish')) return []
      return leavesOf(predecessorId).flatMap((from) =>
        leavesOf(successorId).flatMap((to) =>
          dates.has(from) && dates.has(to)
            ? [{ id, from, to, type, lag: lagDays }]
            : [],
        ),
      )
    },
  )
  // In a circle, or after one: reached again from a task that reaches itself.
  const reach = (id: string) => {
    const found = new Set<string>()
    const queue = [id]
    for (const from of queue) {
      for (const pair of pairs) {
        if (pair.from !== from || found.has(pair.to)) continue
        found.add(pair.to)
        queue.push(pair.to)
      }
    }
    return found
  }
  const stuck = new Set(
    [...dates.keys()].flatMap((id) => {
      const found = reach(id)
      return found.has(id) ? [...found] : []
    }),
  )
  return { dates, stuck, pairs: pairs.filter((pair) => !stuck.has(pair.to)) }
}

type Dates = ReadonlyMap<string, { start: number; finish: number }>

function holds({ from, to, type, lag }: Pair, dates: Dates): boolean {
  const a = dates.get(from)
  const b = dates.get(to)
  if (!a || !b) throw new Error('A pair without dates')
  if (type === 'finish-to-start') return b.start >= a.finish + 1 + lag
  if (type === 'start-to-start') return b.start >= a.start + lag
  if (type === 'finish-to-finish') return b.finish >= a.finish + lag
  return b.finish >= a.start + lag
}

/** One day later at a time, until every pair holds. */
function pushSlowly(
  start: Dates,
  pairs: readonly Pair[],
  isOff: (date: CalendarDate) => boolean,
): Dates {
  const works = (day: number) => !isOff(june(day))
  const dates = new Map(start)
  for (let changed = true; changed;) {
    changed = false
    for (const [id, own] of start) {
      const incoming = pairs.filter((pair) => pair.to === id)
      if (incoming.every((pair) => holds(pair, dates))) continue
      changed = true
      let work = 0
      for (let day = own.start; day <= own.finish; day += 1) {
        if (works(day)) work += 1
      }
      let first = (dates.get(id) ?? own).start
      do {
        do first += 1
        while (!works(first))
        let finish = first + own.finish - own.start
        if (work > 0) {
          finish = first
          for (let left = work - 1; left > 0;) {
            finish += 1
            if (works(finish)) left -= 1
          }
        }
        dates.set(id, { start: first, finish })
      } while (!incoming.every((pair) => holds(pair, dates)))
    }
  }
  return dates
}

const lastFinish = (dates: Dates) =>
  Math.max(...[...dates.values()].map(({ finish }) => finish))

describe('random plans with parents, circles and days off', () => {
  const runs = 1500

  it('pushes to the same dates as trying each day', () => {
    const random = randomPlans(1)
    for (let run = 0; run < runs; run += 1) {
      const { tasks, links, isOff } = random.plan(run % 3 === 0)
      const before = JSON.stringify(tasks)
      const { dates, pairs, stuck } = writeOut(tasks, links)
      const options = { isNonWorkingDay: isOff }
      const { changes, problems } = pushGanttSuccessors(tasks, links, options)
      expect(JSON.stringify(tasks)).toBe(before)

      const after = apply(tasks, changes)
      const pushed = writeOut(after, links).dates
      expect([...pushed], `plan ${String(run)}`).toEqual([
        ...pushSlowly(dates, pairs, isOff),
      ])
      for (const [id, { start }] of pushed) {
        expect(start).toBeGreaterThanOrEqual(dates.get(id)?.start ?? Infinity)
        if (stuck.has(id)) expect(pushed.get(id)).toEqual(dates.get(id))
      }
      expect(pushGanttSuccessors(after, links, options).changes).toEqual([])

      // Every link that can be broken now is reported.
      const reported = new Set(problems.map((entry) => entry.dependencyId))
      const counted = new Set(
        pairs.map((pair) => pair.id).filter((id) => !reported.has(id)),
      )
      for (const { id } of links) {
        expect(counted.has(id) || reported.has(id)).toBe(true)
      }
    }
  })

  it('pushes the same from one task as from all, when only it moved', () => {
    const random = randomPlans(2)
    for (let run = 0; run < runs; run += 1) {
      const { tasks, links, isOff } = random.plan(false)
      const options = { isNonWorkingDay: isOff }
      const accepted = apply(
        tasks,
        pushGanttSuccessors(tasks, links, options).changes,
      )
      const leaves = [...writeOut(accepted, links).dates]
      const [id, dates] = leaves[random.pick(leaves.length)] ?? []
      if (id === undefined || !dates) continue
      const late = apply(accepted, [
        {
          taskId: id,
          schedule: span(dates.start, dates.finish + 4) as never,
        },
      ])
      expect(
        pushGanttSuccessors(late, links, { ...options, from: [id] }).changes,
      ).toEqual(pushGanttSuccessors(late, links, options).changes)
    }
  })

  it('finds a slack that is exact', () => {
    const random = randomPlans(3)
    let checked = 0
    for (let run = 0; run < runs; run += 1) {
      const { tasks, links, isOff } = random.plan(run % 3 === 0, true)
      const options = { isNonWorkingDay: isOff }
      const accepted = apply(
        tasks,
        pushGanttSuccessors(tasks, links, options).changes,
      )
      const { dates, pairs, stuck } = writeOut(accepted, links)
      const { slack } = findGanttSlack(accepted, links, options)
      expect([...slack.keys()].sort()).toEqual(
        [...dates.keys()].filter((id) => !stuck.has(id)).sort(),
      )
      const works = (day: number) => !isOff(june(day))
      const finish = lastFinish(dates)
      for (const [id, room] of slack) {
        const own = dates.get(id)
        if (!own || pairs.some((p) => p.to === id && !holds(p, dates))) continue
        let work = 0
        for (let day = own.start; day <= own.finish; day += 1) {
          if (works(day)) work += 1
        }
        /** The last date of the plan when the task slips. */
        const slip = (count: number) => {
          let last = own.finish
          for (let left = count; left > 0;) {
            last += 1
            if (works(last)) left -= 1
          }
          let first = last - (own.finish - own.start)
          if (work > 0) {
            first = last
            for (let left = work - 1; left > 0;) {
              first -= 1
              if (works(first)) left -= 1
            }
          }
          const moved = new Map(dates)
          if (count > 0) moved.set(id, { start: first, finish: last })
          return lastFinish(pushSlowly(moved, pairs, isOff))
        }
        expect(room, `plan ${String(run)}, task ${id}`).toBeGreaterThanOrEqual(
          0,
        )
        expect(slip(room)).toBeLessThanOrEqual(finish)
        expect(
          slip(room + 1),
          `plan ${String(run)}, task ${id}`,
        ).toBeGreaterThan(finish)
        checked += 1
      }
    }
    expect(checked).toBeGreaterThan(runs)
  })
})
