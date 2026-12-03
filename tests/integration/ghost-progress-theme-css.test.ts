/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const cssPath = resolve(process.cwd(), 'packages/themes/src/ghost-progress.css')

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

describe('GhostProgress theme CSS tokens', () => {
  it('uses semantic --ghost-* tokens with no hard-coded colors, px, or time literals', async () => {
    const css = await readFile(cssPath, 'utf8')
    expect(css).toContain('--ghost-border-default')
    expect(css).toContain('--ghost-action-primary-bg')
    expect(css).toContain('--ghost-action-spinner-duration')
    expect(css).toContain('--ghost-track-thickness-sm')
    expect(css).toContain('--ghost-track-thickness-md')
    expect(css).toContain('--ghost-track-thickness-lg')
    // Layout gaps collapse to 0 at compact density; they must not size paint.
    expect(stripComments(css)).not.toContain('--ghost-space-')
    expect(css).toContain('prefers-reduced-motion')
    expect(findHardcodedVisuals(css)).toEqual([])
  })

  it.each(['success', 'warning'] as const)(
    'fills the %s tone with its status fg and raises its pulse trough',
    async (tone) => {
      const css = stripComments(await readFile(cssPath, 'utf8'))
      const match = new RegExp(
        String.raw`\.ghost-theme \.ghost-progress\[data-tone='${tone}'\],[^{]*\{([^}]*)\}`,
      ).exec(css)
      const block = match?.[1] ?? ''

      expect(block).toContain(
        `--_ghost-progress-fill: var(--ghost-status-${tone}-fg);`,
      )
      expect(block).not.toContain('--ghost-action-')
      expect(block).not.toContain(`--ghost-status-${tone}-bg`)
      // 3:1 against the track needs 0.71 to 0.76 in the flagships.
      expect(block).toContain('--_ghost-progress-pulse-trough: 0.8;')
    },
  )

  it('keeps the shared spinner trough for action tones', async () => {
    const css = stripComments(await readFile(cssPath, 'utf8'))
    expect(css).toMatch(
      /@keyframes ghost-progress-pulse\s*\{\s*50%\s*\{\s*opacity: var\(\s*--_ghost-progress-pulse-trough,\s*var\(--ghost-action-spinner-opacity\)\s*\);/,
    )
    const pulseSetters = css.match(/--_ghost-progress-pulse-trough:/g) ?? []
    expect(pulseSetters).toHaveLength(2)
  })
})
