/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { ghostExamples, ghostExampleSourcePath } from '../../examples/registry'

/*
 * @ghostvue/themes has no query builder recipe, so every themed query
 * builder example carries the same token block for the controls the builder
 * renders itself (Field and Operator selects, Add and Remove buttons, group
 * frames). Each SFC keeps its own copy so the copied source stays
 * self-contained; this keeps the copies identical, so a fix cannot land in
 * one example only.
 */

const themed = ghostExamples.filter(
  (example) =>
    example.id.startsWith('query-builder/') && example.layer === 'themed',
)

const BLOCK_START = '/*\n * Builder-owned controls.'

function sharedBlock(id: string): string {
  const source = readFileSync(
    join(process.cwd(), ghostExampleSourcePath(id)),
    'utf8',
  )
  const style = /<style>([\s\S]*?)<\/style>/.exec(source)?.[1] ?? ''
  const start = style.indexOf(BLOCK_START)
  expect(start).toBeGreaterThanOrEqual(0)
  return style.slice(start)
}

describe('themed query builder example styles', () => {
  it('covers every themed query builder example', () => {
    expect(themed.map((example) => example.id)).toEqual(
      expect.arrayContaining([
        'query-builder/themed-issue-report',
        'query-builder/themed-saved-filters',
        'query-builder/themed-custom-editor',
      ]),
    )
  })

  it.each(themed.map((example) => [example.id]))(
    '%s carries the shared builder-owned control block',
    (id) => {
      expect(sharedBlock(id)).toBe(
        sharedBlock('query-builder/themed-issue-report'),
      )
    },
  )
})
