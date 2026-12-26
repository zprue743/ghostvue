/**
 * Prints what a package's query functions answer for one set of inputs. The
 * smoke test runs it with `@ghostvue/core/query` on a server without Vue and
 * with `@ghostvue/vue` in the Vite consumer, and requires the same output.
 *
 *   node query-cases.mjs @ghostvue/core/query
 */
const {
  defineQueryFields,
  matchQueryExpression,
  resolveQueryPeriod,
  validateQueryExpression,
} = await import(process.argv[2])

const fields = defineQueryFields([
  {
    id: 'status',
    label: 'Status',
    type: 'choice',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'parked', label: 'Parked', retired: true },
    ],
  },
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'estimate', label: 'Estimate', type: 'number', min: 0 },
  {
    id: 'due',
    label: 'Due',
    type: 'date',
    operators: ['on', 'before', 'during'],
  },
])

const rule = (id, field, operator, value) => ({
  kind: 'rule',
  id,
  field,
  operator,
  ...(value === undefined ? {} : { value }),
})
const group = (id, combinator, children, not = false) => ({
  kind: 'group',
  id,
  combinator,
  not,
  children,
})
const filter = (...children) => ({
  version: 1,
  root: group('root', 'and', children),
})

const inputs = {
  empty: filter(),
  nested: filter(
    rule('a', 'status', 'is', 'open'),
    group('b', 'or', [
      rule('c', 'title', 'contains', 'CRASH'),
      group('d', 'and', [rule('e', 'estimate', 'between', { min: 1, max: 5 })]),
    ]),
  ),
  negated: filter(
    group('a', 'or', [rule('b', 'due', 'before', '2026-03-01')], true),
  ),
  relativeDate: filter(rule('a', 'due', 'during', 'lastMonth')),
  missing: filter(rule('a', 'title', 'isMissing')),
  retiredChoice: filter(rule('a', 'status', 'is', 'parked')),
  impossibleDate: filter(rule('a', 'due', 'on', '2026-02-30')),
  unknownField: filter(rule('a', 'team', 'is', 'web')),
  duplicateIds: filter(
    rule('a', 'title', 'isEmpty'),
    rule('a', 'title', 'isEmpty'),
  ),
  futureVersion: { version: 2, root: null },
  null: null,
}

const records = [
  { id: 1, status: 'open', title: 'Crash on save', estimate: 8 },
  { id: 2, status: 'open', title: null, estimate: 3, due: '2026-02-28' },
  { id: 3, status: 'closed', title: '', estimate: '3', due: '2026-03-01' },
  { id: 4 },
]

const options = {
  resolvePeriod: (period) =>
    resolveQueryPeriod(period, { today: '2026-03-09' }),
}

const answers = {}
for (const [name, input] of Object.entries(inputs)) {
  const result = validateQueryExpression(input, fields)
  answers[name] = {
    result,
    matches:
      result.status === 'valid'
        ? records
            .filter((record) =>
              matchQueryExpression(result.expression, record, options),
            )
            .map(({ id }) => id)
        : null,
  }
}
answers.noExpression = records.filter((record) =>
  matchQueryExpression(null, record),
).length

console.log(JSON.stringify(answers))
