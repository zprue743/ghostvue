import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  reactive,
  ref,
  shallowRef,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import type {
  GhostQueryApplyEvent,
  GhostQueryDeepReadonly,
  GhostQueryExpression,
  GhostQueryField,
} from './ghost-query-builder'
import { matchQueryExpression } from './query-builder-match'
import { defineQueryFields } from './query-builder-model'
import { useGhostQueryBuilder } from './use-ghost-query-builder'

/*
 * Composable behavior and the spec's worked examples
 * (docs/components/query-builder-spec.md §Worked example, §State model).
 */

const fields = defineQueryFields([
  {
    id: 'status',
    label: 'Status',
    type: 'choice',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'closed', label: 'Closed' },
    ],
  },
  {
    id: 'priority',
    label: 'Priority',
    type: 'choice',
    options: [
      { value: 'low', label: 'Low' },
      { value: 'normal', label: 'Normal' },
      { value: 'high', label: 'High' },
    ],
  },
  { id: 'overdue', label: 'Overdue', type: 'boolean' },
  { id: 'archived', label: 'Archived', type: 'boolean' },
  { id: 'assignee', label: 'Assignee', type: 'text', editor: 'person' },
  { id: 'estimate', label: 'Estimate (points)', type: 'number', min: 0 },
  { id: 'dueDate', label: 'Due date', type: 'date' },
  {
    id: 'severity',
    label: 'Severity',
    type: 'choice',
    retired: true,
    options: [],
  },
] as const)

type Fields = typeof fields
type Expression = GhostQueryDeepReadonly<GhostQueryExpression<Fields>>

/** Sample issues from the spec. An absent property is a missing value. */
const issues: readonly (Readonly<Record<string, unknown>> & { id: string })[] =
  [
    {
      id: 'GV-101',
      status: 'open',
      priority: 'high',
      overdue: false,
      archived: false,
      assignee: 'ana',
      estimate: 0,
      dueDate: '2026-12-20',
    },
    {
      id: 'GV-102',
      status: 'open',
      priority: 'normal',
      overdue: true,
      assignee: '',
      estimate: 3,
      dueDate: '2026-11-28',
    },
    {
      id: 'GV-103',
      status: 'closed',
      priority: 'high',
      overdue: true,
      archived: true,
      assignee: 'ben',
      estimate: null,
      dueDate: '2026-11-30',
    },
    {
      id: 'GV-104',
      status: 'open',
      priority: 'low',
      overdue: false,
      archived: false,
      assignee: null,
      estimate: 5,
    },
    {
      id: 'GV-105',
      status: 'open',
      overdue: false,
      archived: false,
      assignee: 'cy',
      estimate: 2,
      dueDate: '2026-12-10',
    },
  ]

/** Ids the exported matcher keeps; `null` (nothing applied yet) keeps all. */
function matchingIds(expression: Expression | null): string[] {
  return issues
    .filter((issue) => matchQueryExpression(expression, issue))
    .map((issue) => issue.id)
}

const openAndUrgent = {
  version: 1,
  root: {
    kind: 'group',
    id: 'g-root',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'r-status',
        field: 'status',
        operator: 'is',
        value: 'open',
      },
      {
        kind: 'group',
        id: 'g-urgent',
        combinator: 'or',
        not: false,
        children: [
          {
            kind: 'rule',
            id: 'r-priority',
            field: 'priority',
            operator: 'is',
            value: 'high',
          },
          {
            kind: 'rule',
            id: 'r-overdue',
            field: 'overdue',
            operator: 'is',
            value: true,
          },
        ],
      },
    ],
  },
} as const

/** `createId` that hands out the given ids in order, as an app's own scheme would. */
function idQueue(...ids: string[]) {
  return vi.fn(() => {
    const next = ids.shift()
    if (next === undefined) throw new Error('id queue exhausted')
    return next
  })
}

let warn: MockInstance
let error: MockInstance

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
  warn.mockRestore()
  error.mockRestore()
})

function warnedCodes(): string[] {
  return [...warn.mock.calls, ...error.mock.calls].map(
    (call) => /GHOST\d{3}/.exec(String(call[0]))?.[0] ?? '?',
  )
}

