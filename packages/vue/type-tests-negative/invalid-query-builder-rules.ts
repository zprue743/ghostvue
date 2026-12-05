import type { GhostQueryRule } from '../src/ghost-query-builder'
import { defineQueryFields } from '../src/query-builder-model'

// Each statement below must fail: an operator or value that does not fit the
// field's type (docs/components/query-builder-spec.md §Test plan).
const fields = defineQueryFields([
  { id: 'assignee', label: 'Assignee', type: 'text' },
  { id: 'overdue', label: 'Overdue', type: 'boolean' },
  { id: 'estimate', label: 'Estimate', type: 'number' },
])
type Rule = GhostQueryRule<typeof fields>
const rule = (value: Rule): Rule => value

rule({ kind: 'rule', id: 'a', field: 'assignee', operator: 'equals', value: 1 })
rule({
  kind: 'rule',
  id: 'b',
  field: 'overdue',
  operator: 'isAnyOf',
  value: [],
})
rule({
  kind: 'rule',
  id: 'c',
  field: 'estimate',
  operator: 'equals',
  value: null,
})
defineQueryFields([{ id: 'd', label: 'D', type: 'text', operators: [] }])
defineQueryFields([
  {
    id: 'e',
    label: 'E',
    type: 'choice',
    options: [{ value: 'x', label: 'X' }],
    operators: ['is', 'contains'],
  },
])
