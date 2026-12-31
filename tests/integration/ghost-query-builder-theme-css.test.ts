/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

/*
 * Static guarantees of the opt-in query builder recipe
 * (docs/components/query-builder-spec.md#query-builder-recipe-contract) that
 * screenshots cannot show: it lives in the `ghostvue-theme` layer, every
 * selector has zero specificity and starts at a theme scope followed by the
 * root's `ghost-query-builder` class, groups and conditions are matched by
 * `data-depth` so parts reused by nested primitives are never reached,
 * colors come from semantic tokens (system colors only under forced
 * colors), insets are logical, text is never dimmed, and the built-in
 * buttons, selects and inputs are left to their own recipes. Rendering, the
 * cascade against consumer CSS, axe and contrast are covered in
 * tests/e2e/query-builder-recipe.spec.ts.
 */

const themesSrc = resolve(process.cwd(), 'packages/themes/src')
const css = readFileSync(
  resolve(themesSrc, 'ghost-query-builder.css'),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '')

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

const all = blocks(css)
const rules = all.filter((block) => !block.prelude.startsWith('@'))
const declarations = rules.flatMap((rule) => rule.declarations)
const compact = (selector: string) => selector.replace(/\s+/g, '')

describe('@ghostvue/themes recipes/query-builder.css', () => {
  it('puts every rule in the ghostvue-theme layer', () => {
    expect(all[0]?.prelude).toBe('@layer ghostvue-theme')
    for (const rule of rules) {
      expect(rule.ancestors[0], rule.prelude).toBe('@layer ghostvue-theme')
    }
  })

  it('starts every rule at a theme scope and the root class with zero specificity', () => {
    const scope = compact(
      ':where(.ghost-theme .ghost-query-builder, .ghost-themed-scope .ghost-query-builder)',
    )
    const top = rules.filter(
      (rule) => !rule.ancestors.some((prelude) => !prelude.startsWith('@')),
    )
    expect(top.map((rule) => compact(rule.prelude))).toEqual([scope])
    for (const rule of rules) {
      if (top.includes(rule)) continue
      for (const selector of splitSelectorList(rule.prelude)) {
        // `&` is the zero-specificity scope; every compound after it is
        // wrapped in :where().
        const rest = selector
          .replace(/^&/, '')
          .replace(
            /:where\((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*\)/g,
            '',
          )
          .replace(/[\s>]/g, '')
        expect(selector.startsWith('&'), selector).toBe(true)
        expect(rest, selector).toBe('')
      }
    }
  })

  it('reaches groups and conditions only through data-depth', () => {
    // Nested selects and radio groups reuse part names such as `value` and
    // `root`; the app's value slot may render anything. Only the builder's
    // groups and conditions carry data-depth, so the first compound below
    // the root (after a root state such as `&:where([data-readonly])`) is
    // always a group or condition, and every other part is a child of one.
    const rootState = /^&(?::where\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))?/
    for (const rule of rules) {
      if (!rule.ancestors.some((prelude) => !prelude.startsWith('@'))) continue
      for (const selector of splitSelectorList(rule.prelude)) {
        const below = selector
          .replace(rootState, '')
          .trim()
          .replace(/\(\s+/g, '(')
        expect(below, selector).toMatch(
          /^:where\(\[data-part='(?:group|rule)'\]\[data-depth/,
        )
      }
    }
  })

  it('uses tokens for color, system colors only under forced colors', () => {
    const literal = /#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch|oklab)a?\(/i
    const system =
      /\b(?:CanvasText|Canvas|Highlight|HighlightText|Mark|GrayText|ButtonText|ButtonFace)\b/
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

  it('uses logical properties so dir="rtl" mirrors', () => {
    const physical =
      /^(?:left|right|top|bottom|(?:margin|padding|border)-(?:left|right|top|bottom)\b|width|height|min-width|max-width|min-height|max-height)\s*:/
    for (const line of declarations) {
      expect(physical.test(line), line).toBe(false)
    }
  })

  it('never dims text for the disabled or read-only state', () => {
    for (const line of declarations) {
      expect(line, line).not.toMatch(/^(?:opacity|filter)\s*:/)
    }
  })

  it('keeps a word space between read-only field, operator and value at every density', () => {
    // Read-only conditions are adjacent text blocks, so the column gap is
    // the only space between the words. space.gap.xs is 0 at compact
    // density; the gap must still resolve to a positive length there.
    const tokens = JSON.parse(
      readFileSync(resolve(themesSrc, 'generated/tokens.json'), 'utf8'),
    ) as {
      tokens: {
        cssVar: string
        value: Record<string, string>
        density?: Record<string, string>
      }[]
    }
    const readOnlyRule = rules.find(
      (rule) =>
        rule.prelude.includes('[data-readonly]') &&
        compact(rule.prelude).endsWith(
          ":where([data-part='rule'][data-depth])",
        ),
    )
    const gap = readOnlyRule?.declarations
      .find((line) => line.startsWith('column-gap:'))
      ?.replace(/^column-gap:\s*/, '')
    expect(gap).toBeDefined()
    for (const density of ['compact', 'comfortable', 'spacious']) {
      const resolved = (gap ?? '').replace(
        /var\((--[\w-]+)\)/g,
        (_, name: string) => {
          const token = tokens.tokens.find((entry) => entry.cssVar === name)
          expect(token, name).toBeDefined()
          return token?.density?.[density] ?? token?.value['light'] ?? ''
        },
      )
      // A bare length or max() of lengths: positive when any term is.
      const terms = resolved.replace(/^max\((.*)\)$/, '$1').split(',')
      const positive = terms.some((term) => parseFloat(term.trim()) > 0)
      expect(positive, `${density}: ${resolved}`).toBe(true)
    }
  })

  it('leaves selects and inputs to their own recipes and quiets the buttons through their inputs', () => {
    expect(css).not.toMatch(
      /\.ghost-(?:button|select|input|number-input|date-picker|radio|checkbox|query-builder-listbox|query-builder-calendar)/,
    )
    expect(css).not.toMatch(/--_ghost-(?:button|select|input|inline-alert)-/)
    expect(css).not.toMatch(/--ghost-(?:select|input|inline-alert)-/)
    // One rule sets the button recipe's input properties (the neutral
    // outline look) on Add condition, Add group and both Removes. A second
    // one takes the border off the Removes (the ghost look).
    const quiet = rules.filter((rule) =>
      rule.declarations.some((line) => line.startsWith('--ghost-button-')),
    )
    expect(quiet.map((rule) => rule.declarations)).toEqual([
      [
        '--ghost-button-background: transparent',
        '--ghost-button-border-color: var( --_ghost-accent-neutral, var(--ghost-action-neutral-border) )',
        '--ghost-button-foreground: var( --_ghost-accent-neutral, var(--ghost-action-neutral-bg) )',
        '--ghost-button-fill: none',
        '--ghost-button-shadow: none',
      ],
      ['--ghost-button-border-color: transparent'],
    ])
    expect(
      splitSelectorList(quiet[1]?.prelude ?? '').map((selector) =>
        selector.replace(/\s+/g, ' '),
      ),
    ).toEqual([
      "& :where([data-part='group'][data-depth]) > :where([data-part='group-header']) > :where([data-part='remove'])",
      "& :where([data-part='rule'][data-depth]) > :where([data-part='remove'])",
    ])
    expect(
      splitSelectorList(quiet[0]?.prelude ?? '').map((selector) =>
        selector.replace(/\s+/g, ' '),
      ),
    ).toEqual([
      "& :where([data-part='group'][data-depth]) > :where([data-part='add-rule'], [data-part='add-group'])",
      "& :where([data-part='group'][data-depth]) > :where([data-part='group-header']) > :where([data-part='remove'])",
      "& :where([data-part='rule'][data-depth]) > :where([data-part='remove'])",
    ])
    for (const part of ['add-rule', 'add-group', 'remove']) {
      // Otherwise Add condition and Add group are only excluded from full rows.
      const styled = rules.filter(
        (rule) =>
          !quiet.includes(rule) &&
          splitSelectorList(rule.prelude).some((selector) =>
            new RegExp(`> :where\\(\\[data-part='${part}'\\]\\)$`).test(
              selector.replace(/\s+/g, ' '),
            ),
          ),
      )
      expect(styled, part).toEqual([])
    }
  })
})