describe('worked example: Open AND (High priority OR Overdue)', () => {
  it('builds, applies, saves and restores with the same matching ids', () => {
    const onApply = vi.fn<(event: GhostQueryApplyEvent<Fields>) => void>()
    const createId = idQueue('r-status', 'g-urgent', 'r-priority', 'r-overdue')
    const builder = useGhostQueryBuilder({ fields, createId, onApply })
    const root = builder.draft.value.root.id

    // 1. Empty builder: nothing applied, the app shows every issue.
    expect(builder.applied.value).toBeNull()
    expect(builder.revision.value).toBe(0)
    expect(matchingIds(builder.applied.value)).toHaveLength(5)

    // 2. Build the expression through the edit methods.
    const status = builder.addRule(root)
    if (!status) throw new Error('addRule failed')
    builder.setField(status, 'status')
    builder.setValue(status, 'open')
    const urgent = builder.addGroup(root)
    if (!urgent) throw new Error('addGroup failed')
    builder.setCombinator(urgent, 'or')
    const urgentGroup = builder.draft.value.root.children[1]
    const priority =
      urgentGroup?.kind === 'group' ? urgentGroup.children[0]?.id : undefined
    if (!priority) throw new Error('addGroup added no rule')
    builder.setField(priority, 'priority')
    builder.setValue(priority, 'high')
    const overdue = builder.addRule(urgent)
    if (!overdue) throw new Error('addRule failed')
    builder.setField(overdue, 'overdue')
    builder.setValue(overdue, true)
    expect(builder.applied.value).toBeNull()
    expect(onApply).not.toHaveBeenCalled()

    // 3. Apply.
    const result = builder.apply()
    expect(result.ok).toBe(true)
    expect(builder.revision.value).toBe(1)
    expect(builder.dirty.value).toBe(false)
    expect(onApply).toHaveBeenCalledOnce()
    expect(onApply.mock.calls[0]?.[0]).toEqual({
      expression: builder.applied.value,
      revision: 1,
    })
    expect(matchingIds(builder.applied.value)).toEqual(['GV-101', 'GV-102'])

    // 4. Save: the app stores JSON.stringify(applied).
    const saved = JSON.stringify(builder.applied.value)
    expect(JSON.parse(saved)).toEqual({
      ...openAndUrgent,
      root: { ...openAndUrgent.root, id: 'root' },
    })

    // 5. Reload: a new builder restores and applies the saved filter.
    const reloaded = useGhostQueryBuilder({ fields, onApply })
    expect(reloaded.restore(JSON.parse(saved), { apply: true })).toEqual({
      ok: true,
      issues: [],
      applied: true,
    })
    expect(reloaded.revision.value).toBe(1)
    expect(JSON.stringify(reloaded.applied.value)).toBe(saved)
    expect(matchingIds(reloaded.applied.value)).toEqual(['GV-101', 'GV-102'])
    expect(matchingIds(reloaded.applied.value)).not.toContain('GV-103')
  })

  it('keeps grouping: the left-to-right reading would wrongly match GV-103', () => {
    const builder = useGhostQueryBuilder({ fields })
    builder.restore(JSON.parse(JSON.stringify(openAndUrgent)), { apply: true })
    expect(matchingIds(builder.applied.value)).toEqual(['GV-101', 'GV-102'])
    const flattened = useGhostQueryBuilder({ fields })
    flattened.restore(
      {
        version: 1,
        root: {
          kind: 'group',
          id: 'g',
          combinator: 'or',
          not: false,
          children: [
            {
              kind: 'group',
              id: 'g1',
              combinator: 'and',
              not: false,
              children: [
                openAndUrgent.root.children[0],
                openAndUrgent.root.children[1].children[0],
              ],
            },
            openAndUrgent.root.children[1].children[1],
          ],
        },
      },
      { apply: true },
    )
    expect(matchingIds(flattened.applied.value)).toContain('GV-103')
  })

  it('keeps the results of the last applied expression while an incomplete date range blocks Apply', () => {
    const onApply = vi.fn()
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
      applyDefault: true,
      createId: idQueue('r-due'),
      onApply,
    })
    expect(builder.revision.value).toBe(1)
    expect(onApply).not.toHaveBeenCalled()
    const applied = builder.applied.value

    const due = builder.addRule('g-root')
    if (!due) throw new Error('addRule failed')
    builder.setField(due, 'dueDate')
    builder.setOperator(due, 'between')
    builder.setValue(due, { start: '2026-12-01', end: null })
    expect(builder.shownIssues.value).toEqual([])

    const failed = builder.apply()
    expect(failed).toEqual({
      ok: false,
      issues: [
        {
          nodeId: 'r-due',
          code: 'value-incomplete',
          target: 'value',
          message: 'Enter both dates.',
        },
      ],
    })
    expect(builder.shownIssues.value).toEqual(failed.ok ? [] : failed.issues)
    expect(builder.applied.value).toBe(applied)
    expect(builder.revision.value).toBe(1)
    expect(onApply).not.toHaveBeenCalled()
    expect(matchingIds(builder.applied.value)).toEqual(['GV-101', 'GV-102'])

    builder.setValue(due, { start: '2026-12-01', end: '2026-12-15' })
    expect(builder.issues.value).toEqual([])
    expect(builder.shownIssues.value).toEqual([])
    expect(builder.apply().ok).toBe(true)
    expect(builder.revision.value).toBe(2)
    expect(matchingIds(builder.applied.value)).toEqual([])
  })
})

describe('worked example: negated group', () => {
  const hide = {
    version: 1,
    root: {
      kind: 'group',
      id: 'g-root',
      combinator: 'and',
      not: false,
      children: [
        {
          kind: 'rule',
          id: 'r-status',
          field: 'status',
          operator: 'is',
          value: 'open',
        },
        {
          kind: 'group',
          id: 'g-hide',
          combinator: 'or',
          not: true,
          children: [
            {
              kind: 'rule',
              id: 'r-archived',
              field: 'archived',
              operator: 'is',
              value: true,
            },
            {
              kind: 'rule',
              id: 'r-unassigned',
              field: 'assignee',
              operator: 'isEmpty',
            },
          ],
        },
      ],
    },
  }

  it('matches GV-101, GV-104 and GV-105 before and after a round trip', () => {
    const builder = useGhostQueryBuilder({ fields })
    builder.restore(hide, { apply: true })
    expect(matchingIds(builder.applied.value)).toEqual([
      'GV-101',
      'GV-104',
      'GV-105',
    ])
    const restored = useGhostQueryBuilder({ fields })
    restored.restore(JSON.parse(JSON.stringify(builder.applied.value)), {
      apply: true,
    })
    expect(restored.applied.value).toEqual(hide)
    expect(matchingIds(restored.applied.value)).toEqual([
      'GV-101',
      'GV-104',
      'GV-105',
    ])
  })
})

describe('worked example: missing versus "", 0 and false', () => {
  it.each([
    [{ field: 'assignee', operator: 'isMissing' }, ['GV-104']],
    [{ field: 'assignee', operator: 'isEmpty' }, ['GV-102']],
    [{ field: 'estimate', operator: 'equals', value: 0 }, ['GV-101']],
    [{ field: 'estimate', operator: 'isMissing' }, ['GV-103']],
    [
      { field: 'archived', operator: 'is', value: false },
      ['GV-101', 'GV-104', 'GV-105'],
    ],
    [{ field: 'archived', operator: 'isMissing' }, ['GV-102']],
  ])('%o matches %o before and after a round trip', (condition, expected) => {
    const input = {
      version: 1,
      root: {
        kind: 'group',
        id: 'g',
        combinator: 'and',
        not: false,
        children: [{ kind: 'rule', id: 'r', ...condition }],
      },
    }
    const builder = useGhostQueryBuilder({ fields })
    builder.restore(input, { apply: true })
    expect(matchingIds(builder.applied.value)).toEqual(expected)
    const saved = JSON.stringify(builder.applied.value)
    expect(JSON.parse(saved)).toEqual(input)
    const restored = useGhostQueryBuilder({ fields })
    restored.restore(JSON.parse(saved), { apply: true })
    expect(JSON.stringify(restored.applied.value)).toBe(saved)
    expect(matchingIds(restored.applied.value)).toEqual(expected)
  })

  it('never stores 0 or "" for a cleared input', () => {
    const builder = useGhostQueryBuilder({
      fields,
      createId: idQueue('r1', 'r2'),
    })
    const estimate = builder.addRule('root') ?? ''
    builder.setField(estimate, 'estimate')
    builder.setValue(estimate, 3)
    builder.setValue(estimate, undefined)
    const assignee = builder.addRule('root') ?? ''
    builder.setField(assignee, 'assignee')
    expect(
      builder.draft.value.root.children.map((child) => 'value' in child),
    ).toEqual([false, false])
    expect(builder.issues.value.map((issue) => issue.code)).toEqual([
      'value-required',
      'value-required',
    ])
  })
})

