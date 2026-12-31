/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

/*
 * Static guarantees of the opt-in Gantt recipe
 * (docs/components/gantt-spec.md#gantt-recipe-contract) that screenshots
 * cannot show: it lives in the `ghostvue-theme` layer, every selector has
 * zero specificity and starts at a theme scope, the geometry variables are
 * read but never declared, colors come from semantic tokens (system colors
 * only under forced colors), and insets are logical. Rendering, the cascade
 * against consumer CSS, axe and contrast are covered in
 * tests/e2e/gantt-recipe.spec.ts.
 */

const css = readFileSync(
  resolve(process.cwd(), 'packages/themes/src/ghost-gantt.css'),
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

describe('@ghostvue/themes recipes/gantt.css', () => {
  it('puts every rule in the ghostvue-theme layer', () => {
    expect(all[0]?.prelude).toBe('@layer ghostvue-theme')
    for (const rule of rules) {
      expect(rule.ancestors[0], rule.prelude).toBe('@layer ghostvue-theme')
    }
  })

  it('starts every rule at a theme scope with zero specificity', () => {
    // Compared without whitespace, so formatting never changes the result.
    const compact = (selector: string) => selector.replace(/\s+/g, '')
    const scopes = new Set(
      [
        ':where(.ghost-theme [data-ghost-gantt], .ghost-themed-scope [data-ghost-gantt])',
        ':where(.ghost-theme [data-ghost-gantt-editor], .ghost-themed-scope [data-ghost-gantt-editor])',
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
        // wrapped in :where(), optionally followed by a pseudo-element.
        const rest = selector
          .replace(/^&/, '')
          .replace(/::(before|after)$/, '')
          .replace(/:where\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, '')
          .replace(/[\s>]/g, '')
        expect(selector.startsWith('&'), selector).toBe(true)
        expect(rest, selector).toBe('')
      }
    }
  })

  it('reads the geometry variables with a fallback and never declares them', () => {
    const declarations = rules.flatMap((rule) => rule.declarations)
    for (const name of [
      '--ghost-gantt-day-width',
      '--ghost-gantt-row-height',
      '--ghost-gantt-task-width',
    ]) {
      expect(declarations.some((line) => line.startsWith(`${name}:`))).toBe(
        false,
      )
      const reads = css.match(
        new RegExp(`var\\(\\s*${name}\\b[^,)]*([,)])`, 'g'),
      )
      expect(reads, name).not.toBeNull()
      for (const read of reads ?? [])
        expect(read.endsWith(','), read).toBe(true)
    }
  })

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
  })

  it('uses logical properties so dir="rtl" mirrors', () => {
    const physical =
      /^(?:left|right|top|bottom|(?:margin|padding|border)-(?:left|right|top|bottom)\b|width|height|min-width|max-width|min-height|max-height)\s*:/
    for (const line of rules.flatMap((rule) => rule.declarations)) {
      expect(physical.test(line), line).toBe(false)
    }
  })

  it('stops transitions under reduced motion and themes forced colors', () => {
    const transitions = rules.filter((rule) =>
      rule.declarations.some((line) => line.startsWith('transition')),
    )
    expect(transitions.length).toBeGreaterThan(0)
    for (const rule of transitions) {
      expect(rule.ancestors, rule.prelude).toContain(
        '@media (prefers-reduced-motion: no-preference)',
      )
    }
    expect(
      rules.some((rule) =>
        rule.ancestors.includes('@media (forced-colors: active)'),
      ),
    ).toBe(true)
  })

  it('quiets Edit dates and Cancel through the button inputs and restyles no other control', () => {
    // Those carry ghost-button / ghost-dialog-* and their own recipes. The
    // recipe only sets the button recipe's input properties on the per-row
    // Edit dates, which the print block hides (checked below), and on the
    // editor's Cancel (the neutral outline look). Save keeps the solid primary look.
    // The other rules for Edit dates only place it and show it.
    const screen = rules.filter(
      (rule) => !rule.ancestors.includes('@media print'),
    )
    const buttons = screen.filter((rule) =>
      /edit-button|'cancel'/.test(rule.prelude),
    )
    const quiet = buttons.filter((rule) =>
      rule.declarations.some((line) => line.startsWith('--ghost-button-')),
    )
    for (const rule of buttons) {
      if (quiet.includes(rule)) continue
      expect(rule.ancestors.join(), rule.prelude).toContain('(pointer: coarse)')
      for (const line of rule.declarations) {
        expect(line, rule.prelude).toMatch(
          /^(?:block-size|inset-block|inset-inline-end|margin-block|opacity|position): /,
        )
      }
    }
    const outline = (background: string) => [
      `--ghost-button-background: ${background}`,
      '--ghost-button-border-color: var( --_ghost-accent-neutral, var(--ghost-action-neutral-border) )',
      '--ghost-button-foreground: var( --_ghost-accent-neutral, var(--ghost-action-neutral-bg) )',
      '--ghost-button-fill: none',
      '--ghost-button-shadow: none',
    ]
    expect(quiet.map((rule) => rule.declarations)).toEqual([
      // Filled like its row, because it can cover the dates.
      outline('var(--_ghost-gantt-fill)'),
      outline('transparent'),
    ])
    expect(quiet.map((rule) => rule.prelude.replace(/\s+/g, ' '))).toEqual([
      "& > :where([data-part='treegrid']) > :where([data-part='row']) > :where([data-part='dates']) > :where([data-part='edit-button'])",
      "& > :where([data-part='editor-form']) > :where([data-part='cancel'])",
    ])
    for (const rule of screen) {
      if (buttons.includes(rule)) continue
      expect(rule.prelude).not.toMatch(
        /ghost-button|ghost-dialog|edit-button|\bbutton\b|\binput\b/,
      )
      for (const line of rule.declarations) {
        expect(line, rule.prelude).not.toMatch(/^--ghost-button-/)
      }
    }
    expect(css).not.toMatch(/(?<!--)ghost-button|ghost-dialog|\binput\b/)
    expect(css).not.toMatch(/--_ghost-button-/)
    expect(css).not.toMatch(/data-ghost-gantt-editor-overlay/)
  })

  /*
   * docs/components/gantt-spec.md#gantt-print-amendment (PR1-PR3): the print
   * rules live in this opt-in sheet, inside the root rule, and the row window
   * clips with overflow and shifts rows without a transform.
   */
  describe('print block', () => {
    const print = rules.filter((rule) =>
      rule.ancestors.includes('@media print'),
    )
    const printBlock = all.find((block) => block.prelude === '@media print')
    const lines = print.flatMap((rule) => rule.declarations)

    it('is one @media print block inside the chart root rule', () => {
      expect(
        all.filter((block) => block.prelude === '@media print'),
      ).toHaveLength(1)
      expect(printBlock?.ancestors).toEqual([
        '@layer ghostvue-theme',
        ':where( .ghost-theme [data-ghost-gantt], .ghost-themed-scope [data-ghost-gantt] )',
      ])
      expect(print.length).toBeGreaterThan(0)
    })

    it('reads the window variables and never declares them', () => {
      const declared = [...(printBlock?.declarations ?? []), ...lines]
      for (const name of [
        '--ghost-gantt-window-start',
        '--ghost-gantt-window-rows',
      ]) {
        expect(declared.some((line) => line.startsWith(`${name}:`))).toBe(false)
        expect(declared.some((line) => line.includes(`var(${name}`))).toBe(true)
      }
    })

    it('clips with overflow, never clip-path, and moves rows without a transform', () => {
      expect(lines).toContain('overflow: clip')
      expect(lines).toContain('print-color-adjust: exact')
      expect(lines.some((line) => line.startsWith('clip-path'))).toBe(false)
      expect(lines.some((line) => line.startsWith('-webkit-'))).toBe(false)
      const rowRule = print.find((rule) =>
        rule.prelude.endsWith("> :where([data-part='row'])"),
      )
      expect(rowRule?.declarations).toEqual([
        'inset-block-start: var(--_ghost-gantt-window-shift)',
      ])
      for (const rule of print) {
        if (
          rule.declarations.some((line) =>
            /^(translate|transform)\b/.test(line),
          )
        ) {
          expect(rule.prelude).toMatch(/today/)
          expect(rule.prelude).toMatch(/connector/)
        }
      }
    })

    it('puts no break rule on the root or rows', () => {
      expect(lines.some((line) => /^break-|^page-break-/.test(line))).toBe(
        false,
      )
    })
  })
})
