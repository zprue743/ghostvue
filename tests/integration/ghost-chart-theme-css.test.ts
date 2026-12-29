/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

/*
 * Static guarantees of the opt-in chart recipes
 * (docs/components/line-chart-spec.md#line-chart-themed-recipe-amendment and
 * #chart-recipes-amendment) that screenshots cannot show: they live in the `ghostvue-theme` layer, every
 * selector has zero specificity and starts at a theme scope, the app's size
 * properties are read but never declared, colors come from semantic tokens
 * (system colors only under forced colors), insets are logical, and every part
 * and state they select is a documented hook. Rendering, the cascade against
 * consumer CSS, axe and contrast are covered in tests/e2e/chart-recipe.spec.ts.
 */

interface Block {
  prelude: string
  ancestors: string[]
  declarations: string[]
}

function blocks(source: string): Block[] {
  const result: Block[] = []
  const stack: Block[] = []
  let buffer = ''
  for (const char of source) {
    if (char === '{') {
      const block: Block = {
        prelude: buffer.trim().replace(/\s+/g, ' '),
        ancestors: stack.map((entry) => entry.prelude),
        declarations: [],
      }
      stack.push(block)
      result.push(block)
      buffer = ''
    } else if (char === '}') {
      if (buffer.trim()) stack.at(-1)?.declarations.push(buffer.trim())
      stack.pop()
      buffer = ''
    } else if (char === ';' && stack.length > 0) {
      stack.at(-1)?.declarations.push(buffer.trim().replace(/\s+/g, ' '))
      buffer = ''
    } else {
      buffer += char
    }
  }
  return result
}

