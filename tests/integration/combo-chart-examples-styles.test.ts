/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { ghostExamples, ghostExampleSourcePath } from '../../examples/registry'

/*
 * Every combo chart example carries the same unscoped `combo-chart-demo` block, so
 * any of them can be copied into an app. This keeps the copies identical. The two
 * linked charts use the stylesheets of the themes package instead.
 */
it('the combo chart examples carry one style block', () => {
  const blocks = ghostExamples
    .filter(
      (example) =>
        example.id.startsWith('combo-chart/') &&
        example.id !== 'combo-chart/two-charts',
    )
    .map((example) => {
      const file = join(process.cwd(), ghostExampleSourcePath(example.id))
      return /<style>([\s\S]*?)<\/style>/.exec(readFileSync(file, 'utf8'))?.[1]
    })
  expect(blocks.length).toBeGreaterThan(1)
  expect(blocks[0]).toContain('.combo-chart-demo {')
  expect(new Set(blocks).size).toBe(1)
})
