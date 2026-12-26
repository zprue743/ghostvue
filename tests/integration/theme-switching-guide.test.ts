/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import ts from 'typescript'
import { afterEach, describe, expect, it, vi } from 'vitest'

/*
 * The cookie code printed in docs/themes/switching.md, run as printed. The
 * inline script of the same guide runs in tests/e2e/theme-switching.spec.ts.
 */
const guide = readFileSync(
  resolve(process.cwd(), 'docs/themes/switching.md'),
  'utf8',
)
/** Imports the printed TypeScript block that contains `marker`. */
async function printed<T>(marker: string): Promise<T> {
  const source = [...guide.matchAll(/```ts\n([\s\S]*?)```/g)]
    .map(([, code = '']) => code)
    .find((code) => code.includes(marker))
  if (!source) throw new Error(`The guide has no code with ${marker}`)
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  })
  return (await import(
    `data:text/javascript,${encodeURIComponent(outputText)}`
  )) as T
}

const { themeAttributes } = await printed<{
  themeAttributes: (cookies?: string) => string
}>('function themeAttributes')
const { readChoice, writeChoice } = await printed<{
  readChoice: () => string | null
  writeChoice: (value: string) => void
}>('function readChoice')

const cookie = (value: unknown) =>
  `session=1; appearance=${encodeURIComponent(JSON.stringify(value))}; other=2`

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the theme switching guide', () => {
  it('reads the choice in the settings and on the server as it was written', () => {
    const page = { cookie: 'session=1' }
    vi.stubGlobal('document', page)
    expect(readChoice()).toBeNull()

    const choice = '{"theme":"mono","mode":"dark","density":"auto"}'
    writeChoice(choice)
    // The browser keeps the pair and drops the attributes after it.
    page.cookie = `session=1; ${page.cookie.split('; ')[0] ?? ''}; other=2`
    expect(readChoice()).toBe(choice)
    expect(themeAttributes(page.cookie)).toBe(
      ' data-ghost-theme="mono" data-ghost-mode="dark"',
    )
  })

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
