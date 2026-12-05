/** @vitest-environment node */

import { CalendarDate } from '@internationalized/date'
import { afterEach, describe, expect, it } from 'vitest'

import {
  buildDependencyLines,
  buildGanttHierarchy,
  createGanttDateFormatter,
  defaultGanttMessages,
  deriveEditIntent,
  effectiveSchedule,
  hiddenInAncestor,
  layoutBar,
  layoutConnectors,
  recoveryTarget,
  resolveGanttMessages,
  sameSchedule,
  spanDays,
  uniqueDependencies,
  visibleGanttRows,
} from './gantt-model'
import type {
  GanttDependency,
  GanttMilestone,
  GanttSpan,
  GanttRange,
  GanttSchedule,
  GanttTask,
} from './ghost-gantt'

/* Node re-reads TZ when it is assigned; a missing value must be deleted, not set to "undefined". */
function setTimeZone(zone: unknown): void {
  if (typeof zone === 'string') Reflect.set(process.env, 'TZ', zone)
  else Reflect.deleteProperty(process.env, 'TZ')
}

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
const JUNE: GanttRange = { start: june(1), finish: june(30) }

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
const DEPENDENCIES = [
  link('design-build', 'design', 'build'),
  link('build-review', 'build', 'review'),
  link('review-launch', 'review', 'launch'),
  link('qa-launch', 'qa', 'launch'),
]

const format = createGanttDateFormatter('en-US')

