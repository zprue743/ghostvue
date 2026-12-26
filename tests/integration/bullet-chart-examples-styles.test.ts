/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { ghostExamples, ghostExampleSourcePath } from '../../examples/registry'

/*
 * Every bullet chart example carries the same unscoped `bullet-chart-demo`
 * block, so any of them can be copied into an app. This keeps the copies
 * identical.
 */
it('the bullet chart examples carry one style block', () => {
  const blocks = ghostExamples
    .filter((example) => example.id.startsWith('bullet-chart/'))
    .map((example) => {
      const file = join(process.cwd(), ghostExampleSourcePath(example.id))
      return /<style>([\s\S]*?)<\/style>/.exec(readFileSync(file, 'utf8'))?.[1]
    })
  expect(blocks.length).toBeGreaterThan(1)
  expect(blocks[0]).toContain('.bullet-chart-demo {')
  expect(new Set(blocks).size).toBe(1)
})