describe('worked example: retired field and repair', () => {
  const saved = {
    ...openAndUrgent,
    root: {
      ...openAndUrgent.root,
      children: [
        openAndUrgent.root.children[0],
        {
          ...openAndUrgent.root.children[1],
          children: [
            openAndUrgent.root.children[1].children[0],
            {
              kind: 'rule',
              id: 'r-sev',
              field: 'severity',
              operator: 'is',
              value: 'critical',
            },
            openAndUrgent.root.children[1].children[1],
          ],
        },
      ],
    },
  }

  it('keeps the rule in place, blocks Apply and repairs by replacing the field', () => {
    const builder = useGhostQueryBuilder({ fields })
    const result = builder.restore(saved, { apply: true })
    expect(result).toEqual({
      ok: true,
      applied: false,
      issues: [
        {
          nodeId: 'r-sev',
          code: 'field-retired',
          target: 'field',
          message:
            'Severity is no longer available. Choose another field or remove this condition.',
        },
      ],
    })
    expect(builder.applied.value).toBeNull()
    const group = builder.draft.value.root.children[1]
    expect(
      group?.kind === 'group' && group.children.map((child) => child.id),
    ).toEqual(['r-priority', 'r-sev', 'r-overdue'])
    expect(group?.kind === 'group' && group.children[1]).toEqual({
      kind: 'rule',
      id: 'r-sev',
      field: 'severity',
      operator: 'is',
      value: 'critical',
    })
    // Restore-time issues are shown at once.
    expect(builder.shownIssues.value).toEqual(result.ok ? result.issues : [])

    builder.setField('r-sev', 'priority')
    const repaired = builder.draft.value.root.children[1]
    expect(repaired?.kind === 'group' && repaired.children[1]).toEqual({
      kind: 'rule',
      id: 'r-sev',
      field: 'priority',
      operator: 'is',
    })
    // The repaired rule keeps live display, so value-required shows at once.
    expect(
      builder.shownIssues.value.map((issue) => [issue.nodeId, issue.code]),
    ).toEqual([['r-sev', 'value-required']])
    builder.setValue('r-sev', 'high')
    expect(builder.issues.value).toEqual([])
    expect(builder.apply().ok).toBe(true)
    expect(JSON.stringify(builder.applied.value)).not.toContain('severity')
  })

  it('repairs by removing the rule', () => {
    const builder = useGhostQueryBuilder({ fields })
    builder.restore(saved)
    builder.removeNode('r-sev')
    expect(builder.issues.value).toEqual([])
    expect(builder.apply().ok).toBe(true)
    expect(matchingIds(builder.applied.value)).toEqual(['GV-101', 'GV-102'])
  })
})

describe('draft and applied', () => {
  it('emits a refresh Apply of an unchanged draft and increments the revision', () => {
    const onApply = vi.fn()
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
      onApply,
    })
    const draft = builder.draft.value
    builder.apply()
    builder.apply()
    expect(
      onApply.mock.calls.map(
        (call: unknown[]) => (call[0] as { revision: number }).revision,
      ),
    ).toEqual([1, 2])
    // An already normalized draft keeps its object.
    expect(builder.draft.value).toBe(draft)
  })

  it('normalizes the draft on Apply so a de-duplicated choice list is not dirty', () => {
    const builder = useGhostQueryBuilder({ fields, createId: idQueue('r1') })
    const id = builder.addRule('root') ?? ''
    builder.setField(id, 'priority')
    builder.setOperator(id, 'isAnyOf')
    builder.setValue(id, ['high', 'high'])
    expect(builder.apply().ok).toBe(true)
    expect(builder.draft.value.root.children[0]).toEqual({
      kind: 'rule',
      id: 'r1',
      field: 'priority',
      operator: 'isAnyOf',
      value: ['high'],
    })
    expect(builder.dirty.value).toBe(false)
  })

  it('tracks dirty against the applied expression, or an empty root before the first Apply', () => {
    const builder = useGhostQueryBuilder({ fields, createId: idQueue('r1') })
    expect(builder.dirty.value).toBe(false)
    builder.addRule('root')
    expect(builder.dirty.value).toBe(true)
    builder.removeNode('r1')
    expect(builder.dirty.value).toBe(false)
    builder.restore(openAndUrgent)
    expect(builder.dirty.value).toBe(true)
    builder.apply()
    expect(builder.dirty.value).toBe(false)
    builder.setCombinator('g-root', 'or')
    expect(builder.dirty.value).toBe(true)
  })

  it('freezes every draft and applied node so writes throw without changing state', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
      applyDefault: true,
    })
    const draft = builder.draft.value
    const applied = builder.applied.value
    // Test modules run in strict mode, where writing a frozen property throws.
    expect(() => {
      ;(draft.root as { not: boolean }).not = true
    }).toThrow(TypeError)
    expect(() => {
      ;(draft.root.children as unknown[]).push({})
    }).toThrow(TypeError)
    expect(() => {
      ;(applied?.root.children[0] as { field: string }).field = 'x'
    }).toThrow(TypeError)
    expect(builder.draft.value.root.not).toBe(false)
    expect(builder.draft.value.root.children).toHaveLength(2)
  })

  it('never mutates a previous draft and shares untouched nodes', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
    })
    const before = builder.draft.value
    const snapshot = JSON.stringify(before)
    builder.setValue('r-priority', 'low')
    const after = builder.draft.value
    expect(after).not.toBe(before)
    expect(JSON.stringify(before)).toBe(snapshot)
    expect(after.root.children[0]).toBe(before.root.children[0])
    expect(after.root.children[1]).not.toBe(before.root.children[1])
  })

  it('stores a frozen copy of a value, never the editor object', () => {
    const builder = useGhostQueryBuilder({ fields, createId: idQueue('r1') })
    builder.addRule('root')
    builder.setField('r1', 'dueDate')
    builder.setOperator('r1', 'between')
    const range = { start: '2026-12-01', end: null }
    builder.setValue('r1', range)
    const stored = builder.draft.value.root.children[0]
    expect(stored && 'value' in stored && stored.value).toEqual(range)
    expect(stored && 'value' in stored && stored.value).not.toBe(range)
    expect(Object.isFrozen(range)).toBe(false)
  })
})

