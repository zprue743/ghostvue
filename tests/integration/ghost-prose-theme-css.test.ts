/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

/*
 * Static guarantees of `.ghost-prose` (docs/components/code-block-spec.md
 * #prose-styles) that a browser test cannot see directly: zero specificity on
 * every selector, the `@scope` limits, token-only values, and that both the
 * all-in and opt-in stylesheets ship it. Rendering is covered in
 * tests/e2e/prose.spec.ts.
 */

const themesSrc = resolve(process.cwd(), 'packages/themes/src')
const cssPath = resolve(themesSrc, 'ghost-prose.css')

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

interface CssBlock {
  /** Prelude of the block: a selector list or an at-rule. */
  prelude: string
  /** Enclosing at-rule preludes, outermost first. */
  ancestors: string[]
  /** Declarations directly inside the block. */
  declarations: string
}

/** Minimal brace walker; enough for a hand-written recipe file. */
function blocks(css: string): CssBlock[] {
  const source = stripComments(css)
  const result: CssBlock[] = []
  const stack: CssBlock[] = []
  let buffer = ''
  for (const char of source) {
    if (char === '{') {
      const block: CssBlock = {
        prelude: buffer.trim().replace(/\s+/g, ' '),
        ancestors: stack.map((entry) => entry.prelude),
        declarations: '',
      }
      stack.push(block)
      result.push(block)
      buffer = ''
    } else if (char === '}') {
      const block = stack.pop()
      if (block) block.declarations += buffer
      buffer = ''
    } else if (char === ';' && stack.length > 0) {
      const top = stack.at(-1)
      if (top) top.declarations += `${buffer};`
      buffer = ''
    } else {
      buffer += char
    }
  }
  return result
}

/** Splits a selector list on top-level commas. */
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

/**
 * True when the whole selector is one `:where(...)`, optionally followed by a
 * pseudo-element (which adds no specificity worth a consumer's concern).
 */
function isZeroSpecificity(selector: string): boolean {
  if (!selector.startsWith(':where(')) return false
  let depth = 0
  for (let index = ':where'.length; index < selector.length; index += 1) {
    const char = selector[index]
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    if (depth === 0) {
      return /^(?:::[\w-]+)?$/.test(selector.slice(index + 1))
    }
  }
  return false
}

function findHardcodedVisuals(css: string): string[] {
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
  // Lengths come from tokens. `em` stays allowed for type-relative values the
  // spec fixes (inline code at 0.875em, the link underline offset).
  for (const match of source.matchAll(/-?[\d.]+(?:px|ms|s|rem|vw|vh)\b/gi)) {
    if (/^0+(?:\.0+)?[a-z]*$/i.test(match[0])) continue
    violations.push(match[0])
  }
  return [...new Set(violations)]
}

