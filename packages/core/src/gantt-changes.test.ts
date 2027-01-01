/** @vitest-environment node */

import { CalendarDate, parseDate } from '@internationalized/date'
import { describe, expect, it } from 'vitest'

import {
  applyGanttChanges,
  buildGanttHierarchy,
  invertGanttChanges,
  setGanttTask,
  type GanttAssignment,
  type GanttChange,
  type GanttDependency,
  type GanttPosition,
  type GanttProject,
  type GanttSchedule,
  type GanttTask,
} from './gantt.js'

const FIRST = new CalendarDate(2027, 6, 1)
const june = (day: number) => FIRST.add({ days: day - 1 })
const span = (start: number, finish = start): GanttSchedule => ({
  kind: 'span',
  start: june(start),
  finish: june(finish),
})
const task = (id: string, parentId?: string): GanttTask => ({
  id,
  title: id,
  schedule: span(1, 3),
  ...(parentId ? { parentId } : {}),
})
const link = (id: string, from: string, to: string): GanttDependency => ({
  id,
  type: 'finish-to-start',
  predecessorId: from,
  successorId: to,
})
const at = (
  parentId: string | null,
  beforeId: string | null = null,
): GanttPosition => ({ parentId, beforeId })

/** What an application does to send a change: dates travel as text. */
const throughJson = <T>(value: T): T =>
  JSON.parse(
    JSON.stringify(value, (_, entry: unknown) =>
      entry instanceof CalendarDate ? entry.toString() : entry,
    ),
    (_, entry: unknown) =>
      typeof entry === 'string' && /^\d{4}-\d\d-\d\d$/.test(entry)
        ? parseDate(entry)
        : entry,
  ) as T

/** Fails the test when a function writes to its input. */
function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const entry of Object.values(value)) freeze(entry)
  }
  return value
}

const ids = (project: GanttProject) => project.tasks.map(({ id }) => id)

/** "release > design, build": the tree as the chart reads it. */
const outline = (project: GanttProject) =>
  buildGanttHierarchy(project.tasks).rows.map(
    ({ id, level }) => '-'.repeat(level - 1) + id,
  )

const release = freeze<GanttProject>({
  tasks: [
    task('release'),
    task('design', 'release'),
    task('build', 'release'),
    task('api', 'build'),
    task('screens', 'build'),
    task('launch', 'release'),
    task('after'),
  ],
  dependencies: [link('a', 'design', 'build'), link('b', 'build', 'launch')],
  assignments: [
    { taskId: 'design', resourceId: 'ada' },
    { taskId: 'api', resourceId: 'ben' },
    { taskId: 'design', resourceId: 'cleo', share: 0.5 },
  ],
})

describe('setGanttTask', () => {
  const build: GanttTask = { ...task('build'), deadline: june(9) }

  it('fills in the fields as they were, with null for a missing one', () => {
    expect(
      setGanttTask(build, { title: 'Build it', progress: 40, deadline: null }),
    ).toEqual({
      kind: 'set-task',
      taskId: 'build',
      values: { title: 'Build it', progress: 40, deadline: null },
      previous: { title: 'build', progress: null, deadline: june(9) },
    })
  })

  it('reads undefined as "remove", because JSON would drop it', () => {
    const values: object = { deadline: undefined }
    expect(setGanttTask(build, values)).toMatchObject({
      values: { deadline: null },
      previous: { deadline: june(9) },
    })
  })
})

