import {
  applyGanttChanges,
  planGantt,
  setGanttTask,
  type GanttChange,
  type GanttDependency,
  type GanttProject,
  type GanttTask,
  type GanttTaskValues,
} from '@ghostvue/core/gantt'
import { CalendarDate } from '@internationalized/date'
import { describe, expect, it } from 'vitest'

import { planGanttRequest } from './gantt-plan-request'

/* What a request becomes with planning (docs/components/gantt-spec.md#gantt-0-12-planning). */

const june = (day: number) => new CalendarDate(2027, 6, day)
const span = (start: number, finish: number) =>
  ({ kind: 'span', start: june(start), finish: june(finish) }) as const
const on = (day: number) => ({ kind: 'milestone', date: june(day) }) as const
/** June 5 and 6, 2027 are a weekend, and so are 12 and 13. */
const isWeekend = (date: CalendarDate) =>
  [0, 6].includes(date.toDate('UTC').getUTCDay())
const link = (from: string, to: string, id = `${from}-${to}`) =>
  ({
    id,
    type: 'finish-to-start',
    predecessorId: from,
    successorId: to,
  }) satisfies GanttDependency

const task = (id: string, values: Partial<GanttTask> = {}): GanttTask => ({
  id,
  title: id,
  schedule: span(1, 3),
  ...values,
})

/** Design, then Build, then Launch, all below Release. */
const PROJECT: GanttProject = {
  tasks: [
    task('release', { schedule: span(1, 11) }),
    task('design', { parentId: 'release', schedule: span(1, 3) }),
    task('build', { parentId: 'release', schedule: span(4, 9) }),
    task('launch', { parentId: 'release', schedule: on(11) }),
  ],
  dependencies: [link('design', 'build'), link('build', 'launch')],
  isNonWorkingDay: isWeekend,
}
const find = (project: GanttProject, id: string): GanttTask => {
  const found = project.tasks.find((entry) => entry.id === id)
  if (!found) throw new Error(`No task ${id}`)
  return found
}
const withTask = (id: string, values: Partial<GanttTask>): GanttProject => ({
  ...PROJECT,
  tasks: PROJECT.tasks.map((entry) =>
    entry.id === id ? { ...entry, ...values } : entry,
  ),
})
function plan(
  project: GanttProject,
  changes: readonly GanttChange[],
  gaps: 'keep' | 'close' = 'keep',
) {
  const request = { action: 'edit', taskIds: ['design'], changes } as const
  const planned = planGanttRequest(project, request, { gaps })
  const after = applyGanttChanges(project, planned.request.changes)
  // Whatever else was asked, the plan is the one of the data after the changes.
  expect(planned.request.plan.tasks).toEqual(
    planGantt(after, { changed: [], gaps }).tasks,
  )
  return {
    ...planned,
    changes: planned.request.changes,
    after,
    schedule: (id: string) => find(after, id).schedule,
  }
}
const set = (project: GanttProject, id: string, values: GanttTaskValues) =>
  setGanttTask(find(project, id), values)

