/** @vitest-environment node */

import { CalendarDate, isWeekend } from '@internationalized/date'
import { describe, expect, it } from 'vitest'

import {
  applyGanttChanges,
  createGanttWorkWeek,
  findGanttSlack,
  GANTT_DEPENDENCY_EDGES,
  planGantt,
  pushGanttSuccessors,
  rollUpGanttParents,
  type GanttCalendar,
  type GanttDependency,
  type GanttDependencyType,
  type GanttPlan,
  type GanttProject,
  type GanttSchedule,
  type GanttTask,
} from './gantt.js'

const FIRST = new CalendarDate(2027, 6, 1)
const june = (day: number) => FIRST.add({ days: day - 1 })
/** The day of June, which goes on after 30. */
const dayOf = (date: CalendarDate) => date.compare(FIRST) + 1
const span = (start: number, finish = start): GanttSchedule => ({
  kind: 'span',
  start: june(start),
  finish: june(finish),
})
const milestone = (day: number): GanttSchedule => ({
  kind: 'milestone',
  date: june(day),
})
const task = (
  id: string,
  schedule: GanttSchedule,
  more: Partial<GanttTask> = {},
): GanttTask => ({ id, title: id, schedule, ...more })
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

/** June 2027: the 5th and 6th are a weekend, and the 7th is a holiday here. */
const isWeekendDay = (date: CalendarDate) => isWeekend(date, 'en-US')
const isDayOff = (date: CalendarDate) =>
  isWeekendDay(date) || date.compare(june(7)) === 0

const days = (schedule: GanttSchedule | undefined): [number, number] => {
  if (schedule?.kind === 'span') {
    return [dayOf(schedule.start), dayOf(schedule.finish)]
  }
  if (schedule?.kind === 'milestone') {
    return [dayOf(schedule.date), dayOf(schedule.date)]
  }
  throw new Error('No dates')
}
const dates = (plan: GanttPlan) =>
  Object.fromEntries(
    [...plan.tasks].map(([id, { schedule }]) => [id, days(schedule)]),
  )
const moves = (plan: GanttPlan) =>
  Object.fromEntries(
    plan.moves.map(({ taskId, to, because }) => [
      taskId,
      [
        ...days(to),
        because.kind === 'link' ? because.dependencyId : because.kind,
      ],
    ]),
  )

/** Gives tasks new dates, as the chart does before it plans an edit. */
const edit = (
  project: GanttProject,
  schedules: Record<string, GanttSchedule>,
): GanttProject => ({
  ...project,
  tasks: project.tasks.map((entry) => ({
    ...entry,
    schedule: schedules[entry.id] ?? entry.schedule,
  })),
})

