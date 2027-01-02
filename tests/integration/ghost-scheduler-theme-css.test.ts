/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

/*
 * Static guarantees of the opt-in scheduler recipes
 * (docs/components/scheduler-spec.md#scheduler-recipe-contract and
 * #scheduler-0-12-styles) that screenshots cannot show: `scheduler.css` is the
 * base with the timeline and the agenda and nothing else, every rule is in the
 * `ghostvue-theme` layer, starts at a theme scope and has zero specificity,
 * `--ghost-scheduler-gutter` is read with a fallback but never declared, the hour
 * size is declared once on the root, colors come from semantic tokens (system
 * colors only under forced colors), insets are logical, nothing animates, the
 * built-in controls are not restyled, and each file has one print block.
 * Rendering, the cascade against consumer CSS, drags, page keys, print, axe and
 * contrast are covered in tests/e2e/scheduler-recipe.spec.ts, and the order of
 * the files in tests/e2e/theme-recipe-order.spec.ts.
 */

const pieces = ['base', 'timeline', 'agenda'] as const

const readSource = (name: string) =>
  readFileSync(
    resolve(process.cwd(), `packages/themes/src/${name}.css`),
    'utf8',
  ).replace(/\/\*[\s\S]*?\*\//g, '')

const sources = pieces.map((piece) => readSource(`ghost-scheduler-${piece}`))
const css = sources.join('\n')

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
const compact = (selector: string) => selector.replace(/\s+/g, '')
const rootScope = compact(
  ':where(.ghost-theme [data-ghost-scheduler], .ghost-themed-scope [data-ghost-scheduler])',
)
const editorScope = compact(
  ":where(.ghost-theme [data-scheduler-part='editor'], .ghost-themed-scope [data-scheduler-part='editor'])",
)
const declarations = rules.flatMap((rule) => rule.declarations)

const topLevelRules = (source: string) =>
  blocks(source).filter(
    ({ prelude, ancestors }) =>
      !prelude.startsWith('@') &&
      ancestors.every((ancestor) => ancestor.startsWith('@')),
  )

describe('@ghostvue/themes recipes/scheduler.css', () => {
  it('is the base with the timeline and the agenda, in that order', () => {
    expect(readSource('ghost-scheduler').trim().split('\n')).toEqual(
      pieces.map((piece) => `@import './ghost-scheduler-${piece}.css';`),
    )
  })

  it.each(pieces.map((piece, index) => [piece, sources[index] ?? ''] as const))(
    'puts every rule of the %s in the ghostvue-theme layer',
    (piece, source) => {
      const all = blocks(source)
      expect(all[0]?.prelude).toBe('@layer ghostvue-theme')
      expect(all.filter((block) => block.ancestors.length === 0)).toHaveLength(
        1,
      )
      // Only the base has the editor.
      expect(
        topLevelRules(source).map(({ prelude }) => compact(prelude)),
      ).toEqual(piece === 'base' ? [rootScope, editorScope] : [rootScope])
    },
  )

  /*
   * A view can be in an element of the application, and that has components with
   * parts of the same names, such as the rows of a table.
   */
  it('names a part of the Scheduler or an event in every selector', () => {
    const shared = new Set(['empty', 'item', 'row', 'title'])
    for (const rule of rules) {
      for (const selector of splitSelectorList(rule.prelude)) {
        const parts = [...selector.matchAll(/\[data-part='([^']+)'\]/gu)]
        if (parts.length === 0) continue
        expect(
          parts.some(([, part = '']) => !shared.has(part)) ||
            /\[data-(?:event-id|selected)\]/u.test(selector),
          selector,
        ).toBe(true)
      }
    }
  })

  it('starts every rule at a theme scope with zero specificity', () => {
    const scopes = new Set([rootScope, editorScope])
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

  it('reads --ghost-scheduler-gutter with a fallback and never declares it', () => {
    expect(
      declarations.some((line) => line.startsWith('--ghost-scheduler-gutter:')),
    ).toBe(false)
    const reads = css.match(/var\(\s*--ghost-scheduler-gutter\b[^,)]*([,)])/g)
    expect(reads).not.toBeNull()
    for (const read of reads ?? []) expect(read.endsWith(','), read).toBe(true)
  })

  it('declares the hour size once, on the root, from a density token', () => {
    const declared = rules.filter((rule) =>
      rule.declarations.some((line) =>
        line.startsWith('--ghost-scheduler-hour-size:'),
      ),
    )
    expect(declared).toHaveLength(1)
    expect(compact(declared[0]?.prelude ?? '')).toBe(rootScope)
    expect(
      declared[0]?.declarations.find((line) =>
        line.startsWith('--ghost-scheduler-hour-size:'),
      ),
    ).toMatch(/var\(--ghost-space-/)
    // The geometry the component sets inline is only ever read.
    for (const name of [
      '--ghost-scheduler-offset',
      '--ghost-scheduler-length',
      '--ghost-scheduler-lane',
      '--ghost-scheduler-lanes',
      '--ghost-scheduler-range-minutes',
    ]) {
      expect(declarations.some((line) => line.startsWith(`${name}:`))).toBe(
        false,
      )
    }
  })

  it('uses tokens for color, system colors only under forced colors', () => {
    // A color made from another one, as in `oklch(from var(--x) l c h)`, is fine.
    const literal =
      /#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch|oklab)a?\((?!\s*from var\()/i
    const system =
      /\b(?:CanvasText|Canvas|Highlight|HighlightText|Mark|GrayText|ButtonText|ButtonFace)\b/
    for (const rule of rules) {
      const forced = rule.ancestors.includes('@media (forced-colors: active)')
      for (const line of rule.declarations) {
        expect(literal.test(line), line).toBe(false)
        if (!forced) expect(system.test(line), line).toBe(false)
      }
    }
    // Only semantic tokens: no primitive palette ramps.
    expect(css).not.toMatch(/var\(--ghost-(?:color|palette)-/)
  })

  it('uses logical properties so dir="rtl" mirrors', () => {
    const physical =
      /^(?:left|right|top|bottom|(?:margin|padding|border)-(?:left|right|top|bottom)\b|width|height|min-width|max-width|min-height|max-height)\s*:/
    for (const line of declarations) {
      expect(physical.test(line), line).toBe(false)
    }
  })

  it('never animates', () => {
    for (const line of declarations) {
      // A delay without a duration moves nothing: it only makes a change wait.
      if (/^transition: (?:none|[a-z-]+ 0s \d+s)$/u.test(line)) continue
      expect(line, line).not.toMatch(/^(?:transition|animation)/)
    }
  })

  it('styles forced colors for blocks, the band, markers and focus', () => {
    const forced = rules
      .filter((rule) =>
        rule.ancestors.includes('@media (forced-colors: active)'),
      )
      .map((rule) => `${rule.prelude} { ${rule.declarations.join('; ')} }`)
      .join('\n')
    for (const part of [
      'event',
      'selected-interval',
      'draft-interval',
      'now',
      'day-start',
      'clock-change',
    ]) {
      expect(forced, part).toContain(`[data-part='${part}']`)
    }
    expect(forced).toContain('outline-color: Highlight')
  })

  it('quiets Reschedule, Select and Cancel through the button inputs and restyles no other control', () => {
    expect(css).not.toMatch(
      /(?<!--)ghost-button|ghost-dialog|ghost-input|ghost-field/,
    )
    expect(css).not.toMatch(/--_ghost-button-/)
    // Two rules set the button recipe's input properties: on the per-event
    // buttons and on the editor's Cancel (the neutral outline look). Save
    // keeps the solid primary.
    const quiet = rules.filter((rule) =>
      rule.declarations.some((line) => line.startsWith('--ghost-button-')),
    )
    const outline = [
      '--ghost-button-background: transparent',
      '--ghost-button-border-color: var( --_ghost-accent-neutral, var(--ghost-action-neutral-border) )',
      '--ghost-button-foreground: var( --_ghost-accent-neutral, var(--ghost-action-neutral-bg) )',
      '--ghost-button-fill: none',
      '--ghost-button-shadow: none',
    ]
    expect(quiet.map((rule) => rule.declarations)).toEqual([outline, outline])
    expect(quiet.map((rule) => rule.prelude.replace(/\s+/g, ' '))).toEqual([
      "& :where([data-part='time'], [data-part='item']) > :where([data-part='reschedule-button'], [data-part='select-button'])",
      "& > :where(form) > :where([data-scheduler-part='cancel'])",
    ])
    // Other rules aimed at the per-event buttons only place them in the
    // agenda grid (screen) or hide them (print).
    const placement =
      /^(?:grid-row|grid-column|justify-self|margin-block-start|display)\s*:/
    for (const rule of rules) {
      if (!/reschedule-button|select-button/.test(rule.prelude)) continue
      if (quiet.includes(rule)) continue
      for (const line of rule.declarations) {
        expect(placement.test(line), `${rule.prelude}: ${line}`).toBe(true)
      }
    }
  })

  it('tones the editor alerts only through the inline alert input properties', () => {
    for (const part of ['reschedule-error', 'draft-overlaps']) {
      const rule = rules.find((entry) =>
        entry.prelude.includes(`[data-scheduler-part='${part}']`),
      )
      expect(rule, part).toBeDefined()
      for (const line of rule?.declarations ?? []) {
        expect(line).toMatch(/^--ghost-inline-alert-/)
      }
    }
  })

  describe('print block', () => {
    const print = rules.filter((rule) =>
      rule.ancestors.includes('@media print'),
    )
    const lines = print.flatMap((rule) => rule.declarations)

    it('is one block inside the root rule of a file', () => {
      for (const source of sources) {
        const own = blocks(source).filter(
          (block) => block.prelude === '@media print',
        )
        expect(own.length).toBeLessThanOrEqual(1)
        for (const block of own) {
          expect(block.ancestors.map(compact)).toEqual([
            compact('@layer ghostvue-theme'),
            rootScope,
          ])
        }
      }
    })

    it('drops the scroll limit, prints fills and hides the buttons', () => {
      expect(lines).toContain('max-block-size: none')
      expect(lines).toContain('overflow: visible')
      expect(lines).toContain('print-color-adjust: exact')
      expect(lines).toContain('display: none')
      const hidden = print.find((rule) =>
        rule.declarations.includes('display: none'),
      )
      expect(hidden?.prelude).toMatch(/reschedule-button/)
      expect(hidden?.prelude).toMatch(/select-button/)
    })
  })
})
