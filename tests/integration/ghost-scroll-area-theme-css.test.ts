/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import tokens from '../../packages/themes/src/generated/tokens.json'

const cssPath = resolve(
  process.cwd(),
  'packages/themes/src/ghost-scroll-area.css',
)

function stripComments(css: string) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

function findHardcodedVisuals(css: string) {
  const source = stripComments(css)
  const violations: string[] = []

  for (const match of source.matchAll(/#(?:[0-9a-f]{3,8})\b/gi)) {
    violations.push(match[0])
  }

  for (const match of source.matchAll(
    /\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|hwb|color)\(/gi,
  )) {
    violations.push(match[0].replace(/\($/, ''))
  }

  for (const match of source.matchAll(/-?[\d.]+(?:px|ms|s|rem|em)\b/gi)) {
    const value = match[0]
    if (/^0+(?:\.0+)?(?:px|ms|s|rem|em)?$/.test(value)) {
      continue
    }
    violations.push(value)
  }

  return [...new Set(violations)]
}

describe('GhostScrollArea theme CSS tokens', () => {
  it('styles scroll gutters from data-type and uses semantic --ghost-* tokens', async () => {
    const css = await readFile(cssPath, 'utf8')
    expect(css).toContain("[data-type='scroll']")
    expect(css).toContain('--ghost-border-strong')
    expect(findHardcodedVisuals(css)).toEqual([])
  })

  /*
   * #556: overlay scrollbars ignore scrollbar-gutter, so the recipe pads the
   * scrollbar edge of each enabled axis. Browser geometry is covered by
   * tests/e2e/scroll-area-scrollbar-clearance.spec.ts; this pins the rule
   * shape so a refactor cannot silently key it on overflow state or switch
   * to physical sides.
   */
  it('reserves scrollbar clearance per orientation with logical, token-driven padding', async () => {
    const css = stripComments(await readFile(cssPath, 'utf8'))
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
      ([, selector = '', body = '']) => ({ selector, body }),
    )
    const ruleSetting = (property: string) =>
      rules.filter((rule) =>
        new RegExp(`(^|[\\s;])${property}\\s*:`).test(rule.body),
      )

    const inlineEnd = ruleSetting('padding-inline-end')
    const blockEnd = ruleSetting('padding-block-end')
    expect(inlineEnd).toHaveLength(1)
    expect(blockEnd).toHaveLength(1)
    expect(inlineEnd[0]?.body).toContain('var(--ghost-space-inset-scrollbar)')
    expect(blockEnd[0]?.body).toContain('var(--ghost-space-inset-scrollbar)')

    // Vertical scrollbars sit at inline-end; horizontal ones at block-end.
    for (const orientation of ['vertical', 'both']) {
      expect(inlineEnd[0]?.selector).toContain(
        `[data-orientation='${orientation}']`,
      )
    }
    for (const orientation of ['horizontal', 'both']) {
      expect(blockEnd[0]?.selector).toContain(
        `[data-orientation='${orientation}']`,
      )
    }
    expect(inlineEnd[0]?.selector).not.toContain("'horizontal'")
    expect(blockEnd[0]?.selector).not.toContain("'vertical'")

    // Keyed on orientation, never on data-overflow or data-type, so the space
    // exists before content overflows and holds for type auto and scroll.
    for (const rule of [...inlineEnd, ...blockEnd]) {
      expect(rule.selector).not.toContain('data-overflow')
      expect(rule.selector).not.toContain('data-type')
    }

    // Physical sides would put the space opposite the scrollbar in RTL.
    expect(css).not.toMatch(/padding-(?:right|left|bottom|top)\s*:/)
  })

  it('publishes the clearance token as a density-independent semantic space token', () => {
    const token = tokens.tokens.find(
      (entry) => entry.name === 'space.inset.scrollbar',
    )
    expect(token).toMatchObject({
      cssVar: '--ghost-space-inset-scrollbar',
      tier: 'semantic',
      type: 'dimension',
    })
    // Platform scrollbars do not scale with density or mode.
    expect(token && 'density' in token).toBe(false)
    expect(token?.value).toEqual({ light: '1rem', dark: '1rem' })
  })
})
