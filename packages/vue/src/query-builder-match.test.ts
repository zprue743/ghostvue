import { describe, expect, it, vi } from 'vitest'
import { computed, reactive } from 'vue'

import { parseIsoDate } from './date-picker-value'
import type {
  GhostQueryDeepReadonly,
  GhostQueryExpression,
  GhostQueryPeriod,
} from './ghost-query-builder'
import { isIsoCalendarDate, matchQueryExpression } from './query-builder-match'
import {
  defineQueryFields,
  validateQueryExpression,
} from './query-builder-model'
import { resolveQueryPeriod } from './query-builder-period'

/*
 * matchQueryExpression against the spec's worked examples and reference
 * semantics (docs/components/query-builder-spec.md §Expression matcher
 * amendment, §Worked example, §Missing, empty, zero and false).
 * Expressions go through validateQueryExpression first, as the matcher's
 * trusted-input contract asks, so every case is one the builder can apply.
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
  { id: 'assignee', label: 'Assignee', type: 'text' },
  { id: 'estimate', label: 'Estimate (points)', type: 'number', min: 0 },
  { id: 'dueDate', label: 'Due date', type: 'date' },
  // A field id that names an Object.prototype property.
  { id: 'constructor', label: 'Constructor', type: 'text' },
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

let nextId = 0

/** A validated expression whose root holds `children`. */
function expression(
  children: readonly unknown[],
  root: { combinator?: 'and' | 'or'; not?: boolean } = {},
): Expression {
  const result = validateQueryExpression(
    {
      version: 1,
      root: {
        kind: 'group',
        id: 'g-root',
        combinator: root.combinator ?? 'and',
        not: root.not ?? false,
        children,
      },
    },
    fields,
  )
  if (result.status !== 'valid') {
    throw new Error(`expected a valid expression: ${JSON.stringify(result)}`)
  }
  return result.expression
}

function rule(field: string, operator: string, value?: unknown) {
  nextId += 1
  return value === undefined
    ? { kind: 'rule', id: `r-${String(nextId)}`, field, operator }
    : { kind: 'rule', id: `r-${String(nextId)}`, field, operator, value }
}

function group(
  combinator: 'and' | 'or',
  children: readonly unknown[],
  not = false,
) {
  nextId += 1
  return { kind: 'group', id: `g-${String(nextId)}`, combinator, not, children }
}

function matchingIds(applied: Expression | null): string[] {
  return issues
    .filter((issue) => matchQueryExpression(applied, issue))
    .map((issue) => issue.id)
}

/** Whether the single rule matches a record holding only `value` (absent when `undefined`). */
function matchesValue(ruleInput: ReturnType<typeof rule>, value: unknown) {
  const field = ruleInput.field
  const record = value === undefined ? {} : { [field]: value }
  return matchQueryExpression(expression([ruleInput]), record)
}

const openAndUrgent = expression([
  rule('status', 'is', 'open'),
  group('or', [rule('priority', 'is', 'high'), rule('overdue', 'is', true)]),
])

