/** @vitest-environment node */

import { CalendarDate } from '@internationalized/date'
import { describe, expect, it } from 'vitest'

import {
  buildGanttHierarchy,
  checkGanttDependencies,
  deriveGanttEditIntent,
  effectiveGanttSchedule,
  GANTT_DEPENDENCY_EDGES,
  isSameGanttSchedule,
  isValidGanttRange,
  numberGanttTasks,
  parseDate,
  type GanttDependency,
  type GanttMilestone,
  type GanttSpan,
  type GanttTask,
} from './gantt.js'

const june = (day: number) => new CalendarDate(2027, 6, day)
const span = (start: number, finish: number): GanttSpan => ({
  kind: 'span',
  start: june(start),
  finish: june(finish),
})
const milestone = (day: number): GanttMilestone => ({
  kind: 'milestone',
  date: june(day),
})

/* The worked fixture from the specification. */
const RELEASE: GanttTask = {
  id: 'release',
  title: 'Release',
  schedule: span(1, 10),
}
const DESIGN: GanttTask = {
  id: 'design',
  parentId: 'release',
  title: 'Design',
  schedule: span(1, 3),
  editable: true,
}
const BUILD: GanttTask = {
  id: 'build',
  parentId: 'release',
  title: 'Build',
  schedule: span(4, 6),
  editable: true,
}
const REVIEW: GanttTask = {
  id: 'review',
  parentId: 'release',
  title: 'Review',
  schedule: span(7, 7),
  editable: true,
}
const LAUNCH: GanttTask = {
  id: 'launch',
  parentId: 'release',
  title: 'Launch',
  schedule: milestone(9),
  editable: true,
}
const DOCS: GanttTask = {
  id: 'docs',
  title: 'Docs',
  schedule: { kind: 'unscheduled' },
  editable: true,
}
const TASKS = [RELEASE, DESIGN, BUILD, REVIEW, LAUNCH, DOCS]

const link = (id: string, from: string, to: string): GanttDependency => ({
  id,
  type: 'finish-to-start',
  predecessorId: from,
  successorId: to,
})
describe('schedules', () => {
  it('treats an inverted span as unscheduled', () => {
    const task: GanttTask = { id: 'x', title: 'X', schedule: span(5, 3) }
    expect(effectiveGanttSchedule(task)).toEqual({ kind: 'unscheduled' })
  })

  it('compares schedules by value', () => {
    expect(isSameGanttSchedule(span(1, 3), span(1, 3))).toBe(true)
    expect(isSameGanttSchedule(span(1, 3), span(1, 4))).toBe(false)
    expect(isSameGanttSchedule(milestone(9), milestone(9))).toBe(true)
    expect(isSameGanttSchedule(milestone(9), span(9, 9))).toBe(false)
    expect(
      isSameGanttSchedule({ kind: 'unscheduled' }, { kind: 'unscheduled' }),
    ).toBe(true)
  })

  it('accepts a range of one day and rejects a finish before the start', () => {
    expect(isValidGanttRange({ start: june(4), finish: june(4) })).toBe(true)
    expect(isValidGanttRange({ start: june(4), finish: june(3) })).toBe(false)
  })
})

describe('intent derivation', () => {
  it.each([
    ['unscheduled to a span', { kind: 'unscheduled' }, span(2, 4), 'schedule'],
    ['milestone to another date', milestone(9), milestone(11), 'move'],
    ['span shifted by the same days', span(1, 3), span(3, 5), 'move'],
    ['only start differs', span(1, 3), span(2, 3), 'change-start'],
    ['only finish differs', span(1, 3), span(1, 5), 'change-finish'],
    ['both differ with a new duration', span(1, 3), span(2, 8), 'change-dates'],
  ] as const)('%s', (_name, authoritative, proposed, intent) => {
    expect(deriveGanttEditIntent(authoritative, proposed)).toBe(intent)
  })

  it('returns no intent for identical dates', () => {
    expect(deriveGanttEditIntent(span(1, 3), span(1, 3))).toBeUndefined()
    expect(deriveGanttEditIntent(milestone(9), milestone(9))).toBeUndefined()
  })

  it('gives the same answer for dates that came back from JSON', () => {
    const before = span(1, 3)
    const wire = JSON.parse(
      JSON.stringify({
        start: before.start.toString(),
        finish: before.finish.add({ days: 2 }).toString(),
      }),
    ) as { start: string; finish: string }
    expect(
      deriveGanttEditIntent(before, {
        kind: 'span',
        start: parseDate(wire.start),
        finish: parseDate(wire.finish),
      }),
    ).toBe('change-finish')
  })
})

