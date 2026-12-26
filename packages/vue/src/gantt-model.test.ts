/** @vitest-environment node */

import { CalendarDate, isWeekend } from '@internationalized/date'
import { afterEach, describe, expect, it } from 'vitest'

import { setHostTimeZone } from '../test-fixtures/host-time-zone'
import {
  buildDependencyLines,
  buildGanttHierarchy,
  countWorkingDays,
  createGanttDateFormatter,
  defaultGanttMessages,
  deriveEditIntent,
  effectiveSchedule,
  findNonWorkingDays,
  gesturePreview,
  gestureTargets,
  hiddenInAncestor,
  layoutBar,
  layoutConnectors,
  moveOffsetBounds,
  nonWorkingRuns,
  progressFill,
  rangeDays,
  readBaseline,
  readProgress,
  recoveryTarget,
  resolveGanttMessages,
  sameSchedule,
  snapDayOffset,
  spanDays,
  timelineLabels,
  uniqueDependencies,
  visibleGanttRows,
} from './gantt-model'
import type {
  GanttDependency,
  GanttDependencyType,
  GanttMilestone,
  GanttSpan,
  GanttRange,
  GanttSchedule,
  GanttTask,
  GanttTaskDetailsContext,
  GanttTimeScale,
} from './ghost-gantt'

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
    setHostTimeZone(originalTz)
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
      setHostTimeZone(tz)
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