describe('restore, reset and clear', () => {
  it('rejects malformed input without changing anything', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
      applyDefault: true,
    })
    const draft = builder.draft.value
    expect(
      builder.restore({
        version: 1,
        root: {
          kind: 'group',
          id: 'g',
          combinator: 'and',
          not: 'no',
          children: [],
        },
      }),
    ).toEqual({ ok: false, reason: 'malformed' })
    expect(builder.restore({ version: 3 })).toEqual({
      ok: false,
      reason: 'unsupported-version',
    })
    expect(builder.draft.value).toBe(draft)
    expect(builder.revision.value).toBe(1)
  })

  it('never keeps or mutates the restore input', () => {
    const input = JSON.parse(JSON.stringify(openAndUrgent)) as {
      root: { combinator: string }
    }
    const builder = useGhostQueryBuilder({ fields })
    builder.restore(input, { apply: true })
    input.root.combinator = 'or'
    expect(Object.isFrozen(input)).toBe(false)
    expect(builder.draft.value.root.combinator).toBe('and')
    builder.reset()
    expect(builder.draft.value.root.combinator).toBe('and')
  })

  it('resets to the applied expression, else the restored input, else an empty root', () => {
    const builder = useGhostQueryBuilder({
      fields,
      createId: idQueue('r1', 'r2'),
    })
    builder.addRule('root')
    builder.reset()
    expect(builder.draft.value.root).toEqual({
      kind: 'group',
      id: 'root',
      combinator: 'and',
      not: false,
      children: [],
    })

    builder.restore(openAndUrgent)
    builder.removeNode('r-status')
    builder.reset()
    expect(builder.draft.value).toEqual(openAndUrgent)

    builder.apply()
    builder.addRule('g-root')
    builder.reset()
    expect(builder.draft.value).toEqual(builder.applied.value)
  })

  it('returns issue display to restore-time issues on reset', () => {
    const builder = useGhostQueryBuilder({ fields, createId: idQueue('r1') })
    builder.addRule('root')
    builder.apply()
    expect(builder.shownIssues.value.map((issue) => issue.code)).toEqual([
      'field-required',
    ])
    builder.reset()
    expect(builder.shownIssues.value).toEqual([])
  })

  it('clears to an empty root that keeps the root id and does not apply', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
      applyDefault: true,
    })
    builder.clear()
    expect(builder.draft.value.root).toEqual({
      kind: 'group',
      id: 'g-root',
      combinator: 'and',
      not: false,
      children: [],
    })
    expect(builder.revision.value).toBe(1)
    expect(builder.dirty.value).toBe(true)
  })

  it('starts empty with a warning for a malformed default expression', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: { version: 1, root: [] },
      applyDefault: true,
    })
    expect(builder.draft.value.root).toEqual({
      kind: 'group',
      id: 'root',
      combinator: 'and',
      not: false,
      children: [],
    })
    expect(builder.applied.value).toBeNull()
    expect(warnedCodes()).toEqual(['GHOST042'])
  })

  it('does not apply a default expression that needs repair, and shows its issues', () => {
    const builder = useGhostQueryBuilder({
      fields,
      applyDefault: true,
      defaultExpression: {
        version: 1,
        root: {
          kind: 'group',
          id: 'g',
          combinator: 'and',
          not: false,
          children: [
            {
              kind: 'rule',
              id: 'r',
              field: 'gone',
              operator: 'is',
              value: 'x',
            },
          ],
        },
      },
    })
    expect(builder.applied.value).toBeNull()
    expect(builder.revision.value).toBe(0)
    expect(builder.shownIssues.value.map((issue) => issue.code)).toEqual([
      'field-unknown',
    ])
  })
})

