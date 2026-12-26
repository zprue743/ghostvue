/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import ts from 'typescript'
import { describe, expect, it } from 'vitest'

/*
 * The cookie reader printed in docs/themes/switching.md, run as printed. The
 * inline script of the same guide runs in tests/e2e/theme-switching.spec.ts.
 */
const guide = readFileSync(
  resolve(process.cwd(), 'docs/themes/switching.md'),
  'utf8',
)
const source =
  /```ts\n(const allowed[\s\S]*?export function themeAttributes[\s\S]*?)```/.exec(
    guide,
  )?.[1] ?? ''
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
})
const { themeAttributes } = (await import(
  `data:text/javascript,${encodeURIComponent(outputText)}`
)) as { themeAttributes: (cookies?: string) => string }

const cookie = (value: unknown) =>
  `session=1; appearance=${encodeURIComponent(JSON.stringify(value))}; other=2`

describe('the theme switching guide', () => {
  it('renders the attributes of a stored choice', () => {
    expect(
      themeAttributes(
        cookie({ theme: 'calm', mode: 'dark', density: 'compact' }),
      ),
    ).toBe(
      ' data-ghost-theme="calm" data-ghost-mode="dark" data-ghost-density="compact"',
    )
  })

  it('leaves out values it does not know', () => {
    expect(
      themeAttributes(
        cookie({
          theme: '"><script>alert(1)</script>',
          mode: 'auto',
          density: 'spacious',
        }),
      ),
    ).toBe(' data-ghost-density="spacious"')
  })

  it.each([
    ['no cookies', undefined],
    ['no choice', 'session=1'],
    ['a broken value', 'appearance=%7Bnope'],
    ['a value that cannot be decoded', 'appearance=%'],
    ['null', cookie(null)],
  ])('renders nothing for %s', (_name, cookies) => {
    expect(themeAttributes(cookies)).toBe('')
  })
})
