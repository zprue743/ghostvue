/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { propLiterals } from '../../scripts/lib/prop-literals.js'

describe('propLiterals', () => {
  it.each([
    ["'sm' | 'md'", ["'sm'", "'md'"]],
    ["(boolean | 'mixed')", ['boolean', "'mixed'"]],
    [
      'false | number | null | undefined',
      ['false', 'number', 'null', 'undefined'],
    ],
    ['1 | 2', ['1', '2']],
  ])('lists the members of %s', (type, members) => {
    expect(propLiterals({ type })).toEqual(members)
  })

  it('takes the values behind the name of a type from the manifest', () => {
    expect(
      propLiterals({ type: 'Placement', values: ['top', 2, false, null] }),
    ).toEqual(["'top'", '2', 'false', 'null'])
  })

  // One member that can hold other values makes every literal possible.
  it.each([
    'string',
    "'sm' | string",
    'Size',
    'Item<string>',
    "'sm'[]",
    '`${number}px`',
    '-1 | 1',
    '(value: number) => string',
  ])('does not list the members of %s', (type) => {
    expect(propLiterals({ type })).toBeNull()
  })
})
