/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { mixOklab } from '../../packages/themes/scripts/lib/contrast.js'
import { compileThemeTokens } from '../../packages/themes/scripts/lib/token-files.js'
import {
  defineTheme,
  FLAGSHIP_THEME_INPUTS,
} from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * Static guarantees of the opt-in data grid recipe
 * (docs/components/data-grid-spec.md#grid-recipe-contract) that screenshots
 * cannot show: it lives in the `ghostvue-theme` layer, every selector has
 * zero specificity and starts at a theme scope followed by
 * `.ghost-table[data-part='grid']`, colors come from semantic tokens (system
 * colors only under forced colors), insets are logical, nothing animates, and
 * the focus ring and invalid border reach 3:1 against the cell in every
 * flagship palette and mode. Rendering, row height, clipping, the cascade
 * against consumer CSS and axe are covered in tests/e2e/data-grid-recipe.spec.ts.
 */

const themesSrc = resolve(process.cwd(), 'packages/themes/src')
const css = readFileSync(resolve(themesSrc, 'ghost-data-grid.css'), 'utf8')
  // Comments are dropped so their prose never reads as a selector.
  .replace(/\/\*[\s\S]*?\*\//g, '')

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
const FORCED = '@media (forced-colors: active)'
const PRINT = '@media print'

/** The `var(--ghost-…)` color a declaration on a matching rule reads. */
function colorToken(selector: RegExp, property: string): string {
  const rule = rules.find(
    (candidate) =>
      selector.test(candidate.prelude) &&
      !candidate.ancestors.includes(FORCED) &&
      !candidate.ancestors.includes(PRINT) &&
      candidate.declarations.some((line) => line.startsWith(`${property}:`)),
  )
  const line = rule?.declarations.find((entry) =>
    entry.startsWith(`${property}:`),
  )
  const tokens = [...(line ?? '').matchAll(/var\((--ghost-[\w-]+)\)/g)].map(
    (match) => match[1] ?? '',
  )
  // The last token in `outline` / `border-*` shorthands is the color.
  const token = tokens.at(-1)
  if (!token) throw new Error(`No ${property} color for ${String(selector)}`)
  return token
}

function relativeLuminance(hex: string): number {
  const numeric = Number.parseInt(hex.slice(1), 16)
  const channels = [(numeric >> 16) & 255, (numeric >> 8) & 255, numeric & 255]
  const linear = channels.map((channel) => {
    const srgb = channel / 255
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  })
  return (
    0.2126 * (linear[0] ?? 0) +
    0.7152 * (linear[1] ?? 0) +
    0.0722 * (linear[2] ?? 0)
  )
}

/** WCAG 2 contrast ratio, as in tests/integration/token-contrast.test.ts. */
function wcagContrastRatio(firstHex: string, secondHex: string): number {
  const first = relativeLuminance(firstHex)
  const second = relativeLuminance(secondHex)
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
}

describe('@ghostvue/themes recipes/data-grid.css', () => {
  it('puts every rule in the ghostvue-theme layer', () => {
    expect(all[0]?.prelude).toBe('@layer ghostvue-theme')
    expect(all.filter((block) => block.ancestors.length === 0)).toHaveLength(1)
    for (const rule of rules) {
      expect(rule.ancestors[0], rule.prelude).toBe('@layer ghostvue-theme')
    }
  })

  it('starts every rule at a theme scope and the grid table with zero specificity', () => {
    // Compared without whitespace, so formatting never changes the result.
    const compact = (selector: string) => selector.replace(/\s+/g, '')
    const scope = compact(
      ":where(.ghost-theme .ghost-table[data-part='grid'], .ghost-themed-scope .ghost-table[data-part='grid'])",
    )
    const roots = rules.filter((rule) =>
      rule.ancestors.every((prelude) => prelude.startsWith('@')),
    )
    expect(roots.map((rule) => compact(rule.prelude))).toEqual([scope])
    const nested = rules.filter((rule) => !roots.includes(rule))
    expect(nested.length).toBeGreaterThan(0)
    for (const rule of nested) {
      expect(rule.ancestors, rule.prelude).toContain(roots[0]?.prelude)
      for (const selector of splitSelectorList(rule.prelude)) {
        // `&` is the zero-specificity scope; every compound after it is
        // wrapped in :where().
        const rest = selector
          .replace(/^&/, '')
          .replace(/:where\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, '')
          .replace(/[\s>]/g, '')
        expect(selector.startsWith('&'), selector).toBe(true)
        expect(rest, selector).toBe('')
      }
    }
  })

  it('reaches only the grid’s own parts through child combinators', () => {
    // Descendant combinators would reach a nested table or grid inside a
    // cell; the status element is a sibling of the table and never styled.
    for (const rule of rules.filter((candidate) =>
      candidate.prelude.startsWith('&'),
    )) {
      for (const selector of splitSelectorList(rule.prelude)) {
        const outside = selector.replace(
          /:where\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g,
          '',
        )
        expect(outside.replace(/\s*>\s*/g, '>'), selector).not.toMatch(/\s/)
      }
    }
    expect(css).not.toMatch(/data-part='status'/)
  })

  it('uses tokens for color, system colors only under forced colors', () => {
    const literal = /#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch|oklab)a?\(/i
    const system = /\b(?:CanvasText|Canvas|Highlight|HighlightText|Mark)\b/
    for (const rule of rules) {
      const forced = rule.ancestors.includes(FORCED)
      for (const line of rule.declarations) {
        expect(literal.test(line), line).toBe(false)
        if (!forced) expect(system.test(line), line).toBe(false)
      }
    }
    const forcedLines = rules
      .filter((rule) => rule.ancestors.includes(FORCED))
      .flatMap((rule) => rule.declarations)
    expect(forcedLines).toContain('outline-color: Highlight')
    expect(forcedLines).toContain('border-inline-start-color: CanvasText')
  })

  it('uses logical properties so dir="rtl" mirrors', () => {
    const physical =
      /^(?:left|right|top|bottom|(?:margin|padding|border)-(?:left|right|top|bottom)\b|width|height|min-width|max-width|min-height|max-height)\s*:/
    for (const line of rules.flatMap((rule) => rule.declarations)) {
      expect(physical.test(line), line).toBe(false)
    }
  })

  it('aligns a column’s header and body cells, the editor and the error text logically', () => {
    const textAlign = (selector: RegExp) =>
      rules
        .filter((rule) => selector.test(rule.prelude))
        .flatMap((rule) => rule.declarations)
        .filter((line) => line.startsWith('text-align:'))
    for (const edge of ['start', 'end']) {
      const rule = rules.find((candidate) =>
        candidate.prelude.includes(`[data-align='${edge}']`),
      )
      expect(rule?.declarations).toEqual([`text-align: ${edge}`])
      // Both rows' cells, each through its own section.
      for (const part of [
        '.ghost-table-head',
        '.ghost-table-body',
        "[data-part='columnheader']",
        "[data-part='cell']",
      ]) {
        expect(rule?.prelude).toContain(part)
      }
    }
    expect(textAlign(/\[data-part='editor'\]/)).toEqual(['text-align: inherit'])
    expect(textAlign(/\[data-part='cell-error'\]/)).toEqual([
      'text-align: start',
    ])
    expect(css).not.toMatch(/text-align:\s*(?:left|right)/)
  })

  it('keeps the error sentence out of its column’s width', () => {
    const error = rules.find((rule) =>
      rule.prelude.includes("[data-part='cell-error']"),
    )
    expect(error?.declarations).toEqual(
      expect.arrayContaining([
        'inline-size: 0',
        'min-inline-size: 100%',
        'overflow-wrap: anywhere',
      ]),
    )
  })

  it('does not animate and does not reuse the input recipe for the editor', () => {
    for (const line of rules.flatMap((rule) => rule.declarations)) {
      expect(line, line).not.toMatch(/^(?:transition|animation)/)
    }
    // The input recipe's control height and border would grow the row.
    expect(css).not.toMatch(/ghost-input/)
  })

  it('reads only semantic, space, focus-ring and border tokens', () => {
    const tokens = new Set(
      [...css.matchAll(/var\((--ghost-[\w-]+)/g)].map((match) => match[1]),
    )
    // The surface behind pinned cells, the touch size of a column handle, and
    // the wash of selected cells.
    tokens.delete('--ghost-surface-bg')
    tokens.delete('--ghost-control-touch-min')
    tokens.delete('--ghost-action-primary-bg')
    tokens.delete('--ghost-state-mix-soft')
    for (const token of tokens) {
      expect(token).toMatch(
        /^--ghost-(?:text|border|focus-ring|space|type)-[\w-]+$/,
      )
    }
  })

  it('gives the focus ring, the frame of a selected cell and the invalid border 3:1 against the cell in every flagship palette and mode', async () => {
    const focusRing = colorToken(/:focus-visible/, 'outline')
    const invalidBorder = colorToken(/\[data-invalid\]/, 'border-inline-start')
    const frame = colorToken(/\[aria-selected='true'\]/, 'outline')
    expect(focusRing).toBe('--ghost-focus-ring-color')
    expect(frame).toBe('--ghost-border-primary')
    expect(invalidBorder).toBe('--ghost-border-danger')

    const defaultCompiled = await compileThemeTokens(
      resolve(process.cwd(), 'packages/themes/tokens'),
    )
    const catalogs = [
      { name: 'default', tokens: defaultCompiled.tokens },
      ...FLAGSHIP_THEME_INPUTS.map((input) => ({
        name: input.name,
        tokens: defineTheme(input).tokens,
      })),
    ]
    expect(catalogs.map((catalog) => catalog.name)).toEqual([
      'default',
      'calm',
      'vibrant',
      'mono',
    ])

    for (const catalog of catalogs) {
      for (const mode of ['light', 'dark'] as const) {
        const byCssVar = new Map(
          catalog.tokens.map((token) => [token.cssVar, token.value[mode]]),
        )
        // Cells have no fill of their own: the theme scope's surface shows.
        const cell = byCssVar.get('--ghost-surface-bg') ?? ''
        expect(cell).toMatch(/^#[0-9a-f]{6}$/i)
        // Selected cells have the wash of a selected table row.
        const selected = mixOklab(
          byCssVar.get('--ghost-action-primary-bg') ?? '',
          Number(byCssVar.get('--ghost-state-mix-soft')),
          cell,
        )
        expect(selected).toMatch(/^#[0-9a-f]{6}$/i)
        expect(selected).not.toBe(cell)
        const text = ['--ghost-text-default', '--ghost-text-danger']
        for (const token of [focusRing, frame, invalidBorder, ...text]) {
          const color = byCssVar.get(token) ?? ''
          expect(color, `${catalog.name} ${mode} ${token}`).toMatch(
            /^#[0-9a-f]{6}$/i,
          )
          for (const background of [cell, selected]) {
            expect(
              wcagContrastRatio(color, background),
              `${catalog.name} ${mode} ${token} on ${background}`,
            ).toBeGreaterThanOrEqual(text.includes(token) ? 4.5 : 3)
          }
        }
      }
    }
  })
})