describe('planGantt: worked schedules of the contract', () => {
  const designAndBuild: GanttProject = {
    tasks: [task('design', span(1, 3)), task('build', span(10, 11))],
    dependencies: [link('design', 'build')],
  }

  it('uses free time first, then moves the task because of the link', () => {
    const changed = ['design']
    expect(
      planGantt(edit(designAndBuild, { design: span(1, 5) }), { changed })
        .moves,
    ).toEqual([])
    const plan = planGantt(edit(designAndBuild, { design: span(1, 10) }), {
      changed,
    })
    expect(moves(plan)).toEqual({ build: [11, 12, 'design>build'] })
    expect(plan.changes).toEqual([
      {
        kind: 'set-task',
        taskId: 'build',
        values: { schedule: span(11, 12) },
        previous: { schedule: span(10, 11) },
      },
    ])
    expect(plan.finish).toEqual(june(12))
  })

  it('pulls a later task back with gaps: close', () => {
    const plan = planGantt(edit(designAndBuild, { design: span(1, 5) }), {
      changed: ['design'],
      gaps: 'close',
    })
    expect(moves(plan)).toEqual({ build: [6, 7, 'design>build'] })
  })

  it('leaves a booked date alone and still moves the other branch', () => {
    const project: GanttProject = {
      tasks: [
        task('build', span(8, 11)),
        task('inspection', milestone(11), {
          constraints: {
            startNoEarlierThan: june(11),
            startNoLaterThan: june(11),
          },
        }),
        task('docs', span(11, 12)),
      ],
      dependencies: [link('build', 'inspection'), link('build', 'docs')],
    }
    const plan = planGantt(project, { changed: ['build'] })
    expect(moves(plan)).toEqual({ docs: [12, 13, 'build>docs'] })
    expect(plan.conflicts).toEqual([
      {
        kind: 'link',
        taskId: 'inspection',
        dependencyId: 'build>inspection',
        allowed: milestone(12),
      },
    ])
  })

  it('works around a day off', () => {
    const plan = planGantt(
      {
        tasks: [
          task('paint', span(4, 5), { duration: 2 }),
          task('clean', span(5)),
        ],
        dependencies: [link('paint', 'clean')],
        isNonWorkingDay: isDayOff,
      },
      { changed: ['paint'] },
    )
    expect(moves(plan)).toEqual({
      paint: [4, 8, 'calendar'],
      clean: [9, 9, 'paint>clean'],
    })
    expect(plan.changes[0]).toMatchObject({
      values: { schedule: span(4, 8), duration: 2 },
      previous: { schedule: span(4, 5), duration: 2 },
    })
  })

  it('names the tasks of a circle and plans the rest', () => {
    const plan = planGantt({
      tasks: [
        task('design', span(1, 3)),
        task('build', span(2, 5)),
        task('review', span(4)),
        task('docs', span(1, 2)),
      ],
      dependencies: [
        link('design', 'build'),
        link('build', 'review'),
        link('review', 'design'),
      ],
    })
    expect(plan.moves).toEqual([])
    expect(plan.problems).toEqual(
      ['design>build', 'build>review', 'review>design'].map((dependencyId) => ({
        dependencyId,
        reason: 'cycle',
        cycle: ['design', 'build', 'review'],
      })),
    )
    expect(plan.tasks.get('design')?.totalFloat).toBeNull()
    expect(plan.tasks.get('docs')).toMatchObject({
      totalFloat: 3,
      freeFloat: 3,
    })
  })

  it('keeps the length of a task when the calendar changes', () => {
    const plan = planGantt({
      tasks: [
        task('build', span(10, 11), { duration: 2 }),
        task('review', span(12)),
      ],
      dependencies: [link('build', 'review')],
      isNonWorkingDay: (date) => date.compare(june(11)) === 0,
    })
    expect(moves(plan)).toEqual({
      build: [10, 12, 'calendar'],
      review: [13, 13, 'build>review'],
    })
  })

  it('counts a limit on a day off as the working day next to it', () => {
    const paint = (constraints: GanttTask['constraints']) =>
      planGantt({
        tasks: [
          task('paint', span(8, 9), constraints ? { constraints } : undefined),
        ],
        isNonWorkingDay: isDayOff,
      })
    const mustStart = paint({
      startNoEarlierThan: june(7),
      startNoLaterThan: june(7),
    })
    expect(moves(mustStart)).toEqual({ paint: [4, 8, 'constraint'] })
    expect(mustStart.conflicts).toEqual([
      { kind: 'constraint', taskId: 'paint' },
    ])
    const latest = paint({ startNoLaterThan: june(7) })
    expect(moves(latest)).toEqual({ paint: [4, 8, 'constraint'] })
    expect(latest.conflicts).toEqual([])
  })

  it('chooses the same date again for a limit that can not be kept', () => {
    const project = (start: number, finish: number): GanttProject => ({
      tasks: [
        task('sand', span(1, 2)),
        task('paint', span(start, finish), {
          constraints: {
            startNoEarlierThan: june(7),
            startNoLaterThan: june(7),
          },
        }),
      ],
      dependencies: [link('sand', 'paint')],
      isNonWorkingDay: isDayOff,
    })
    const planned = project(4, 8)
    for (const options of [{}, { changed: ['sand'] }]) {
      const plan = planGantt(planned, options)
      expect(plan.moves).toEqual([])
      expect(plan.conflicts).toEqual([{ kind: 'constraint', taskId: 'paint' }])
    }
    // Paint that nobody touched keeps its limit as it is written.
    const untouched = planGantt(project(7, 9), { changed: ['sand'] })
    expect(untouched.moves).toEqual([])
    expect(untouched.conflicts).toEqual([])
    expect(moves(planGantt(project(7, 9)))).toEqual({
      paint: [4, 8, 'constraint'],
    })
  })

  it('moves nothing and shows what is broken with changed: []', () => {
    const plan = planGantt(
      {
        tasks: [
          task('design', span(1, 4)),
          task('build', span(3, 4), {
            constraints: { startNoEarlierThan: june(8) },
          }),
        ],
        dependencies: [link('design', 'build')],
      },
      { changed: [] },
    )
    expect(plan.moves).toEqual([])
    expect(plan.changes).toEqual([])
    expect(plan.conflicts).toEqual([
      { kind: 'constraint', taskId: 'build' },
      {
        kind: 'link',
        taskId: 'build',
        dependencyId: 'design>build',
        allowed: span(5, 6),
      },
    ])
  })

  it('makes up no working day for a calendar that has none', () => {
    const plan = planGantt({
      tasks: [
        task('paint', span(4, 5), { duration: 2, calendarId: 'never' }),
        task('clean', span(6)),
      ],
      dependencies: [link('paint', 'clean')],
      calendars: [{ id: 'never', isNonWorkingDay: () => true }],
    })
    expect(plan.moves).toEqual([])
    expect(plan.conflicts).toEqual([{ kind: 'calendar', taskId: 'paint' }])
    expect(plan.tasks.get('paint')).toMatchObject({
      totalFloat: null,
      freeFloat: null,
      critical: false,
    })
    expect(plan.tasks.get('clean')?.totalFloat).toBe(0)
  })

  it('goes back to the last working day when a limit asks for it', () => {
    const plan = (constraints: GanttTask['constraints'] = {}) =>
      planGantt({
        tasks: [task('paint', span(10), { constraints })],
        isNonWorkingDay: (date) => date.compare(june(4)) !== 0,
      })
    const limited = plan({ startNoLaterThan: june(5) })
    expect(moves(limited)).toEqual({ paint: [4, 4, 'constraint'] })
    expect(limited.conflicts).toEqual([])
    expect(moves(plan())).toEqual({})
    expect(plan().conflicts).toEqual([{ kind: 'calendar', taskId: 'paint' }])
  })

  it('counts float back from a deadline', () => {
    const plan = planGantt(
      {
        tasks: [
          task('design', span(1, 7)),
          task('build', span(4, 9)),
          task('docs', span(4, 7)),
          task('review', span(10)),
          task('launch', milestone(11), { deadline: june(14) }),
        ],
        dependencies: [
          link('design', 'build'),
          link('design', 'docs'),
          link('build', 'review'),
          link('review', 'launch'),
          link('docs', 'launch'),
        ],
        isNonWorkingDay: isWeekendDay,
      },
      { changed: ['design'] },
    )
    expect(dates(plan)).toEqual({
      design: [1, 7],
      build: [8, 11],
      docs: [8, 9],
      review: [14, 14],
      launch: [15, 15],
    })
    expect(plan.moves).toHaveLength(4)
    expect(plan.tasks.get('launch')?.daysLate).toBe(1)
    expect(
      [...plan.tasks].map(([id, { totalFloat }]) => [id, totalFloat]),
    ).toEqual([
      ['design', -1],
      ['build', -1],
      ['docs', 2],
      ['review', -1],
      ['launch', -1],
    ])
  })
})