describe('worked examples', () => {
  it('matches Open AND (High priority OR Overdue): GV-101, GV-102', () => {
    expect(matchingIds(openAndUrgent)).toEqual(['GV-101', 'GV-102'])
  })

  it('keeps grouping: the left-to-right reading would wrongly match GV-103', () => {
    const flattened = expression(
      [
        group('and', [
          rule('status', 'is', 'open'),
          rule('priority', 'is', 'high'),
        ]),
        rule('overdue', 'is', true),
      ],
      { combinator: 'or' },
    )
    expect(matchingIds(flattened)).toContain('GV-103')
    expect(matchingIds(openAndUrgent)).not.toContain('GV-103')
  })

  it('matches the same ids after a JSON save and restore', () => {
    const restored = validateQueryExpression(
      JSON.parse(JSON.stringify(openAndUrgent)),
      fields,
    )
    expect(restored.status).toBe('valid')
    if (restored.status !== 'valid') return
    expect(matchingIds(restored.expression)).toEqual(['GV-101', 'GV-102'])
  })

  it('matches the negated group: GV-101, GV-104, GV-105', () => {
    const hide = [rule('archived', 'is', true), rule('assignee', 'isEmpty')]
    expect(
      matchingIds(
        expression([rule('status', 'is', 'open'), group('or', hide, true)]),
      ),
    ).toEqual(['GV-101', 'GV-104', 'GV-105'])
    // Without NOT the inner group alone (within open issues) is GV-102.
    expect(
      matchingIds(
        expression([rule('status', 'is', 'open'), group('or', hide)]),
      ),
    ).toEqual(['GV-102'])
  })

  it.each([
    [rule('assignee', 'isMissing'), ['GV-104']],
    [rule('assignee', 'isEmpty'), ['GV-102']],
    [rule('estimate', 'equals', 0), ['GV-101']],
    [rule('estimate', 'isMissing'), ['GV-103']],
    [rule('archived', 'is', false), ['GV-101', 'GV-104', 'GV-105']],
    [rule('archived', 'isMissing'), ['GV-102']],
  ])('missing versus "", 0 and false: %o matches %o', (condition, ids) => {
    expect(matchingIds(expression([condition]))).toEqual(ids)
  })

  it('applies the completed date range from the incomplete-range example: no matches', () => {
    expect(
      matchingIds(
        expression([
          rule('status', 'is', 'open'),
          group('or', [
            rule('priority', 'is', 'high'),
            rule('overdue', 'is', true),
          ]),
          rule('dueDate', 'between', {
            start: '2026-12-01',
            end: '2026-12-15',
          }),
        ]),
      ),
    ).toEqual([])
  })
})

describe('missing, empty, zero and false table', () => {
  it.each([
    // [rule, matching values, non-matching values]; `undefined` is absent.
    [rule('assignee', 'isMissing'), [undefined, null], ['', 'ana']],
    [rule('assignee', 'isEmpty'), [''], [undefined, null, 'ana']],
    [rule('estimate', 'equals', 0), [0, -0], [undefined, null, '', false]],
    [rule('estimate', 'isMissing'), [undefined, null], [0]],
    [rule('archived', 'is', false), [false], [undefined, null, 0, '']],
    [rule('archived', 'isMissing'), [undefined, null], [false]],
    [rule('assignee', 'isNotEmpty'), ['ana', ' '], [undefined, null, '', 0]],
    [rule('assignee', 'isPresent'), ['', 'ana', 0, false], [undefined, null]],
  ])('%o', (condition, matching, notMatching) => {
    for (const value of matching) {
      expect(matchesValue(condition, value), String(value)).toBe(true)
    }
    for (const value of notMatching) {
      expect(matchesValue(condition, value), String(value)).toBe(false)
    }
  })
})

describe('groups and null', () => {
  it('matches every record for null, so applied can be passed before the first Apply', () => {
    expect(matchingIds(null)).toHaveLength(5)
  })

  it.each(['and', 'or'] as const)(
    'matches every record for an empty %s root',
    (combinator) => {
      expect(matchingIds(expression([], { combinator }))).toHaveLength(5)
    },
  )

  it('negates a group exactly, including records with missing values', () => {
    const inner = [rule('priority', 'isNot', 'high')]
    const positive = matchingIds(expression([group('and', inner)]))
    const negated = matchingIds(expression([group('and', inner, true)]))
    expect(positive).toEqual(['GV-102', 'GV-104'])
    expect(negated).toEqual(['GV-101', 'GV-103', 'GV-105'])
  })
})