describe('applyGanttChanges', () => {
  it('sets and removes fields, and keeps all other records', () => {
    const project = freeze<GanttProject>({
      ...release,
      tasks: release.tasks.map((entry) =>
        entry.id === 'build' ? { ...entry, deadline: june(9) } : entry,
      ),
    })
    const build = project.tasks[2] ?? task('build')
    const next = applyGanttChanges(project, [
      setGanttTask(build, { progress: 40, deadline: null }),
    ])

    expect(next.tasks[2]).toStrictEqual({
      ...task('build', 'release'),
      progress: 40,
    })
    expect(next.tasks[2]).not.toHaveProperty('deadline')
    for (const index of [0, 1, 3, 4, 5, 6]) {
      expect(next.tasks[index]).toBe(project.tasks[index])
    }
    expect(next.dependencies).toBe(project.dependencies)
    expect(next.assignments).toBe(project.assignments)
  })

  it('keeps a task whose values are already there', () => {
    const next = applyGanttChanges(release, [
      setGanttTask(task('build'), { title: 'build', deadline: null }),
    ])
    expect(next.tasks[2]).toBe(release.tasks[2])
  })

  it('does not let a request rename or move a task as a field', () => {
    const values: object = { id: 'x', parentId: 'design', progress: 1 }
    const next = applyGanttChanges(release, [
      { kind: 'set-task', taskId: 'launch', values, previous: {} },
    ])
    expect(next.tasks[5]).toEqual({ ...task('launch', 'release'), progress: 1 })
  })

  it.each<[string, GanttPosition, string[]]>([
    ['before a sibling', at('release', 'build'), ['release', 'design', 'new']],
    [
      'at the end of a parent, after the tasks below its last one',
      at('release'),
      ['release', 'design', 'build', 'api', 'screens', 'launch', 'new'],
    ],
    ['as the first child', at('design'), ['release', 'design', 'new']],
    [
      'at the end of the plan',
      at(null),
      [...release.tasks.map(({ id }) => id), 'new'],
    ],
    [
      'at the end when the next task is gone',
      at('build', 'gone'),
      ['release', 'design', 'build', 'api', 'screens', 'new'],
    ],
    [
      'at the end when the next task is now somewhere else',
      at('build', 'design'),
      ['release', 'design', 'build', 'api', 'screens', 'new'],
    ],
  ])('adds a task %s', (_, position, start) => {
    const added = task('new', position.parentId ?? undefined)
    const next = applyGanttChanges(release, [
      { kind: 'add-task', task: added, at: position },
    ])
    expect(ids(next).slice(0, start.length)).toEqual(start)
    expect(next.tasks).toHaveLength(release.tasks.length + 1)
    expect(next.tasks).toContain(added)
  })

  it('moves a task with everything below it', () => {
    const change: GanttChange = {
      kind: 'move-task',
      taskId: 'build',
      to: at(null, 'after'),
      from: at('release', 'launch'),
    }
    const next = applyGanttChanges(release, [change])
    expect(outline(next)).toEqual([
      'release',
      '-design',
      '-launch',
      'build',
      '-api',
      '-screens',
      'after',
    ])
    expect(ids(next)).toEqual(outline(next).map((row) => row.replace('-', '')))
    expect(next.tasks[3]).toStrictEqual(task('build'))
    expect(next.tasks[4]).toBe(release.tasks[3])

    expect(applyGanttChanges(next, invertGanttChanges([change]))).toStrictEqual(
      release,
    )
  })

  it('finds the place in a list that is not in the order of the chart', () => {
    const project = freeze<GanttProject>({
      tasks: [task('a1', 'a'), task('b'), task('a'), task('b1', 'b')],
    })
    const next = applyGanttChanges(project, [
      {
        kind: 'move-task',
        taskId: 'b',
        to: at('a', 'a1'),
        from: at(null, 'a'),
      },
      { kind: 'add-task', task: task('a2', 'a'), at: at('a') },
    ])
    expect(outline(next)).toEqual(['a', '-b', '--b1', '-a1', '-a2'])
  })

  it('brings back a deleted parent, whatever the order of the changes', () => {
    const remove = (id: string, position: GanttPosition): GanttChange => ({
      kind: 'remove-task',
      task: release.tasks.find((entry) => entry.id === id) ?? task(id),
      at: position,
    })
    const build = remove('build', at('release', 'launch'))
    const api = remove('api', at('build', 'screens'))
    const screens = remove('screens', at('build'))
    for (const changes of [
      [api, screens, build],
      [build, api, screens],
    ]) {
      const next = applyGanttChanges(release, changes)
      expect(ids(next)).toEqual(['release', 'design', 'launch', 'after'])
      expect(
        applyGanttChanges(next, invertGanttChanges(changes)),
      ).toStrictEqual(release)
    }
  })

  it('adds and removes links at their place', () => {
    const added = link('c', 'launch', 'after')
    const changes: GanttChange[] = [
      {
        kind: 'remove-dependency',
        dependency: link('a', 'design', 'build'),
        beforeId: 'b',
      },
      { kind: 'add-dependency', dependency: added, beforeId: 'b' },
    ]
    const next = applyGanttChanges(release, changes)
    expect(next.dependencies).toEqual([added, link('b', 'build', 'launch')])
    expect(next.tasks).toBe(release.tasks)
    expect(applyGanttChanges(next, invertGanttChanges(changes))).toStrictEqual(
      release,
    )
    expect(
      applyGanttChanges({ tasks: [] }, [
        { kind: 'add-dependency', dependency: added, beforeId: null },
      ]).dependencies,
    ).toEqual([added])
  })

  it('sets the people of one task and leaves the others alone', () => {
    const next = applyGanttChanges(release, [
      {
        kind: 'set-assignments',
        taskId: 'design',
        assignments: [
          { taskId: 'design', resourceId: 'dan' },
          { taskId: 'design', resourceId: 'cleo', share: 1 },
          { taskId: 'design', resourceId: 'ada', share: 1 },
        ],
        previous: [],
      },
    ])
    expect(next.assignments).toEqual([
      { taskId: 'design', resourceId: 'ada' },
      { taskId: 'api', resourceId: 'ben' },
      { taskId: 'design', resourceId: 'cleo', share: 1 },
      { taskId: 'design', resourceId: 'dan' },
    ])
    expect(next.assignments?.[0]).toBe(release.assignments?.[0])
  })

  it('gives new tasks and links their saved IDs, and all that name them', () => {
    const next = applyGanttChanges(
      release,
      [
        { kind: 'add-task', task: task('t1', 'release'), at: at('release') },
        { kind: 'add-task', task: task('t2', 't1'), at: at('t1') },
        {
          kind: 'add-task',
          task: task('t3', 'release'),
          at: at('release', 't1'),
        },
        {
          kind: 'move-task',
          taskId: 'after',
          to: at('t1', 't2'),
          from: at(null),
        },
        setGanttTask(task('t2'), { title: 'Second' }),
        {
          kind: 'add-dependency',
          dependency: link('l1', 't1', 'launch'),
          beforeId: null,
        },
        {
          kind: 'add-dependency',
          dependency: link('l2', 'design', 't2'),
          beforeId: 'l1',
        },
        {
          kind: 'set-assignments',
          taskId: 't2',
          assignments: [{ taskId: 't2', resourceId: 'ada' }],
          previous: [],
        },
      ],
      { ids: { t1: '901', t2: '902', t3: '903', l1: '77', l2: '78' } },
    )
    expect(outline(next).slice(-5)).toEqual([
      '-launch',
      '-903',
      '-901',
      '--after',
      '--902',
    ])
    expect(next.tasks.at(-1)).toMatchObject({ id: '902', title: 'Second' })
    expect(next.dependencies?.slice(2)).toEqual([
      link('78', 'design', '902'),
      link('77', '901', 'launch'),
    ])
    expect(next.assignments?.at(-1)).toEqual({
      taskId: '902',
      resourceId: 'ada',
    })
  })

  it('skips what no longer fits, and applies the rest', () => {
    const into = (taskId: string, parentId: string): GanttChange => ({
      kind: 'move-task',
      taskId,
      to: at(parentId),
      from: at(null),
    })
    const next = applyGanttChanges(release, [
      setGanttTask(task('gone'), { title: 'x' }),
      { kind: 'add-task', task: task('api'), at: at(null) },
      { kind: 'remove-task', task: task('gone'), at: at(null) },
      into('gone', 'design'),
      into('after', 'gone'),
      {
        kind: 'set-assignments',
        taskId: 'gone',
        assignments: [{ taskId: 'gone', resourceId: 'ada' }],
        previous: [],
      },
      into('release', 'api'),
      into('build', 'build'),
      {
        kind: 'add-dependency',
        dependency: link('a', 'x', 'y'),
        beforeId: null,
      },
      {
        kind: 'remove-dependency',
        dependency: link('gone', 'x', 'y'),
        beforeId: null,
      },
      setGanttTask(task('api'), { title: 'API' }),
    ])
    expect(next).toStrictEqual({
      ...release,
      tasks: release.tasks.map((entry) =>
        entry.id === 'api' ? { ...entry, title: 'API' } : entry,
      ),
    })
  })

  it('brings back a task and its people in any order', () => {
    const people = [{ taskId: 'after', resourceId: 'ada' }]
    const project: GanttProject = { ...release, assignments: people }
    const changes: GanttChange[] = [
      { kind: 'remove-task', task: task('after'), at: at(null) },
      {
        kind: 'set-assignments',
        taskId: 'after',
        assignments: [],
        previous: people,
      },
    ]
    const next = applyGanttChanges(project, changes)
    expect(next.assignments).toEqual([])
    expect(applyGanttChanges(next, invertGanttChanges(changes))).toStrictEqual(
      project,
    )
  })

  it('ends with parents that loop', () => {
    const project = { tasks: [task('a', 'b'), task('b', 'a'), task('c')] }
    const next = applyGanttChanges(project, [
      { kind: 'move-task', taskId: 'c', to: at('a'), from: at(null) },
    ])
    expect(next.tasks).toContainEqual(task('c', 'a'))
  })
})

