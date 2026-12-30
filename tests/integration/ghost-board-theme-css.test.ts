/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

/*
 * Static guarantees of the opt-in board recipe
 * (docs/components/board-spec.md#board-recipe-contract) that screenshots
 * cannot show: it lives in the `ghostvue-theme` layer, every selector has
 * zero specificity and starts at a theme scope, the column width is read but
 * never declared, colors come from semantic tokens (system colors only under
 * forced colors), insets are logical, nothing animates, and the built-in
 * controls are reached only through the input properties their recipes read.
 * Rendering, the cascade against consumer CSS, import order, axe and
 * contrast are covered in tests/e2e/board-recipe.spec.ts.
 */

const themesSrc = resolve(process.cwd(), 'packages/themes/src')
const read = (file: string) =>
  readFileSync(resolve(themesSrc, file), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  )
const css = read('ghost-board.css')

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

/** Custom properties a recipe file declares (`--name:`), public or private. */
function declared(source: string, prefix: string): string[] {
  return [
    ...source.matchAll(new RegExp(`(${prefix}[\\w-]*)\\s*:`, 'g')),
  ].flatMap((match) => (match[1] ? [match[1]] : []))
}

const buttonInputs = [
  '--ghost-button-background',
  '--ghost-button-border-color',
  '--ghost-button-foreground',
  '--ghost-button-fill',
  '--ghost-button-shadow',
]
const alertInputs = [
  '--ghost-inline-alert-background',
  '--ghost-inline-alert-border-color',
  '--ghost-inline-alert-foreground',
]

describe('@ghostvue/themes recipes/board.css', () => {
  it('puts every rule in the ghostvue-theme layer', () => {
    expect(all[0]?.prelude).toBe('@layer ghostvue-theme')
    for (const rule of rules) {
      expect(rule.ancestors[0], rule.prelude).toBe('@layer ghostvue-theme')
    }
  })

  it('limits every rule to a theme scope with zero specificity', () => {
    const compact = (selector: string) => selector.replace(/\s+/g, '')
    const scopes = new Set(
      [
        ':where(.ghost-theme [data-ghost-board], .ghost-themed-scope [data-ghost-board])',
        // What holds the columns: the region, or each lane. The root stands in
        // front, so that a browser can skip the nested rules on other pages.
        ":where([data-ghost-board]) :where([data-ghost-board] > [data-part='region'], [data-ghost-board] > [data-part='region'] > [data-part='lane']):where(.ghost-theme *, .ghost-themed-scope *)",
        ":where(.ghost-theme [data-board-part='dialog'], .ghost-themed-scope [data-board-part='dialog'])",
      ].map(compact),
    )
    for (const rule of rules) {
      const nested = rule.ancestors.some((prelude) => !prelude.startsWith('@'))
      if (!nested) {
        expect(scopes.has(compact(rule.prelude)), rule.prelude).toBe(true)
        continue
      }
      for (const selector of splitSelectorList(rule.prelude)) {
        // `&` is the zero-specificity scope; every compound after it is
        // wrapped in :where(). A trailing ::before or ::after (the drop
        // indicators) cannot be, and adds only type-level specificity, which
        // any class selector still beats.
        const rest = selector
          .replace(/^&/, '')
          .replace(/:where\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, '')
          .replace(/::(?:before|after)$/, '')
          .replace(/[\s>]/g, '')
        expect(selector.startsWith('&'), selector).toBe(true)
        expect(rest, selector).toBe('')
      }
    }
  })

  it('reads the column width with a fallback and never declares it', () => {
    const name = '--ghost-board-column-min-width'
    expect(declarations.some((line) => line.startsWith(`${name}:`))).toBe(false)
    expect(css).toMatch(new RegExp(`var\\(\\s*${name},`))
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

  it('does not animate moves', () => {
    // Same-column reorders belong to the app's moveTransition.
    for (const line of declarations) {
      expect(line, line).not.toMatch(/^(?:transition|animation)/)
    }
    expect(css).not.toMatch(/@keyframes|\btransform\s*:/)
  })

  it('reaches the built-in controls only through their input properties', () => {
    // The button and alert recipes paint them; the board sets inputs only,
    // never the private wiring or a painted property of those controls.
    expect(css).not.toMatch(/--_ghost-(?:button|inline-alert)-/)
    expect(css).not.toMatch(/\.ghost-(?:button|inline-alert|dialog|select)/)
    const controlRules = rules.filter((rule) =>
      /move-button|move-cancel|move-error'\]\)|move-notice'\]\[/.test(
        rule.prelude,
      ),
    )
    expect(controlRules.length).toBe(4)
    for (const rule of controlRules) {
      for (const line of rule.declarations) {
        const name = line.split(':')[0] ?? ''
        expect([...buttonInputs, ...alertInputs], line).toContain(name)
      }
    }
  })

  it('paints Move to… and the column toggle with the neutral outline tokens and leaves Confirm solid', () => {
    // docs/components/board-spec.md#board-recipe-contract: the per-card
    // control is quieter than the page's primary action.
    const move = rules.filter((rule) =>
      rule.prelude.includes("[data-part='move-button']"),
    )
    // The column toggle repeats on every column and shares the same rule.
    expect(move[0]?.prelude).toContain("[data-part='column-toggle']")
    expect(move.map((rule) => rule.declarations)).toEqual([
      [
        '--ghost-button-background: transparent',
        '--ghost-button-border-color: var( --_ghost-accent-neutral, var(--ghost-action-neutral-border) )',
        '--ghost-button-foreground: var( --_ghost-accent-neutral, var(--ghost-action-neutral-bg) )',
        '--ghost-button-fill: none',
        '--ghost-button-shadow: none',
      ],
    ])
    for (const rule of rules.filter((entry) =>
      entry.prelude.includes('move-confirm'),
    )) {
      for (const line of rule.declarations) {
        expect(line, rule.prelude).not.toMatch(/^--ghost-button-/)
      }
    }
  })

  it('the button and inline alert recipes read the inputs and never declare them', () => {
    for (const [file, inputs, prefix] of [
      ['ghost-button.css', buttonInputs, '--ghost-button-'],
      ['ghost-inline-alert.css', alertInputs, '--ghost-inline-alert-'],
    ] as const) {
      const source = read(file)
      expect(declared(source, prefix), file).toEqual([])
      for (const name of inputs) {
        expect(source, `${file} ${name}`).toMatch(
          new RegExp(`var\\(\\s*${name},`),
        )
      }
    }
  })
})
