import type {
  GhostQueryApplyEvent,
  GhostQueryBuilderExposed,
  GhostQueryExpression,
  GhostQueryItemActionsSlotProps,
  GhostQueryValueSlotProps,
} from '../src'
import { defineQueryFields } from '../src'

import { markUsed } from './mark-used'

/*
 * Compile-time contract for GhostQueryBuilder's `value` and `item-actions`
 * slots and template ref (docs/components/query-builder-spec.md §Test plan, "Type tests"). Each
 * `@ts-expect-error` fails vue-tsc as an unused directive if the error it
 * guards against stops being reported.
 */

const fields = defineQueryFields([
  {
    id: 'priority',
    label: 'Priority',
    type: 'choice',
    options: [
      { value: 'low', label: 'Low' },
      { value: 'high', label: 'High' },
    ],
  },
  { id: 'assignee', label: 'Assignee', type: 'text', editor: 'person' },
  { id: 'dueDate', label: 'Due date', type: 'date' },
  { id: 'estimate', label: 'Estimate', type: 'number' },
] as const)
type Fields = typeof fields
markUsed(fields)

export function editor(slot: GhostQueryValueSlotProps<Fields>): void {
  // Checking `fieldId` narrows `field`, `value` and `setValue` together.
  if (slot.fieldId === 'assignee') {
    const editorKey: 'person' = slot.field.editor
    slot.setValue('ana')
    slot.setValue(undefined)
    // @ts-expect-error a number is not a text value
    slot.setValue(123)
    markUsed(editorKey)
  }
  if (slot.fieldId === 'priority') {
    slot.setValue('high')
    slot.setValue(['high'])
    // @ts-expect-error not an option of the field
    slot.setValue('urgent')
  }
  if (slot.fieldType === 'date') {
    slot.setValue({ start: '2026-12-01', end: null })
    // @ts-expect-error a number range is not a date value
    slot.setValue({ min: 1, max: 2 })
  }
  if (slot.fieldId === 'estimate') {
    slot.setValue({ min: 1, max: null })
    // @ts-expect-error editors never propose a stored value
    slot.setValue({ kind: 'stored', raw: 'abc' })
  }
  // Every value can be a restored stored value or absent.
  const value = slot.value
  if (value !== undefined && typeof value === 'object' && 'kind' in value) {
    const raw: unknown = value.raw
    markUsed(raw)
  }
  // @ts-expect-error the slot's rule is read-only
  slot.rule.field = 'priority'
  slot.controlProps['aria-labelledby'].toUpperCase()
  slot.setPending(null)
}

export function itemActions(slot: GhostQueryItemActionsSlotProps): void {
  slot.move(-1)
  // @ts-expect-error one place up or down at a time
  slot.move(2)
  // @ts-expect-error the target groups are read-only
  slot.groups[0] = { id: 'root', name: 'Top level' }
  for (const group of slot.groups) slot.moveTo(group.id)
}

export function exposedState(builder: GhostQueryBuilderExposed<Fields>): void {
  // @ts-expect-error the exposed draft is read-only
  builder.draft.root.not = true
  // @ts-expect-error draft children are a read-only list
  builder.draft.root.children[0] = builder.draft.root
  const applied = builder.applied
  if (applied) {
    const expression: GhostQueryExpression<Fields> = applied
    // @ts-expect-error the applied expression is read-only
    applied.root.combinator = 'or'
    for (const child of applied.root.children) {
      if (child.kind === 'rule' && child.field === 'priority') {
        if (child.operator === 'is') {
          const choice: 'low' | 'high' = child.value
          markUsed(choice)
        }
      }
    }
    markUsed(expression)
  }
  const result = builder.apply({ focus: false })
  if (result.ok) {
    const revision: number = result.revision
    markUsed(revision)
  }
  markUsed(builder.restore({}, { apply: true }))
}

export function onApply(event: GhostQueryApplyEvent<Fields>): void {
  const first = event.expression.root.children[0]
  if (first?.kind === 'rule' && first.field === 'dueDate') {
    if (first.operator === 'between') {
      // @ts-expect-error a date range in the payload is read-only
      first.value.start = '2026-01-01'
    }
  }
}