describe('planGantt: days off', () => {
  const opening: GanttProject = {
    tasks: [task('design', span(1, 2)), task('opening', milestone(5))],
    dependencies: [link('design', 'opening')],
    isNonWorkingDay: isWeekendDay,
  }

  it('leaves a Saturday date alone when another task changed', () => {
    expect(planGantt(opening, { changed: ['design'] }).moves).toEqual([])
    expect(
      moves(
        planGantt(edit(opening, { design: span(1, 4) }), {
          changed: ['design'],
        }),
      ),
    ).toEqual({})
  })

  it.each([
    { startNoEarlierThan: june(5) },
    { startNoLaterThan: june(5) },
    { finishNoEarlierThan: june(5) },
    { finishNoLaterThan: june(5) },
  ])('leaves it alone with a limit on that Saturday: %o', (constraints) => {
    const limited: GanttProject = {
      ...opening,
      tasks: [
        task('design', span(1, 2)),
        task('opening', milestone(5), { constraints }),
      ],
    }
    expect(planGantt(limited, { changed: ['design'] }).moves).toEqual([])
  })

  it('puts a changed task on a working day, and every task when all are planned', () => {
    const expected = { opening: [8 - 1, 8 - 1, 'calendar'] }
    expect(moves(planGantt(opening, { changed: ['opening'] }))).toEqual(
      expected,
    )
    expect(moves(planGantt(opening))).toEqual(expected)
  })

  it('does not call a go-live that must be on a Saturday a conflict', () => {
    const goLive: GanttProject = {
      tasks: [
        task('live', milestone(5), {
          constraints: {
            startNoEarlierThan: june(5),
            startNoLaterThan: june(5),
          },
        }),
      ],
      isNonWorkingDay: isWeekendDay,
    }
    expect(planGantt(goLive, { changed: [] }).conflicts).toEqual([])
    // Planned, it is the working day before, and that is not what was asked.
    const plan = planGantt(goLive)
    expect(moves(plan)).toEqual({ live: [4, 4, 'constraint'] })
    expect(plan.conflicts).toHaveLength(1)
  })

  it('moves a task that is only on days off with its number of days', () => {
    const plan = planGantt({
      tasks: [task('clean', span(5, 6))],
      isNonWorkingDay: isWeekendDay,
    })
    expect(moves(plan)).toEqual({ clean: [7, 8, 'calendar'] })
  })

  it('calls a deadline missed when only days off are after it', () => {
    const plan = planGantt(
      {
        tasks: [task('opening', milestone(5), { deadline: june(4) })],
        isNonWorkingDay: isWeekendDay,
      },
      { changed: [] },
    )
    expect(plan.tasks.get('opening')).toMatchObject({
      daysLate: 1,
      totalFloat: -1,
      critical: true,
    })
  })

  it('uses the calendar of each task', () => {
    const plan = planGantt({
      tasks: [
        task('pour', span(4)),
        task('dry', span(5, 6), { calendarId: 'all' }),
        task('paint', span(5, 6), { duration: 2 }),
        task('bad', span(5), { calendarId: 'gone' }),
      ],
      dependencies: [link('pour', 'dry'), link('dry', 'paint')],
      calendars: [{ id: 'all', isNonWorkingDay: () => false }],
      isNonWorkingDay: isWeekendDay,
    })
    expect(moves(plan)).toEqual({
      paint: [7, 8, 'dry>paint'],
      bad: [7, 7, 'calendar'],
    })
    expect(plan.tasks.get('dry')?.duration).toBe(2)
  })
})

