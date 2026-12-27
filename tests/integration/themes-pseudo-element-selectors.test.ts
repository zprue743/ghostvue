/** @vitest-environment node */

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const themesSrc = resolve(process.cwd(), 'packages/themes/src')

/**
 * Pseudo-elements written inside a selector function. `:where()` and `:is()`
 * drop an argument they cannot use without an error, so
 * `:where(.ghost-input::placeholder)` never matches anything and its
 * declarations are lost. The pseudo-element has to follow the function:
 * `:where(.ghost-input)::placeholder`.
 */
function trappedPseudoElements(css: string): string[] {
  // Blank out comments but keep their newlines, so line numbers stay right.
  const source = css.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    comment.replace(/[^\n]/g, ' '),
  )
  const found: string[] = []
  // For each open parenthesis: does it belong to one of these functions?
  const open: boolean[] = []
  const tokens =
    /"[^"]*"|'[^']*'|:(?:where|is|not|has)\(|\(|\)|::?(?:before|after|first-line|first-letter)(?![\w-])|::[\w-]+/gi
  for (const match of source.matchAll(tokens)) {
    const [token] = match
    if (token.endsWith('(')) {
      open.push(token !== '(')
    } else if (token === ')') {
      open.pop()
    } else if (token.startsWith(':') && open.includes(true)) {
      const line = source.slice(0, match.index).split('\n').length
      found.push(`line ${String(line)}: ${token}`)
    }
  }
  return found
}

/**
 * At-rules nested in a rule for a pseudo-element. esbuild 0.21.5, the CSS
 * minifier of Vite 5, unwraps them and drops the selector, which leaves a rule
 * that browsers ignore. The at-rule has to go around the whole rule.
 */
function atRulesInPseudoElements(css: string): string[] {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    comment.replace(/[^\n]/g, ' '),
  )
  const found: string[] = []
  // For each open block: is it, or is it inside, a pseudo-element rule?
  const open: boolean[] = []
  let prelude = ''
  for (const match of source.matchAll(/"[^"]*"|'[^']*'|[{};]|[^"'{};]+/g)) {
    const [token] = match
    if (token === '{') {
      const head = prelude.trim()
      const inside = open.at(-1) ?? false
      if (inside && head.startsWith('@')) {
        const line = source.slice(0, match.index).split('\n').length
        found.push(`line ${String(line)}: ${head.split(/[\s(]/)[0] ?? head}`)
      }
      open.push(
        inside ||
          /(?:::[\w-]+(?:\([^()]*\))?|:(?:before|after|first-line|first-letter))(?=\s*(?::[\w-]+\s*)*(?:,|$))/i.test(
            head,
          ),
      )
      prelude = ''
    } else if (token === '}') {
      open.pop()
      prelude = ''
    } else if (token === ';') {
      prelude = ''
    } else {
      prelude += token
    }
  }
  return found
}

function stylesheets(): string[] {
  return readdirSync(themesSrc, { recursive: true, encoding: 'utf8' }).filter(
    (file) => file.endsWith('.css'),
  )
}

describe('pseudo-elements in theme selectors', () => {
  it('finds a pseudo-element at any depth and names its line', () => {
    expect(
      trappedPseudoElements(
        ':where(.a, .b)::placeholder {}\n:where(.a::placeholder) {}',
      ),
    ).toEqual(['line 2: ::placeholder'])
    expect(
      trappedPseudoElements(':is(.a:not(:disabled) .b::before) {}'),
    ).toEqual(['line 1: ::before'])
    expect(trappedPseudoElements(':where(.a:after) {}')).toEqual([
      'line 1: :after',
    ])
  })

  it('ignores comments, strings and selectors that end the list first', () => {
    expect(
      trappedPseudoElements(
        `/* :where(.a::before) */
        :where(.a[data-x=')::before'], .b:not(:hover))::after { inset: calc(1px * (2 + 1)); }
        @supports (selector(.a::marker)) { .a::marker { color: red; } }`,
      ),
    ).toEqual([])
  })

  it('keeps every pseudo-element outside :where() and :is() in the shipped CSS', () => {
    const files = stylesheets()
    expect(files).toContain('ghost-input.css')
    const trapped = files.flatMap((file) =>
      trappedPseudoElements(readFileSync(resolve(themesSrc, file), 'utf8')).map(
        (place) => `${file} ${place}`,
      ),
    )
    expect(trapped).toEqual([])
  })
})

describe('at-rules in theme pseudo-element rules', () => {
  it('finds one at any depth and names its line', () => {
    expect(
      atRulesInPseudoElements(
        ':where(.a)::after { content: ""; @media print { display: none; } }',
      ),
    ).toEqual(['line 1: @media'])
    expect(
      atRulesInPseudoElements(
        '.a::before,\n.b {\n&:hover {\n@supports (color: red) {} } }',
      ),
    ).toEqual(['line 4: @supports'])
  })

  it('accepts an at-rule around the rule, or nested in an element rule', () => {
    expect(
      atRulesInPseudoElements(
        `@media print { .a::after { content: '{'; } }
        .b:not(:hover) { @media print { color: red; } }
        /* .c::after { @media print {} } */`,
      ),
    ).toEqual([])
  })

  it('keeps at-rules out of pseudo-element rules in the shipped CSS', () => {
    const nested = stylesheets().flatMap((file) =>
      atRulesInPseudoElements(
        readFileSync(resolve(themesSrc, file), 'utf8'),
      ).map((place) => `${file} ${place}`),
    )
    expect(nested).toEqual([])
  })
})
