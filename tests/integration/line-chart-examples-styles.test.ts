/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { ghostExamples, ghostExampleSourcePath } from '../../examples/registry'
import { compileThemeTokens } from '../../packages/themes/scripts/lib/compile-tokens.js'
import {
  defineTheme,
  FLAGSHIP_THEME_INPUTS,
} from '../../packages/themes/scripts/lib/define-theme.js'
import { wcagContrastRatio } from '../support/wcag-contrast'

/*
 * The line chart examples are the styled chart apps copy (themed recipe
 * decision, step 1, in docs/components/line-chart-spec.md). Each SFC carries
 * the same unscoped `line-chart-demo` block so the shown and copied source
 * stays self-contained. These checks keep the copies identical, keep every
 * `--ghost-*` read in them and in the guide's CSS snippets pointed at a
 * property a palette or the chart defines, and record the contrast of the
 * four default series colors in every flagship palette and mode.
 */

const root = process.cwd()
const lineChartExamples = ghostExamples.filter((example) =>
  example.id.startsWith('line-chart/'),
)

function source(id: string): string {
  return readFileSync(join(root, ghostExampleSourcePath(id)), 'utf8')
}

function sharedBlock(id: string): string {
  const blocks = [...source(id).matchAll(/<style>([\s\S]*?)<\/style>/g)]
    .map((match) => match[1] ?? '')
    .filter((block) => block.includes('.line-chart-demo {'))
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
    join(root, 'packages/vue/manifests/ghost-line-chart.manifest.json'),
    'utf8',
  ),
) as { styling: { cssProperties: { name: string }[] } }
const definedProperties = new Set([
  ...tokens.tokens.map((token) => token.cssVar),
  ...chartManifest.styling.cssProperties.map((property) => property.name),
])

// Series N's default: `--line-chart-demo-series-N: var(--ghost-x, fallback)`.
function seriesDefaults(css: string): string[] {
  const defaults = [
    ...css.matchAll(
      /--line-chart-demo-series-(\d):\s*var\((--ghost-[a-z0-9-]+),/g,
    ),
  ].map((match) => ({ index: Number(match[1]), token: match[2] ?? '' }))
  expect(defaults.map((entry) => entry.index)).toEqual([0, 1, 2, 3])
  return defaults.map((entry) => entry.token)
}

describe('line chart example styles', () => {
  it('covers every line chart example', () => {
    expect(lineChartExamples.map((example) => example.id)).toEqual(
      expect.arrayContaining([
        'line-chart/read-only',
        'line-chart/weekly-closures',
      ]),
    )
  })

  it.each(lineChartExamples.map((example) => [example.id]))(
    '%s carries the shared block unchanged',
    (id) => {
      expect(sharedBlock(id)).toBe(sharedBlock('line-chart/read-only'))
    },
  )

  it.each(lineChartExamples.map((example) => [example.id]))(
    '%s reads only defined --ghost-* properties',
    (id) => {
      const undefinedReads = ghostReads(source(id)).filter(
        (name) => !definedProperties.has(name),
      )
      expect(undefinedReads).toEqual([])
    },
  )

  it("the guide's CSS snippets read only defined --ghost-* properties", () => {
    const guide = readFileSync(
      join(root, 'docs/components/line-chart.md'),
      'utf8',
    )
    const fences = [...guide.matchAll(/```css\n([\s\S]*?)```/g)].map(
      (match) => match[1] ?? '',
    )
    const reads = fences.flatMap(ghostReads)
    expect(reads.length).toBeGreaterThan(0)
    expect(reads.filter((name) => !definedProperties.has(name))).toEqual([])
  })

  it('series defaults reach 3:1 against surface.bg in every flagship palette and mode; neighbors are recorded', async () => {
    const defaults = seriesDefaults(sharedBlock('line-chart/read-only'))
    const compiled = await compileThemeTokens(
      resolve(root, 'packages/themes/tokens'),
    )
    const catalogs = [
      { name: 'default', tokens: compiled.tokens },
      ...FLAGSHIP_THEME_INPUTS.map((input) => ({
        name: input.name,
        tokens: defineTheme(input).tokens,
      })),
    ]

    // Series 4 to 7 reuse colors 0 to 3, so series 3 also sits next to
    // series 0 again.
    const neighbors = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ] as const
    const unseparated: Record<string, string[]> = {}

    for (const catalog of catalogs) {
      for (const mode of ['light', 'dark'] as const) {
        const label = `${catalog.name} ${mode}`
        const byCssVar = new Map(
          catalog.tokens.map((token) => [token.cssVar, token.value[mode]]),
        )
        const surface = byCssVar.get('--ghost-surface-bg') ?? ''
        expect(surface, `${label} surface.bg`).toMatch(/^#[0-9a-f]{6}$/i)
        const colors = defaults.map((token) => byCssVar.get(token) ?? '')

        colors.forEach((color, index) => {
          expect(color, `${label} ${defaults[index] ?? ''}`).toMatch(
            /^#[0-9a-f]{6}$/i,
          )
          expect(
            wcagContrastRatio(color, surface),
            `${label} series ${String(index)} vs surface.bg`,
          ).toBeGreaterThanOrEqual(3)
        })

        unseparated[label] = neighbors
          .filter(
            ([a, b]) => wcagContrastRatio(colors[a] ?? '', colors[b] ?? '') < 3,
          )
          .map(([a, b]) => `${String(a)}/${String(b)}`)
      }
    }

    // The semantic tokens cannot separate neighboring series by 3:1: the
    // status text tones are close in luminance in every palette, and only
    // mono's near-black primary clears 3:1 against warning in light mode.
    // Each series' marker shape and dash pattern carry these pairs. A token
    // change that moves this record should update the guide's note too.
    const all = ['0/1', '1/2', '2/3', '3/0']
    expect(unseparated).toEqual({
      'default light': all,
      'default dark': all,
      'calm light': all,
      'calm dark': all,
      'vibrant light': all,
      'vibrant dark': all,
      'mono light': ['1/2', '2/3', '3/0'],
      'mono dark': all,
    })
  })
})