describe('tree edits', () => {
  it('adds rules and groups, honouring maxDepth', () => {
    const maxDepth = ref(2)
    const builder = useGhostQueryBuilder({
      fields,
      maxDepth,
      createId: idQueue('g1', 'r1', 'g2', 'r2'),
    })
    expect(builder.addRule('missing')).toBeNull()
    const group = builder.addGroup('root')
    expect(group).toBe('g1')
    expect(builder.draft.value.root.children[0]).toEqual({
      kind: 'group',
      id: 'g1',
      combinator: 'and',
      not: false,
      children: [{ kind: 'rule', id: 'r1', field: null, operator: null }],
    })
    const before = builder.draft.value
    expect(builder.addGroup('g1')).toBeNull()
    expect(builder.draft.value).toBe(before)
    maxDepth.value = 3
    expect(builder.addGroup('g1')).toBe('g2')
    expect(warnedCodes()).toEqual(['GHOST040'])
  })

  it('never removes the root and warns for unknown ids', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
    })
    const draft = builder.draft.value
    builder.removeNode('g-root')
    builder.removeNode('nope')
    builder.setValue('nope', 'x')
    builder.setField('g-urgent', 'status')
    expect(builder.draft.value).toBe(draft)
    expect(warnedCodes()).toEqual([
      'GHOST040',
      'GHOST040',
      'GHOST040',
      'GHOST040',
    ])
  })

  it('does not carry live issue display over to a reused id after removal', () => {
    const builder = useGhostQueryBuilder({
      fields,
      createId: idQueue('r-gone'),
    })
    builder.restore({
      version: 1,
      root: {
        kind: 'group',
        id: 'g',
        combinator: 'and',
        not: false,
        children: [
          {
            kind: 'rule',
            id: 'r-gone',
            field: 'gone',
            operator: 'is',
            value: 'x',
          },
        ],
      },
    })
    expect(builder.shownIssues.value.map((issue) => issue.code)).toEqual([
      'field-unknown',
    ])
    builder.removeNode('r-gone')
    expect(builder.addRule('g')).toBe('r-gone')
    // A new rule's field-required waits for a failed Apply.
    expect(builder.issues.value.map((issue) => issue.code)).toEqual([
      'field-required',
    ])
    expect(builder.shownIssues.value).toEqual([])
  })

  it('turns NOT off when a negated group loses its last child, and keeps NOT off while empty', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
    })
    builder.setNot('g-urgent', true)
    builder.removeNode('r-priority')
    const group = (): unknown => builder.draft.value.root.children[1]
    expect(group()).toMatchObject({ not: true })
    builder.removeNode('r-overdue')
    expect(group()).toMatchObject({ not: false, children: [] })
    builder.setNot('g-urgent', true)
    expect(group()).toMatchObject({ not: false })
    expect(builder.issues.value.map((issue) => issue.code)).toEqual([
      'group-empty',
    ])
  })

  it('carries over the operator and value on a field change only when they still fit', () => {
    const builder = useGhostQueryBuilder({ fields, createId: idQueue('r1') })
    builder.addRule('root')
    builder.setField('r1', 'status')
    expect(builder.draft.value.root.children[0]).toEqual({
      kind: 'rule',
      id: 'r1',
      field: 'status',
      operator: 'is',
    })
    builder.setValue('r1', 'open')
    builder.setOperator('r1', 'isNot')
    expect(builder.draft.value.root.children[0]).toMatchObject({
      operator: 'isNot',
      value: 'open',
    })
    builder.setField('r1', 'priority')
    expect(builder.draft.value.root.children[0]).toEqual({
      kind: 'rule',
      id: 'r1',
      field: 'priority',
      operator: 'isNot',
    })
    builder.setField('r1', 'assignee')
    expect(builder.draft.value.root.children[0]).toEqual({
      kind: 'rule',
      id: 'r1',
      field: 'assignee',
      operator: 'equals',
    })
    builder.setValue('r1', 'ana')
    builder.setOperator('r1', 'isEmpty')
    expect(builder.draft.value.root.children[0]).toEqual({
      kind: 'rule',
      id: 'r1',
      field: 'assignee',
      operator: 'isEmpty',
    })
    // An operator of another type and a retired field are not offered.
    builder.setOperator('r1', 'between')
    builder.setField('r1', 'severity')
    expect(builder.draft.value.root.children[0]).toMatchObject({
      field: 'assignee',
      operator: 'isEmpty',
    })
  })

  it('keeps a value that does not fit a new operator and reports it on Apply', () => {
    const builder = useGhostQueryBuilder({ fields, createId: idQueue('r1') })
    builder.addRule('root')
    builder.setField('r1', 'dueDate')
    builder.setValue('r1', '2026-12-01')
    builder.setOperator('r1', 'between')
    expect(builder.draft.value.root.children[0]).toMatchObject({
      value: '2026-12-01',
    })
    expect(builder.apply()).toMatchObject({
      ok: false,
      issues: [{ code: 'value-invalid', target: 'value' }],
    })
  })

  it('blocks Apply with value-pending while an editor holds uncommitted text', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
      applyDefault: true,
    })
    builder.setPending('r-priority', 'Finish typing a priority.')
    builder.setPending('r-overdue', '')
    expect(builder.dirty.value).toBe(false)
    expect(builder.apply()).toEqual({
      ok: false,
      issues: [
        {
          nodeId: 'r-priority',
          code: 'value-pending',
          target: 'value',
          message: 'Finish typing a priority.',
        },
        {
          nodeId: 'r-overdue',
          code: 'value-pending',
          target: 'value',
          message: 'Finish entering this value.',
        },
      ],
    })
    builder.setPending('r-priority', null)
    builder.removeNode('r-overdue')
    expect(builder.apply().ok).toBe(true)
  })

  it('ignores every edit while disabled or read-only and resumes when the ref turns false', () => {
    const disabled = ref(true)
    const readonly = ref(false)
    const builder = useGhostQueryBuilder({
      fields,
      disabled,
      readonly,
      defaultExpression: openAndUrgent,
      createId: idQueue('r-new'),
    })
    const draft = builder.draft.value
    const tryEdits = (): (string | null)[] => {
      const results = [builder.addRule('g-root'), builder.addGroup('g-root')]
      builder.removeNode('r-status')
      builder.setCombinator('g-root', 'or')
      builder.setNot('g-urgent', true)
      builder.setField('r-status', 'priority')
      builder.setOperator('r-status', 'isNot')
      builder.setValue('r-status', 'closed')
      builder.setPending('r-status', 'typing')
      return results
    }
    expect(tryEdits()).toEqual([null, null])
    expect(builder.draft.value).toBe(draft)
    disabled.value = false
    readonly.value = true
    expect(tryEdits()).toEqual([null, null])
    expect(builder.draft.value).toBe(draft)
    expect(warn).not.toHaveBeenCalled()
    // Programmatic apply, restore, reset and clear still work.
    expect(builder.apply().ok).toBe(true)
    builder.clear()
    expect(builder.draft.value.root.children).toEqual([])
    builder.reset()
    expect(builder.restore(openAndUrgent).ok).toBe(true)
    readonly.value = false
    expect(builder.addRule('g-root')).toBe('r-new')
  })
})

