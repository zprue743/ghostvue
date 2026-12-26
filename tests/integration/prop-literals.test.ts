/** @vitest-environment node */

import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  propLiterals,
  readTypeAliases,
  type TypeAliases,
} from '../../scripts/lib/prop-literals.js'

describe('propLiterals', () => {
  let directory: string
  let aliases: TypeAliases

  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), 'ghostvue-prop-literals-'))
    const files = {
      'sizes.ts': `export type Size = 'sm' | 'md'
export type Wide =
  | Size
  | 'lg'

export type Free = Size | (string & {})
export type Item<T> = T | 'none'
export type Shared = 'a'
`,
      'Part.vue': `<script setup lang="ts">
export type Side = 'start' | 'end'
export type Shared = 'b'
</script>
`,
      'sizes.test.ts': "export type Size = 'from a test'\n",
    }
    await Promise.all(
      Object.entries(files).map(([name, text]) =>
        writeFile(join(directory, name), text),
      ),
    )
    aliases = await readTypeAliases([directory, join(directory, 'missing')])
  })

  afterAll(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it.each([
    ["'sm' | 'md'", ["'sm'", "'md'"]],
    ["(boolean | 'mixed')", ['boolean', "'mixed'"]],
    [
      'false | number | null | undefined',
      ['false', 'number', 'null', 'undefined'],
    ],
    ['1 | 2', ['1', '2']],
    ['Wide', ["'sm'", "'md'", "'lg'"]],
    ["Side | 'both'", ["'start'", "'end'", "'both'"]],
  ])('lists the members of %s', (type, members) => {
    expect(propLiterals(type, aliases)).toEqual(members)
  })

  // One member that can hold other values makes every literal possible.
  it.each([
    'string',
    "'sm' | string",
    'Free',
    'Item<string>',
    'Item',
    'Shared',
    'Unknown',
    "'sm'[]",
    '`${number}px`',
    '-1 | 1',
    '(value: number) => string',
  ])('does not list the members of %s', (type) => {
    expect(propLiterals(type, aliases)).toBeNull()
  })
})