describe('planGantt: links, limits and manual tasks', () => {
  it.each<[GanttDependencyType, number, [number, number]]>([
    ['finish-to-start', 0, [6, 8]],
    ['finish-to-start', 2, [8, 10]],
    ['finish-to-start', -2, [4, 6]],
    ['start-to-start', 0, [3, 5]],
    ['start-to-start', 2, [5, 7]],
    ['finish-to-finish', 0, [3, 5]],
    ['finish-to-finish', 2, [5, 7]],
    ['start-to-finish', 3, [4, 6]],
  ])('%s with a lag of %i', (type, lag, expected) => {
    const plan = planGantt({
      tasks: [task('a', span(3, 5)), task('b', span(1, 3))],
      dependencies: [link('a', 'b', type, lag)],
    })
    expect(dates(plan)['b']).toEqual(expected)
    expect(plan.conflicts).toEqual([])
  })

  it('keeps each limit', () => {
    const plan = (constraints: NonNullable<GanttTask['constraints']>) =>
      dates(planGantt({ tasks: [task('a', span(10, 12), { constraints })] }))[
        'a'
      ]
    expect(plan({ startNoEarlierThan: june(14) })).toEqual([14, 16])
    expect(plan({ startNoLaterThan: june(8) })).toEqual([8, 10])
    expect(plan({ finishNoEarlierThan: june(14) })).toEqual([12, 14])
    expect(plan({ finishNoLaterThan: june(8) })).toEqual([6, 8])
    expect(
      plan({ startNoEarlierThan: june(14), finishNoLaterThan: june(14) }),
    ).toEqual([12, 14])
  })

  it('leaves a manual task where it is and counts with its dates', () => {
    const plan = planGantt({
      tasks: [
        task('a', span(1, 5)),
        task('b', span(3, 4), { manual: true }),
        task('c', span(1, 2)),
      ],
      dependencies: [link('a', 'b'), link('b', 'c')],
    })
    expect(moves(plan)).toEqual({ c: [5, 6, 'b>c'] })
    expect(plan.conflicts).toEqual([
      {
        kind: 'link',
        taskId: 'b',
        dependencyId: 'a>b',
        allowed: span(6, 7),
      },
    ])
    expect(plan.tasks.get('a')?.totalFloat).toBe(-3)
  })

  it('moves only what changed and what follows it', () => {
    const plan = planGantt(
      {
        tasks: [
          task('a', span(1, 5)),
          task('b', span(2)),
          task('x', span(1, 5)),
          task('y', span(2), { duration: 3 }),
        ],
        dependencies: [link('a', 'b'), link('x', 'y')],
      },
      { changed: ['a'] },
    )
    expect(moves(plan)).toEqual({ b: [6, 6, 'a>b'] })
    expect(plan.conflicts).toMatchObject([{ dependencyId: 'x>y' }])
    expect(plan.tasks.get('y')?.duration).toBe(1)
  })

  it('ignores a length that is no whole number of days', () => {
    for (const duration of [0, -1, 1.5, NaN]) {
      expect(
        planGantt({ tasks: [task('a', span(1, 2), { duration })] }).moves,
      ).toEqual([])
    }
  })
})

