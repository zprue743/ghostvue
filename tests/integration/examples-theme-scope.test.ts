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

/*
 * Strings are matched too, and kept, so that `accept="image/*"` does not open
 * a comment that hides the markup after it.
 */
const STRING_OR_COMMENT =
  /("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(?<![:\\])\/\/[^\n]*/g

// Repeated until nothing changes, so that no half of a comment marker is left.
function withoutComments(source: string): string {
  let text = source
  let before: string
  do {
    before = text
    text = text.replaceAll(
      STRING_OR_COMMENT,
      (_match, string: string | undefined) => string ?? '',
    )
  } while (text !== before)
  return text
}

/*
 * The class by name, or an attribute that chooses a palette or a mode, static,
 * bound or in a `v-bind` object. A quoted or space-separated `ghost-theme` is
 * a class list or a class string; a leading dot or bracket is a selector,
 * which styles a host and does not make one.
 */
const THEME_HOST =
  /(?<=["'`\s])ghost-theme(?=["'`\s])|[\s:'"]data-ghost-(?:theme|mode)(?:=|['"]\s*:)|setAttribute\(\s*['"]data-ghost-(?:theme|mode)/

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

  it('finds a class and a palette or mode attribute', () => {
    for (const source of [
      '<div class="ghost-theme date-picker">',
      "const host = 'ghost-theme'",
      '<div data-ghost-theme="calm">',
      '<div :data-ghost-theme="theme">',
      `<div v-bind="{ 'data-ghost-theme': theme }">`,
      '<div data-ghost-mode="dark">',
    ]) {
      expect(THEME_HOST.test(source), source).toBe(true)
    }
    for (const source of [
      '<div class="ghost-themed-scope">',
      '.ghost-theme .card {}',
      "[data-ghost-theme='calm'] .card {}",
    ]) {
      expect(THEME_HOST.test(source), source).toBe(false)
    }
  })

  it('reads past a string that looks like the start of a comment', () => {
    const source = '<input accept="image/*"><div class="ghost-theme"></div> */'
    expect(THEME_HOST.test(withoutComments(source))).toBe(true)
    expect(withoutComments('a /* ghost-theme */ <!-- b --> c')).toBe('a   c')
  })
})
