import {
  defineQueryFields,
  matchQueryExpression,
  validateQueryExpression,
} from '@ghostvue/core/query'
import { describe, expect, it } from 'vitest'
import { computed, reactive } from 'vue'

import { parseIsoDate } from './date-picker-value'
import * as ghostvue from './index'

/*
 * What `@ghostvue/vue` needs from the Vue-free query engine: the same
 * functions, tracking of reactive records, and the date picker's date rule.
 * The engine's own rules are tested in packages/core.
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
  { id: 'dueDate', label: 'Due date', type: 'date' },
] as const)

function rule(field: string, operator: string, value?: string) {
  return {
    kind: 'rule',
    id: 'r-1',
    field,
    operator,
    ...(value === undefined ? {} : { value }),
  }
}

function validate(child: ReturnType<typeof rule>) {
  return validateQueryExpression(
    {
      version: 1,
      root: {
        kind: 'group',
        id: 'g-root',
        combinator: 'and',
        not: false,
        children: [child],
      },
    },
    fields,
  )
}

function expression([child]: [ReturnType<typeof rule>]) {
  const result = validate(child)
  if (result.status !== 'valid') throw new Error('expected a valid expression')
  return result.expression
}

it('exports the same function objects as the engine', () => {
  expect(ghostvue.defineQueryFields).toBe(defineQueryFields)
  expect(ghostvue.matchQueryExpression).toBe(matchQueryExpression)
  expect(ghostvue.validateQueryExpression).toBe(validateQueryExpression)
})

describe('matchQueryExpression with reactive records', () => {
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
})

describe('dates', () => {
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
    '٢٠٢٦-١٢-١٠',
  ])('accepts exactly the dates the date picker accepts: %s', (text) => {
    const accepted = validate(rule('dueDate', 'on', text)).status === 'valid'
    expect(accepted).toBe(parseIsoDate(text) !== null)
  })
})
