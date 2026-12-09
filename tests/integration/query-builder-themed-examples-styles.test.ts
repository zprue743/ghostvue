/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { ghostExamples, ghostExampleSourcePath } from '../../examples/registry'

/*
 * Every themed query builder example takes the builder's layout from the
 * opt-in `recipes/query-builder.css` and carries no CSS of its own for the
 * builder's parts. What remains shared is the block that paints the Field
 * and Operator lists, which are portaled outside an example's theme scope;
 * each SFC keeps its own copy so the copied source stays self-contained, and
 * this keeps the copies identical, so a fix cannot land in one example only.
 */

const themed = ghostExamples.filter(
  (example) =>
    example.id.startsWith('query-builder/') && example.layer === 'themed',
)

const BLOCK_START = '/*\n * The Field, Operator and built-in choice lists'

function source(id: string): string {
  return readFileSync(join(process.cwd(), ghostExampleSourcePath(id)), 'utf8')
}

function sharedBlock(id: string): string {
  const style = /<style>([\s\S]*?)<\/style>/.exec(source(id))?.[1] ?? ''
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
    '%s carries the shared builder layout block',
    (id) => {
      expect(sharedBlock(id)).toBe(
        sharedBlock('query-builder/themed-issue-report'),
      )
    },
  )

  it.each(themed.map((example) => [example.id]))(
    '%s imports the recipe and leaves the builder parts to it',
    (id) => {
      const sfc = source(id)
      expect(sfc).toContain(
        "import '@ghostvue/themes/recipes/query-builder.css'",
      )
      const style = /<style>([\s\S]*?)<\/style>/.exec(sfc)?.[1] ?? ''
      expect(style).not.toMatch(/\.ghost-query-builder(?![\w-])|\[data-part=/)
    },
  )
})
