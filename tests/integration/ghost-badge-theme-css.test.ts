/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const cssPath = resolve(process.cwd(), 'packages/themes/src/ghost-badge.css')

// The two dot sizes are fixed at 8px and 10px by the badge specification: a dot
// is a mark, so it follows neither density nor the type scale.
const dotSizes = ['0.5rem', '0.625rem']
const allowedExact = new Set([
  '0',
  '0px',
  '0ms',
  '0s',
  '0%',
  '50%',
  '100%',
  ...dotSizes,
])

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
    if (allowedExact.has(value) || /^0+(?:\.0+)?(?:px|ms|s)$/.test(value)) {
      continue
    }
    violations.push(value)
  }

  return [...new Set(violations)]
}

describe('GhostBadge theme CSS tokens', () => {
  it('does not hard-code colors, px, or time literals', async () => {
    const css = await readFile(cssPath, 'utf8')
    expect(css).toContain('--ghost-action-neutral-bg')
    expect(css).toContain('--ghost-radius-pill')
    expect(css).toContain('--ghost-type-size-xs')
    expect(css).toContain('--ghost-space-gap-xs')
    expect(css).not.toContain('--ghost-control-size-sm-min')
    expect(findHardcodedVisuals(css)).toEqual([])
  })

  it('maps success and warning to the status tokens with no gradient', async () => {
    const css = stripComments(await readFile(cssPath, 'utf8'))

    for (const tone of ['success', 'warning']) {
      const block = new RegExp(
        String.raw`\.ghost-badge\[data-tone='${tone}'\]\s*\)\s*\{([^}]*)\}`,
      ).exec(css)?.[1]

      expect(block, `${tone} tone block`).toBeDefined()
      expect(block).toContain(`var(--ghost-status-${tone}-fg)`)
      expect(block).toContain(`var(--ghost-status-${tone}-bg)`)
      expect(block).toContain(`var(--ghost-status-${tone}-border)`)
      expect(block).not.toContain('--ghost-action-')
      expect(css).not.toContain(`--ghost-gradient-action-${tone}`)
      expect(css).toMatch(
        new RegExp(
          String.raw`\.ghost-badge\[data-tone='${tone}'\]\[data-variant='solid'\][^{]*\{\s*--_ghost-badge-fill: none;`,
        ),
      )
    }
  })
})
