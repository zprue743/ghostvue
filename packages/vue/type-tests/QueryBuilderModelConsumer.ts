import type {
  GhostQueryApplyEvent,
  GhostQueryDraftValueFor,
  GhostQueryExpression,
  GhostQueryField,
  GhostQueryRule,
} from '../src/ghost-query-builder'
import {
  defineQueryFields,
  validateQueryExpression,
} from '../src/query-builder-model'
import { useGhostQueryBuilder } from '../src/use-ghost-query-builder'

import { markUsed } from './mark-used'

/*
 * Compile-time contract for the query builder expression model
 * (docs/components/query-builder-spec.md §Test plan, "Type tests"). Each
 * `@ts-expect-error` fails vue-tsc as an unused directive if the error it
 * guards against stops being reported.
 * type-tests-negative/invalid-query-builder-rules.ts repeats the core
 * rejections as a harness-checked negative fixture.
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
  { id: 'assignee', label: 'Assignee', type: 'text', editor: 'person' },
  { id: 'estimate', label: 'Estimate', type: 'number', min: 0 },
  { id: 'dueDate', label: 'Due date', type: 'date' },
  {
    id: 'severity',
    label: 'Severity',
    type: 'choice',
    retired: true,
    options: [],
  },
  {
    id: 'state',
    label: 'State',
    type: 'choice',
    options: [{ value: 'on', label: 'On' }],
    operators: ['is', 'isMissing'],
  },
] as const)

type Fields = typeof fields
type Rule = GhostQueryRule<Fields>

// defineQueryFields keeps literal ids.
const fieldId:
  | 'status'
  | 'priority'
  | 'overdue'
  | 'assignee'
  | 'estimate'
  | 'dueDate'
  | 'severity'
  | 'state' = fields[0].id
markUsed(fieldId)

// --- Rules narrow by field, then by operator --------------------------------

declare const rule: Rule
if (rule.field === 'priority') {
  if (rule.operator === 'is') {
    const value: 'low' | 'normal' | 'high' = rule.value
    markUsed(value)
  } else if (rule.operator === 'isAnyOf') {
    const values: readonly ('low' | 'normal' | 'high')[] = rule.value
    markUsed(values)
  } else if (rule.operator === 'isMissing') {
    // @ts-expect-error a presence rule has no value key
    markUsed(rule.value)
  }
  // @ts-expect-error choice fields have no text operators
  markUsed(rule.operator === 'contains')
}
if (rule.field === 'dueDate' && rule.operator === 'between') {
  const range: { start: string; end: string } = rule.value
  markUsed(range)
}
if (rule.field === 'state') {
  // The field's own operator list narrows the operator union.
  const operator: 'is' | 'isMissing' = rule.operator
  markUsed(operator)
}

const rules: Rule[] = [
  { kind: 'rule', id: 'a', field: 'status', operator: 'is', value: 'open' },
  {
    kind: 'rule',
    id: 'b',
    field: 'priority',
    operator: 'isAnyOf',
    value: ['high', 'low'],
  },
  { kind: 'rule', id: 'c', field: 'overdue', operator: 'is', value: false },
  { kind: 'rule', id: 'd', field: 'assignee', operator: 'isEmpty' },
  {
    kind: 'rule',
    id: 'e',
    field: 'estimate',
    operator: 'between',
    value: { min: 0, max: 3 },
  },
  { kind: 'rule', id: 'f', field: 'priority', operator: 'isMissing' },
  // @ts-expect-error a number value on a text field
  { kind: 'rule', id: 'g', field: 'assignee', operator: 'equals', value: 1 },
  // @ts-expect-error isAnyOf is not a boolean operator
  {
    kind: 'rule',
    id: 'h',
    field: 'overdue',
    operator: 'isAnyOf',
    value: [true],
  },
  // @ts-expect-error null is never a value; missing is an operator
  { kind: 'rule', id: 'i', field: 'estimate', operator: 'equals', value: null },
  // @ts-expect-error a value-taking operator requires value
  { kind: 'rule', id: 'j', field: 'priority', operator: 'is' },
  // @ts-expect-error not an option of the field
  { kind: 'rule', id: 'k', field: 'priority', operator: 'is', value: 'urgent' },
  // @ts-expect-error isAnyOf needs a non-empty list
  { kind: 'rule', id: 'l', field: 'priority', operator: 'isAnyOf', value: [] },
  // @ts-expect-error a retired field has no rules
  { kind: 'rule', id: 'm', field: 'severity', operator: 'isMissing' },
  // @ts-expect-error excluded by the field's operators list
  { kind: 'rule', id: 'n', field: 'state', operator: 'isNot', value: 'on' },
]
markUsed(rules)

// --- Field schema rejections --------------------------------------------------

defineQueryFields([
  // @ts-expect-error an empty operators list
  { id: 'a', label: 'A', type: 'text', operators: [] },
])
defineQueryFields([
  {
    id: 'b',
    label: 'B',
    type: 'choice',
    options: [{ value: 'x', label: 'X' }],
    // @ts-expect-error contains is not a choice operator
    operators: ['is', 'contains'],
  },
])

// An active choice field with `options: []` accepts no rule at all.
const optionless = defineQueryFields([
  { id: 'empty', label: 'Empty', type: 'choice', options: [] },
] as const)
// @ts-expect-error no value-taking rule without value
const noValue: GhostQueryRule<typeof optionless> = {
  kind: 'rule',
  id: 'a',
  field: 'empty',
  operator: 'is',
}
// @ts-expect-error no value-taking rule with a value
const withValue: GhostQueryRule<typeof optionless> = {
  kind: 'rule',
  id: 'b',
  field: 'empty',
  operator: 'is',
  value: 'x',
}
// @ts-expect-error not even a presence rule
const presence: GhostQueryRule<typeof optionless> = {
  kind: 'rule',
  id: 'c',
  field: 'empty',
  operator: 'isMissing',
}
markUsed(optionless, noValue, withValue, presence)

// With `partialOptions`, `options` lists only the choices known so far. Any
// string is a value, also while the list is empty.
const peopleFields = defineQueryFields([
  {
    id: 'assignee',
    label: 'Assignee',
    type: 'choice',
    partialOptions: true,
    options: [],
  },
  {
    id: 'project',
    label: 'Project',
    type: 'choice',
    partialOptions: true,
    options: [{ value: 'p-1', label: 'Website' }],
    operators: ['isAnyOf'],
  },
] as const)
const unlisted: GhostQueryRule<typeof peopleFields> = {
  kind: 'rule',
  id: 'a',
  field: 'assignee',
  operator: 'is',
  value: 'u-7',
}
const unlistedMany: GhostQueryRule<typeof peopleFields> = {
  kind: 'rule',
  id: 'b',
  field: 'project',
  operator: 'isAnyOf',
  value: ['p-1', 'p-9'],
}
const unlistedDraft: GhostQueryDraftValueFor<typeof peopleFields, 'assignee'> =
  'u-7'
const notText: GhostQueryRule<typeof peopleFields> = {
  kind: 'rule',
  id: 'c',
  field: 'assignee',
  operator: 'is',
  // @ts-expect-error a value is still a string
  value: 7,
}
markUsed(peopleFields, unlisted, unlistedMany, unlistedDraft, notText)

defineQueryFields([
  {
    id: 'owner',
    label: 'Owner',
    type: 'choice',
    // @ts-expect-error partialOptions is a flag
    partialOptions: 'yes',
    options: [],
  },
])

// --- Draft values an editor may propose, keyed by field -----------------------

const priorityList: GhostQueryDraftValueFor<Fields, 'priority'> = ['high']
// @ts-expect-error not a priority option
const priorityBad: GhostQueryDraftValueFor<Fields, 'priority'> = 'urgent'
const halfRange: GhostQueryDraftValueFor<Fields, 'dueDate'> = {
  start: '2026-12-01',
  end: null,
}
const numberRange: GhostQueryDraftValueFor<Fields, 'dueDate'> = {
  // @ts-expect-error a number range on a date field
  min: 1,
  max: 2,
}
// @ts-expect-error a text field takes strings only
const textNumber: GhostQueryDraftValueFor<Fields, 'assignee'> = 123
// @ts-expect-error editors never propose a stored value
const stored: GhostQueryDraftValueFor<Fields, 'assignee'> = {
  kind: 'stored',
  raw: 'x',
}
markUsed(priorityList, priorityBad, halfRange, numberRange, textNumber, stored)

// --- Read-only snapshots ------------------------------------------------------

const builder = useGhostQueryBuilder({
  fields,
  onApply: (event: GhostQueryApplyEvent<Fields>) => {
    // @ts-expect-error the payload is read-only
    event.expression.root.not = true
  },
})
const draft = builder.draft.value
// @ts-expect-error draft nodes are read-only
draft.root.not = true
const draftChild = draft.root.children[0]
if (draftChild?.kind === 'rule') {
  // @ts-expect-error a rule's field is read-only
  draftChild.field = 'status'
  const value = draftChild.value
  if (value && typeof value === 'object' && 'start' in value) {
    // @ts-expect-error a date range end is read-only
    value.start = '2026-01-01'
  }
}
// @ts-expect-error draft children are a read-only list
draft.root.children[0] = draft.root
// @ts-expect-error the ref is read-only; edit through the methods
builder.draft.value = draft

const applied = builder.applied.value
if (applied) {
  // @ts-expect-error applied nodes are read-only
  applied.root.combinator = 'or'
  // A read-only applied expression still passes where an expression is expected.
  const plain: GhostQueryExpression<Fields> = applied
  markUsed(plain)
  const first = applied.root.children[0]
  if (
    first?.kind === 'rule' &&
    first.field === 'estimate' &&
    first.operator === 'between'
  ) {
    const max: number = first.value.max
    markUsed(max)
  }
}

const result = builder.apply()
if (result.ok) {
  const revision: number = result.revision
  // @ts-expect-error the applied expression is read-only
  result.expression.version = 1
  markUsed(revision)
}

// validateQueryExpression narrows by the schema it is given.
const validated = validateQueryExpression(JSON.parse('{}') as unknown, fields)
if (validated.status === 'valid') {
  const narrowed: GhostQueryExpression<Fields> = validated.expression
  markUsed(narrowed)
} else if (validated.status === 'needs-repair') {
  markUsed(validated.issues[0].code)
} else {
  const reason: 'malformed' | 'unsupported-version' | 'duplicate-id' =
    validated.reason
  markUsed(reason)
}

// Untyped schemas use the default, string-keyed types.
declare const loaded: readonly GhostQueryField[]
const loose = useGhostQueryBuilder({ fields: loaded })
const looseApplied = loose.applied.value
if (looseApplied) {
  const field: string =
    looseApplied.root.children.map((child) => child.id)[0] ?? ''
  markUsed(field)
}

// `during` exists only where a field lists it, and takes a period.
const periodFields = defineQueryFields([
  {
    id: 'due',
    label: 'Due',
    type: 'date',
    operators: ['on', 'during'],
    periods: ['today', 'thisWeek'],
  },
  { id: 'created', label: 'Created', type: 'date' },
])
const dueThisWeek: GhostQueryRule<typeof periodFields> = {
  kind: 'rule',
  id: 'a',
  field: 'due',
  operator: 'during',
  // A saved period that the field no longer offers stays valid.
  value: 'lastYear',
}
const dueOnPeriod: GhostQueryRule<typeof periodFields> = {
  kind: 'rule',
  id: 'b',
  field: 'due',
  operator: 'during',
  // @ts-expect-error a date is not a period
  value: '2026-12-25',
}
// @ts-expect-error the field does not list `during`
const createdDuring: GhostQueryRule<typeof periodFields> = {
  kind: 'rule',
  id: 'c',
  field: 'created',
  operator: 'during',
  value: 'today',
}
markUsed(periodFields, dueThisWeek, dueOnPeriod, createdDuring)

defineQueryFields([
  {
    id: 'due',
    label: 'Due',
    type: 'date',
    // @ts-expect-error not a period
    periods: ['someday'],
  },
])

// The list operators exist only where a choice field lists them, and take a
// non-empty list of its options.
const labelFields = defineQueryFields([
  {
    id: 'labels',
    label: 'Labels',
    type: 'choice',
    options: [
      { value: 'bug', label: 'Bug' },
      { value: 'ui', label: 'UI' },
    ],
    operators: ['includesAny', 'includesNone'],
  },
])
const includesBug: GhostQueryRule<typeof labelFields> = {
  kind: 'rule',
  id: 'a',
  field: 'labels',
  operator: 'includesAny',
  value: ['bug'],
}
const includesNothing: GhostQueryRule<typeof labelFields> = {
  kind: 'rule',
  id: 'b',
  field: 'labels',
  operator: 'includesNone',
  // @ts-expect-error the list needs a value
  value: [],
}
const includesUnknown: GhostQueryRule<typeof labelFields> = {
  kind: 'rule',
  id: 'c',
  field: 'labels',
  operator: 'includesAny',
  // @ts-expect-error not an option of the field
  value: ['nope'],
}
markUsed(labelFields, includesBug, includesNothing, includesUnknown)

defineQueryFields([
  // @ts-expect-error only choice fields have the list operators
  {
    id: 'title',
    label: 'Title',
    type: 'text',
    operators: ['includesAny'],
  },
])
