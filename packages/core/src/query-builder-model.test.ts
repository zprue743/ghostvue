/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import type { GhostQueryField } from './query-builder.js'
import {
  analyzeQueryFields,
  defineQueryFields,
  validateQueryExpression,
} from './query-builder-model.js'

// Node and browsers have it, but this package compiles without either.
declare const structuredClone: <T>(value: T) => T

/*
 * Framework-neutral model tests (docs/components/query-builder-spec.md
 * §Test plan, "Framework-neutral unit tests (model)"). Draft/applied
 * behavior and the worked examples run through the composable in
 * use-ghost-query-builder.test.ts.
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
      { value: 'urgent', label: 'Urgent', retired: true },
    ],
  },
  { id: 'overdue', label: 'Overdue', type: 'boolean' },
  { id: 'archived', label: 'Archived', type: 'boolean' },
  { id: 'assignee', label: 'Assignee', type: 'text', editor: 'person' },
  { id: 'estimate', label: 'Estimate (points)', type: 'number', min: 0 },
  {
    id: 'dueDate',
    label: 'Due date',
    type: 'date',
    min: '2026-01-01',
    max: '2027-12-31',
  },
  {
    id: 'severity',
    label: 'Severity',
    type: 'choice',
    retired: true,
    options: [],
  },
] as const)

function rule(
  id: string,
  field: string,
  operator: string,
  ...value: [unknown?]
): Record<string, unknown> {
  return value.length === 0
    ? { kind: 'rule', id, field, operator }
    : { kind: 'rule', id, field, operator, value: value[0] }
}

function expression(...children: unknown[]): Record<string, unknown> {
  return {
    version: 1,
    root: {
      kind: 'group',
      id: 'g-root',
      combinator: 'and',
      not: false,
      children,
    },
  }
}

function issuesOf(input: unknown, schema: readonly GhostQueryField[] = fields) {
  const result = validateQueryExpression(input, schema)
  if (result.status === 'malformed') {
    throw new Error(`unexpected malformed result: ${result.reason}`)
  }
  return result.issues.map(({ nodeId, code, target }) => ({
    nodeId,
    code,
    target,
  }))
}

function isDeeplyFrozen(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return true
  return (
    Object.isFrozen(value) &&
    Object.values(value).every((child) => isDeeplyFrozen(child))
  )
}

describe('defineQueryFields', () => {
  it('returns the schema unchanged and does not freeze it', () => {
    const schema = [{ id: 'title', label: 'Title', type: 'text' }] as const
    const copy = structuredClone(schema)
    expect(defineQueryFields(schema)).toBe(schema)
    expect(Object.isFrozen(schema)).toBe(false)
    expect(schema).toEqual(copy)
  })
})

describe('validateQueryExpression: structure', () => {
  it.each([
    ['a non-object', 'filter'],
    ['null', null],
    ['an array', []],
    ['a missing version', { root: expression()['root'] }],
    ['version 0', { ...expression(), version: 0 }],
    ['a string version', { ...expression(), version: '1' }],
    ['a rule as root', { version: 1, root: rule('r', 'status', 'is', 'open') }],
    [
      'a node without kind',
      expression({ id: 'r', field: 'status', operator: 'is' }),
    ],
    [
      'a node without id',
      expression({ kind: 'rule', field: 'status', operator: 'is' }),
    ],
    ['an empty id', expression(rule('', 'status', 'isMissing'))],
    [
      'non-array children',
      {
        version: 1,
        root: {
          kind: 'group',
          id: 'g',
          combinator: 'and',
          not: false,
          children: {},
        },
      },
    ],
    [
      'an unknown combinator',
      {
        version: 1,
        root: {
          kind: 'group',
          id: 'g',
          combinator: 'xor',
          not: false,
          children: [],
        },
      },
    ],
    [
      'a non-boolean not',
      {
        version: 1,
        root: {
          kind: 'group',
          id: 'g',
          combinator: 'and',
          not: 'true',
          children: [],
        },
      },
    ],
    [
      'a non-string field',
      expression(rule('r', 'status', 'is', 'open'), {
        kind: 'rule',
        id: 'x',
        field: 1,
        operator: 'is',
      }),
    ],
    [
      'a null operator',
      expression({ kind: 'rule', id: 'r', field: 'status', operator: null }),
    ],
  ])('reports %s as malformed', (_name, input) => {
    expect(validateQueryExpression(input, fields)).toEqual({
      status: 'malformed',
      reason: 'malformed',
    })
  })

  it('reports a newer version as unsupported rather than guessing', () => {
    expect(
      validateQueryExpression({ version: 2, root: 'anything' }, fields),
    ).toEqual({
      status: 'malformed',
      reason: 'unsupported-version',
    })
  })

  it('reports repeated node ids, including a group and a rule', () => {
    const input = expression(rule('r1', 'status', 'is', 'open'), {
      kind: 'group',
      id: 'r1',
      combinator: 'or',
      not: false,
      children: [rule('r2', 'overdue', 'is', true)],
    })
    expect(validateQueryExpression(input, fields)).toEqual({
      status: 'malformed',
      reason: 'duplicate-id',
    })
  })

  it('never throws for cyclic, throwing or very deep input', () => {
    const cyclic = expression()
    const root = cyclic['root'] as { children: unknown[] }
    root.children.push(root)
    expect(validateQueryExpression(cyclic, fields).status).toBe('malformed')

    const throwing = {
      version: 1,
      get root(): never {
        throw new Error('boom')
      },
    }
    expect(validateQueryExpression(throwing, fields).status).toBe('malformed')

    let deep: Record<string, unknown> = rule('leaf', 'overdue', 'is', true)
    for (let depth = 0; depth < 20_000; depth += 1) {
      deep = {
        kind: 'group',
        id: `g${String(depth)}`,
        combinator: 'and',
        not: false,
        children: [deep],
      }
    }
    expect(['malformed', 'valid']).toContain(
      validateQueryExpression({ version: 1, root: deep }, fields).status,
    )
  })

  it('drops extra properties and never mutates or keeps the input', () => {
    const input = {
      ...expression(
        {
          ...rule('r1', 'priority', 'isAnyOf', ['high', 'high', 'low']),
          note: 'x',
        },
        rule('r2', 'estimate', 'equals', -0),
      ),
      savedBy: 'ana',
    }
    const before = structuredClone(input)
    const result = validateQueryExpression(input, fields)
    expect(input).toEqual(before)
    expect(Object.isFrozen(input)).toBe(false)
    if (result.status !== 'valid') throw new Error('expected valid')
    expect(JSON.parse(JSON.stringify(result.expression))).toEqual(
      expression(
        rule('r1', 'priority', 'isAnyOf', ['high', 'low']),
        rule('r2', 'estimate', 'equals', 0),
      ),
    )
    // `-0` is stored as `0`, which `toEqual` and JSON cannot tell apart.
    const estimate = result.expression.root.children[1]
    expect(
      estimate && 'value' in estimate && Object.is(estimate.value, 0),
    ).toBe(true)
  })
})

describe('validateQueryExpression: every operator and value shape', () => {
  it.each([
    rule('r', 'status', 'is', 'open'),
    rule('r', 'status', 'isNot', 'closed'),
    rule('r', 'status', 'isAnyOf', ['open', 'closed']),
    rule('r', 'status', 'isNoneOf', ['open']),
    rule('r', 'status', 'isMissing'),
    rule('r', 'status', 'isPresent'),
    rule('r', 'overdue', 'is', true),
    rule('r', 'overdue', 'is', false),
    rule('r', 'overdue', 'isMissing'),
    rule('r', 'dueDate', 'on', '2026-12-20'),
    rule('r', 'dueDate', 'before', '2026-12-20'),
    rule('r', 'dueDate', 'after', '2026-12-20'),
    rule('r', 'dueDate', 'between', { start: '2026-12-01', end: '2026-12-15' }),
    rule('r', 'dueDate', 'between', { start: '2026-12-01', end: '2026-12-01' }),
    rule('r', 'assignee', 'equals', 'ana'),
    rule('r', 'assignee', 'notEquals', 'ana'),
    rule('r', 'assignee', 'contains', ' a '),
    rule('r', 'assignee', 'notContains', 'b'),
    rule('r', 'assignee', 'startsWith', 'c'),
    rule('r', 'assignee', 'isEmpty'),
    rule('r', 'assignee', 'isNotEmpty'),
    rule('r', 'estimate', 'equals', 0),
    rule('r', 'estimate', 'notEquals', 3),
    rule('r', 'estimate', 'lessThan', 3),
    rule('r', 'estimate', 'lessThanOrEqual', 3),
    rule('r', 'estimate', 'greaterThan', 3),
    rule('r', 'estimate', 'greaterThanOrEqual', 3),
    rule('r', 'estimate', 'between', { min: 1, max: 1 }),
  ])('accepts %o and round-trips it through JSON', (input) => {
    const result = validateQueryExpression(expression(input), fields)
    expect(result.status).toBe('valid')
    if (result.status !== 'valid') return
    const saved = JSON.stringify(result.expression)
    expect(JSON.parse(saved)).toEqual(expression(input))
    const restored = validateQueryExpression(JSON.parse(saved), fields)
    expect(
      restored.status === 'valid' && JSON.stringify(restored.expression),
    ).toBe(saved)
  })

  it('omits the value key for valueless operators, even when the input has one', () => {
    const result = validateQueryExpression(
      expression(
        rule('r', 'assignee', 'isEmpty', ''),
        rule('s', 'estimate', 'isMissing', 0),
      ),
      fields,
    )
    if (result.status !== 'valid') throw new Error('expected valid')
    for (const child of result.expression.root.children) {
      expect('value' in child).toBe(false)
    }
  })

  it.each([
    ['missing value', rule('r', 'status', 'is'), 'value-required'],
    [
      'empty multi-choice',
      rule('r', 'status', 'isAnyOf', []),
      'value-required',
    ],
    [
      'restored empty text',
      rule('r', 'assignee', 'equals', ''),
      'value-required',
    ],
    ['unknown option', rule('r', 'status', 'is', 'pending'), 'value-invalid'],
    [
      'list for a single choice',
      rule('r', 'status', 'is', ['open']),
      'value-invalid',
    ],
    [
      'single value for isAnyOf',
      rule('r', 'status', 'isAnyOf', 'open'),
      'value-invalid',
    ],
    ['retired option', rule('r', 'priority', 'is', 'urgent'), 'option-retired'],
    [
      'retired option in a list',
      rule('r', 'priority', 'isNoneOf', ['high', 'urgent']),
      'option-retired',
    ],
    [
      'string for a boolean',
      rule('r', 'overdue', 'is', 'true'),
      'value-invalid',
    ],
    ['null value', rule('r', 'overdue', 'is', null), 'value-invalid'],
    [
      'impossible date',
      rule('r', 'dueDate', 'on', '2026-02-30'),
      'value-invalid',
    ],
    [
      'date range for on',
      rule('r', 'dueDate', 'on', { start: '2026-12-01', end: '2026-12-02' }),
      'value-invalid',
    ],
    [
      'single date for between',
      rule('r', 'dueDate', 'between', '2026-12-01'),
      'value-invalid',
    ],
    [
      'half date range',
      rule('r', 'dueDate', 'between', { start: '2026-12-01', end: null }),
      'value-incomplete',
    ],
    [
      'empty date range',
      rule('r', 'dueDate', 'between', { start: null, end: null }),
      'value-required',
    ],
    [
      'reversed date range',
      rule('r', 'dueDate', 'between', {
        start: '2026-12-15',
        end: '2026-12-01',
      }),
      'range-order',
    ],
    ['year zero', rule('r', 'dueDate', 'on', '0000-01-01'), 'value-invalid'],
    [
      'year zero in a range',
      rule('r', 'dueDate', 'between', {
        start: '0000-01-01',
        end: '2026-01-01',
      }),
      'value-invalid',
    ],
    [
      'leap day of a common year',
      rule('r', 'dueDate', 'on', '2026-02-29'),
      'value-invalid',
    ],
    [
      'date before min',
      rule('r', 'dueDate', 'after', '2025-12-31'),
      'value-out-of-range',
    ],
    [
      'text for a number',
      rule('r', 'estimate', 'equals', 'abc'),
      'value-invalid',
    ],
    [
      'number below min',
      rule('r', 'estimate', 'greaterThan', -1),
      'value-out-of-range',
    ],
    [
      'half number range',
      rule('r', 'estimate', 'between', { min: 1, max: null }),
      'value-incomplete',
    ],
    [
      'reversed number range',
      rule('r', 'estimate', 'between', { min: 5, max: 1 }),
      'range-order',
    ],
    ['number for text', rule('r', 'assignee', 'equals', 3), 'value-invalid'],
  ])('reports %s on the value control', (_name, input, code) => {
    expect(issuesOf(expression(input))).toEqual([
      { nodeId: 'r', code, target: 'value' },
    ])
  })

  it('keeps a restored value of the wrong shape verbatim as a stored value', () => {
    const result = validateQueryExpression(
      expression(rule('r', 'estimate', 'equals', 'abc')),
      fields,
    )
    if (result.status !== 'needs-repair')
      throw new Error('expected needs-repair')
    expect(result.draft.root.children[0]).toEqual({
      kind: 'rule',
      id: 'r',
      field: 'estimate',
      operator: 'equals',
      value: { kind: 'stored', raw: 'abc' },
    })
  })

  it('reports operator-incompatible for an operator of another type or excluded by the field', () => {
    const restricted = defineQueryFields([
      {
        id: 'status',
        label: 'Status',
        type: 'choice',
        options: [{ value: 'open', label: 'Open' }],
        operators: ['is'],
      },
    ] as const)
    expect(
      issuesOf(expression(rule('r', 'status', 'contains', 'open'))),
    ).toEqual([
      { nodeId: 'r', code: 'operator-incompatible', target: 'operator' },
    ])
    expect(
      issuesOf(expression(rule('r', 'status', 'isNot', 'open')), restricted),
    ).toEqual([
      { nodeId: 'r', code: 'operator-incompatible', target: 'operator' },
    ])
  })

  it('runs the field validate callback on a frozen, normalized value and reports value-rejected', () => {
    const seen: unknown[] = []
    const schema = defineQueryFields([
      {
        id: 'tags',
        label: 'Tags',
        type: 'choice',
        options: [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ],
        validate: (value) => {
          seen.push(value)
          return Array.isArray(value) && value.length > 1
            ? 'Pick one tag.'
            : null
        },
      },
      {
        id: 'broken',
        label: 'Broken',
        type: 'text',
        validate: () => {
          throw new Error('not pure')
        },
      },
    ] as const)
    const result = validateQueryExpression(
      expression(
        rule('r1', 'tags', 'isAnyOf', ['a', 'a']),
        rule('r2', 'tags', 'isAnyOf', ['a', 'b']),
        rule('r3', 'broken', 'equals', 'x'),
      ),
      schema,
    )
    expect(seen[0]).toEqual(['a'])
    expect(Object.isFrozen(seen[0])).toBe(true)
    if (result.status !== 'needs-repair')
      throw new Error('expected needs-repair')
    expect(
      result.issues.map((issue) => [issue.nodeId, issue.code, issue.message]),
    ).toEqual([
      ['r2', 'value-rejected', 'Pick one tag.'],
      ['r3', 'value-rejected', 'This value could not be checked.'],
    ])
  })
})

describe('validateQueryExpression: results', () => {
  it('returns a frozen, normalized expression and its draft for a valid input', () => {
    const result = validateQueryExpression(
      expression(rule('r1', 'priority', 'isAnyOf', ['high', 'high']), {
        kind: 'group',
        id: 'g1',
        combinator: 'or',
        not: true,
        children: [rule('r2', 'estimate', 'between', { min: -0, max: 3 })],
      }),
      fields,
    )
    expect(result.status).toBe('valid')
    if (result.status !== 'valid') return
    expect(result.issues).toEqual([])
    expect(isDeeplyFrozen(result.expression)).toBe(true)
    expect(isDeeplyFrozen(result.draft)).toBe(true)
    expect(result.draft).toEqual(result.expression)
    expect(result.draft).not.toBe(result.expression)
    expect(JSON.stringify(result.expression.root.children[0])).toBe(
      '{"kind":"rule","id":"r1","field":"priority","operator":"isAnyOf","value":["high"]}',
    )
  })

  it('returns needs-repair with every node in place and issues in document order', () => {
    const input = expression(
      rule('r1', 'status', 'is', 'open'),
      {
        kind: 'group',
        id: 'g-urgent',
        combinator: 'or',
        not: false,
        children: [
          rule('r-priority', 'priority', 'is', 'high'),
          rule('r-sev', 'severity', 'is', 'critical'),
          rule('r-gone', 'reporter', 'contains', 'ana'),
          rule('r-overdue', 'overdue', 'is', true),
        ],
      },
      {
        kind: 'group',
        id: 'g-empty',
        combinator: 'and',
        not: false,
        children: [],
      },
    )
    const result = validateQueryExpression(input, fields)
    expect(result.status).toBe('needs-repair')
    if (result.status !== 'needs-repair') return
    expect(JSON.parse(JSON.stringify(result.draft))).toEqual(input)
    expect(result.issues).toEqual([
      {
        nodeId: 'r-sev',
        code: 'field-retired',
        target: 'field',
        message:
          'Severity is no longer available. Choose another field or remove this condition.',
      },
      {
        nodeId: 'r-gone',
        code: 'field-unknown',
        target: 'field',
        message:
          'reporter is no longer available. Choose another field or remove this condition.',
      },
      {
        nodeId: 'g-empty',
        code: 'group-empty',
        target: 'group',
        message: 'Add a condition to this group or remove it.',
      },
    ])
    expect(isDeeplyFrozen(result.issues)).toBe(true)
  })

  it('allows an empty root but reports an empty negated root or nested group', () => {
    expect(validateQueryExpression(expression(), fields).status).toBe('valid')
    const negated = {
      version: 1,
      root: {
        kind: 'group',
        id: 'g-root',
        combinator: 'or',
        not: true,
        children: [],
      },
    }
    expect(issuesOf(negated)).toEqual([
      { nodeId: 'g-root', code: 'group-empty', target: 'group' },
    ])
  })
})

describe('field schema checks', () => {
  function codeFor(
    schema: readonly unknown[],
    fieldId: string,
    operator = 'isMissing',
  ) {
    const result = validateQueryExpression(
      expression(rule('r', fieldId, operator)),
      // Untyped schemas are checked at runtime; the cast mirrors a schema
      // loaded from JSON.
      schema as readonly GhostQueryField[],
    )
    return result.status === 'needs-repair'
      ? result.issues[0].code
      : result.status
  }

  it.each([
    [
      'a repeated option value',
      {
        id: 'f',
        label: 'F',
        type: 'choice',
        options: [
          { value: 'a', label: 'A' },
          { value: 'a', label: 'A2' },
        ],
      },
    ],
    [
      'an empty option value',
      {
        id: 'f',
        label: 'F',
        type: 'choice',
        options: [{ value: '', label: 'None' }],
      },
    ],
    [
      'an active choice field without options',
      { id: 'f', label: 'F', type: 'choice', options: [] },
    ],
    ['a step of 0', { id: 'f', label: 'F', type: 'number', step: 0 }],
    ['a step of -1', { id: 'f', label: 'F', type: 'number', step: -1 }],
    [
      'a step of NaN',
      { id: 'f', label: 'F', type: 'number', step: Number.NaN },
    ],
    [
      'a step of Infinity',
      { id: 'f', label: 'F', type: 'number', step: Number.POSITIVE_INFINITY },
    ],
    [
      'a date min that is not a real date',
      { id: 'f', label: 'F', type: 'date', min: '2026-02-30' },
    ],
    [
      'a date max that is not ISO',
      { id: 'f', label: 'F', type: 'date', max: '12/31/2026' },
    ],
    [
      'a date min after max',
      {
        id: 'f',
        label: 'F',
        type: 'date',
        min: '2026-12-31',
        max: '2026-01-01',
      },
    ],
    [
      'an operator list with no valid operator',
      { id: 'f', label: 'F', type: 'text', operators: ['between', 'is'] },
    ],
    [
      'an empty operator list',
      { id: 'f', label: 'F', type: 'text', operators: [] },
    ],
    ['an unknown type', { id: 'f', label: 'F', type: 'currency' }],
  ])('reports %s as field-misconfigured with a warning', (_name, field) => {
    expect(codeFor([field], 'f')).toBe('field-misconfigured')
    const { warnings } = analyzeQueryFields([field])
    expect(warnings.length).toBeGreaterThan(0)
    expect(warnings[0]?.field).toBe('"f"')
  })

  it('reports a date bound in year zero as field-misconfigured', () => {
    expect(
      codeFor([{ id: 'f', label: 'F', type: 'date', min: '0000-01-01' }], 'f'),
    ).toBe('field-misconfigured')
  })

  it('accepts dates at the edges of years 0001 to 9999 and a real leap day', () => {
    for (const day of ['0001-01-01', '9999-12-31', '2028-02-29']) {
      expect(
        validateQueryExpression(expression(rule('r', 'dueDate', 'on', day)), [
          { id: 'dueDate', label: 'Due date', type: 'date' },
        ]).status,
      ).toBe('valid')
    }
  })

  it('reports only field-retired for a retired choice field without options', () => {
    expect(
      codeFor(
        [{ id: 'f', label: 'F', type: 'choice', options: [], retired: true }],
        'f',
      ),
    ).toBe('field-retired')
    expect(
      analyzeQueryFields([
        { id: 'f', label: 'F', type: 'choice', options: [], retired: true },
      ]).warnings,
    ).toEqual([])
  })

  it('needs an option unless partialOptions is exactly true', () => {
    for (const partialOptions of [undefined, false, 'yes']) {
      const field = {
        id: 'f',
        label: 'F',
        type: 'choice',
        options: [],
        partialOptions,
      }
      expect(codeFor([field], 'f')).toBe('field-misconfigured')
    }
  })

  it('still needs valid options with partialOptions', () => {
    const field = {
      id: 'f',
      label: 'F',
      type: 'choice',
      partialOptions: true,
      options: [{ value: '', label: 'None' }],
    }
    expect(codeFor([field], 'f')).toBe('field-misconfigured')
  })

  it('reports field-duplicate for every rule that uses a repeated field id', () => {
    const schema = [
      { id: 'f', label: 'First', type: 'text' },
      { id: 'f', label: 'Second', type: 'number' },
    ]
    expect(codeFor(schema, 'f')).toBe('field-duplicate')
    expect(analyzeQueryFields(schema).warnings).toEqual([
      expect.objectContaining({
        field: '"f"',
        problem: 'the id is defined more than once',
      }),
    ])
  })

  it('drops unknown and repeated operators with a warning and keeps the valid ones in order', () => {
    const field = {
      id: 'f',
      label: 'F',
      type: 'text',
      operators: ['isEmpty', 'between', 'isEmpty', 'equals'],
    }
    const { byId, warnings } = analyzeQueryFields([field])
    expect(byId.get('f')?.operators).toEqual(['isEmpty', 'equals'])
    expect(byId.get('f')?.status).toBe('usable')
    expect(warnings).toHaveLength(2)
  })

  it('ignores entries without a usable id and never mutates the schema', () => {
    const schema = [
      null,
      { label: 'No id', type: 'text' },
      { id: 'ok', label: 'OK', type: 'text' },
    ]
    const before = structuredClone(schema)
    const { byId, warnings } = analyzeQueryFields(schema)
    expect([...byId.keys()]).toEqual(['ok'])
    expect(warnings.map((warning) => warning.field)).toEqual([
      'at index 0',
      'at index 1',
    ])
    expect(schema).toEqual(before)
  })
})

describe('partialOptions', () => {
  const schema = (
    options: { value: string; label: string; retired?: true }[],
  ) =>
    defineQueryFields([
      {
        id: 'assignee',
        label: 'Assignee',
        type: 'choice',
        partialOptions: true,
        options,
      },
    ])
  const person = (operator: string, value: unknown) =>
    expression(rule('r', 'assignee', operator, value))

  it('accepts any non-empty string while no option is loaded', () => {
    const fields = schema([])
    expect(analyzeQueryFields(fields).warnings).toEqual([])
    for (const input of [
      person('is', 'u-1'),
      person('isNot', 'u-1'),
      person('isAnyOf', ['u-1', 'u-2']),
      person('isNoneOf', ['u-1']),
      expression(rule('r', 'assignee', 'isMissing')),
    ]) {
      const result = validateQueryExpression(input, fields)
      expect(result.status).toBe('valid')
      if (result.status !== 'valid') continue
      expect(result.expression).toEqual(input)
    }
  })

  it('accepts unlisted values beside listed ones and still de-duplicates', () => {
    const result = validateQueryExpression(
      person('isAnyOf', ['u-9', 'u-1', 'u-9']),
      schema([{ value: 'u-1', label: 'Ana' }]),
    )
    expect(result).toMatchObject({
      status: 'valid',
      expression: { root: { children: [{ value: ['u-9', 'u-1'] }] } },
    })
  })

  it('still reports a retired option, an empty value and a wrong shape', () => {
    const fields = schema([{ value: 'u-1', label: 'Ana', retired: true }])
    const codes = (input: unknown) =>
      issuesOf(input, fields).map(({ code }) => code)
    expect(codes(person('is', 'u-1'))).toEqual(['option-retired'])
    expect(codes(person('isAnyOf', ['u-2', 'u-1']))).toEqual(['option-retired'])
    expect(codes(person('is', ''))).toEqual(['value-invalid'])
    expect(codes(person('isAnyOf', ['u-2', '']))).toEqual(['value-invalid'])
    expect(codes(person('isAnyOf', []))).toEqual(['value-required'])
    expect(codes(person('is', ['u-2']))).toEqual(['value-invalid'])
    expect(codes(person('is', 7))).toEqual(['value-invalid'])
  })
})

describe('during and periods', () => {
  const dates = (extra: Record<string, unknown> = {}) =>
    [
      {
        id: 'due',
        label: 'Due',
        type: 'date',
        min: '2030-01-01',
        operators: ['on', 'during'],
        ...extra,
      },
    ] as unknown as readonly GhostQueryField[]
  const due = (operator: string, ...value: [unknown?]) =>
    expression(rule('r', 'due', operator, ...value))
  const codes = (input: unknown, schema = dates()) =>
    issuesOf(input, schema).map(({ code }) => code)

  it('exists only on a field that lists it', () => {
    expect(codes(due('during', 'today'))).toEqual([])
    expect(
      codes(due('during', 'today'), dates({ operators: undefined })),
    ).toEqual(['operator-incompatible'])
    const text = [
      {
        id: 'due',
        label: 'Due',
        type: 'text',
        operators: ['equals', 'during'],
      },
    ] as unknown as readonly GhostQueryField[]
    expect(analyzeQueryFields(text).byId.get('due')?.operators).toEqual([
      'equals',
    ])
  })

  it('keeps the period id, whatever the min and max of the field', () => {
    const input = due('during', 'lastWeek')
    const result = validateQueryExpression(input, dates())
    expect(result.status === 'valid' && result.expression).toEqual(input)
  })

  it('requires a known period, and keeps periods and dates apart', () => {
    expect(codes(due('during'))).toEqual(['value-required'])
    for (const value of [
      'lastFortnight',
      'toString',
      '',
      '2030-01-01',
      ['today'],
      { start: '2030-01-01', end: '2030-01-02' },
    ]) {
      expect(codes(due('during', value))).toEqual(['value-invalid'])
    }
    expect(codes(due('on', 'today'))).toEqual(['value-invalid'])
  })

  it('still accepts a known period that the field does not offer', () => {
    expect(
      codes(due('during', 'lastYear'), dates({ periods: ['today'] })),
    ).toEqual([])
  })

  it('offers every period in order, or the listed ones', () => {
    const periods = (extra?: Record<string, unknown>) =>
      analyzeQueryFields(dates(extra)).byId.get('due')?.periods
    expect(periods()).toEqual([
      'today',
      'yesterday',
      'tomorrow',
      'last7Days',
      'last30Days',
      'next7Days',
      'next30Days',
      'lastWeek',
      'thisWeek',
      'nextWeek',
      'lastMonth',
      'thisMonth',
      'nextMonth',
      'lastQuarter',
      'thisQuarter',
      'lastYear',
      'thisYear',
    ])
    expect(periods({ periods: ['thisMonth', 'today'] })).toEqual([
      'thisMonth',
      'today',
    ])
  })

  it('drops unknown and repeated periods with a warning', () => {
    const schema = analyzeQueryFields(
      dates({ periods: ['today', 'someday', 'today', 7] }),
    )
    expect(schema.byId.get('due')).toMatchObject({
      status: 'usable',
      periods: ['today'],
    })
    expect(schema.warnings.map(({ problem }) => problem)).toEqual([
      'period "someday" is unknown or repeated',
      'period "today" is unknown or repeated',
      'period 7 is unknown or repeated',
    ])
  })

  it('makes a field without a valid period misconfigured', () => {
    for (const periods of [[], ['someday'], 'today']) {
      expect(codes(due('during', 'today'), dates({ periods }))).toEqual([
        'field-misconfigured',
      ])
    }
  })
})

describe('list operators', () => {
  const labels = (extra: Record<string, unknown> = {}) =>
    [
      {
        id: 'labels',
        label: 'Labels',
        type: 'choice',
        options: [
          { value: 'bug', label: 'Bug' },
          { value: 'ui', label: 'UI' },
          { value: 'old', label: 'Old', retired: true },
        ],
        operators: ['includesAny', 'includesAll', 'includesNone'],
        ...extra,
      },
    ] as unknown as readonly GhostQueryField[]
  const input = (operator: string, ...value: [unknown?]) =>
    expression(rule('r', 'labels', operator, ...value))
  const codes = (operator: string, value: unknown, schema = labels()) =>
    issuesOf(input(operator, value), schema).map(({ code }) => code)
  const operators = ['includesAny', 'includesAll', 'includesNone']

  it('exist only on a choice field that lists them', () => {
    for (const operator of operators) {
      expect(codes(operator, ['bug'])).toEqual([])
      expect(
        codes(operator, ['bug'], labels({ operators: undefined })),
      ).toEqual(['operator-incompatible'])
    }
    const text = [
      {
        id: 'labels',
        label: 'Labels',
        type: 'text',
        operators: ['contains', 'includesAny'],
      },
    ] as unknown as readonly GhostQueryField[]
    expect(analyzeQueryFields(text).byId.get('labels')?.operators).toEqual([
      'contains',
    ])
  })

  it('take a non-empty list of options, without repeats', () => {
    for (const operator of operators) {
      expect(codes(operator, [])).toEqual(['value-required'])
      expect(codes(operator, 'bug')).toEqual(['value-invalid'])
      expect(codes(operator, ['bug', 'nope'])).toEqual(['value-invalid'])
      expect(codes(operator, ['bug', 'old'])).toEqual(['option-retired'])
      expect(
        validateQueryExpression(input(operator, ['ui', 'bug', 'ui']), labels()),
      ).toMatchObject({
        status: 'valid',
        expression: { root: { children: [{ value: ['ui', 'bug'] }] } },
      })
    }
  })

  it('take unlisted values on a field with partialOptions', () => {
    const schema = labels({ options: [], partialOptions: true })
    expect(codes('includesAny', ['l-1', 'l-2'], schema)).toEqual([])
  })
})