describe('planGantt: circles', () => {
  it('counts a link from a circle to a task after it', () => {
    const plan = planGantt({
      tasks: [
        task('first', span(1)),
        task('a', span(5, 6)),
        task('b', span(7, 9)),
        task('after', span(3)),
        task('last', span(4)),
      ],
      dependencies: [
        link('first', 'a'),
        link('a', 'b'),
        link('b', 'a'),
        link('b', 'after'),
        link('after', 'last'),
      ],
    })
    expect(moves(plan)).toEqual({
      after: [10, 10, 'b>after'],
      last: [11, 11, 'after>last'],
    })
    expect(plan.problems).toEqual([
      { dependencyId: 'a>b', reason: 'cycle', cycle: ['a', 'b'] },
      { dependencyId: 'b>a', reason: 'cycle', cycle: ['a', 'b'] },
    ])
    // The circle does not move out of the way, so its dates count.
    expect(plan.tasks.get('first')).toMatchObject({
      totalFloat: 3,
      freeFloat: 3,
    })
    expect(plan.tasks.get('after')?.totalFloat).toBe(0)
  })

  it('finds circles of one task, through a parent, and two that touch', () => {
    const plan = planGantt({
      tasks: [
        task('self', span(1)),
        task('parent', span(1)),
        task('child', span(1), { parentId: 'parent' }),
        task('x', span(1)),
        task('p', span(1)),
        task('q', span(1)),
        task('r', span(1)),
      ],
      dependencies: [
        link('self', 'self'),
        link('parent', 'x'),
        link('x', 'child'),
        link('p', 'q'),
        link('q', 'p'),
        link('q', 'r'),
        link('r', 'q'),
      ],
    })
    expect(plan.problems.map(({ cycle }) => cycle)).toEqual([
      ['self'],
      ['child', 'x'],
      ['child', 'x'],
      ['p', 'q'],
      ['p', 'q'],
      ['q', 'r'],
      ['q', 'r'],
    ])
    expect(plan.moves).toEqual([])
  })
})

describe('planGantt: parents', () => {
  const project: GanttProject = {
    tasks: [
      task('release', span(1, 2), {
        manual: true,
        constraints: { startNoLaterThan: june(1) },
        deadline: june(9),
      }),
      task('design', span(1, 3), { parentId: 'release' }),
      task('build', span(3, 6), { parentId: 'release' }),
      task('note', { kind: 'unscheduled' }, { parentId: 'release' }),
      task('empty', span(1, 20)),
      task('idea', { kind: 'unscheduled' }, { parentId: 'empty' }),
      task('launch', milestone(5)),
    ],
    dependencies: [link('design', 'build'), link('release', 'launch')],
  }

  it('spans the tasks below it and ignores its own dates and limits', () => {
    const plan = planGantt(project)
    expect(moves(plan)).toEqual({
      release: [1, 7, 'children'],
      build: [4, 7, 'design>build'],
      launch: [8, 8, 'release>launch'],
    })
    expect(plan.conflicts).toEqual([])
    expect([...plan.tasks.keys()]).toEqual([
      'release',
      'design',
      'build',
      'launch',
    ])
    expect(plan.tasks.get('release')).toMatchObject({
      duration: 7,
      totalFloat: 0,
      critical: true,
      daysLate: 0,
    })
  })

  it('counts the deadline of a parent for the tasks below it', () => {
    const late = edit(project, { design: span(1, 6) })
    const plan = planGantt(late, { changed: ['design'] })
    expect(dates(plan)).toMatchObject({ build: [7, 10], release: [1, 10] })
    expect(plan.tasks.get('release')).toMatchObject({
      totalFloat: -1,
      daysLate: 1,
    })
    expect(plan.tasks.get('design')).toMatchObject({
      totalFloat: -1,
      daysLate: 0,
    })
  })

  it('leaves the dates of a parent alone when nothing below it changed', () => {
    expect(moves(planGantt(project, { changed: ['launch'] }))).toEqual({
      launch: [7, 7, 'release>launch'],
    })
    expect(planGantt(project, { changed: [] }).moves).toEqual([])
  })
})

describe('planGantt: float', () => {
  it('gives early and late dates, total and free float', () => {
    const plan = planGantt({
      tasks: [
        task('a', span(1, 3)),
        task('b', span(4, 9)),
        task('c', span(5, 6)),
        task('d', span(10)),
      ],
      dependencies: [
        link('a', 'b'),
        link('a', 'c'),
        link('b', 'd'),
        link('c', 'd'),
      ],
    })
    expect(plan.tasks.get('c')).toEqual({
      schedule: span(5, 6),
      duration: 2,
      early: span(4, 5),
      late: span(8, 9),
      totalFloat: 3,
      freeFloat: 3,
      critical: false,
      daysLate: 0,
    })
    expect(plan.tasks.get('a')).toMatchObject({ totalFloat: 0, freeFloat: 0 })
  })

  it('has less free than total float before another task with room', () => {
    const { tasks } = planGantt(
      {
        tasks: [
          task('a', span(1)),
          task('b', span(3)),
          task('end', span(1, 9)),
        ],
        dependencies: [link('a', 'b')],
      },
      { criticalFloat: 6 },
    )
    expect(tasks.get('a')).toMatchObject({
      totalFloat: 7,
      freeFloat: 1,
      critical: false,
    })
    expect(tasks.get('b')).toMatchObject({ totalFloat: 6, critical: true })
  })

  it('answers for an empty plan', () => {
    expect(planGantt({ tasks: [] })).toEqual({
      tasks: new Map(),
      moves: [],
      changes: [],
      conflicts: [],
      problems: [],
      finish: null,
    })
  })
})