describe('hierarchy', () => {
  it('flattens depth-first in array order with levels and set sizes', () => {
    const hierarchy = buildGanttHierarchy(TASKS)
    expect(hierarchy.rows.map((entry) => [entry.id, entry.level])).toEqual([
      ['release', 1],
      ['design', 2],
      ['build', 2],
      ['review', 2],
      ['launch', 2],
      ['docs', 1],
    ])
    expect(hierarchy.entries.get('build')).toMatchObject({
      posInSet: 2,
      setSize: 4,
      parentId: 'release',
    })
    expect(hierarchy.entries.get('docs')).toMatchObject({
      posInSet: 2,
      setSize: 2,
    })
    expect(hierarchy.parentIds).toEqual(['release'])
  })

  it('renders children after parents even when they come first in the array', () => {
    const hierarchy = buildGanttHierarchy([DESIGN, RELEASE])
    expect(hierarchy.rows.map((entry) => entry.id)).toEqual([
      'release',
      'design',
    ])
  })

  it('puts orphans and cycles at the root and reports them', () => {
    const orphan: GanttTask = {
      id: 'orphan',
      parentId: 'missing',
      title: 'Orphan',
      schedule: span(1, 2),
    }
    const a: GanttTask = {
      id: 'a',
      parentId: 'b',
      title: 'A',
      schedule: span(1, 2),
    }
    const b: GanttTask = {
      id: 'b',
      parentId: 'a',
      title: 'B',
      schedule: span(1, 2),
    }
    const c: GanttTask = {
      id: 'c',
      parentId: 'a',
      title: 'C',
      schedule: span(1, 2),
    }
    const self: GanttTask = {
      id: 'self',
      parentId: 'self',
      title: 'Self',
      schedule: span(1, 2),
    }
    const hierarchy = buildGanttHierarchy([orphan, a, b, c, self])
    expect(hierarchy.rows.map((entry) => [entry.id, entry.level])).toEqual([
      ['orphan', 1],
      ['a', 1],
      ['c', 2],
      ['b', 1],
      ['self', 1],
    ])
    expect(hierarchy.problems.missingParents).toEqual([
      { id: 'orphan', parentId: 'missing' },
    ])
    expect(hierarchy.problems.cyclicParents.map((entry) => entry.id)).toEqual([
      'a',
      'b',
      'self',
    ])
  })

  it('keeps the first task for a duplicate ID', () => {
    const copy: GanttTask = { ...DESIGN, title: 'Design copy' }
    const hierarchy = buildGanttHierarchy([RELEASE, DESIGN, copy])
    expect(hierarchy.rows).toHaveLength(2)
    expect(hierarchy.byId.get('design')?.title).toBe('Design')
    expect(hierarchy.problems.duplicateIds).toEqual(['design'])
  })

  it('does not change the tasks it is given', () => {
    const tasks = Object.freeze(TASKS.map((task) => Object.freeze({ ...task })))
    const before = JSON.stringify(tasks)
    const hierarchy = buildGanttHierarchy(tasks)
    expect(hierarchy.byId.get('build')).toBe(tasks[2])
    expect(JSON.stringify(tasks)).toBe(before)
  })
})

describe('dependencies', () => {
  it('names the two edges of each type', () => {
    expect(GANTT_DEPENDENCY_EDGES).toEqual({
      'finish-to-start': ['finish', 'start'],
      'start-to-start': ['start', 'start'],
      'finish-to-finish': ['finish', 'finish'],
      'start-to-finish': ['start', 'finish'],
    })
  })

  it('keeps the first dependency for a duplicate ID', () => {
    const result = checkGanttDependencies([
      link('design-build', 'design', 'build'),
      link('design-build', 'docs', 'build'),
    ])
    expect(result.dependencies).toHaveLength(1)
    expect(result.duplicateIds).toEqual(['design-build'])
  })

  it('leaves out a link whose type is none of the four, and reports it', () => {
    const unknown = JSON.parse(
      '{"id":"odd","type":"blocks","predecessorId":"design","successorId":"build"}',
    ) as GanttDependency
    const half = {
      ...link('half', 'design', 'build'),
      lagDays: 0.5,
    }
    const result = checkGanttDependencies([unknown, half])
    expect(result.dependencies.map(({ id }) => id)).toEqual(['half'])
    expect(result.unknownTypes).toEqual([{ id: 'odd', type: 'blocks' }])
    expect(result.badLags).toEqual([{ id: 'half', lagDays: 0.5 }])
  })
})

describe('numberGanttTasks', () => {
  const numbers = (tasks: readonly GanttTask[]) => [...numberGanttTasks(tasks)]

  it('numbers by the order and the parents', () => {
    expect(
      numbers([...TASKS, { ...DOCS, id: 'faq', parentId: 'docs' }]),
    ).toEqual([
      ['release', '1'],
      ['design', '1.1'],
      ['build', '1.2'],
      ['review', '1.3'],
      ['launch', '1.4'],
      ['docs', '2'],
      ['faq', '2.1'],
    ])
  })

  it('counts past nine and through more levels', () => {
    const tasks = Array.from({ length: 11 }, (_, index) => ({
      ...DOCS,
      id: `t${String(index)}`,
    }))
    const nested = numberGanttTasks([
      { ...DOCS, id: 'below', parentId: 'middle' },
      ...tasks,
      { ...DOCS, id: 'middle', parentId: 't10' },
    ])
    expect(nested.get('t10')).toBe('11')
    expect(nested.get('below')).toBe('11.1.1')
  })

  it('numbers a task as a root when its parent is missing or in a loop', () => {
    expect(
      numbers([
        { ...DOCS, id: 'orphan', parentId: 'gone' },
        { ...DOCS, id: 'a', parentId: 'b' },
        { ...DOCS, id: 'b', parentId: 'a' },
      ]),
    ).toEqual([
      ['orphan', '1'],
      ['a', '2'],
      ['b', '3'],
    ])
  })
})
