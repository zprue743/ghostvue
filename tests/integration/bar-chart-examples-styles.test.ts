/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { ghostExamples, ghostExampleSourcePath } from '../../examples/registry'

/*
 * The bar chart examples are the styled chart that apps without the opt-in
 * recipe copy (docs/components/bar-chart-spec.md). Each SFC carries the same
 * unscoped `bar-chart-demo` block so the shown and copied source stays
 * self-contained. These checks keep the copies identical and keep every
 * `--ghost-*` read in them and in the guide's CSS snippets pointed at a
 * property that a palette or the chart defines. The contrast of the series
 * colors is checked where the `chart.series` tokens are defined
 * (tests/integration/token-contrast.test.ts).
 */

const root = process.cwd()
const barChartExamples = ghostExamples
  // The themed example has no chart CSS; the opt-in recipe styles it.
  .filter(
    (example) =>
      example.id.startsWith('bar-chart/') && example.id !== 'bar-chart/themed',
  )
  .map((example) => [example.id])

function source(id: string): string {
  return readFileSync(join(root, ghostExampleSourcePath(id)), 'utf8')
}

function sharedBlock(id: string): string {
  const blocks = [...source(id).matchAll(/<style>([\s\S]*?)<\/style>/g)]
    .map((match) => match[1] ?? '')
    .filter((block) => block.includes('.bar-chart-demo {'))
  expect(blocks, id).toHaveLength(1)
  return blocks[0] ?? ''
}

function ghostReads(css: string): string[] {
  return [...css.matchAll(/var\(\s*(--ghost-[a-z0-9-]+)/g)].map(
    (match) => match[1] ?? '',
  )
}

const tokens = JSON.parse(
  readFileSync(join(root, 'packages/themes/src/generated/tokens.json'), 'utf8'),
) as { tokens: { cssVar: string }[] }
const chartManifest = JSON.parse(
  readFileSync(
    join(root, 'packages/vue/manifests/ghost-bar-chart.manifest.json'),
    'utf8',
  ),
) as { styling: { cssProperties: { name: string }[] } }
const definedProperties = new Set([
  ...tokens.tokens.map((token) => token.cssVar),
  ...chartManifest.styling.cssProperties.map((property) => property.name),
])
const undefinedReads = (css: string) =>
  ghostReads(css).filter((name) => !definedProperties.has(name))

describe('bar chart example styles', () => {
  it('covers every bar chart example', () => {
    expect(barChartExamples.flat()).toEqual(
      expect.arrayContaining([
        'bar-chart/findings-by-status',
        'bar-chart/severity-rows',
      ]),
    )
  })

  it.each([...barChartExamples.flat(), 'line-chart/linked-charts'])(
    '%s carries the shared block unchanged',
    (id) => {
      expect(sharedBlock(id)).toBe(sharedBlock('bar-chart/findings-by-status'))
    },
  )

  it.each(barChartExamples)(
    '%s reads only defined --ghost-* properties',
    (id) => {
      expect(undefinedReads(source(id))).toEqual([])
    },
  )

  it('defaults each series color to its chart.series token', () => {
    const block = sharedBlock('bar-chart/findings-by-status')
    for (const index of ['0', '1', '2', '3']) {
      expect(block).toMatch(
        new RegExp(
          `--bar-chart-demo-series-${index}:\\s*var\\(\\s*--ghost-chart-series-${index},`,
        ),
      )
    }
  })

  it("the guide's CSS snippets read only defined --ghost-* properties", () => {
    const guide = readFileSync(
      join(root, 'docs/components/bar-chart.md'),
      'utf8',
    )
    const css = [...guide.matchAll(/```css\n([\s\S]*?)```/g)]
      .map((match) => match[1] ?? '')
      .join('\n')
    expect(ghostReads(css).length).toBeGreaterThan(0)
    expect(undefinedReads(css)).toEqual([])
  })
})