describe('planGantt: random plans', () => {
  // A small generator with a seed, so that a failure can be repeated.
  const random = (seed: number) => {
    let state = seed
    return (below: number): number => {
      state = (state * 48271) % 2147483647
      return state % below
    }
  }
  const TYPES = Object.keys(GANTT_DEPENDENCY_EDGES) as GanttDependencyType[]
  const calendars: GanttCalendar[] = [
    { id: 'all', isNonWorkingDay: () => false },
    { id: 'short', isNonWorkingDay: (date) => date.compare(FIRST) % 7 > 3 },
  ]

  const offOf = (project: GanttProject, entry: GanttTask) =>
    calendars.find(({ id }) => id === entry.calendarId)?.isNonWorkingDay ??
    project.isNonWorkingDay ??
    (() => false)

  function randomProject(
    seed: number,
    { isPlain = false, hasCircles = false } = {},
  ): GanttProject {
    const next = random(seed * 7919)
    const count = 3 + next(7)
    const tasks: GanttTask[] = []
    for (let index = 0; index < count; index += 1) {
      const start = 1 + next(20)
      const isChild = index > 0 && next(4) === 0
      const limit = () => june(1 + next(30))
      const kinds = [
        {},
        {},
        {},
        { startNoEarlierThan: limit() },
        { startNoLaterThan: limit() },
        { finishNoEarlierThan: limit() },
        { finishNoLaterThan: limit() },
        { startNoEarlierThan: limit(), finishNoLaterThan: limit() },
      ]
      tasks.push(
        task(
          `t${String(index)}`,
          next(6) ? span(start, start + next(5)) : milestone(start),
          {
            ...(isChild && { parentId: `t${String(next(index))}` }),
            ...(!isPlain && {
              constraints: kinds[next(kinds.length)] ?? {},
              ...(next(4) === 0 && { duration: 1 + next(6) }),
              ...(next(7) === 0 && { manual: true }),
              ...(next(6) === 0 && { deadline: limit() }),
              ...(next(3) === 0 && {
                calendarId: next(2) ? 'all' : 'short',
              }),
            }),
          },
        ),
      )
    }
    const dependencies = Array.from({ length: next(count + 4) }, (_, index) => {
      const a = next(count)
      const b = next(count)
      const [from, to] = hasCircles || a < b ? [a, b] : [b, a]
      return {
        ...link(
          `t${String(from)}`,
          `t${String(to)}`,
          TYPES[next(4)],
          next(5) - 2,
        ),
        id: `l${String(index)}`,
      }
    })
    return {
      tasks,
      dependencies,
      calendars,
      ...(next(3) && { isNonWorkingDay: isWeekendDay }),
    }
  }

  const isParent = (project: GanttProject, id: string) =>
    project.tasks.some(({ parentId }) => parentId === id)
  /** The tasks without children below a task, or itself. Written again here. */
  const below = (project: GanttProject, id: string): GanttTask[] =>
    isParent(project, id)
      ? project.tasks
          .filter(({ parentId }) => parentId === id)
          .flatMap((entry) => below(project, entry.id))
      : project.tasks.filter((entry) => entry.id === id)

  /** Every link and limit that the dates break, found the slow way. */
  function broken(project: GanttProject, plan: GanttPlan): string[] {
    const found: string[] = []
    const problems = new Set(plan.problems.map((entry) => entry.dependencyId))
    const at = (id: string) => days(plan.tasks.get(id)?.schedule)
    for (const dependency of project.dependencies ?? []) {
      if (problems.has(dependency.id)) continue
      const { type, lagDays = 0 } = dependency
      const [fromEdge, toEdge] = GANTT_DEPENDENCY_EDGES[type]
      const asked =
        Math.max(
          ...below(project, dependency.predecessorId).map(
            ({ id }) => at(id)[fromEdge === 'start' ? 0 : 1],
          ),
        ) +
        lagDays +
        (type === 'finish-to-start' ? 1 : 0)
      for (const { id } of below(project, dependency.successorId)) {
        if (at(id)[toEdge === 'start' ? 0 : 1] < asked) {
          found.push(`${dependency.id} ${id}`)
        }
      }
    }
    for (const { id, constraints = {} } of project.tasks) {
      if (isParent(project, id)) continue
      const [start, finish] = at(id)
      const {
        startNoEarlierThan,
        startNoLaterThan,
        finishNoEarlierThan,
        finishNoLaterThan,
      } = constraints
      if (
        (startNoEarlierThan && start < dayOf(startNoEarlierThan)) ||
        (startNoLaterThan && start > dayOf(startNoLaterThan)) ||
        (finishNoEarlierThan && finish < dayOf(finishNoEarlierThan)) ||
        (finishNoLaterThan && finish > dayOf(finishNoLaterThan))
      ) {
        found.push(`limit ${id}`)
      }
    }
    return found.sort()
  }
  const reported = (plan: GanttPlan) =>
    plan.conflicts
      .map((entry) =>
        entry.kind === 'link'
          ? `${entry.dependencyId} ${entry.taskId}`
          : `limit ${entry.taskId}`,
      )
      .sort()

  const workdays = (
    project: GanttProject,
    entry: GanttTask,
    [start, finish]: [number, number],
  ) => {
    const off = offOf(project, entry)
    let work = 0
    for (let day = start; day <= finish; day += 1)
      if (!off(june(day))) work += 1
    return work
  }

  /** The same task later by a number of its working days, and held there. */
  function slip(
    project: GanttProject,
    entry: GanttTask,
    by: number,
  ): GanttProject {
    const off = offOf(project, entry)
    const step = (day: number) => {
      let later = day + 1
      while (off(june(later))) later += 1
      return later
    }
    let [start, finish] = days(entry.schedule)
    for (let left = by; left > 0; left -= 1) {
      start = step(start)
      finish = step(finish)
    }
    return {
      ...project,
      tasks: project.tasks.map((item) =>
        item.id === entry.id
          ? {
              ...item,
              manual: true,
              schedule:
                item.schedule.kind === 'span'
                  ? span(start, finish)
                  : milestone(start),
            }
          : item,
      ),
    }
  }

  const SEEDS = Array.from({ length: 1500 }, (_, index) => index + 1)

  it.each(['keep', 'close'] as const)(
    'reports every link and limit that it breaks, and a second call moves nothing (%s)',
    (gaps) => {
      let conflicts = 0
      for (const seed of SEEDS) {
        const project = randomProject(seed, { hasCircles: seed % 3 === 0 })
        const before = JSON.stringify(project)
        const plan = planGantt(project, { gaps })
        expect(reported(plan), `seed ${String(seed)}`).toEqual(
          broken(project, plan),
        )
        conflicts += plan.conflicts.length

        const next = applyGanttChanges(project, plan.changes)
        const again = planGantt(next, { gaps })
        expect(again.moves, `seed ${String(seed)}`).toEqual([])
        expect(dates(again)).toEqual(dates(plan))
        for (const entry of next.tasks) {
          expect(days(entry.schedule)).toEqual(
            days(plan.tasks.get(entry.id)?.schedule),
          )
        }
        expect(JSON.stringify(project)).toBe(before)

        // As it is, the same conflicts, and nothing moves.
        const shown = planGantt(project, { gaps, changed: [] })
        expect(shown.moves).toEqual([])
        expect(reported(shown)).toEqual(broken(project, shown))
      }
      expect(conflicts).toBeGreaterThan(200)
    },
  )

  it('puts a task on the first working days that its links and limits allow', () => {
    let checked = 0
    for (const seed of SEEDS) {
      const project = randomProject(seed)
      for (const gaps of ['keep', 'close'] as const) {
        const plan = planGantt(project, { gaps })
        const next = applyGanttChanges(project, plan.changes)
        const conflicts = broken(next, plan)
        for (const { taskId, because } of plan.moves) {
          const entry = next.tasks.find(({ id }) => id === taskId)
          if (!entry || because.kind !== 'link') continue
          const now = days(entry.schedule)
          const work = workdays(next, entry, now)
          const off = offOf(next, entry)
          expect(off(june(now[0]))).toBe(false)
          expect(off(june(now[1]))).toBe(false)
          // One working day earlier breaks the link or a limit.
          let start = now[0] - 1
          while (off(june(start))) start -= 1
          let finish = start
          while (workdays(next, entry, [start, finish]) < work) finish += 1
          const moved = plan.tasks.get(taskId)
          if (!moved) throw new Error('A move without a task')
          const schedule = span(start, finish)
          const earlier: GanttPlan = {
            ...plan,
            tasks: new Map(plan.tasks).set(taskId, {
              ...moved,
              schedule: schedule.kind === 'span' ? schedule : moved.schedule,
            }),
          }
          const own = (entries: string[]) =>
            entries.filter((text) => text.endsWith(` ${taskId}`)).length
          expect(
            own(broken(next, earlier)),
            `seed ${String(seed)} ${taskId}`,
          ).toBeGreaterThan(own(conflicts))
          checked += 1
        }
      }
    }
    expect(checked).toBeGreaterThan(1000)
  })

  it('has exact total and free float', () => {
    let checked = 0
    for (const seed of SEEDS) {
      const project = randomProject(seed)
      const first = planGantt(project)
      const next = applyGanttChanges(project, first.changes)
      const plan = planGantt(next, { changed: [] })
      const leaves = next.tasks.filter(({ id }) => !isParent(next, id))
      // A manual task can begin or end on a day off. It is then not exact.
      const isOnWorkdays = leaves.every((entry) =>
        days(entry.schedule).every((day) => !offOf(next, entry)(june(day))),
      )
      if (plan.conflicts.length > 0 || !isOnWorkdays) continue
      const end = dayOf(plan.finish ?? FIRST)
      const late = (result: GanttPlan) =>
        [...result.tasks.values()].reduce(
          (sum, { daysLate }) => sum + daysLate,
          0,
        )

      for (const entry of leaves) {
        const { totalFloat, freeFloat } = plan.tasks.get(entry.id) ?? {}
        if (typeof totalFloat !== 'number' || typeof freeFloat !== 'number') {
          // A link between a parent and a task below it can close a circle.
          expect(plan.problems.some(({ cycle }) => cycle)).toBe(true)
          continue
        }
        if (totalFloat < 0) continue
        const after = (by: number) =>
          planGantt(slip(next, entry, by), { changed: [entry.id] })
        const isFine = (result: GanttPlan) =>
          dayOf(result.finish ?? FIRST) <= end &&
          result.conflicts.length === 0 &&
          late(result) <= late(plan)
        const others = (result: GanttPlan) =>
          result.moves.filter(({ because }) => because.kind !== 'children')
            .length +
          result.conflicts.filter(({ kind }) => kind === 'link').length
        const name = `seed ${String(seed)} ${entry.id}`

        expect(isFine(after(totalFloat)), `${name} total`).toBe(true)
        // Float counts back from a deadline that is missed already, although
        // the task that misses it does not get later at once.
        if (late(plan) === 0) {
          expect(isFine(after(totalFloat + 1)), `${name} total + 1`).toBe(false)
        }
        expect(others(after(freeFloat)), `${name} free`).toBe(0)
        const beyond = after(freeFloat + 1)
        expect(
          others(beyond) > 0 || dayOf(beyond.finish ?? FIRST) > end,
          `${name} free + 1`,
        ).toBe(true)
        checked += 1
      }
    }
    expect(checked).toBeGreaterThan(500)
  })

  it('agrees with the functions of 0.10.0 on plans that they know', () => {
    for (const seed of SEEDS) {
      const project = randomProject(seed, { isPlain: true })
      const { tasks, dependencies = [], isNonWorkingDay } = project
      const options = isNonWorkingDay ? { isNonWorkingDay } : {}
      const plan = planGantt(project)
      if (plan.problems.some(({ reason }) => reason === 'cycle')) continue
      const snapped = applyGanttChanges(project, plan.changes)
      expect(
        pushGanttSuccessors(snapped.tasks, dependencies, options).changes,
      ).toEqual([])
      expect(rollUpGanttParents(snapped.tasks)).toEqual([])
      const { slack } = findGanttSlack(snapped.tasks, dependencies, options)
      expect(
        [...plan.tasks]
          .filter(([id]) => !isParent(project, id))
          .map(([id, { totalFloat }]) => [id, totalFloat]),
        `seed ${String(seed)}`,
      ).toEqual([...slack])
      expect(tasks).toHaveLength(snapped.tasks.length)
    }
  })
})