function splitSelectorList(list: string): string[] {
  const parts: string[] = []
  let depth = 0
  let current = ''
  for (const char of list) {
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    if (char === ',' && depth === 0) {
      parts.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  if (current.trim()) parts.push(current.trim())
  return parts
}

interface Manifest {
  styling: Record<'parts' | 'states' | 'attributes', { name: string }[]>
}

const read = (file: string) =>
  readFileSync(resolve(process.cwd(), file), 'utf8')

const SERIES = ['line', 'bar', 'combo', 'scatter', 'bullet', 'pie']
const sizes: Record<string, string[]> = {
  'line-chart': ['--ghost-line-chart-plot-height'],
  'bar-chart': ['--ghost-bar-chart-plot-height', '--ghost-bar-chart-rows'],
  'combo-chart': ['--ghost-combo-chart-plot-height'],
  'scatter-chart': ['--ghost-scatter-chart-plot-height'],
  'bullet-chart': ['--ghost-bullet-chart-bar-height'],
  'pie-chart': ['--ghost-pie-chart-size'],
  heatmap: [],
  sparkline: ['--ghost-sparkline-width', '--ghost-sparkline-height'],
}

it('covers every chart recipe', () => {
  const { themesOptInCssRecipes } = JSON.parse(
    read('packages/vue/registry/primitives.registry.json'),
  ) as { themesOptInCssRecipes: string[] }
  expect(
    themesOptInCssRecipes.filter((file) => /chart|heatmap|spark/.test(file)),
  ).toEqual(
    Object.keys(sizes)
      .map((name) => `ghost-${name}.css`)
      .sort(),
  )
})

describe.each(Object.entries(sizes))(
  '@ghostvue/themes recipes/%s.css',
  (name, appProperties) => {
    const root = `data-ghost-${name}`
    const css = read(`packages/themes/src/ghost-${name}.css`).replace(
      /\/\*[\s\S]*?\*\//g,
      '',
    )
    const all = blocks(css)
    const rules = all.filter((block) => !block.prelude.startsWith('@'))
    const declarations = all.flatMap((block) => block.declarations)

    it('puts every rule in the ghostvue-theme layer', () => {
      expect(all[0]?.prelude).toBe('@layer ghostvue-theme')
      for (const block of all.slice(1)) {
        expect(block.ancestors[0], block.prelude).toBe('@layer ghostvue-theme')
      }
    })

    it('starts every rule at a theme scope with zero specificity', () => {
      // Compared without whitespace, so formatting never changes the result.
      const compact = (selector: string) => selector.replace(/\s+/g, '')
      const scope = compact(
        `:where(.ghost-theme [${root}], .ghost-themed-scope [${root}])`,
      )
      for (const rule of rules) {
        if (rule.ancestors.every((prelude) => prelude.startsWith('@'))) {
          expect(compact(rule.prelude)).toBe(scope)
          continue
        }
        for (const selector of splitSelectorList(rule.prelude)) {
          // `&` is the zero-specificity scope; every compound after it is
          // wrapped in :where(), optionally followed by a pseudo-element.
          const rest = selector
            .replace(/^&/, '')
            .replace(/::(before|after)$/, '')
            .replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '')
            .replace(/[\s>]/g, '')
          expect(selector.startsWith('&'), selector).toBe(true)
          expect(rest, selector).toBe('')
        }
      }
    })

    it('selects only documented parts and states', () => {
      const { styling } = JSON.parse(
        read(`packages/vue/manifests/ghost-${name}.manifest.json`),
      ) as Manifest
      const names = (group: { name: string }[]) => group.map(({ name }) => name)
      const parts = new Set(names(styling.parts))
      const states = new Set([
        ...names(styling.states),
        ...names(styling.attributes),
      ])
      const selected = [...css.matchAll(/\[data-part(\^?)='([^']+)'\]/g)]
      expect(selected.length).toBeGreaterThan(0)
      for (const [, prefix, part = ''] of selected) {
        const known = prefix
          ? [...parts].some((known) => known.startsWith(part))
          : parts.has(part)
        expect(known, part).toBe(true)
      }
      for (const [, state = ''] of css.matchAll(/\[(data-(?!part)[\w-]+)/g)) {
        expect(states.has(state), state).toBe(true)
      }
    })

    it('reads the size properties with a fallback and never declares them', () => {
      for (const property of appProperties) {
        expect(css).toContain(`var(${property}`)
        expect(
          declarations.some((line) => line.startsWith(`${property}:`)),
        ).toBe(false)
      }
      const [size] = appProperties
      if (!size) return
      const read = declarations.filter((line) => line.includes(`var(${size}`))
      expect(read.length).toBeGreaterThan(0)
      for (const line of read) expect(line).toMatch(/, .+(?:rem|cqi)\)[ )]*$/)
    })

    it.runIf(SERIES.includes(name.replace('-chart', '')))(
      'gives twelve series the four chart colors in turn',
      () => {
        for (let index = 0; index < 12; index += 1) {
          const matching = rules.filter((entry) =>
            entry.prelude.includes(`[data-series-index='${String(index)}']`),
          )
          expect(matching.map((rule) => rule.declarations)).toEqual([
            [
              `--_ghost-${name}-series: var(--ghost-chart-series-${String(index % 4)})`,
            ],
          ])
        }
      },
    )

    it('uses tokens for color, system colors only under forced colors', () => {
      const literal = /#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch|oklab)a?\(/i
      const system = /\b(?:CanvasText|Canvas|Highlight|HighlightText|Mark)\b/
      for (const rule of rules) {
        const forced = rule.ancestors.includes('@media (forced-colors: active)')
        for (const line of rule.declarations) {
          expect(literal.test(line), line).toBe(false)
          if (!forced) expect(system.test(line), line).toBe(false)
        }
      }
      expect(
        rules.some((rule) =>
          rule.ancestors.includes('@media (forced-colors: active)'),
        ),
      ).toBe(true)
    })

    it('uses logical properties so dir="rtl" mirrors, and has no motion', () => {
      const physical =
        /^(?:left|right|top|bottom|(?:margin|padding|border)-(?:left|right|top|bottom)\b|width|height|min-width|max-width|min-height|max-height)\s*:/
      for (const line of declarations) {
        expect(physical.test(line), line).toBe(false)
        expect(line).not.toMatch(/^(?:transition|animation)/)
      }
    })
  },
)