describe('a request with planning', () => {
  it('has one change for each task that moves, in the order of the rows', () => {
    const { request, changes } = plan(PROJECT, [
      set(PROJECT, 'design', { schedule: span(1, 7) }),
    ])
    expect(request).toMatchObject({ action: 'edit', taskIds: ['design'] })
    expect(changes).toEqual([
      set(PROJECT, 'design', { schedule: span(1, 7) }),
      set(PROJECT, 'release', { schedule: span(1, 14) }),
      set(PROJECT, 'build', { schedule: span(8, 11) }),
      set(PROJECT, 'launch', { schedule: on(14) }),
    ])
  })

  it('changes a task that the plan also moves only once', () => {
    const project = withTask('build', { duration: 4 })
    const { changes } = plan(project, [
      set(project, 'build', { schedule: span(5, 10), duration: 4 }),
    ])
    expect(changes).toEqual([
      // From Saturday to Monday.
      set(project, 'build', { schedule: span(7, 10), duration: 4 }),
    ])
  })

  it.each<[string, GanttTaskValues]>([
    ['a title', { title: 'Drawings' }],
    ['progress', { progress: 50 }],
    ['own data', { meta: { owner: 'ana' } }],
    ['a deadline', { deadline: june(2) }],
  ])('moves nothing for %s', (_, values) => {
    // Its link is broken, and nobody asked to repair it.
    const project = withTask('build', { schedule: span(2, 3) })
    const { changes, request } = plan(project, [set(project, 'design', values)])
    expect(changes).toEqual([set(project, 'design', values)])
    expect(request.plan.conflicts).toHaveLength(1)
  })

  it('moves what waits for a new link', () => {
    const project = withTask('launch', { schedule: on(2) })
    const unlinked = { ...project, dependencies: [link('design', 'build')] }
    const add: GanttChange = {
      kind: 'add-dependency',
      dependency: link('build', 'launch'),
      beforeId: null,
    }
    expect(plan(unlinked, [add]).changes).toEqual([
      add,
      set(unlinked, 'release', { schedule: span(1, 10) }),
      set(unlinked, 'launch', { schedule: on(10) }),
    ])
  })

  it('pulls a task back when its link is gone and gaps are closed', () => {
    const project = {
      ...withTask('launch', { schedule: on(14) }),
      dependencies: [
        link('design', 'launch'),
        link('build', 'launch', 'gone'),
        link('design', 'build'),
      ],
    }
    const remove: GanttChange = {
      kind: 'remove-dependency',
      dependency: link('build', 'launch', 'gone'),
      beforeId: 'design-build',
    }
    expect(plan(project, [remove], 'close').schedule('launch')).toEqual(on(4))
    expect(plan(project, [remove]).changes).toEqual([remove])
  })

  describe('parents', () => {
    it('get the dates of what is left when a task is deleted', () => {
      const launch = find(PROJECT, 'launch')
      const { schedule } = plan(PROJECT, [
        {
          kind: 'remove-dependency',
          dependency: link('build', 'launch'),
          beforeId: null,
        },
        {
          kind: 'remove-task',
          task: launch,
          at: { parentId: 'release', beforeId: null },
        },
      ])
      expect(schedule('release')).toEqual(span(1, 9))
    })

    it('get new dates on both sides when a task moves to another one', () => {
      const project: GanttProject = {
        ...PROJECT,
        tasks: [
          ...PROJECT.tasks,
          task('other', { schedule: span(21, 22) }),
          task('docs', { parentId: 'other', schedule: span(21, 22) }),
        ],
      }
      const { schedule } = plan(project, [
        {
          kind: 'move-task',
          taskId: 'launch',
          from: { parentId: 'release', beforeId: null },
          to: { parentId: 'other', beforeId: null },
        },
      ])
      expect(schedule('release')).toEqual(span(1, 9))
      expect(schedule('other')).toEqual(span(11, 22))
      expect(schedule('launch')).toEqual(on(11))
    })

    it('get the dates of the others when a task loses its own', () => {
      const { schedule } = plan(PROJECT, [
        set(PROJECT, 'launch', { schedule: { kind: 'unscheduled' } }),
      ])
      expect(schedule('release')).toEqual(span(1, 9))
    })

    it('have no dates of their own', () => {
      const { schedule, changes } = plan(PROJECT, [
        set(PROJECT, 'release', { schedule: span(1, 30), title: 'Release 2' }),
      ])
      expect(schedule('release')).toEqual(span(1, 11))
      expect(changes).toHaveLength(1)
    })
  })

  it('keeps the dates when a task only gets another place in the same parent', () => {
    // On a Saturday, where nobody asked to move it from.
    const project = withTask('design', { schedule: span(1, 5) })
    const move: GanttChange = {
      kind: 'move-task',
      taskId: 'design',
      from: { parentId: 'release', beforeId: 'build' },
      to: { parentId: 'release', beforeId: null },
    }
    expect(plan(project, [move]).changes).toEqual([move])
  })
})

