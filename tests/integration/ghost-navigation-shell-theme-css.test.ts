/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { beforeAll, describe, expect, it } from 'vitest'

import { ghostNavigationShellBreakpoints } from '../../packages/vue/src/ghost-navigation-shell'

let css = ''

beforeAll(async () => {
  const source = await readFile(
    resolve(process.cwd(), 'packages/themes/src/ghost-navigation-shell.css'),
    'utf8',
  )
  css = source.replace(/\/\*[\s\S]*?\*\//g, '')
})

describe('GhostNavigationShell theme CSS', () => {
  it('switches at the widths the component exports', () => {
    const blocks = [
      ...css.matchAll(/@media \(min-width: ([^)]+)\) \{([\s\S]*?)\n {2}\}/g),
    ].map(([, width, body]) => ({
      width,
      names: [
        ...new Set(
          [...(body ?? '').matchAll(/data-breakpoint='(\w+)'/g)].map(
            ([, name]) => name,
          ),
        ),
      ],
    }))
    expect(blocks).toEqual(
      Object.entries(ghostNavigationShellBreakpoints).map(([name, width]) => ({
        width,
        names: [name],
      })),
    )
  })

  it('uses tokens for every size and color but the rail and the viewport', () => {
    const declarations = css.replace(/@media [^{]+/g, '')
    expect([
      ...new Set(declarations.match(/-?[\d.]+(?:px|r?em|dvh)\b/g)),
    ]).toEqual(['100dvh', '16rem'])
    expect(declarations).not.toMatch(/#[\da-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/i)
    expect(css).toContain('@layer ghostvue-theme')
  })
})