describe('.ghost-prose theme CSS', () => {
  it('puts every rule in the ghostvue-theme layer with zero specificity', async () => {
    const all = blocks(await readFile(cssPath, 'utf8'))
    const styleRules = all.filter((block) => !block.prelude.startsWith('@'))
    expect(styleRules.length).toBeGreaterThan(20)
    for (const rule of styleRules) {
      expect(rule.ancestors[0], rule.prelude).toBe('@layer ghostvue-theme')
      for (const selector of splitSelectorList(rule.prelude)) {
        // A bare `h2 { … }` from the consumer must win, so nothing may add
        // specificity outside :where().
        expect(isZeroSpecificity(selector), selector).toBe(true)
      }
    }
  })

  it('stops element rules at .ghost-not-prose and every [data-part]', async () => {
    const all = blocks(await readFile(cssPath, 'utf8'))
    const scopes = all.filter((block) => block.prelude.startsWith('@scope'))
    expect(scopes).toHaveLength(1)
    const [scope] = scopes
    expect(scope?.prelude).toMatch(
      /\) to \(\.ghost-not-prose, \[data-part\]\)$/,
    )
    // The prose root, plus GhostVue's two part animation shells, each tied
    // to its owning part class. No part-name patterns: another library's
    // `data-part` must keep stopping prose.
    expect(scope?.prelude).toMatch(/^@scope \( ?\.ghost-prose,/)
    expect(scope?.prelude).toContain(
      ".ghost-collapsible-content.ghost-prose > [data-part='content-inner']",
    )
    expect(scope?.prelude).toContain(
      ".ghost-tree-group.ghost-prose > [data-part='group-inner']",
    )
    expect(scope?.prelude).not.toMatch(/\[data-part[$^*~|]=/)
    expect(scope?.prelude).not.toContain('viewport')

    const scoped = all.filter((block) =>
      block.ancestors.some((ancestor) => ancestor.startsWith('@scope')),
    )
    const unscoped = all.filter(
      (block) =>
        !block.prelude.startsWith('@') &&
        !block.ancestors.some((ancestor) => ancestor.startsWith('@scope')),
    )
    // Element styling lives in the scope; outside it only block spacing for
    // embedded components may appear.
    expect(scoped.length).toBeGreaterThan(20)
    for (const rule of unscoped) {
      expect(rule.prelude, rule.prelude).toContain('.ghost-prose >')
      const properties = rule.declarations
        .split(';')
        .map((declaration) => declaration.split(':')[0]?.trim())
        .filter(Boolean)
      for (const property of properties) {
        expect(property).toMatch(/^margin-block(?:-start|-end)?$/)
      }
    }
  })

  it('uses semantic tokens, the mono family, and the scroll margin property', async () => {
    const css = await readFile(cssPath, 'utf8')
    for (const name of [
      '--ghost-type-family-sans',
      '--ghost-type-family-mono',
      '--ghost-type-size-lg',
      '--ghost-type-size-3xl',
      '--ghost-text-default',
      '--ghost-text-muted',
      '--ghost-text-primary',
      '--ghost-space-stack-md',
      '--ghost-space-inset-sm',
      '--ghost-surface-muted-bg',
      '--ghost-status-warning-bg',
      '--ghost-border-strong',
      '--ghost-focus-ring-width',
    ]) {
      expect(css, name).toContain(`var(${name})`)
    }
    expect(css).toContain(
      'scroll-margin-block-start: var(--ghost-prose-scroll-margin, 0)',
    )
    expect(stripComments(css)).not.toContain('max-inline-size: 70ch')
    expect(findHardcodedVisuals(css)).toEqual([])
  })

  it('never branches on color mode or density', async () => {
    const css = stripComments(await readFile(cssPath, 'utf8'))
    expect(css).not.toMatch(/data-ghost-mode|data-ghost-density/)
    // One exception: the hover color of a link is a button color in forced
    // colors, and the text would disappear into the page.
    const hover = '(hover: hover) and (forced-colors: none)'
    expect(css.split(hover)).toHaveLength(2)
    expect(css.replace(hover, '')).not.toMatch(
      /prefers-color-scheme|forced-colors/,
    )
  })

  it('uses logical properties for every inset, indent, and border', async () => {
    const css = stripComments(await readFile(cssPath, 'utf8'))
    expect(css).not.toMatch(
      /\b(?:margin|padding|border)-(?:left|right|top|bottom)\b/,
    )
    expect(css).not.toMatch(/(?:^|[\s;{])(?:width|height):/m)
  })

  it('ships in default.css and as recipes/prose.css', async () => {
    const imports = await readFile(
      resolve(themesSrc, '.registries/component-imports.generated.css'),
      'utf8',
    )
    expect(imports).toContain("@import '../ghost-prose.css';")
    // copy-css publishes every src/ghost-<slug>.css as recipes/<slug>.css.
    const copyCss = await readFile(
      resolve(process.cwd(), 'packages/themes/scripts/copy-css.mjs'),
      'utf8',
    )
    expect(copyCss).toContain('/^ghost-([\\w-]+\\.css)$/')
  })
})
