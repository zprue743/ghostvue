/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { ghostExamples, ghostExampleSourcePath } from '../../examples/registry'

/*
 * An example follows the palette and mode of the page that shows it. A
 * `ghost-theme` class selects the default palette again, so a calm, mono or
 * vibrant page gets a patch of another theme around the component. Themed
 * components bring their own recipe scope; an example that needs one for
 * other markup uses `ghost-themed-scope`, which keeps the host's palette.
 */

/** Examples that set a theme host themselves, and why they mean it. */
const OWN_THEME_HOST: Readonly<Record<string, string>> = {
  'gantt/print-preview':
    'copies the theme host of the chart onto the printed pages',
  'segmented-control/theme-settings':
    'is the control that chooses the theme of its own section',
}

function withoutComments(source: string): string {
  return source
    .replaceAll(/<!--[\s\S]*?-->/g, '')
    .replaceAll(/\/\*[\s\S]*?\*\//g, '')
    .replaceAll(/^\s*\/\/.*$/gm, '')
}

/*
 * The class by name, or either attribute a palette is chosen with. A quoted
 * or space-separated `ghost-theme` is a class list or a class string; a
 * leading dot is a selector, which styles a host and does not make one.
 */
const THEME_HOST =
  /(?<=["'`\s])ghost-theme(?=["'`\s])|\sdata-ghost-theme=|setAttribute\(\s*['"]data-ghost-theme/

function setsThemeHost(id: string): boolean {
  const source = readFileSync(
    join(process.cwd(), ghostExampleSourcePath(id)),
    'utf8',
  )
  return THEME_HOST.test(withoutComments(source))
}

describe('examples and theme hosts', () => {
  const own = ghostExamples
    .map((example) => example.id)
    .filter((id) => setsThemeHost(id))

  it('only the listed examples set a theme host', () => {
    expect([...own].sort()).toEqual(Object.keys(OWN_THEME_HOST).sort())
  })

  it('finds a class, a class binding and a palette attribute', () => {
    expect(THEME_HOST.test('<div class="ghost-theme date-picker">')).toBe(true)
    expect(THEME_HOST.test("const host = 'ghost-theme'")).toBe(true)
    expect(THEME_HOST.test('<div data-ghost-theme="calm">')).toBe(true)
    expect(THEME_HOST.test('<div class="ghost-themed-scope">')).toBe(false)
    expect(THEME_HOST.test('.ghost-theme .card {}')).toBe(false)
  })
})