describe('pending state on draft replacement', () => {
  it('clears pending text for surviving rules on restore, so a valid restore applies', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
      applyDefault: true,
    })
    builder.setValue('r-priority', 'low')
    builder.setPending('r-priority', 'Finish typing a priority.')
    expect(builder.restore(openAndUrgent, { apply: true })).toEqual({
      ok: true,
      issues: [],
      applied: true,
    })
    expect(builder.revision.value).toBe(2)
    expect(builder.issues.value).toEqual([])
  })

  it('clears pending text on reset and clear', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
      applyDefault: true,
    })
    builder.setPending('r-priority', 'typing')
    builder.reset()
    expect(builder.issues.value).toEqual([])
    expect(builder.apply().ok).toBe(true)

    builder.setPending('r-status', 'typing')
    builder.clear()
    builder.restore(openAndUrgent)
    expect(builder.apply().ok).toBe(true)
  })

  it('clears pending text when the operator changes to one without a value', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
      applyDefault: true,
    })
    builder.setPending('r-priority', 'typing')
    builder.setOperator('r-priority', 'isMissing')
    expect(builder.apply().ok).toBe(true)
    builder.setOperator('r-priority', 'is')
    builder.setValue('r-priority', 'high')
    expect(builder.issues.value).toEqual([])
    // A value-taking operator change keeps the editor, and its text.
    builder.setPending('r-priority', 'typing')
    builder.setOperator('r-priority', 'isNot')
    expect(builder.issues.value.map((issue) => issue.code)).toEqual([
      'value-pending',
    ])
  })

  it('keeps pending text for other rules when one node is removed', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
      applyDefault: true,
    })
    builder.setPending('r-priority', 'typing')
    builder.setPending('r-overdue', 'typing')
    builder.removeNode('r-overdue')
    expect(builder.apply()).toMatchObject({
      ok: false,
      issues: [{ nodeId: 'r-priority', code: 'value-pending' }],
    })
  })
})

