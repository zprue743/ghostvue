/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { ghostExamples, ghostExampleSourcePath } from '../../examples/registry'

/*
 * Every scatter chart example carries the same unscoped `scatter-chart-demo` block, so
 * any of them can be copied into an app. This keeps the copies identical.
 */
it('the scatter chart examples carry one style block', () => {
  const blocks = ghostExamples
    .filter((example) => example.id.startsWith('scatter-chart/'))
    .map((example) => {
      const file = join(process.cwd(), ghostExampleSourcePath(example.id))
      return /<style>([\s\S]*?)<\/style>/.exec(readFileSync(file, 'utf8'))?.[1]
    })
  expect(blocks.length).toBeGreaterThan(1)
  expect(blocks[0]).toContain('.scatter-chart-demo {')
  expect(new Set(blocks).size).toBe(1)
})