describe('operators', () => {
  it.each([
    [rule('status', 'is', 'open'), 'open', 'closed'],
    [rule('status', 'isNot', 'open'), 'closed', 'open'],
    [rule('status', 'isAnyOf', ['open', 'closed']), 'closed', 'Open'],
    [rule('priority', 'isNoneOf', ['high']), 'low', 'high'],
    [rule('overdue', 'is', true), true, false],
    [rule('assignee', 'equals', 'Ana'), 'aNA', 'ana '],
    [rule('assignee', 'notEquals', 'ana'), 'ben', 'ANA'],
    [rule('assignee', 'contains', 'N'), 'ana', 'cy'],
    [rule('assignee', 'notContains', 'n'), 'cy', 'BEN'],
    [rule('assignee', 'startsWith', 'AN'), 'ana', 'dana'],
    [rule('estimate', 'equals', 3), 3, 4],
    [rule('estimate', 'notEquals', 3), 4, 3],
    [rule('estimate', 'lessThan', 3), 2, 3],
    [rule('estimate', 'lessThanOrEqual', 3), 3, 4],
    [rule('estimate', 'greaterThan', 3), 4, 3],
    [rule('estimate', 'greaterThanOrEqual', 3), 3, 2],
    [rule('dueDate', 'on', '2026-12-10'), '2026-12-10', '2026-12-11'],
    [rule('dueDate', 'before', '2026-12-10'), '2026-12-09', '2026-12-10'],
    [rule('dueDate', 'after', '2026-12-10'), '2026-12-11', '2026-12-10'],
  ])('%o matches %o and not %o', (condition, matching, notMatching) => {
    expect(matchesValue(condition, matching)).toBe(true)
    expect(matchesValue(condition, notMatching)).toBe(false)
  })

  it('includes both ends of a date between', () => {
    const between = rule('dueDate', 'between', {
      start: '2026-12-01',
      end: '2026-12-15',
    })
    expect(matchesValue(between, '2026-12-01')).toBe(true)
    expect(matchesValue(between, '2026-12-15')).toBe(true)
    expect(matchesValue(between, '2026-11-30')).toBe(false)
    expect(matchesValue(between, '2026-12-16')).toBe(false)
  })

  it('includes both ends of a number between', () => {
    const between = rule('estimate', 'between', { min: 0, max: 3 })
    expect(matchesValue(between, 0)).toBe(true)
    expect(matchesValue(between, 3)).toBe(true)
    expect(matchesValue(between, -1)).toBe(false)
    expect(matchesValue(between, 3.5)).toBe(false)
  })

  it('compares calendar dates across years', () => {
    expect(
      matchesValue(rule('dueDate', 'before', '2027-01-01'), '2026-12-31'),
    ).toBe(true)
  })
})

describe('wrong-typed values match no value comparison', () => {
  it.each([
    [rule('status', 'isNot', 'open'), [3, true, ['closed']]],
    [rule('status', 'isNoneOf', ['open']), [3, false, ['closed']]],
    [rule('assignee', 'notEquals', 'ana'), [0, false, ['ben']]],
    [rule('estimate', 'notEquals', 3), ['4', true, [4], Number.NaN, Infinity]],
    [rule('assignee', 'notContains', 'x'), [0, true, ['ana']]],
  ])('negative operator %o', (condition, values) => {
    for (const value of values) {
      expect(matchesValue(condition, value), String(value)).toBe(false)
    }
  })

  it('treats an array as wrong-typed even when it holds the value', () => {
    expect(matchesValue(rule('status', 'is', 'open'), ['open'])).toBe(false)
    expect(matchesValue(rule('status', 'isAnyOf', ['open']), ['open'])).toBe(
      false,
    )
    expect(matchesValue(rule('assignee', 'contains', 'a'), ['ana'])).toBe(false)
  })

  it('does not mix booleans, choices and numbers', () => {
    expect(matchesValue(rule('overdue', 'is', true), 'true')).toBe(false)
    expect(matchesValue(rule('overdue', 'is', false), 0)).toBe(false)
    expect(matchesValue(rule('status', 'is', 'open'), true)).toBe(false)
    expect(matchesValue(rule('estimate', 'equals', 3), '3')).toBe(false)
    expect(matchesValue(rule('assignee', 'equals', '3'), 3)).toBe(false)
  })

  it.each([
    '2026-12-10T08:00:00Z',
    '2026-12-10T00:00',
    '2026-13-45',
    '2026-02-29',
    '0000-01-01',
    '20261210',
  ])('treats the date string %s as wrong-typed', (value) => {
    for (const condition of [
      rule('dueDate', 'on', '2026-12-10'),
      rule('dueDate', 'before', '2027-12-10'),
      rule('dueDate', 'after', '0001-01-01'),
      rule('dueDate', 'between', { start: '0001-01-01', end: '9999-12-31' }),
    ]) {
      expect(matchesValue(condition, value)).toBe(false)
    }
    expect(matchesValue(rule('dueDate', 'isPresent'), value)).toBe(true)
  })

  it('treats a Date object as wrong-typed unless getValue converts it', () => {
    const record = { dueDate: new Date(Date.UTC(2026, 11, 10)) }
    const onDate = expression([rule('dueDate', 'on', '2026-12-10')])
    expect(matchQueryExpression(onDate, record)).toBe(false)
    expect(
      matchQueryExpression(onDate, record, {
        getValue: (value, fieldId) =>
          fieldId === 'dueDate'
            ? value.dueDate.toISOString().slice(0, 10)
            : undefined,
      }),
    ).toBe(true)
  })
})

