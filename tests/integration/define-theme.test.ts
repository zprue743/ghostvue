/** @vitest-environment node */

import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  applyContrastAdjustments,
  defineTheme,
  DefineThemeError,
  FLAGSHIP_THEME_INPUTS,
} from '../../packages/themes/scripts/lib/define-theme.js'
import {
  evaluateContrast,
  extractGradientStopColors,
} from '../../packages/themes/scripts/lib/contrast.js'

describe('defineTheme', () => {
  it('applies documented defaults', () => {
    const theme = defineTheme({ name: 'acme', primary: '#0f766e' })

    expect(theme.name).toBe('acme')
    expect(theme.manifest.theme).toBe('acme')
    expect(theme.manifest.defaultDensity).toBe('comfortable')
    expect(
      theme.tokens.find((token) => token.name === 'roundness.amount')?.value
        .light,
    ).toBe('1')
    expect(
      theme.tokens.find((token) => token.name === 'motion.intensity')?.value
        .light,
    ).toBe('1')
    expect(theme.css).toContain("[data-ghost-theme='acme']")
    expect(theme.css).not.toMatch(/:where\(\.ghost-themed-scope/)
    expect(theme.css).toContain('--ghost-roundness: 1;')
  })

  it('throws on reserved names, bad hues, and invalid enums', () => {
    expect(() => defineTheme({ name: 'default', primary: 200 })).toThrow(
      DefineThemeError,
    )
    expect(() => defineTheme({ name: 'Nope', primary: 200 })).toThrow(
      /kebab-case/,
    )
    expect(() => defineTheme({ name: 'acme', primary: 400 })).toThrow(
      /between 0 and 360/,
    )
    expect(() =>
      defineTheme({ name: 'acme', primary: 'currentColor' }),
    ).toThrow(/absolute color/)
    expect(() =>
      defineTheme({ name: 'acme', primary: 200, density: 'cozy' } as never),
    ).toThrow(/density/)
    expect(() =>
      defineTheme({ name: 'acme', primary: 200, roundness: 2 }),
    ).toThrow(/roundness/)
    expect(() =>
      defineTheme({
        name: 'acme',
        primary: 200,
        interactivity: 'loud',
      } as never),
    ).toThrow(/interactivity/)
  })

  it('maps interactivity flavors onto spotlight tokens', () => {
    const subtle = defineTheme({ name: 'acme', primary: '#0f766e' })
    expect(
      subtle.tokens.find((token) => token.name === 'interactive.spotlight.size')
        ?.value.light,
    ).toBe('10rem')
    expect(
      subtle.tokens.find(
        (token) => token.name === 'interactive.spotlight.opacity',
      )?.value.light,
    ).toBe('0.28')

    const none = defineTheme({
      name: 'quiet',
      primary: '#0f766e',
      interactivity: 'none',
    })
    expect(
      none.tokens.find((token) => token.name === 'interactive.spotlight.size')
        ?.value.light,
    ).toBe('0px')
    expect(
      none.tokens.find(
        (token) => token.name === 'interactive.spotlight.opacity',
      )?.value.light,
    ).toBe('0')

    const expressive = defineTheme({
      name: 'loud',
      primary: '#0f766e',
      interactivity: 'expressive',
    })
    expect(
      expressive.tokens.find(
        (token) => token.name === 'interactive.spotlight.size',
      )?.value.light,
    ).toBe('20rem')
    expect(
      expressive.tokens.find(
        (token) => token.name === 'interactive.spotlight.opacity',
      )?.value.light,
    ).toBe('0.75')
  })

  it('assigns flagship interactivity recipes', () => {
    const byName = Object.fromEntries(
      FLAGSHIP_THEME_INPUTS.map((input) => [input.name, input]),
    )
    expect(byName.calm?.roundness).toBe(0.5)
    expect(byName.calm?.interactivity).toBe('subtle')
    expect(byName.mono?.interactivity).toBe('subtle')
    expect(byName.vibrant?.interactivity).toBe('expressive')

    const vibrantInput = FLAGSHIP_THEME_INPUTS.find(
      (input) => input.name === 'vibrant',
    )
    expect(vibrantInput).toBeDefined()
    if (!vibrantInput) return
    const vibrant = defineTheme(vibrantInput)
    expect(
      vibrant.tokens.find(
        (token) => token.name === 'interactive.spotlight.opacity',
      )?.value.light,
    ).toBe('0.75')
  })

  it('auto-adjusts action fills so a light brand seed still meets AA', () => {
    const theme = defineTheme({ name: 'sun', primary: '#facc15' })
    const bg = theme.tokens.find((token) => token.name === 'action.primary.bg')
    const fg = theme.tokens.find((token) => token.name === 'action.primary.fg')
    const from = theme.tokens.find(
      (token) => token.name === 'action.primary.gradient.from',
    )
    const to = theme.tokens.find(
      (token) => token.name === 'action.primary.gradient.to',
    )
    const gradient = theme.tokens.find(
      (token) => token.name === 'gradient.action.primary',
    )
    const spotlight = theme.tokens.find(
      (token) => token.name === 'interactive.spotlight.color',
    )

    expect(bg?.value.light).not.toBe('#facc15')
    expect(fg?.value.light).toBe('#ffffff')
    expect(gradient?.value.light).toContain(from?.value.light)
    expect(gradient?.value.light).toContain(to?.value.light)
    expect(gradient?.value.light).not.toContain('#facc15')
    expect(extractGradientStopColors(gradient?.value.light ?? '')).toEqual([
      from?.value.light,
      to?.value.light,
    ])
    expect(gradient).toBeDefined()
    if (!gradient) return
    expect(theme.css).toContain(
      `--ghost-gradient-action-primary: ${gradient.value.light};`,
    )
    expect(spotlight?.value.light).toBe(bg?.value.light)
    expect(
      evaluateContrast(theme.tokens).filter((row) => !row.passesWcagAa),
    ).toEqual([])
  })

  it('rebuilds solid action gradients when gradient flavor is none on a light primary', () => {
    const theme = defineTheme({
      name: 'sun-flat',
      primary: '#facc15',
      gradient: 'none',
    })
    const bg = theme.tokens.find((token) => token.name === 'action.primary.bg')
    const gradient = theme.tokens.find(
      (token) => token.name === 'gradient.action.primary',
    )

    expect(bg?.value.light).not.toBe('#facc15')
    expect(extractGradientStopColors(gradient?.value.light ?? '')).toEqual([
      bg?.value.light,
      bg?.value.light,
    ])
    expect(
      evaluateContrast(theme.tokens).filter((row) => !row.passesWcagAa),
    ).toEqual([])
  })

  it('throws when no foreground candidate can meet AA', () => {
    expect(() =>
      applyContrastAdjustments([
        {
          name: 'surface.bg',
          tier: 'semantic',
          type: 'color',
          value: { light: '#777777', dark: '#777777' },
        },
        {
          name: 'surface.fg',
          tier: 'semantic',
          type: 'color',
          value: { light: '#777777', dark: '#777777' },
        },
      ]),
    ).toThrow(DefineThemeError)
  })
})

describe('flagship themes', () => {
  it('compiles calm, vibrant, and mono through the WCAG AA gate', async () => {
    for (const input of FLAGSHIP_THEME_INPUTS) {
      const theme = defineTheme(input)
      const failures = evaluateContrast(theme.tokens).filter(
        (row) => !row.passesWcagAa,
      )
      expect(failures, JSON.stringify(failures, null, 2)).toEqual([])
      expect(theme.css).toContain(`[data-ghost-theme='${input.name}']`)
      const scrim = theme.tokens.find((token) => token.name === 'scrim')
      expect(scrim?.cssVar).toBe('--ghost-scrim')
      for (const mode of ['light', 'dark'] as const) {
        const paletteName =
          mode === 'light' ? 'color.neutral.1000' : 'color.neutral.dark.1000'
        const palette = theme.tokens.find((token) => token.name === paletteName)
        if (!palette) throw new Error(`Missing palette token: ${paletteName}`)
        const value = `color-mix(in srgb, ${palette.value[mode]} 60%, transparent)`
        expect(scrim?.value[mode]).toBe(value)
        expect(theme.css).toContain(`--ghost-scrim: ${value};`)
      }
      expect(theme.css).toContain('--ghost-scrim: transparent;')
      expect(theme.css).not.toMatch(/:where\(\.ghost-themed-scope/)
      expect(
        await readFile(
          resolve(
            process.cwd(),
            `packages/themes/src/generated/${input.name}.css`,
          ),
          'utf8',
        ),
      ).toBe(theme.css)
    }
  })
})

describe('defineTheme fontFamily', () => {
  const recipesDir = resolve(process.cwd(), 'packages/themes/src')
  const family = '"JetBrains Mono", ui-monospace, monospace'

  async function recipeFamilyVars(): Promise<Set<string>> {
    const vars = new Set<string>()
    for (const file of await readdir(recipesDir)) {
      if (!file.endsWith('.css')) continue
      const css = await readFile(resolve(recipesDir, file), 'utf8')
      for (const match of css.matchAll(
        /var\((--ghost-[a-z0-9-]*family[a-z0-9-]*)/g,
      )) {
        vars.add(match[1] ?? '')
      }
    }
    return vars
  }

  function declarations(css: string, cssVar: string): string[] {
    return [...css.matchAll(new RegExp(`${cssVar}: ([^;]*);`, 'g'))].map(
      (match) => match[1] ?? '',
    )
  }

  it('sets every family token the themed recipes read', async () => {
    const recipeVars = await recipeFamilyVars()
    // The code face is deliberately outside `fontFamily`: a theme that changes
    // its text face rarely wants a different code face (prose spec, D10).
    expect(recipeVars).toContain('--ghost-type-family-mono')
    const vars = new Set(
      [...recipeVars].filter((cssVar) => cssVar !== '--ghost-type-family-mono'),
    )
    // Action labels read their own family token; both must follow the theme.
    expect([...vars].sort()).toEqual([
      '--ghost-action-label-family',
      '--ghost-type-family-sans',
    ])

    const theme = defineTheme({
      name: 'ledger',
      primary: '#0f766e',
      fontFamily: family,
    })
    expect(theme.css).toContain("[data-ghost-theme='ledger']")
    for (const cssVar of vars) {
      const values = declarations(theme.css, cssVar)
      expect(values.length, cssVar).toBeGreaterThan(0)
      expect(new Set(values), cssVar).toEqual(new Set([family]))
      const token = theme.tokens.find((entry) => entry.cssVar === cssVar)
      expect(token?.value).toEqual({ light: family, dark: family })
    }
  })

  it('leaves the mono code face untouched', () => {
    const theme = defineTheme({
      name: 'ledger',
      primary: '#0f766e',
      fontFamily: family,
    })
    const values = declarations(theme.css, '--ghost-type-family-mono')
    expect(values.length).toBeGreaterThan(0)
    expect(new Set(values)).toEqual(
      new Set([
        'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
      ]),
    )
  })

  it('normalizes spacing between entries', () => {
    const theme = defineTheme({
      name: 'ledger',
      primary: 200,
      fontFamily: '  "Inter"  ,Helvetica   Neue,sans-serif ',
    })
    expect(declarations(theme.css, '--ghost-type-family-sans')[0]).toBe(
      '"Inter", Helvetica Neue, sans-serif',
    )
  })

  it('changes only the family declarations', () => {
    const input = { name: 'acme', primary: '#0f766e', roundness: 0.5 }
    const plain = defineTheme(input)
    const themed = defineTheme({ ...input, fontFamily: family })
    const systemStack = declarations(plain.css, '--ghost-type-family-sans')[0]
    if (!systemStack) throw new Error('Missing --ghost-type-family-sans')
    expect(themed.css).not.toBe(plain.css)
    expect(themed.css.replaceAll(family, systemStack)).toBe(plain.css)
  })

  it('leaves CSS byte-identical when omitted', () => {
    const input = { name: 'acme', primary: '#0f766e' }
    expect(defineTheme({ ...input, fontFamily: undefined }).css).toBe(
      defineTheme(input).css,
    )
    // Flagships omit fontFamily; the flagship suite above pins their CSS to
    // the checked-in sheets, which predate the input.
    for (const input of FLAGSHIP_THEME_INPUTS) {
      expect(input).not.toHaveProperty('fontFamily')
    }
  })

  it('rejects values that could break out of the declaration', () => {
    for (const bad of [
      'Inter; color: red',
      'Inter } body { color: red',
      'Inter {',
      '</style><script>',
      'Inter\nmonospace',
      'Inter\r',
      '"Inter',
      "'Inter",
      'Inter /* x',
      'url(x)',
      'Inter\\, sans',
      'Inter, , sans-serif',
      '',
      '   ',
      'inherit',
      'Inter, initial',
      '123',
      '-1',
      'Inter, 9px Sans',
      '"Foo, Inc.',
    ]) {
      expect(
        () => defineTheme({ name: 'acme', primary: 200, fontFamily: bad }),
        JSON.stringify(bad),
      ).toThrow(DefineThemeError)
    }
    expect(() =>
      defineTheme({ name: 'acme', primary: 200, fontFamily: 42 } as never),
    ).toThrow(/fontFamily must be a string/)
    expect(() =>
      defineTheme({
        name: 'acme',
        primary: 200,
        fontFamily: 'a'.repeat(600),
      }),
    ).toThrow(/at most/)
  })

  it('keeps commas inside quoted names in one entry', () => {
    const value = '"Foo, Inc.", \'Bar, Ltd\', sans-serif'
    const theme = defineTheme({ name: 'acme', primary: 200, fontFamily: value })
    expect(declarations(theme.css, '--ghost-type-family-sans')[0]).toBe(value)
  })

  it('accepts unquoted identifiers that start with _, - or --', () => {
    const value = '_Private Sans, -vendor-face, --custom, Inter'
    const theme = defineTheme({ name: 'acme', primary: 200, fontFamily: value })
    expect(declarations(theme.css, '--ghost-type-family-sans')[0]).toBe(value)
  })

  it('accepts quoted names with punctuation and non-Latin families', () => {
    const value = "'Font Awesome 6', \"O'Brien Sans\", 游ゴシック, system-ui"
    const theme = defineTheme({ name: 'acme', primary: 200, fontFamily: value })
    expect(declarations(theme.css, '--ghost-action-label-family')[0]).toBe(
      value,
    )
  })
})