describe('random plans', () => {
  // A small generator with a seed, so that a failure can be repeated.
  const random = (seed: number) => {
    let state = seed
    return (below: number): number => {
      state = (state * 48271) % 2147483647
      return state % below
    }
  }
  type Random = ReturnType<typeof random>

  const pick = <T>(next: Random, list: readonly T[]): T =>
    list[next(list.length)] as T

  const values = [
    { title: 'Renamed' },
    { schedule: span(4, 9), duration: 4 },
    { schedule: { kind: 'unscheduled' } },
    { deadline: june(12), progress: null },
    { constraints: { startNoEarlierThan: june(5) }, manual: true },
    { baseline: null, calendarId: 'night', meta: { color: 'red' } },
  ] as const

  function randomProject(next: Random): GanttProject {
    const tasks: GanttTask[] = []
    const add = (parentId: string | undefined, level: number): void => {
      for (let left = next(4) + (level ? 0 : 1); left > 0; left -= 1) {
        const added = task(`t${String(tasks.length)}`, parentId)
        tasks.push(next(3) ? added : { ...added, progress: 20, duration: 3 })
        if (level < 3) add(added.id, level + 1)
      }
    }
    add(undefined, 0)
    const some = () => pick(next, tasks).id
    return {
      tasks,
      dependencies: Array.from({ length: next(5) }, (_, index) =>
        link(`l${String(index)}`, some(), some()),
      ),
      assignments: tasks.slice(0, 3).map(({ id }) => ({
        taskId: id,
        resourceId: 'ada',
      })),
    }
  }

  /** The place of a task, as the chart would send it. */
  function positionOf(project: GanttProject, id: string): GanttPosition {
    const { rows, entries } = buildGanttHierarchy(project.tasks)
    const parentId = entries.get(id)?.parentId ?? null
    const siblings = rows.filter((row) => row.parentId === parentId)
    const index = siblings.findIndex((row) => row.id === id)
    return { parentId, beforeId: siblings[index + 1]?.id ?? null }
  }

  function randomChange(
    next: Random,
    project: GanttProject,
    name: string,
  ): GanttChange {
    const { tasks, dependencies = [], assignments = [] } = project
    const { entries, rows } = buildGanttHierarchy(tasks)
    const chosen = pick(next, tasks)
    const isBelow = (id: string | null): boolean =>
      id !== null &&
      (id === chosen.id || isBelow(entries.get(id)?.parentId ?? null))
    const place = (): GanttPosition => {
      const parentId = next(4)
        ? pick(next, [...tasks.map(({ id }) => id), null])
        : null
      const siblings = rows.filter(
        (row) => row.parentId === parentId && row.id !== chosen.id,
      )
      return at(parentId, pick(next, [...siblings.map(({ id }) => id), null]))
    }
    switch (next(7)) {
      case 0: {
        const to = place()
        return {
          kind: 'add-task',
          task: task(name, to.parentId ?? undefined),
          at: to,
        }
      }
      case 1:
        return tasks.length > 1 && !entries.get(chosen.id)?.hasChildren
          ? {
              kind: 'remove-task',
              task: chosen,
              at: positionOf(project, chosen.id),
            }
          : setGanttTask(chosen, { title: name })
      case 2:
      case 3: {
        const to = place()
        return isBelow(to.parentId)
          ? setGanttTask(chosen, { title: name })
          : {
              kind: 'move-task',
              taskId: chosen.id,
              to,
              from: positionOf(project, chosen.id),
            }
      }
      case 4:
        return {
          kind: 'add-dependency',
          dependency: link(name, chosen.id, pick(next, tasks).id),
          beforeId: pick(next, [...dependencies.map(({ id }) => id), null]),
        }
      case 5: {
        const index = next(dependencies.length + 1)
        const dependency = dependencies[index]
        if (!dependency) {
          return {
            kind: 'set-assignments',
            taskId: chosen.id,
            assignments: ['ben', 'ada']
              .slice(next(3))
              .map((resourceId) => ({ taskId: chosen.id, resourceId })),
            previous: assignments.filter(({ taskId }) => taskId === chosen.id),
          }
        }
        return {
          kind: 'remove-dependency',
          dependency,
          beforeId: dependencies[index + 1]?.id ?? null,
        }
      }
      default:
        return setGanttTask(chosen, pick(next, values))
    }
  }

  // Assignments are equal without their order (spec "Changes").
  const key = ({ taskId, resourceId }: GanttAssignment) => taskId + resourceId
  const comparable = (project: GanttProject) => ({
    ...project,
    assignments: [...(project.assignments ?? [])].sort((a, b) =>
      key(a).localeCompare(key(b)),
    ),
  })

  it('apply, then invert and apply, gives the same project, also through JSON', () => {
    const kinds = new Set<string>()
    for (let seed = 1; seed <= 400; seed += 1) {
      const next = random(seed * 7919)
      const project = freeze(randomProject(next))
      const changes: GanttChange[] = []
      let current = project
      for (let step = 0; step < 12; step += 1) {
        const change = freeze(randomChange(next, current, `n${String(step)}`))
        kinds.add(change.kind)
        changes.push(change)
        current = freeze(applyGanttChanges(current, [change]))
        // The array stays in the order of the chart.
        const { rows, problems } = buildGanttHierarchy(current.tasks)
        expect(rows.map(({ task: entry }) => entry)).toEqual(current.tasks)
        expect(problems.missingParents).toEqual([])
      }

      expect(throughJson(changes)).toStrictEqual(changes)
      const sent = throughJson(changes)
      expect(applyGanttChanges(project, sent)).toStrictEqual(current)

      const undone = applyGanttChanges(current, invertGanttChanges(sent))
      expect(comparable(undone), `seed ${String(seed)}`).toStrictEqual(
        comparable(project),
      )
      expect(
        applyGanttChanges(
          undone,
          invertGanttChanges(invertGanttChanges(changes)),
        ).tasks,
      ).toStrictEqual(current.tasks)
    }
    expect([...kinds].sort()).toEqual([
      'add-dependency',
      'add-task',
      'move-task',
      'remove-dependency',
      'remove-task',
      'set-assignments',
      'set-task',
    ])
  })
})