describe('createGanttWorkWeek', () => {
  // June 2027 starts on a Tuesday.
  const daysOff = (...options: Parameters<typeof createGanttWorkWeek>) => {
    const isOff = createGanttWorkWeek(...options)
    return Array.from({ length: 14 }, (_, index) => index + 1).filter((day) =>
      isOff(june(day)),
    )
  }

  it('takes the days of the week, with 0 for Sunday', () => {
    expect(daysOff({ workdays: [1, 2, 3, 4, 5] })).toEqual([5, 6, 12, 13])
    expect(daysOff({ workdays: [0, 1, 2, 3, 4, 5, 6] })).toEqual([])
    expect(daysOff({ workdays: [1, 2, 3, 4, 5, 6] })).toEqual([6, 13])
  })

  it('takes holidays and worked weekends, and the later one wins', () => {
    expect(
      daysOff({
        workdays: [1, 2, 3, 4, 5],
        exceptions: [
          { start: june(7), finish: june(10), working: false },
          { start: june(12), finish: june(12), working: true },
          { start: june(9), finish: june(9), working: true },
        ],
      }),
    ).toEqual([5, 6, 7, 8, 10, 13])
  })

  it('plans with it, also when no day is worked', () => {
    const tasks = [task('paint', span(4, 5), { duration: 2 })]
    const plan = (workdays: readonly number[]) =>
      planGantt({ tasks, isNonWorkingDay: createGanttWorkWeek({ workdays }) })
    expect(plan([1, 2, 3, 4, 5]).changes).toEqual([
      expect.objectContaining({
        values: { schedule: span(4, 7), duration: 2 },
      }),
    ])
    expect(plan([]).conflicts).toEqual([{ kind: 'calendar', taskId: 'paint' }])
    expect(plan([]).changes).toEqual([])
  })
})