describe('reading values', () => {
  it('never reads a prototype property for a field id such as constructor', () => {
    const isMissing = expression([rule('constructor', 'isMissing')])
    expect(matchQueryExpression(isMissing, {})).toBe(true)
    expect(matchQueryExpression(isMissing, { constructor: 'x' })).toBe(false)
    expect(
      matchQueryExpression(
        expression([rule('constructor', 'contains', 'Object')]),
        {},
      ),
    ).toBe(false)
  })

  it('reads own properties of class instances and ignores inherited ones', () => {
    class Issue {
      status: string
      constructor(status: string) {
        this.status = status
      }
      // An inherited accessor, like a computed property on a model class.
      get priority(): string {
        return this.status === 'open' ? 'high' : 'low'
      }
    }
    expect(
      matchQueryExpression(
        expression([rule('status', 'is', 'open')]),
        new Issue('open'),
      ),
    ).toBe(true)
    expect(
      matchQueryExpression(
        expression([rule('priority', 'isMissing')]),
        new Issue('open'),
      ),
    ).toBe(true)
  })

  it('reads nested values through getValue with the rule field id', () => {
    const getValue = vi.fn(
      (record: { fields: Record<string, unknown> }, fieldId: string) =>
        record.fields[fieldId],
    )
    expect(
      matchQueryExpression(
        openAndUrgent,
        { fields: { status: 'open', overdue: true } },
        {
          getValue,
        },
      ),
    ).toBe(true)
    expect(getValue.mock.calls.map((call) => call[1])).toEqual([
      'status',
      'priority',
      'overdue',
    ])
  })

  it('tracks reactive records, so a computed filter updates', () => {
    const record = reactive<{ status: string }>({ status: 'closed' })
    const open = expression([rule('status', 'is', 'open')])
    const matched = computed(() => matchQueryExpression(open, record))
    expect(matched.value).toBe(false)
    record.status = 'open'
    expect(matched.value).toBe(true)
  })

  it('tracks a reactive field that is absent at first', () => {
    const record = reactive<{ status?: string }>({})
    const open = computed(() =>
      matchQueryExpression(expression([rule('status', 'is', 'open')]), record),
    )
    const missing = computed(() =>
      matchQueryExpression(expression([rule('status', 'isMissing')]), record),
    )
    expect(open.value).toBe(false)
    expect(missing.value).toBe(true)
    record.status = 'open'
    expect(open.value).toBe(true)
    expect(missing.value).toBe(false)
  })

  it('tracks a reactive field that is deleted and then restored', () => {
    const record = reactive<{ status?: string }>({ status: 'open' })
    const open = computed(() =>
      matchQueryExpression(expression([rule('status', 'is', 'open')]), record),
    )
    expect(open.value).toBe(true)
    delete record.status
    expect(open.value).toBe(false)
    record.status = 'open'
    expect(open.value).toBe(true)
  })

  it('mutates neither the expression nor the record', () => {
    const record = Object.freeze({ status: 'open', overdue: true })
    expect(Object.isFrozen(openAndUrgent)).toBe(true)
    expect(() => matchQueryExpression(openAndUrgent, record)).not.toThrow()
  })
})