describe('a task that is held back', () => {
  it('starts on the first day that its link allows, and says what it waits for', () => {
    const { schedule, held } = plan(PROJECT, [
      set(PROJECT, 'build', { schedule: span(2, 7) }),
    ])
    expect(schedule('build')).toEqual(span(4, 9))
    expect(held).toEqual([
      {
        task: { ...find(PROJECT, 'build'), schedule: span(2, 7) },
        start: june(4),
        predecessor: find(PROJECT, 'design'),
      },
    ])
  })

  it('keeps its finish when only the start was changed', () => {
    const project = withTask('build', { schedule: span(8, 11), duration: 4 })
    const { schedule, after, held } = plan(project, [
      set(project, 'build', { schedule: span(2, 11), duration: 8 }),
    ])
    expect(schedule('build')).toEqual(span(4, 11))
    expect(find(after, 'build').duration).toBe(6)
    expect(held).toHaveLength(1)
  })

  it('has no predecessor when a limit holds it', () => {
    const project = withTask('design', {
      constraints: { startNoLaterThan: june(2) },
    })
    const { schedule, held } = plan(project, [
      set(project, 'design', { schedule: span(3, 7) }),
    ])
    expect(schedule('design')).toEqual(span(2, 4))
    expect(held).toEqual([
      {
        task: { ...find(project, 'design'), schedule: span(3, 7) },
        start: june(2),
      },
    ])
  })

  it.each(['keep', 'close'] as const)(
    'is not held back by a weekend, with gaps: %s',
    (gaps) => {
      const project = withTask('design', { schedule: span(1, 4) })
      const { held, schedule } = plan(
        project,
        [set(project, 'build', { schedule: span(5, 8) })],
        gaps,
      )
      expect(schedule('build')).toEqual(span(7, 8))
      expect(held).toEqual([])
    },
  )
})

describe('a later start', () => {
  const later = (project: GanttProject, start: number, finish: number) =>
    plan(
      project,
      [set(project, 'build', { schedule: span(start, finish) })],
      'close',
    )

  it('sets no limit while gaps are kept', () => {
    const { after } = plan(PROJECT, [
      set(PROJECT, 'build', { schedule: span(8, 11) }),
    ])
    expect(find(after, 'build').constraints).toBeUndefined()
  })

  it('sets a limit when gaps are closed, or the plan would take it back', () => {
    const { after, changes, held } = later(PROJECT, 8, 11)
    expect(changes[0]).toEqual(
      set(PROJECT, 'build', {
        schedule: span(8, 11),
        constraints: { startNoEarlierThan: june(8) },
      }),
    )
    expect(find(after, 'launch').schedule).toEqual(on(14))
    expect(held).toEqual([])
    expect(planGantt(after, { gaps: 'close' }).changes).toEqual([])
  })

  it('sets the limit to the day where the task really starts', () => {
    const { after } = later(PROJECT, 12, 17)
    expect(find(after, 'build')).toMatchObject({
      schedule: span(14, 17),
      constraints: { startNoEarlierThan: june(14) },
    })
  })

  it('takes the limit away again on the first allowed day', () => {
    const limited = withTask('build', {
      schedule: span(8, 11),
      constraints: { startNoEarlierThan: june(8) },
    })
    expect(
      find(later(limited, 4, 9).after, 'build').constraints,
    ).toBeUndefined()
    // Before that day the link holds it, and a limit says nothing either.
    const early = later(limited, 2, 7)
    expect(find(early.after, 'build')).toMatchObject({ schedule: span(4, 9) })
    expect(find(early.after, 'build').constraints).toBeUndefined()
    expect(early.held).toHaveLength(1)
  })

  it('keeps the other limits', () => {
    const limited = withTask('build', {
      schedule: span(8, 11),
      constraints: {
        startNoEarlierThan: june(8),
        finishNoLaterThan: june(25),
      },
    })
    expect(find(later(limited, 4, 9).after, 'build').constraints).toEqual({
      finishNoLaterThan: june(25),
    })
    expect(find(later(limited, 9, 14).after, 'build').constraints).toEqual({
      startNoEarlierThan: june(9),
      finishNoLaterThan: june(25),
    })
  })

  it('sets no limit on a task that nothing comes before', () => {
    const { after } = plan(
      PROJECT,
      [set(PROJECT, 'design', { schedule: span(2, 4) })],
      'close',
    )
    expect(find(after, 'design')).toMatchObject({ schedule: span(2, 4) })
    expect(find(after, 'design').constraints).toBeUndefined()
  })

  it('leaves limits alone that the request itself changes', () => {
    const constraints = { startNoEarlierThan: june(10) }
    const { after } = plan(
      PROJECT,
      [set(PROJECT, 'build', { schedule: span(8, 11), constraints })],
      'close',
    )
    expect(find(after, 'build')).toMatchObject({
      schedule: span(10, 15),
      constraints,
    })
  })

  it('leaves a manual task alone', () => {
    const manual = withTask('build', {
      manual: true,
      constraints: { startNoEarlierThan: june(4) },
    })
    expect(later(manual, 12, 13).changes[0]).toEqual(
      set(manual, 'build', { schedule: span(12, 13) }),
    )
  })
})