describe('dates', () => {
  const originalTz: unknown = Reflect.get(process.env, 'TZ')
  afterEach(() => {
    setTimeZone(originalTz)
  })

  it('counts inclusive days, with a one-day span distinct from a milestone', () => {
    expect(spanDays(june(1), june(3))).toBe(3)
    expect(spanDays(june(7), june(7))).toBe(1)
    expect(layoutBar(span(7, 7), JUNE)).toEqual({
      kind: 'span',
      offset: 6,
      days: 1,
      clippedStart: false,
      clippedFinish: false,
    })
    expect(layoutBar(milestone(9), JUNE)).toEqual({
      kind: 'milestone',
      offset: 8,
    })
  })

  it.each(['America/Los_Angeles', 'Pacific/Kiritimati', 'Pacific/Pago_Pago'])(
    'keeps offsets and text stable across DST in %s',
    (tz) => {
      setTimeZone(tz)
      // US DST starts on 2027-03-14; the span crosses it.
      const range: GanttRange = {
        start: new CalendarDate(2027, 3, 10),
        finish: new CalendarDate(2027, 3, 20),
      }
      const crossing: GanttSchedule = {
        kind: 'span',
        start: new CalendarDate(2027, 3, 13),
        finish: new CalendarDate(2027, 3, 15),
      }
      expect(layoutBar(crossing, range)).toMatchObject({ offset: 3, days: 3 })
      expect(
        defaultGanttMessages.dates(crossing, createGanttDateFormatter('en-US')),
      ).toBe('March 13 to March 15, 3 days')
    },
  )

  it('clips bars to the range and drops bars wholly outside it', () => {
    const range: GanttRange = { start: june(5), finish: june(10) }
    expect(layoutBar(span(1, 6), range)).toEqual({
      kind: 'span',
      offset: 0,
      days: 2,
      clippedStart: true,
      clippedFinish: false,
    })
    expect(layoutBar(span(9, 20), range)).toEqual({
      kind: 'span',
      offset: 4,
      days: 2,
      clippedStart: false,
      clippedFinish: true,
    })
    expect(layoutBar(span(1, 30), range)).toMatchObject({
      clippedStart: true,
      clippedFinish: true,
      days: 6,
    })
    expect(layoutBar(span(1, 4), range)).toBeUndefined()
    expect(layoutBar(milestone(11), range)).toBeUndefined()
    expect(layoutBar({ kind: 'unscheduled' }, range)).toBeUndefined()
    expect(
      layoutBar(span(1, 3), { start: june(10), finish: june(5) }),
    ).toBeUndefined()
  })

  it('treats an inverted span as unscheduled', () => {
    const task: GanttTask = { id: 'x', title: 'X', schedule: span(5, 3) }
    expect(effectiveSchedule(task)).toEqual({ kind: 'unscheduled' })
  })

  it('compares schedules by value', () => {
    expect(sameSchedule(span(1, 3), span(1, 3))).toBe(true)
    expect(sameSchedule(span(1, 3), span(1, 4))).toBe(false)
    expect(sameSchedule(milestone(9), milestone(9))).toBe(true)
    expect(sameSchedule(milestone(9), span(9, 9))).toBe(false)
    expect(sameSchedule({ kind: 'unscheduled' }, { kind: 'unscheduled' })).toBe(
      true,
    )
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
    expect(deriveEditIntent(authoritative, proposed)).toBe(intent)
  })

  it('returns no intent for identical dates', () => {
    expect(deriveEditIntent(span(1, 3), span(1, 3))).toBeUndefined()
    expect(deriveEditIntent(milestone(9), milestone(9))).toBeUndefined()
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

  it('hides descendants of collapsed parents and names the visible collapsed ancestor', () => {
    const phase: GanttTask = {
      id: 'phase',
      parentId: 'release',
      title: 'Phase',
      schedule: span(1, 5),
    }
    const step: GanttTask = {
      id: 'step',
      parentId: 'phase',
      title: 'Step',
      schedule: span(1, 2),
    }
    const hierarchy = buildGanttHierarchy([RELEASE, phase, step])
    const all = new Set(['release', 'phase'])
    expect(visibleGanttRows(hierarchy, all).map((entry) => entry.id)).toEqual([
      'release',
      'phase',
      'step',
    ])
    expect(hiddenInAncestor(hierarchy, all, 'step')).toBeUndefined()
    const phaseCollapsed = new Set(['release'])
    expect(hiddenInAncestor(hierarchy, phaseCollapsed, 'step')?.id).toBe(
      'phase',
    )
    // Both collapsed: Release is the visible one.
    expect(hiddenInAncestor(hierarchy, new Set<string>(), 'step')?.id).toBe(
      'release',
    )
    expect(
      visibleGanttRows(hierarchy, new Set<string>()).map((entry) => entry.id),
    ).toEqual(['release'])
  })
})

describe('dependencies', () => {
  const text = (id: string, expanded = new Set(['release'])) => {
    const hierarchy = buildGanttHierarchy(TASKS)
    const lines = buildDependencyLines(hierarchy, DEPENDENCIES, expanded)
    return (lines.get(id) ?? []).map((line) =>
      line.direction === 'after'
        ? defaultGanttMessages.dependencyAfter(line.context)
        : defaultGanttMessages.dependencyBefore(line.context),
    )
  }

  it('describes incoming and outgoing links in array order', () => {
    expect(text('build')).toEqual([
      'After Design finishes (finish-to-start)',
      'Before Review starts (finish-to-start)',
    ])
  })

  it('describes a dangling endpoint and marks it', () => {
    expect(text('launch')).toEqual([
      'After Review finishes (finish-to-start)',
      'After a missing task, qa, finishes (finish-to-start; not in this schedule)',
    ])
    const hierarchy = buildGanttHierarchy(TASKS)
    const lines = buildDependencyLines(hierarchy, DEPENDENCIES, new Set())
    expect(lines.get('launch')?.map((line) => line.dangling)).toEqual([
      false,
      true,
    ])
  })

  it('notes hidden and unscheduled endpoints', () => {
    const tasks = [...TASKS]
    const docsLink = link('docs-design', 'docs', 'design')
    const hierarchy = buildGanttHierarchy(tasks)
    const lines = buildDependencyLines(hierarchy, [docsLink], new Set())
    const [line] = lines.get('docs') ?? []
    expect(line?.context.otherHiddenIn?.id).toBe('release')
    expect(line && defaultGanttMessages.dependencyBefore(line.context)).toBe(
      'Before Design starts (finish-to-start) (hidden in Release)',
    )
    const [incoming] = lines.get('design') ?? []
    expect(
      incoming && defaultGanttMessages.dependencyAfter(incoming.context),
    ).toBe('After Docs finishes (finish-to-start) (not scheduled)')
  })

  it('renders nothing for a link with both endpoints missing', () => {
    const hierarchy = buildGanttHierarchy(TASKS)
    const lines = buildDependencyLines(
      hierarchy,
      [link('ghost', 'x', 'y')],
      new Set(),
    )
    expect(lines.size).toBe(0)
  })

  it('keeps the first dependency for a duplicate ID', () => {
    const result = uniqueDependencies([
      link('design-build', 'design', 'build'),
      link('design-build', 'docs', 'build'),
    ])
    expect(result.dependencies).toHaveLength(1)
    expect(result.duplicateIds).toEqual(['design-build'])
  })

  it('lays out connectors only between visible, scheduled endpoints', () => {
    const hierarchy = buildGanttHierarchy(TASKS)
    const rows = visibleGanttRows(hierarchy, new Set(['release']))
    const connectors = layoutConnectors(rows, DEPENDENCIES, JUNE)
    expect(
      connectors.map((connector) => [
        connector.dependency.id,
        connector.fromDay,
        connector.fromRow,
        connector.toDay,
        connector.toRow,
      ]),
    ).toEqual([
      ['design-build', 3, 1, 3, 2],
      ['build-review', 6, 2, 6, 3],
      ['review-launch', 7, 3, 8.5, 4],
    ])
    const collapsed = visibleGanttRows(hierarchy, new Set())
    expect(layoutConnectors(collapsed, DEPENDENCIES, JUNE)).toEqual([])
  })
})

describe('focus recovery', () => {
  it('prefers the next visible row, then the previous, then the empty chart', () => {
    const order = ['release', 'design', 'build']
    expect(recoveryTarget(order, 'design', new Set(['release', 'build']))).toBe(
      'build',
    )
    expect(recoveryTarget(order, 'build', new Set(['release', 'design']))).toBe(
      'design',
    )
    expect(recoveryTarget(order, 'design', new Set<string>())).toBeNull()
  })
})

describe('messages', () => {
  it('formats the Dates cell for every schedule kind', () => {
    expect(defaultGanttMessages.dates(span(1, 3), format)).toBe(
      'June 1 to June 3, 3 days',
    )
    expect(defaultGanttMessages.dates(span(7, 7), format)).toBe('June 7, 1 day')
    expect(defaultGanttMessages.dates(milestone(9), format)).toBe(
      'Milestone, June 9',
    )
    expect(defaultGanttMessages.dates({ kind: 'unscheduled' }, format)).toBe(
      'Not scheduled',
    )
  })

  it('names the gesture kind in cancellation messages', () => {
    const task: GanttTask = { ...DESIGN, schedule: span(2, 4) }
    expect(defaultGanttMessages.changedDuringEdit(task, 'move', format)).toBe(
      'Design changed to June 2 to June 4. Move canceled.',
    )
    expect(
      defaultGanttMessages.changedDuringEdit(task, 'change-finish', format),
    ).toBe('Design changed to June 2 to June 4. Resize canceled.')
    expect(defaultGanttMessages.canceled('Design', 'change-start')).toBe(
      'Resize canceled.',
    )
  })

  it('keeps defaults for members that are omitted', () => {
    const resolved = resolveGanttMessages({ save: 'Enregistrer' })
    expect(resolved.save).toBe('Enregistrer')
    expect(resolved.cancel).toBe('Cancel')
    expect(resolveGanttMessages(undefined)).toBe(defaultGanttMessages)
  })
})