describe('compareText', () => {
  it('receives only positive operators and derives the negative ones', () => {
    const compareText = vi.fn(
      (recordText: string, ruleText: string, operator: string) =>
        operator === 'equals'
          ? recordText === ruleText
          : operator === 'contains'
            ? recordText.includes(ruleText)
            : recordText.startsWith(ruleText),
    )
    const check = (operator: string, value: string, actual: string) =>
      matchQueryExpression(
        expression([rule('assignee', operator, value)]),
        { assignee: actual },
        { compareText },
      )
    // Case-sensitive now.
    expect(check('equals', 'Ana', 'ana')).toBe(false)
    expect(check('notEquals', 'Ana', 'ana')).toBe(true)
    expect(check('contains', 'N', 'ana')).toBe(false)
    expect(check('notContains', 'N', 'ana')).toBe(true)
    expect(check('startsWith', 'a', 'ana')).toBe(true)
    expect(new Set(compareText.mock.calls.map((call) => call[2]))).toEqual(
      new Set(['equals', 'contains', 'startsWith']),
    )
  })

  it('is never called for missing or wrong-typed values or isEmpty / isNotEmpty', () => {
    const compareText = vi.fn((recordText: string) => recordText.length >= 0)
    for (const [operator, value] of [
      ['notEquals', 'x'],
      ['notContains', 'x'],
      ['isEmpty', undefined],
      ['isNotEmpty', undefined],
    ] as const) {
      for (const actual of [undefined, null, 3, '', 'ana']) {
        matchQueryExpression(
          expression([rule('assignee', operator, value)]),
          { assignee: actual },
          { compareText },
        )
      }
    }
    expect(compareText.mock.calls.map((call) => call[0])).toEqual([
      '',
      'ana',
      '',
      'ana',
    ])
  })

  it('does not trim by default', () => {
    expect(matchesValue(rule('assignee', 'equals', 'ana'), ' ana')).toBe(false)
  })
})

describe('lists on a record', () => {
  const labelFields = defineQueryFields([
    {
      id: 'labels',
      label: 'Labels',
      type: 'choice',
      options: [
        { value: 'bug', label: 'Bug' },
        { value: 'ui', label: 'UI' },
        { value: 'api', label: 'API' },
      ],
      operators: [
        'includesAny',
        'includesAll',
        'includesNone',
        'isMissing',
        'isPresent',
        'isAnyOf',
      ],
    },
  ])
  const labels = (operator: string, not: boolean, value?: string[]) => {
    const result = validateQueryExpression(
      {
        version: 1,
        root: {
          kind: 'group',
          id: 'g',
          combinator: 'and',
          not,
          children: [rule('labels', operator, value)],
        },
      },
      labelFields,
    )
    if (result.status !== 'valid') throw new Error('expected a valid filter')
    return result.expression
  }

  it.each([
    // The spec's table, for the values bug and api.
    ['includesAny', ['bug', 'ui'], true],
    ['includesAny', ['ui'], false],
    ['includesAny', [], false],
    ['includesAny', undefined, false],
    ['includesAll', ['bug', 'ui'], false],
    ['includesAll', ['api', 'ui', 'bug'], true],
    ['includesAll', [], false],
    ['includesAll', undefined, false],
    ['includesNone', ['bug', 'ui'], false],
    ['includesNone', ['ui'], true],
    ['includesNone', [], true],
    ['includesNone', undefined, false],
    ['includesNone', null, false],
    // Wrong types match nothing, also for the negative operator.
    ['includesAny', 'bug', false],
    ['includesAll', 'bug', false],
    ['includesNone', 'ui', false],
    ['includesAny', ['bug', 7], false],
    ['includesAll', ['bug', 'api', null], false],
    ['includesNone', ['ui', 7], false],
    ['includesNone', { length: 0 }, false],
  ])('%s against %o is %s, and the opposite under NOT', (op, value, match) => {
    const record = { labels: value }
    const chosen = ['bug', 'api']
    expect(matchQueryExpression(labels(op, false, chosen), record)).toBe(match)
    expect(matchQueryExpression(labels(op, true, chosen), record)).toBe(!match)
  })

  it('counts an empty list as present, and keeps lists out of is any of', () => {
    const matches = (operator: string, value: unknown, chosen?: string[]) =>
      matchQueryExpression(labels(operator, false, chosen), { labels: value })
    expect(matches('isPresent', [])).toBe(true)
    expect(matches('isMissing', [])).toBe(false)
    expect(matches('isMissing', undefined)).toBe(true)
    expect(matches('isAnyOf', ['bug'], ['bug'])).toBe(false)
  })
})