describe('gestures', () => {
  it('snaps to whole days, rounding at half a day, in LTR and RTL', () => {
    expect(snapDayOffset(0, 28, 'ltr')).toBe(0)
    expect(snapDayOffset(13.9, 28, 'ltr')).toBe(0)
    expect(snapDayOffset(14, 28, 'ltr')).toBe(1)
    expect(snapDayOffset(-14, 28, 'ltr')).toBe(0)
    expect(snapDayOffset(-14.1, 28, 'ltr')).toBe(-1)
    expect(snapDayOffset(56, 28, 'ltr')).toBe(2)
    // RTL negates the movement before rounding: moving left is later.
    expect(snapDayOffset(-56, 28, 'rtl')).toBe(2)
    expect(snapDayOffset(14, 28, 'rtl')).toBe(0)
    expect(Object.is(snapDayOffset(14, 28, 'rtl'), -0)).toBe(false)
    expect(snapDayOffset(-14, 28, 'rtl')).toBe(1)
    // An unmeasurable timeline never moves anything.
    expect(snapDayOffset(100, 0, 'ltr')).toBe(0)
    expect(snapDayOffset(Number.NaN, 28, 'ltr')).toBe(0)
  })

  it('counts chart scroll during auto-scroll as movement', () => {
    // 10 px of pointer movement plus 74 px of auto-scroll is three days.
    expect(snapDayOffset(10 + 74, 28, 'ltr')).toBe(3)
    // In RTL the chart scrolls towards negative scrollLeft.
    expect(snapDayOffset(-10 - 74, 28, 'rtl')).toBe(3)
  })

  it('bounds a move so either date can reach the range but never leave it', () => {
    expect(moveOffsetBounds(span(1, 3), JUNE)).toEqual({
      min: 0,
      max: 27,
    })
    expect(moveOffsetBounds(span(10, 12), JUNE)).toEqual({
      min: -9,
      max: 18,
    })
    expect(moveOffsetBounds(milestone(30), JUNE)).toEqual({
      min: -29,
      max: 0,
    })
    // Clipped at the start: back towards the range only.
    const clippedStart: GanttSpan = {
      kind: 'span',
      start: new CalendarDate(2027, 5, 28),
      finish: june(2),
    }
    expect(moveOffsetBounds(clippedStart, JUNE)).toEqual({
      min: 0,
      max: 28,
    })
    // Clipped at the finish.
    const clippedFinish: GanttSpan = {
      kind: 'span',
      start: june(29),
      finish: new CalendarDate(2027, 7, 2),
    }
    expect(moveOffsetBounds(clippedFinish, JUNE)).toEqual({
      min: -28,
      max: 0,
    })
    // Longer than the range: no move target.
    const covering: GanttSpan = {
      kind: 'span',
      start: new CalendarDate(2027, 5, 20),
      finish: new CalendarDate(2027, 7, 10),
    }
    expect(moveOffsetBounds(covering, JUNE)).toBeUndefined()
    expect(moveOffsetBounds(span(1, 30), JUNE)).toBeUndefined()
    expect(moveOffsetBounds({ kind: 'unscheduled' }, JUNE)).toBeUndefined()
  })

  it('keeps the duration at every move offset', () => {
    for (const offset of [-40, -1, 0, 1, 5, 27, 40]) {
      const preview = gesturePreview(span(1, 3), 'move', offset, JUNE)
      expect(preview?.kind).toBe('span')
      if (preview?.kind !== 'span') continue
      expect(spanDays(preview.start, preview.finish)).toBe(3)
      expect(preview.start.compare(june(1))).toBeGreaterThanOrEqual(0)
      expect(preview.finish.compare(june(30))).toBeLessThanOrEqual(0)
    }
    expect(gesturePreview(span(1, 3), 'move', 2, JUNE)).toEqual(span(3, 5))
    expect(gesturePreview(milestone(11), 'move', 2, JUNE)).toEqual(
      milestone(13),
    )
    expect(gesturePreview(milestone(30), 'move', 3, JUNE)).toEqual(
      milestone(30),
    )
  })

  it('resizes one edge, clamped to the other edge and to the range', () => {
    expect(gesturePreview(span(4, 6), 'change-finish', 2, JUNE)).toEqual(
      span(4, 8),
    )
    // At least one day: the finish never passes the start.
    expect(gesturePreview(span(4, 6), 'change-finish', -5, JUNE)).toEqual(
      span(4, 4),
    )
    expect(gesturePreview(span(4, 6), 'change-start', 9, JUNE)).toEqual(
      span(6, 6),
    )
    expect(gesturePreview(span(4, 6), 'change-start', -10, JUNE)).toEqual(
      span(1, 6),
    )
    expect(gesturePreview(span(4, 6), 'change-finish', 40, JUNE)).toEqual(
      span(4, 30),
    )
    // A milestone has no edges.
    expect(
      gesturePreview(milestone(9), 'change-finish', 1, JUNE),
    ).toBeUndefined()
  })

  it('has no resize target on a clipped edge and no targets when unscheduled', () => {
    const clippedStart: GanttSpan = {
      kind: 'span',
      start: new CalendarDate(2027, 5, 28),
      finish: june(2),
    }
    expect(gestureTargets(clippedStart, JUNE)).toEqual({
      move: true,
      start: false,
      finish: true,
    })
    expect(
      gesturePreview(clippedStart, 'change-start', 1, JUNE),
    ).toBeUndefined()
    expect(gestureTargets(span(1, 30), JUNE)).toEqual({
      move: false,
      start: true,
      finish: true,
    })
    expect(gestureTargets(milestone(9), JUNE)).toEqual({
      move: true,
      start: false,
      finish: false,
    })
    expect(gestureTargets({ kind: 'unscheduled' }, JUNE)).toEqual({
      move: false,
      start: false,
      finish: false,
    })
    expect(
      gestureTargets(span(1, 3), { start: june(5), finish: june(1) }),
    ).toEqual({ move: false, start: false, finish: false })
  })

  it('produces the same request as the editor for the same dates', () => {
    // Dragging Design's finish edge from June 3 to June 6 equals Finish June 6.
    const dragged = gesturePreview(span(1, 3), 'change-finish', 3, JUNE)
    expect(dragged).toEqual(span(1, 6))
    if (!dragged) return
    expect(deriveEditIntent(span(1, 3), dragged)).toBe('change-finish')
    const moved = gesturePreview(span(1, 3), 'move', 2, JUNE)
    if (!moved) return
    expect(deriveEditIntent(span(1, 3), moved)).toBe('move')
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

describe('dependency types and lag', () => {
  const typed = (
    type: GanttDependencyType,
    more: Partial<GanttDependency> = {},
  ): GanttDependency => ({ ...link('link', 'design', 'build'), type, ...more })
  /** Design's outgoing text and Build's incoming text. */
  const texts = (dependency: GanttDependency) => {
    const lines = buildDependencyLines(
      buildGanttHierarchy(TASKS),
      [dependency],
      new Set(['release']),
    )
    return ['design', 'build'].map((id) =>
      (lines.get(id) ?? []).map((line) =>
        line.direction === 'after'
          ? defaultGanttMessages.dependencyAfter(line.context)
          : defaultGanttMessages.dependencyBefore(line.context),
      ),
    )
  }
  const edges = (tasks: readonly GanttTask[], dependency: GanttDependency) =>
    layoutConnectors(
      visibleGanttRows(buildGanttHierarchy(tasks), new Set(['release'])),
      [dependency],
      JUNE,
    ).map(({ fromDay, toDay }) => [fromDay, toDay])

  // Design is June 1 to 3 and Build June 4 to 6: edges at 0, 3 and 3, 6.
  it.each([
    ['finish-to-start', 'Before Build starts', 'After Design finishes', [3, 3]],
    ['start-to-start', 'Before Build starts', 'After Design starts', [0, 3]],
    [
      'finish-to-finish',
      'Before Build finishes',
      'After Design finishes',
      [3, 6],
    ],
    ['start-to-finish', 'Before Build finishes', 'After Design starts', [0, 6]],
  ] as const)(
    '%s names and joins the same two edges',
    (type, before, after, days) => {
      expect(texts(typed(type))).toEqual([
        [`${before} (${type})`],
        [`${after} (${type})`],
      ])
      expect(edges(TASKS, typed(type))).toEqual([days])
    },
  )

  it('joins the one date of a milestone for either edge', () => {
    const tasks = TASKS.map((task) =>
      task.id === 'build' ? { ...task, schedule: milestone(9) } : task,
    )
    for (const type of ['start-to-start', 'finish-to-finish'] as const) {
      expect(edges(tasks, typed(type))[0]?.[1], type).toBe(8.5)
    }
    const from = TASKS.map((task) =>
      task.id === 'design' ? { ...task, schedule: milestone(2) } : task,
    )
    for (const type of ['start-to-start', 'finish-to-finish'] as const) {
      expect(edges(from, typed(type))[0]?.[0], type).toBe(1.5)
    }
  })

  it.each([
    [2, 'finish-to-start, 2 days lag'],
    [1, 'finish-to-start, 1 day lag'],
    [-1, 'finish-to-start, 1 day lead'],
    [-3, 'finish-to-start, 3 days lead'],
    [0, 'finish-to-start'],
    [-0, 'finish-to-start'],
    [undefined, 'finish-to-start'],
    [1.5, 'finish-to-start'],
    [Number.NaN, 'finish-to-start'],
    [Infinity, 'finish-to-start'],
  ])('describes lagDays %s as (%s)', (lagDays, brackets) => {
    const dependency = typed(
      'finish-to-start',
      lagDays === undefined ? {} : { lagDays },
    )
    expect(texts(dependency)).toEqual([
      [`Before Build starts (${brackets})`],
      [`After Design finishes (${brackets})`],
    ])
    // Lag is text: the connector still joins the two edges.
    expect(edges(TASKS, dependency)).toEqual([[3, 3]])
  })

  it('keeps the notes for hidden, unscheduled and missing tasks after the lag', () => {
    const lagged = (predecessorId: string, successorId: string) =>
      typed('start-to-finish', { predecessorId, successorId, lagDays: 2 })
    const textOf = (dependency: GanttDependency, id: string) => {
      const [line] =
        buildDependencyLines(
          buildGanttHierarchy(TASKS),
          [dependency],
          new Set(),
        ).get(id) ?? []
      if (!line) throw new Error(`No line for ${id}`)
      return line.direction === 'after'
        ? defaultGanttMessages.dependencyAfter(line.context)
        : defaultGanttMessages.dependencyBefore(line.context)
    }
    expect(textOf(lagged('docs', 'design'), 'docs')).toBe(
      'Before Design finishes (start-to-finish, 2 days lag) (hidden in Release)',
    )
    expect(textOf(lagged('docs', 'design'), 'design')).toBe(
      'After Docs starts (start-to-finish, 2 days lag) (not scheduled)',
    )
    expect(textOf(lagged('qa', 'launch'), 'launch')).toBe(
      'After a missing task, qa, starts (start-to-finish, 2 days lag; not in this schedule)',
    )
  })

  it('leaves out a link whose type is none of the four, and reports it', () => {
    const unknown = JSON.parse(
      '{"id":"odd","type":"blocks","predecessorId":"design","successorId":"build"}',
    ) as GanttDependency
    const half = typed('start-to-start', { id: 'half', lagDays: 0.5 })
    const result = uniqueDependencies([unknown, half])
    expect(result.dependencies.map(({ id }) => id)).toEqual(['half'])
    expect(result.unknownTypes).toEqual([{ id: 'odd', type: 'blocks' }])
    expect(result.badLags).toEqual([{ id: 'half', lagDays: 0.5 }])
  })
})

describe('non-working days', () => {
  /** The days of June that count as not worked, and how often each was asked. */
  function ask(
    isNonWorkingDay: (date: CalendarDate) => boolean,
    tasks: readonly GanttTask[] = [],
    range: GanttRange = { start: june(1), finish: june(14) },
  ) {
    const asked: string[] = []
    const errors: unknown[] = []
    const days = findNonWorkingDays(
      range,
      tasks,
      (date) => {
        asked.push(date.toString())
        return isNonWorkingDay(date)
      },
      (error) => errors.push(error),
    )
    return { days, asked, errors, range }
  }

  it.each([
    // June 5 and 6, 2027, are a Saturday and a Sunday.
    [
      'a weekend and a holiday',
      (date: CalendarDate) =>
        isWeekend(date, 'en-US') || date.compare(june(7)) === 0,
      [
        { offset: 4, days: 3 },
        { offset: 11, days: 2 },
      ],
      2,
    ],
    [
      'a Friday and Saturday weekend',
      (date: CalendarDate) => isWeekend(date, 'ar-EG'),
      [
        { offset: 3, days: 2 },
        { offset: 10, days: 2 },
      ],
      3,
    ],
    [
      'a worked Saturday',
      (date: CalendarDate) =>
        isWeekend(date, 'en-US') && date.compare(june(5)) !== 0,
      [
        { offset: 5, days: 1 },
        { offset: 11, days: 2 },
      ],
      4,
    ],
  ])('shades and counts %s from the same answers', (_, rule, runs, worked) => {
    const { days, range } = ask(rule)
    expect(nonWorkingRuns(range, days)).toEqual(runs)
    expect(countWorkingDays(span(4, 8), days)).toBe(worked)
  })

  it('asks once for each date of the range and of the tasks', () => {
    const { days, asked } = ask(
      (date) => isWeekend(date, 'en-US'),
      [
        { id: 'a', title: 'A', schedule: span(10, 20) },
        { id: 'b', title: 'B', schedule: span(12, 20) },
        { id: 'c', title: 'C', schedule: milestone(25) },
        { id: 'd', title: 'D', schedule: span(9, 2) },
      ],
    )
    expect(asked).toHaveLength(20)
    expect(new Set(asked).size).toBe(20)
    // A span past the range is counted too: June 12, 13, 19 and 20 are not.
    expect(countWorkingDays(span(10, 20), days)).toBe(7)
    expect(countWorkingDays(milestone(9), days)).toBeUndefined()
    expect(countWorkingDays({ kind: 'unscheduled' }, days)).toBeUndefined()
  })

  it('counts a day whose question throws as worked, and reports each error', () => {
    const { days, errors, range } = ask((date) => {
      if (date.day === 5) throw new Error('No calendar')
      return isWeekend(date, 'en-US')
    })
    expect(nonWorkingRuns(range, days)[0]).toEqual({ offset: 5, days: 1 })
    expect(errors).toEqual([new Error('No calendar')])
  })

  it('asks nothing for the range when it is invalid', () => {
    const { asked, days, range } = ask(() => true, [], {
      start: june(9),
      finish: june(2),
    })
    expect(asked).toEqual([])
    expect(nonWorkingRuns(range, days)).toEqual([])
  })
})

describe('progress and baseline', () => {
  const task = (extra: Partial<GanttTask>): GanttTask => ({
    id: 'a',
    title: 'A',
    schedule: span(1, 10),
    ...extra,
  })

  it.each([
    [undefined, undefined],
    [0, 0],
    [40, 40],
    [100, 100],
    [-5, 0],
    [140, 100],
    [Number.NaN, undefined],
    [Infinity, undefined],
  ])('reads progress %s as %s', (value, expected) => {
    expect(
      readProgress(task(value === undefined ? {} : { progress: value })),
    ).toBe(expected)
  })

  it.each([
    // June 1 to 10, so 40% is the first four days.
    ['whole', JUNE, 40, 0.4],
    ['nothing done', JUNE, 0, 0],
    ['all done', JUNE, 100, 1],
    ['first half cut off', { start: june(6), finish: june(30) }, 40, 0],
    ['first two days cut off', { start: june(3), finish: june(30) }, 40, 0.25],
    ['last half cut off', { start: june(1), finish: june(5) }, 40, 0.8],
    ['last eight days cut off', { start: june(1), finish: june(2) }, 40, 1],
    ['both ends cut off', { start: june(3), finish: june(6) }, 40, 0.5],
  ] as const)('fills the visible bar with the %s', (_, range, value, fill) => {
    const schedule = span(1, 10)
    const bar = layoutBar(schedule, range)
    if (bar?.kind !== 'span') throw new Error('No bar')
    expect(progressFill(schedule, bar, range, value)).toBeCloseTo(fill, 10)
  })

  it('leaves out a baseline that is not a span or a milestone', () => {
    expect(readBaseline(task({}))).toBeUndefined()
    expect(readBaseline(task({ baseline: span(3, 4) }))).toEqual(span(3, 4))
    expect(readBaseline(task({ baseline: milestone(4) }))).toEqual(milestone(4))
    expect(readBaseline(task({ baseline: span(4, 3) }))).toBeUndefined()
    // A record that had a field of that name before.
    const legacy = JSON.parse('{"baseline":"v1"}') as Partial<GanttTask>
    expect(readBaseline(task(legacy))).toBeUndefined()
  })

  it('describes what a task has, and nothing else', () => {
    const details = (extra: Partial<GanttTaskDetailsContext>) =>
      defaultGanttMessages.taskDetails({
        task: task({}),
        schedule: span(1, 10),
        workingDays: undefined,
        progress: undefined,
        baseline: undefined,
        format,
        ...extra,
      })
    expect(details({})).toBe('')
    expect(
      details({ workingDays: 3, progress: 40, baseline: span(1, 3) }),
    ).toBe('3 working days. 40% complete. Baseline June 1 to June 3, 3 days.')
    expect(details({ workingDays: 1 })).toBe('1 working day.')
    expect(details({ workingDays: 0 })).toBe('0 working days.')
    expect(details({ progress: 0 })).toBe('0% complete.')
    expect(details({ progress: 99.6 })).toBe('99% complete.')
    expect(details({ baseline: milestone(9) })).toBe('Baseline June 9.')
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

describe('timelineLabels', () => {
  const date = (year: number, month: number, day: number) =>
    new CalendarDate(year, month, day)
  const quarter = (value: number) => `Q${String(value)}`
  const labels = (
    start: CalendarDate,
    finish: CalendarDate,
    scale: GanttTimeScale,
    locale = 'en-US',
  ) => {
    const { upper, lower } = timelineLabels(
      { start, finish },
      scale,
      locale,
      quarter,
    )
    const short = (list: typeof upper) =>
      list.map(({ label, offset, days }) => [label, offset, days])
    return { upper: short(upper), lower: short(lower) }
  }

  it('counts days under months', () => {
    expect(labels(date(2027, 6, 29), date(2027, 7, 2), 'day')).toEqual({
      upper: [
        ['June 2027', 0, 2],
        ['July 2027', 2, 2],
      ],
      lower: [
        ['29', 0, 1],
        ['30', 1, 1],
        ['1', 2, 1],
        ['2', 3, 1],
      ],
    })
  })

  it('starts weeks on the first day of the week in the locale, and the first one with the range', () => {
    // June 2, 2027 is a Wednesday.
    const range = [date(2027, 6, 2), date(2027, 6, 21)] as const
    expect(labels(...range, 'week').lower).toEqual([
      ['2', 0, 4],
      ['6', 4, 7],
      ['13', 11, 7],
      ['20', 18, 2],
    ])
    expect(labels(...range, 'week', 'en-GB').lower).toEqual([
      ['2', 0, 5],
      ['7', 5, 7],
      ['14', 12, 7],
      ['21', 19, 1],
    ])
    expect(labels(...range, 'week').upper).toEqual([['June 2027', 0, 20]])
  })

  it('counts months under years over a leap day and a year end', () => {
    expect(labels(date(2027, 12, 20), date(2028, 3, 5), 'month')).toEqual({
      upper: [
        ['2027', 0, 12],
        ['2028', 12, 65],
      ],
      lower: [
        ['Dec', 0, 12],
        ['Jan', 12, 31],
        ['Feb', 43, 29],
        ['Mar', 72, 5],
      ],
    })
  })

  it('counts quarters under years', () => {
    expect(labels(date(2027, 11, 1), date(2028, 7, 1), 'quarter')).toEqual({
      upper: [
        ['2027', 0, 61],
        ['2028', 61, 183],
      ],
      lower: [
        ['Q4', 0, 61],
        ['Q1', 61, 91],
        ['Q2', 152, 91],
        ['Q3', 243, 1],
      ],
    })
  })

  it.each(['day', 'week', 'month', 'quarter'] as const)(
    'covers every day of the range once in the %s scale and agrees with the bars',
    (scale) => {
      const range = { start: date(2027, 11, 17), finish: date(2028, 5, 3) }
      const { upper, lower } = timelineLabels(range, scale, 'en-US', quarter)
      for (const row of [upper, lower]) {
        let next = 0
        for (const label of row) {
          expect(label.offset).toBe(next)
          expect(label.date.compare(range.start)).toBe(label.offset)
          next += label.days
        }
        expect(next).toBe(rangeDays(range))
      }
    },
  )

  it('has no labels for an invalid range', () => {
    expect(labels(date(2027, 6, 2), date(2027, 6, 1), 'week')).toEqual({
      upper: [],
      lower: [],
    })
  })
})
