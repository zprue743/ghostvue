import {
  defineQueryFields,
  matchQueryExpression,
  resolveQueryPeriod,
  validateQueryExpression,
  type GhostQueryDeepReadonly,
  type GhostQueryExpression,
  type GhostQueryMatchOptions,
  type GhostQueryPeriod,
  type GhostQueryPositiveTextOperator,
} from '../src/index'

import { markUsed } from './mark-used'

/*
 * Compile-time contract for matchQueryExpression
 * (docs/components/query-builder-spec.md §Expression matcher amendment,
 * Evidence). Imported from the package entry so the export itself is
 * checked. Each `@ts-expect-error` fails vue-tsc as an unused directive if the
 * error it guards against stops being reported.
 */

const fields = defineQueryFields([
  {
    id: 'status',
    label: 'Status',
    type: 'choice',
    options: [{ value: 'open', label: 'Open' }],
  },
  { id: 'assignee', label: 'Assignee', type: 'text' },
  { id: 'dueDate', label: 'Due date', type: 'date' },
] as const)
type Fields = typeof fields
type FieldId = 'status' | 'assignee' | 'dueDate'

declare const applied: GhostQueryDeepReadonly<
  GhostQueryExpression<Fields>
> | null

// An interface record type, not only a `Record`, is accepted and inferred.
interface Issue {
  id: string
  status: 'open' | 'closed'
  assignee: string | null
  due?: Date
}
declare const issue: Issue

const plain: boolean = matchQueryExpression(applied, issue)
markUsed(plain)

// getValue receives the inferred record type and the schema's field ids.
matchQueryExpression(applied, issue, {
  getValue: (record, fieldId) => {
    const exact: Issue = record
    const id: FieldId = fieldId
    // @ts-expect-error -- field ids are the schema's, not any string.
    const notAny: 'other' = fieldId
    markUsed(exact, id, notAny)
    return fieldId === 'dueDate'
      ? record.due?.toISOString().slice(0, 10)
      : fieldId === 'status'
        ? record.status
        : record.assignee
  },
})

// compareText receives only the three positive operators.
matchQueryExpression(applied, issue, {
  compareText: (recordText, ruleText, operator) => {
    const positive: 'equals' | 'contains' | 'startsWith' = operator
    // @ts-expect-error -- notEquals is derived, never passed.
    const negative: 'notEquals' = operator
    markUsed(positive, negative)
    return recordText === ruleText
  },
})

const positiveOperators: GhostQueryPositiveTextOperator[] = [
  'equals',
  'contains',
  'startsWith',
]
// @ts-expect-error -- notContains is not a positive text operator.
const notPositive: GhostQueryPositiveTextOperator = 'notContains'
markUsed(positiveOperators, notPositive)

// The options type is usable on its own with a schema and a record type.
const issueOptions: GhostQueryMatchOptions<Fields, Issue> = {
  getValue: (record, fieldId) => {
    const id: FieldId = fieldId
    markUsed(id)
    return record.id
  },
}
markUsed(issueOptions)
matchQueryExpression(applied, issue, issueOptions)

// A getValue written for another record type does not fit.
declare const other: { other: number }
// @ts-expect-error -- getValue must accept the record passed in.
matchQueryExpression(applied, other, issueOptions)

// Without a schema, field ids are plain strings.
declare const untyped: GhostQueryDeepReadonly<GhostQueryExpression> | null
matchQueryExpression(untyped, issue, {
  getValue: (record, fieldId) => {
    const id: string = fieldId
    markUsed(id)
    return record.id
  },
})

// The result of validateQueryExpression can be matched once it is valid.
const result = validateQueryExpression(JSON.parse('{}') as unknown, fields)
if (result.status === 'valid') {
  markUsed(matchQueryExpression(result.expression, issue))
}

// @ts-expect-error -- the record must be an object.
matchQueryExpression(applied, 'GV-101')
// @ts-expect-error -- an expression is required (null is accepted, undefined is not).
matchQueryExpression(undefined, issue)

// A schema that lists `during` gives expressions with it, and the matcher
// takes them (spec §Relative dates).
const dueFields = defineQueryFields([
  {
    id: 'due',
    label: 'Due',
    type: 'date',
    operators: ['on', 'between', 'during', 'isMissing'],
    periods: ['today', 'thisWeek', 'nextWeek', 'thisMonth'],
  },
])
declare const dueApplied: GhostQueryDeepReadonly<
  GhostQueryExpression<typeof dueFields>
> | null
const resolvePeriod = (period: GhostQueryPeriod) =>
  resolveQueryPeriod(period, { today: '2026-12-25', weekStartsOn: 0 })
markUsed(matchQueryExpression(dueApplied, issue, { resolvePeriod }))
const dueOptions: GhostQueryMatchOptions<typeof dueFields, Issue> = {
  resolvePeriod: (period) => {
    const exact: GhostQueryPeriod = period
    return resolvePeriod(exact)
  },
}
matchQueryExpression(dueApplied, issue, dueOptions)
markUsed(dueFields)

// A helper typed for any schema knows the default operators only, so it
// rejects this one until its author adds `during`.
declare function toSql(
  expression: GhostQueryDeepReadonly<GhostQueryExpression>,
): string
if (dueApplied) {
  // @ts-expect-error -- `during` is not a default operator.
  toSql(dueApplied)
}

// The same holds for the list operators.
const labelFields = defineQueryFields([
  {
    id: 'labels',
    label: 'Labels',
    type: 'choice',
    options: [
      { value: 'bug', label: 'Bug' },
      { value: 'ui', label: 'UI' },
    ],
    operators: ['includesAny', 'includesAll', 'includesNone', 'isMissing'],
  },
])
declare const labelsApplied: GhostQueryDeepReadonly<
  GhostQueryExpression<typeof labelFields>
> | null
markUsed(labelFields, matchQueryExpression(labelsApplied, issue))
if (labelsApplied) {
  // @ts-expect-error -- the list operators are not default operators.
  toSql(labelsApplied)
}

// @ts-expect-error -- not a period.
resolveQueryPeriod('someday', { today: '2026-12-25' })
// @ts-expect-error -- the app has to say what today is.
resolveQueryPeriod('today', {})