describe('during', () => {
  const dueFields = defineQueryFields([
    { id: 'due', label: 'Due', type: 'date', operators: ['on', 'during'] },
    { id: 'open', label: 'Open', type: 'boolean' },
  ])
  const dueIn = (period: string, not = false) => {
    const result = validateQueryExpression(
      {
        version: 1,
        root: {
          kind: 'group',
          id: 'g',
          combinator: 'and',
          not,
          children: [rule('open', 'is', true), rule('due', 'during', period)],
        },
      },
      dueFields,
    )
    if (result.status !== 'valid') throw new Error('expected a valid filter')
    return result.expression
  }
  const resolvePeriod = (period: GhostQueryPeriod) =>
    resolveQueryPeriod(period, { today: '2026-12-25' })

  it('includes both ends of the period', () => {
    const matches = (due: unknown) =>
      matchQueryExpression(
        dueIn('last7Days'),
        { open: true, due },
        { resolvePeriod },
      )
    expect(
      ['2026-12-18', '2026-12-19', '2026-12-25', '2026-12-26'].map(matches),
    ).toEqual([false, true, true, false])
    // Missing and wrong-typed values match nothing.
    expect(
      [undefined, null, '', '2026-12-25T09:00', new Date()].map(matches),
    ).toEqual([false, false, false, false, false])
  })

  it('gives other records when the app passes another day', () => {
    const filter = dueIn('today')
    const record = { open: true, due: '2026-12-26' }
    const on = (today: string) =>
      matchQueryExpression(filter, record, {
        resolvePeriod: (period) => resolveQueryPeriod(period, { today }),
      })
    expect([on('2026-12-25'), on('2026-12-26')]).toEqual([false, true])
  })

  it('throws without resolvePeriod, also under NOT and for a missing value', () => {
    for (const not of [false, true]) {
      for (const due of ['2026-12-25', undefined]) {
        expect(() =>
          matchQueryExpression(dueIn('today', not), { open: true, due }),
        ).toThrow(TypeError)
      }
    }
  })
})

describe('isIsoCalendarDate', () => {
  it.each([
    '2026-12-10',
    '2024-02-29',
    '2000-02-29',
    '1900-02-29',
    '2023-02-29',
    '2026-04-31',
    '2026-04-30',
    '2026-12-31',
    '2026-13-01',
    '2026-00-10',
    '2026-12-00',
    '0000-01-01',
    '0001-01-01',
    '9999-12-31',
    '2026-1-10',
    '+2026-12-10',
    '2026-12-10T00:00:00Z',
    '',
    '٢٠٢٦-١٢-١٠',
  ])('agrees with parseIsoDate for %s', (text) => {
    expect(isIsoCalendarDate(text)).toBe(parseIsoDate(text) !== null)
  })
})
