/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

/*
 * The headless billing page shows billing-headless.css beside the app as the
 * whole of its styling. These checks keep that claim true: the sheet stays
 * short, paints only through part and state hooks under its own `.ledger*`
 * roots (VitePress keeps a visited page's CSS loaded, so an unscoped rule
 * would restyle every later page), and reads no GhostVue theme token.
 */
const stylesheetPath = fileURLToPath(
  new URL(
    '../../apps/docs/showcases/billing-headless/billing-headless.css',
    import.meta.url,
  ),
)

/** Readable in one source panel; the themed screen's own sheet is ~900 lines. */
const MAX_LINES = 450

/** Splits on commas outside parentheses, so `:is(a, b)` stays one selector. */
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
    } else current += char
  }
  parts.push(current.trim())
  return parts.filter(Boolean)
}

/** Every style rule's selectors, skipping at-rule preludes. */
function selectorsOf(css: string): string[] {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const preludes = [...withoutComments.matchAll(/([^{};]+)\{/g)].map((match) =>
    (match[1] ?? '').trim(),
  )
  return preludes
    .filter((prelude) => !prelude.startsWith('@'))
    .flatMap(splitSelectorList)
}

describe('headless billing stylesheet', () => {
  it('stays short enough to read in full beside the app', async () => {
    const css = await readFile(stylesheetPath, 'utf8')
    expect(css.trimEnd().split('\n').length).toBeLessThanOrEqual(MAX_LINES)
  })

  it('scopes every rule to a .ledger root', async () => {
    const selectors = selectorsOf(await readFile(stylesheetPath, 'utf8'))
    expect(selectors.length).toBeGreaterThan(20)
    const unscoped = selectors.filter(
      (selector) => !/^\.ledger(?:[-_][\w-]+)?(?![\w-])/.test(selector),
    )
    expect(unscoped).toEqual([])
  })

  it('styles parts through data-part and data-state hooks', async () => {
    const selectors = selectorsOf(await readFile(stylesheetPath, 'utf8'))
    expect(selectors.some((selector) => selector.includes('[data-part='))).toBe(
      true,
    )
    expect(
      selectors.some((selector) => selector.includes('[data-state=')),
    ).toBe(true)
  })

  it('reads no GhostVue theme token', async () => {
    const css = await readFile(stylesheetPath, 'utf8')
    expect(css).not.toMatch(/var\(\s*--ghost-/)
  })
})