describe('ids', () => {
  it('never calls createId during setup and bootstraps the root as "root"', () => {
    const createId = vi.fn(() => `id-${String(Math.random())}`)
    const builder = useGhostQueryBuilder({ fields, createId })
    expect(createId).not.toHaveBeenCalled()
    expect(builder.draft.value.root.id).toBe('root')
  })

  it('replaces a duplicate, empty or "root" id from createId and reports it', () => {
    const builder = useGhostQueryBuilder({
      fields,
      defaultExpression: openAndUrgent,
      createId: idQueue('r-status', '', 'root'),
    })
    const ids = [
      builder.addRule('g-root'),
      builder.addRule('g-root'),
      builder.addRule('g-root'),
    ]
    expect(new Set(ids).size).toBe(3)
    for (const id of ids)
      expect(['r-status', '', 'root', null]).not.toContain(id)
    expect(warnedCodes()).toEqual(['GHOST041', 'GHOST041', 'GHOST041'])
  })

  it('mints default ids that skip ids already in the draft', () => {
    const builder = useGhostQueryBuilder({ fields })
    const first = builder.addRule('root') ?? ''
    builder.restore({
      version: 1,
      root: {
        kind: 'group',
        id: 'root',
        combinator: 'and',
        not: false,
        children: [
          {
            kind: 'rule',
            id: 'ghost-query-r2',
            field: 'overdue',
            operator: 'isMissing',
          },
        ],
      },
    })
    const second = builder.addRule('root')
    expect(first).toBe('ghost-query-r1')
    expect(second).toBe('ghost-query-r3')
  })

  it('creates no ids, events or warnings during server rendering', async () => {
    const createId = vi.fn(() => 'x')
    const onApply = vi.fn()
    let rootId = ''
    const app = createSSRApp(
      defineComponent({
        setup() {
          const builder = useGhostQueryBuilder({
            fields,
            createId,
            onApply,
            defaultExpression: openAndUrgent,
            applyDefault: true,
          })
          rootId = builder.draft.value.root.id
          return () => h('p', String(builder.revision.value))
        },
      }),
    )
    expect(await renderToString(app)).toBe('<p>1</p>')
    expect(rootId).toBe('g-root')
    expect(createId).not.toHaveBeenCalled()
    expect(onApply).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('schema changes', () => {
  it('flags a stale applied expression without changing it when a used field is retired', () => {
    const schema = shallowRef<readonly GhostQueryField[]>(fields)
    const builder = useGhostQueryBuilder({
      fields: schema,
      defaultExpression: openAndUrgent,
      applyDefault: true,
    })
    const applied = builder.applied.value
    expect(builder.appliedIssues.value).toEqual([])
    schema.value = fields.map((field) =>
      field.id === 'overdue' ? { ...field, retired: true } : field,
    )
    expect(builder.applied.value).toBe(applied)
    expect(builder.revision.value).toBe(1)
    expect(
      builder.appliedIssues.value.map((issue) => [issue.nodeId, issue.code]),
    ).toEqual([['r-overdue', 'field-retired']])
    expect(
      builder.shownIssues.value.map((issue) => [issue.nodeId, issue.code]),
    ).toEqual([['r-overdue', 'field-retired']])
    builder.removeNode('r-overdue')
    expect(builder.apply().ok).toBe(true)
    expect(builder.appliedIssues.value).toEqual([])
  })

  it('revalidates when one entry of a reactive fields array is replaced, and never mutates the schema', () => {
    const schema = reactive<GhostQueryField[]>(
      fields.map((field) => ({ ...field })),
    )
    const before = JSON.stringify(schema)
    const builder = useGhostQueryBuilder({
      fields: schema,
      defaultExpression: openAndUrgent,
      applyDefault: true,
    })
    const index = schema.findIndex((field) => field.id === 'priority')
    schema[index] = {
      id: 'priority',
      label: 'Priority',
      type: 'choice',
      options: [{ value: 'low', label: 'Low' }],
    }
    expect(
      builder.appliedIssues.value.map((issue) => [issue.nodeId, issue.code]),
    ).toEqual([['r-priority', 'value-invalid']])
    expect(builder.issues.value.map((issue) => issue.code)).toEqual([
      'value-invalid',
    ])
    schema[index] = fields[1]
    expect(builder.appliedIssues.value).toEqual([])
    expect(JSON.stringify(schema)).toBe(before)
  })

  it('shows a value rejection that a replaced field validate introduces at once', () => {
    const schema = reactive<GhostQueryField[]>(
      fields.map((field) => ({ ...field })),
    )
    const builder = useGhostQueryBuilder({
      fields: schema,
      defaultExpression: openAndUrgent,
      applyDefault: true,
      createId: idQueue('r-new'),
    })
    // A user's own incomplete rule keeps its timing: hidden until Apply.
    builder.addRule('g-root')
    expect(builder.shownIssues.value).toEqual([])

    const index = schema.findIndex((field) => field.id === 'status')
    schema[index] = {
      ...fields[0],
      validate: (value) => (value === 'open' ? 'Open is not allowed.' : null),
    }
    expect(
      builder.appliedIssues.value.map((issue) => [issue.nodeId, issue.code]),
    ).toEqual([['r-status', 'value-rejected']])
    expect(
      builder.shownIssues.value.map((issue) => [
        issue.nodeId,
        issue.code,
        issue.message,
      ]),
    ).toEqual([['r-status', 'value-rejected', 'Open is not allowed.']])
  })

  it('keeps a pending editor message hidden when a schema change adds a value issue behind it', () => {
    const schema = reactive<GhostQueryField[]>(
      fields.map((field) => ({ ...field })),
    )
    const builder = useGhostQueryBuilder({
      fields: schema,
      defaultExpression: openAndUrgent,
      applyDefault: true,
    })
    builder.setPending('r-status', 'Invalid text')
    const index = schema.findIndex((field) => field.id === 'status')
    schema[index] = {
      ...fields[0],
      validate: (value) => (value === 'open' ? 'Open is not allowed.' : null),
    }
    expect(builder.issues.value.map((issue) => issue.code)).toEqual([
      'value-pending',
    ])
    expect(builder.shownIssues.value).toEqual([])
    expect(
      builder.appliedIssues.value.map((issue) => [issue.nodeId, issue.code]),
    ).toEqual([['r-status', 'value-rejected']])

    // The schema-caused rejection behind the pending text shows once the
    // editor clears pending without changing the committed value.
    builder.setPending('r-status', null)
    expect(
      builder.shownIssues.value.map((issue) => [issue.nodeId, issue.code]),
    ).toEqual([['r-status', 'value-rejected']])

    // A field-level schema issue still shows at once on the same rule.
    schema[index] = { ...fields[0], retired: true }
    expect(
      builder.shownIssues.value.map((issue) => [issue.nodeId, issue.code]),
    ).toEqual([['r-status', 'field-retired']])
  })

  it('shows an out-of-range value from a stricter bound once pending text clears', () => {
    const schema = reactive<GhostQueryField[]>(
      fields.map((field) => ({ ...field })),
    )
    const builder = useGhostQueryBuilder({
      fields: schema,
      defaultExpression: {
        version: 1,
        root: {
          kind: 'group',
          id: 'g',
          combinator: 'and',
          not: false,
          children: [
            {
              kind: 'rule',
              id: 'r',
              field: 'estimate',
              operator: 'equals',
              value: 3,
            },
          ],
        },
      },
      applyDefault: true,
    })
    builder.setPending('r', 'Finish typing a number.')
    const index = schema.findIndex((field) => field.id === 'estimate')
    schema[index] = {
      id: 'estimate',
      label: 'Estimate',
      type: 'number',
      max: 2,
    }
    expect(builder.issues.value.map((issue) => issue.code)).toEqual([
      'value-pending',
    ])
    expect(builder.shownIssues.value).toEqual([])
    builder.setPending('r', null)
    expect(
      builder.shownIssues.value.map((issue) => [issue.nodeId, issue.code]),
    ).toEqual([['r', 'value-out-of-range']])
    // The user's own pending text on that live rule still waits for Apply.
    builder.setPending('r', 'Finish typing a number.')
    expect(builder.shownIssues.value).toEqual([])
    expect(builder.apply().ok).toBe(false)
    expect(builder.shownIssues.value.map((issue) => issue.code)).toEqual([
      'value-pending',
    ])
  })

  it('warns once per schema about configuration problems', () => {
    const schema = shallowRef<readonly GhostQueryField[]>([
      { id: 'n', label: 'N', type: 'number', step: 0 },
    ])
    const builder = useGhostQueryBuilder({
      fields: schema,
      defaultExpression: {
        version: 1,
        root: {
          kind: 'group',
          id: 'g',
          combinator: 'and',
          not: false,
          children: [
            { kind: 'rule', id: 'r', field: 'n', operator: 'isMissing' },
          ],
        },
      },
    })
    expect(warnedCodes()).toEqual(['GHOST039'])
    expect(builder.issues.value.map((issue) => issue.code)).toEqual([
      'field-misconfigured',
    ])
    // A misconfigured field is not offered for new rules.
    builder.addRule('g')
    const added = builder.draft.value.root.children[1]?.id ?? ''
    builder.setField(added, 'n')
    expect(builder.draft.value.root.children[1]).toMatchObject({ field: null })
  })
})

describe('partialOptions', () => {
  const people = (...options: { value: string; label: string }[]) =>
    defineQueryFields([
      {
        id: 'priority',
        label: 'Priority',
        type: 'choice',
        options: [
          { value: 'low', label: 'Low' },
          { value: 'high', label: 'High' },
        ],
      },
      {
        id: 'assignee',
        label: 'Assignee',
        type: 'choice',
        partialOptions: true,
        options,
      },
    ])

  it('applies and restores a value that no option lists yet', () => {
    const onApply = vi.fn()
    const builder = useGhostQueryBuilder({
      fields: people(),
      createId: idQueue('r1'),
      onApply,
    })
    builder.addRule('root')
    builder.setField('r1', 'assignee')
    builder.setOperator('r1', 'isAnyOf')
    builder.setValue('r1', ['u-1', 'u-2'])
    expect(builder.apply().ok).toBe(true)

    const saved = JSON.stringify(builder.applied.value)
    const other = useGhostQueryBuilder({ fields: people() })
    expect(other.restore(JSON.parse(saved), { apply: true })).toEqual({
      ok: true,
      issues: [],
      applied: true,
    })
    expect(JSON.stringify(other.applied.value)).toBe(saved)
  })

  it('keeps the draft, the applied expression and the revision when options arrive', async () => {
    const onApply = vi.fn()
    const fields = shallowRef(people())
    const builder = useGhostQueryBuilder({
      fields,
      createId: idQueue('r1'),
      onApply,
    })
    builder.addRule('root')
    builder.setField('r1', 'assignee')
    builder.setValue('r1', 'u-1')
    builder.apply()
    const { draft, applied } = builder
    const before = [draft.value, applied.value, builder.revision.value]

    fields.value = people({ value: 'u-1', label: 'Ana' })
    await nextTick()
    expect([draft.value, applied.value, builder.revision.value]).toEqual(before)
    expect(draft.value).toBe(before[0])
    expect(builder.issues.value).toEqual([])
    expect(builder.appliedIssues.value).toEqual([])
    expect(onApply).toHaveBeenCalledTimes(1)
  })

  it('clears a value that the new field does not list when the field changes', () => {
    const builder = useGhostQueryBuilder({
      fields: people({ value: 'low', label: 'Lowell' }),
      createId: idQueue('r1'),
    })
    builder.addRule('root')
    builder.setField('r1', 'priority')
    builder.setValue('r1', 'high')
    builder.setField('r1', 'assignee')
    expect(builder.draft.value.root.children[0]).toEqual({
      kind: 'rule',
      id: 'r1',
      field: 'assignee',
      operator: 'is',
    })
  })
})

describe('during', () => {
  const fields = defineQueryFields([
    {
      id: 'due',
      label: 'Due',
      type: 'date',
      operators: ['on', 'between', 'during', 'isMissing'],
    },
    { id: 'created', label: 'Created', type: 'date', operators: ['during'] },
    { id: 'title', label: 'Title', type: 'text' },
  ])
  const start = (operator: string, value?: string) => {
    const builder = useGhostQueryBuilder({ fields, createId: idQueue('r1') })
    builder.addRule('root')
    builder.setField('r1', 'due')
    builder.setOperator('r1', operator)
    if (value !== undefined) builder.setValue('r1', value)
    return builder
  }
  const first = (builder: ReturnType<typeof start>) =>
    builder.draft.value.root.children[0]

  it('applies, saves and restores the period id', () => {
    const builder = start('during', 'thisWeek')
    expect(builder.apply().ok).toBe(true)
    const saved = JSON.stringify(builder.applied.value)
    expect(saved).toContain('"operator":"during","value":"thisWeek"')
    const other = useGhostQueryBuilder({ fields })
    expect(other.restore(JSON.parse(saved), { apply: true })).toMatchObject({
      ok: true,
      applied: true,
    })
    expect(JSON.stringify(other.applied.value)).toBe(saved)
  })

  it('clears the value and pending text on a change to or from during', () => {
    const toPeriod = start('on', '2026-12-25')
    toPeriod.setPending('r1', 'Finish the date.')
    toPeriod.setOperator('r1', 'during')
    expect(first(toPeriod)).toEqual({
      kind: 'rule',
      id: 'r1',
      field: 'due',
      operator: 'during',
    })
    expect(toPeriod.issues.value.map(({ code }) => code)).toEqual([
      'value-required',
    ])

    const toDate = start('during', 'today')
    toDate.setPending('r1', 'Choose a period.')
    toDate.setOperator('r1', 'between')
    expect(first(toDate)).not.toHaveProperty('value')
    expect(toDate.issues.value.map(({ code }) => code)).toEqual([
      'value-required',
    ])
  })

  it('keeps a period on another date field with during', () => {
    const builder = start('during', 'today')
    builder.setField('r1', 'created')
    expect(first(builder)).toMatchObject({ field: 'created', value: 'today' })
  })

  it('does not carry a value that is no period into another field', () => {
    const builder = start('during', '2026-12-25')
    builder.setField('r1', 'created')
    expect(first(builder)).not.toHaveProperty('value')
  })
})

describe('list operators', () => {
  const options = [
    { value: 'bug', label: 'Bug' },
    { value: 'ui', label: 'UI' },
  ]
  const fields = defineQueryFields([
    {
      id: 'labels',
      label: 'Labels',
      type: 'choice',
      options,
      operators: [
        'includesAny',
        'includesAll',
        'includesNone',
        'isAnyOf',
        'is',
      ],
    },
    {
      id: 'areas',
      label: 'Areas',
      type: 'choice',
      options: [{ value: 'bug', label: 'Bug area' }],
      operators: ['includesAny'],
    },
  ])

  it('keep the selected values between each other and is any of', () => {
    const builder = useGhostQueryBuilder({ fields, createId: idQueue('r1') })
    builder.addRule('root')
    builder.setField('r1', 'labels')
    builder.setValue('r1', ['bug', 'ui'])
    for (const operator of [
      'includesAll',
      'includesNone',
      'isAnyOf',
      'includesAny',
    ]) {
      builder.setOperator('r1', operator)
      expect(builder.draft.value.root.children[0]).toMatchObject({
        operator,
        value: ['bug', 'ui'],
      })
      expect(builder.apply().ok).toBe(true)
    }
  })

  it('keep values on another list field only when it offers them all', () => {
    const move = (value: string[]) => {
      const builder = useGhostQueryBuilder({ fields, createId: idQueue('r1') })
      builder.addRule('root')
      builder.setField('r1', 'labels')
      builder.setValue('r1', value)
      builder.setField('r1', 'areas')
      return builder.draft.value.root.children[0]
    }
    expect(move(['bug'])).toMatchObject({ field: 'areas', value: ['bug'] })
    expect(move(['bug', 'ui'])).not.toHaveProperty('value')
  })
})
