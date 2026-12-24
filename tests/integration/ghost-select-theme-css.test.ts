/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const cssPath = resolve(process.cwd(), 'packages/themes/src/ghost-select.css')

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

describe('GhostSelect theme CSS tokens', () => {
  it('uses semantic --ghost-* tokens with no hard-coded colors, px, or time literals', async () => {
    const css = await readFile(cssPath, 'utf8')
    expect(css).toContain('--ghost-surface-bg')
    expect(css).toContain('--ghost-border-default')
    expect(css).toContain('--ghost-action-radius')
    expect(findHardcodedVisuals(css)).toEqual([])
  })

  it('truncates the value part and keeps visual states free of layout changes', async () => {
    const css = stripComments(await readFile(cssPath, 'utf8'))
    // The value is the trigger's own part (child combinator), so a long label
    // ends with an ellipsis instead of wrapping the trigger taller.
    expect(css).toMatch(
      /\.ghost-select-trigger > \[data-part='value'\][^{]*\{[^}]*min-inline-size: 0;[^}]*text-overflow: ellipsis;[^}]*white-space: nowrap;/,
    )
    // Keyboard focus gets the token ring, not the browser default outline.
    expect(css).toMatch(/\.ghost-select-trigger:focus-visible/)
    expect(css).toMatch(/\.ghost-select-trigger\[aria-invalid='true'\]/)
    expect(css).toMatch(/--ghost-border-danger/)
    expect(css).toMatch(/--ghost-action-disabled-bg/)
    // Long option labels wrap within the viewport.
    expect(css).toMatch(/max-inline-size: calc\(100vw/)
    expect(css).toMatch(/overflow-wrap: anywhere;/)

    // Hover, focus, and invalid rules only recolor: no size, padding, or
    // border-width changes that would shift the control.
    for (const block of css.matchAll(
      /:(?:hover|focus-visible)[^{]*\{([^}]*)\}|\[aria-invalid='true'\][^{]*\{([^}]*)\}/g,
    )) {
      const body = block[1] ?? block[2] ?? ''
      expect(body).not.toMatch(
        /padding|border-width|inline-size|block-size|margin/,
      )
    }
  })

  it('paints a replaceable currentColor chevron on every recipe trigger', async () => {
    const css = stripComments(await readFile(cssPath, 'utf8'))
    const markRule = /:where\(([^{]*)\)::after \{([^}]*)\}/.exec(css)
    expect(markRule).not.toBeNull()
    const [, selectors = '', body = ''] = markRule ?? []

    // Same opt-ins as the trigger recipe, so the class-only built-in triggers
    // of GhostBoard and GhostQueryBuilder are marked under a theme host.
    for (const optIn of [
      '.ghost-theme',
      '.ghost-themed-scope',
      '.ghost-select-trigger[data-themed]',
    ]) {
      expect(selectors).toContain(optIn)
    }
    // Each branch yields to direct `expand-indicator` artwork only, never to
    // Button's `data-part='icon'` sizing hook.
    expect(
      selectors.match(
        /:not\(\s*:has\(> \[data-part='expand-indicator'\]\)\s*\)/g,
      ),
    ).toHaveLength(3)
    expect(selectors).not.toContain("data-part='icon'")

    // No text in `content`, so the accessible name is unchanged; drawn in the
    // trigger color at the em-based icon size, at the inline end.
    expect(body).toMatch(/content: '';/)
    expect(body).toMatch(/background: currentColor;/)
    expect(body).toMatch(/inline-size: var\(--ghost-action-icon-size\);/)
    expect(body).toMatch(/block-size: var\(--ghost-action-icon-size\);/)
    expect(body).toMatch(/margin-inline-start: auto;/)
    expect(body).toMatch(/clip-path: polygon\(/)
    // Physical sides would not follow RTL.
    expect(body).not.toMatch(/\b(?:left|right)\b|margin-left|margin-right/)
  })

  it('keeps the chevron painted in system colors under forced colors', async () => {
    const css = stripComments(await readFile(cssPath, 'utf8'))
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'))
    expect(forced).toMatch(
      /\.ghost-select-trigger\[data-themed\]\s*\)::after \{[^}]*forced-color-adjust: none;[^}]*background: ButtonText;/,
    )
    expect(forced).toMatch(
      /\.ghost-select-trigger\[data-themed\]:is\(:disabled, \[aria-disabled='true'\]\)\s*\)::after \{[^}]*background: GrayText;/,
    )
  })
})
