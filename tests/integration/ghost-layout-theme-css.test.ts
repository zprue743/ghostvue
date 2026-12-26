/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

/*
 * Static guarantees of the opt-in layout utilities
 * (docs/plans/layout-primitives.md#decisions) that screenshots cannot show:
 * one `ghostvue-theme` layer, zero specificity on every selector except the
 * corner indicator, gaps read
 * only the existing `space.stack.*` tokens, `--ghost-layout-min` is only
 * reset, and the attribute values the stylesheet matches are exactly the
 * ones the opt-in `@ghostvue/themes/layout` types accept. Rendering, nesting
 * and density are covered in tests/e2e/layout-recipe.spec.ts.
 */

const themesRoot = resolve(process.cwd(), 'packages/themes')
const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '')
const css = stripComments(
  readFileSync(resolve(themesRoot, 'src/ghost-layout.css'), 'utf8'),
)
const types = readFileSync(resolve(themesRoot, 'types/layout.d.ts'), 'utf8')

interface Rule {
  selector: string
  declarations: string[]
}

/** Rules inside the single top-level `@layer ghostvue-theme` block. */
function layerRules(source: string): { layer: string; rules: Rule[] } {
  const open = source.indexOf('{')
  const layer = source.slice(0, open).trim()
  const body = source.slice(open + 1, source.lastIndexOf('}'))
  const rules = [...body.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({
    selector: (match[1] ?? '').trim().replace(/\s+/g, ' '),
    declarations: (match[2] ?? '')
      .split(';')
      .map((declaration) => declaration.trim().replace(/\s+/g, ' '))
      .filter(Boolean),
  }))
  return { layer, rules }
}

/** String literal members of an exported union type in the types entry. */
function unionMembers(name: string): string[] {
  const match = new RegExp(`export type ${name} =([^\\n]+)`).exec(types)
  return [...(match?.[1] ?? '').matchAll(/'([\w-]+)'/g)].map(
    (member) => member[1] ?? '',
  )
}

const { layer, rules } = layerRules(css)

describe('@ghostvue/themes recipes/layout.css', () => {
  it('puts every rule in the ghostvue-theme layer', () => {
    expect(layer).toBe('@layer ghostvue-theme')
    expect(css.trim().endsWith('}')).toBe(true)
    expect(rules.length).toBeGreaterThan(0)
  })

  it('keeps every selector at zero specificity, except the corner children', () => {
    for (const { selector } of rules) {
      // The two children of a corner may bring recipes of their own, which are
      // zero specificity too, so import order would otherwise decide.
      if (selector.includes("[data-layout='corner'] >")) continue
      // `:where(…)`, optionally followed by a universal child combinator.
      expect(selector, selector).toMatch(/^:where\(.*\)( > \*)?$/)
      expect(selector.lastIndexOf(':where('), selector).toBe(0)
    }
  })

  it('matches only the documented data-layout and data-layout-gap values', () => {
    const layouts = new Set(
      [...css.matchAll(/\[data-layout='([\w-]+)'\]/g)].map((m) => m[1]),
    )
    const gaps = new Set(
      [...css.matchAll(/\[\s*data-layout-gap='([\w-]+)'\s*\]/g)].map(
        (m) => m[1],
      ),
    )
    // A bare `[data-layout]` would also restyle GhostLineChart's root and any
    // app attribute with other values.
    expect(css).not.toMatch(/\[data-layout\]/)
    expect([...layouts].sort()).toEqual(
      unionMembers('GhostLayoutUtility').sort(),
    )
    // `md` is the default and needs no rule of its own.
    expect([...gaps, 'md'].sort()).toEqual(
      unionMembers('GhostLayoutGap').sort(),
    )
    expect(unionMembers('GhostLayoutUtility')).toEqual([
      'stack',
      'inline',
      'grid',
      'corner',
    ])
    expect(css).toMatch(/\[data-layout-corner='end'\]/)
    // `start` is the default and needs no rule of its own.
    expect(unionMembers('GhostLayoutCorner')).toEqual(['start', 'end'])
    expect(unionMembers('GhostLayoutGap')).toEqual(['sm', 'md', 'lg'])
  })

  it('stretches with auto-fit only on a grid that opts in', () => {
    const fit = rules.filter((rule) =>
      rule.declarations.some((line) => line.includes('auto-fit')),
    )
    expect(fit.map((rule) => rule.selector.replace(/\s+/g, ''))).toEqual([
      ":where([data-layout='grid'][data-layout-fit]:not([data-layout-fit='false']))",
    ])
    // Zero specificity on both, so the modifier wins by source order alone.
    const fill = rules.findIndex((rule) =>
      rule.declarations.some((line) => line.includes('auto-fill')),
    )
    expect(fill).toBeGreaterThanOrEqual(0)
    expect(
      rules.findIndex((rule) =>
        rule.declarations.some((line) => line.includes('auto-fit')),
      ),
    ).toBeGreaterThan(fill)
    // Same tracks, so the two modes differ only in the unused ones.
    expect(fit[0]?.declarations).toEqual(
      rules[fill]?.declarations
        .filter((line) => line.startsWith('grid-template-columns'))
        .map((line) => line.replace('auto-fill', 'auto-fit')),
    )
  })

  it('reads gaps from space.stack.* and declares no tokens', () => {
    const gapValues = rules
      .flatMap((rule) => rule.declarations)
      .filter((declaration) => declaration.startsWith('gap:'))
    expect(gapValues.sort()).toEqual([
      'gap: var(--ghost-space-stack-lg)',
      'gap: var(--ghost-space-stack-md)',
      'gap: var(--ghost-space-stack-sm)',
    ])
    const declaredProperties = rules
      .flatMap((rule) => rule.declarations)
      .filter((declaration) => declaration.startsWith('--'))
    expect(declaredProperties.sort()).toEqual([
      '--ghost-layout-corner-inset: initial',
      '--ghost-layout-min: initial',
    ])
    const read = new Set(
      [...css.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]),
    )
    expect([...read].sort()).toEqual([
      '--ghost-layout-corner-inset',
      '--ghost-layout-min',
      '--ghost-space-stack-lg',
      '--ghost-space-stack-md',
      '--ghost-space-stack-sm',
      '--ghost-surface-bg',
    ])
  })

  it('gives a corner no gap', () => {
    const withGap = rules.filter((rule) =>
      rule.declarations.some((line) => /^(?:row-|column-)?gap:/.test(line)),
    )
    for (const { selector } of withGap) expect(selector).not.toContain('corner')
  })

  it('resets --ghost-layout-min only on children of a layout', () => {
    const reset = rules.filter((rule) =>
      rule.declarations.includes('--ghost-layout-min: initial'),
    )
    expect(reset).toHaveLength(1)
    expect(reset[0]?.selector).toMatch(/ > \*$/)
  })
})
