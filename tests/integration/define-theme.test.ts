/** @vitest-environment node */

import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  readPaletteSheetStamp,
  sharedPaletteSheetHash,
} from '../../packages/themes/scripts/lib/compile-tokens.js'
import {
  applyContrastAdjustments,
  checkPaletteSheet,
  defineTheme,
  DefineThemeError,
  FLAGSHIP_THEME_INPUTS,
  sharedSheetHash,
  type DefineThemeFailure,
  type DefineThemeInput,
  type ThemeOverrides,
  type ThemeOverrideToken,
  type ThemeValueOverrides,
} from '../../packages/themes/scripts/lib/define-theme.js'
import {
  chartScaleOrderFailures,
  evaluateButtonTextContrast,
  evaluateContrast,
  extractGradientStopColors,
  RAISED_SURFACES,
} from '../../packages/themes/scripts/lib/contrast.js'
import { wcagContrastRatio } from '../support/wcag-contrast'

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
    ).toBe('0.32')
  })

  it('assigns flagship interactivity recipes', () => {
    const byName = Object.fromEntries(
      FLAGSHIP_THEME_INPUTS.map((input) => [input.name, input]),
    )
    expect(byName['calm']?.roundness).toBe(0.5)
    expect(byName['calm']?.interactivity).toBe('subtle')
    expect(byName['mono']?.interactivity).toBe('subtle')
    expect(byName['vibrant']?.interactivity).toBe('expressive')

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
    ).toBe('0.32')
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
    expect(
      declarations(theme.css, '--ghost-gradient-action-primary'),
    ).toContain(gradient.value.light)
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
          description: '',
          value: { light: '#777777', dark: '#777777' },
        },
        {
          name: 'surface.fg',
          tier: 'semantic',
          type: 'color',
          description: '',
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
        expect(declarations(theme.css, '--ghost-scrim')).toContain(value)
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

/** Values a sheet declares for a token; a value that varies by mode is two. */
function declarations(css: string, cssVar: string): string[] {
  return [...css.matchAll(new RegExp(`${cssVar}: ([^;]*);`, 'g'))].flatMap(
    ([, value = '']) => {
      const modes =
        /^var\(--_ghost-light, (.*)\)var\(--_ghost-dark, (.*)\)$/.exec(value)
      return modes ? modes.slice(1) : [value]
    },
  )
}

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

describe('defineTheme monoFamily', () => {
  const mono = '"JetBrains Mono", ui-monospace, monospace'
  const systemMono =
    'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'

  it('sets only the code face token', () => {
    const input = { name: 'ledger', primary: '#0f766e' }
    const plain = defineTheme(input)
    const themed = defineTheme({ ...input, monoFamily: mono })

    const values = declarations(themed.css, '--ghost-type-family-mono')
    expect(values.length).toBeGreaterThan(0)
    expect(new Set(values)).toEqual(new Set([mono]))
    const token = themed.tokens.find(
      (entry) => entry.cssVar === '--ghost-type-family-mono',
    )
    expect(token?.value).toEqual({ light: mono, dark: mono })

    // The text faces keep the system sans stack.
    for (const cssVar of [
      '--ghost-type-family-sans',
      '--ghost-action-label-family',
    ]) {
      expect(declarations(themed.css, cssVar), cssVar).toEqual(
        declarations(plain.css, cssVar),
      )
    }
    // Nothing else in the sheet moves.
    expect(themed.css).not.toBe(plain.css)
    expect(declarations(plain.css, '--ghost-type-family-mono')[0]).toBe(
      systemMono,
    )
    expect(themed.css.replaceAll(mono, systemMono)).toBe(plain.css)
  })

  it('combines with fontFamily without either overwriting the other', () => {
    const sans = '"Inter", system-ui, sans-serif'
    const theme = defineTheme({
      name: 'ledger',
      primary: 200,
      fontFamily: sans,
      monoFamily: mono,
    })
    expect(
      new Set(declarations(theme.css, '--ghost-type-family-mono')),
    ).toEqual(new Set([mono]))
    for (const cssVar of [
      '--ghost-type-family-sans',
      '--ghost-action-label-family',
    ]) {
      expect(new Set(declarations(theme.css, cssVar)), cssVar).toEqual(
        new Set([sans]),
      )
    }
  })

  it('normalizes spacing between entries like fontFamily', () => {
    const theme = defineTheme({
      name: 'ledger',
      primary: 200,
      monoFamily: '  "Fira Code"  ,ui-monospace,   monospace ',
    })
    expect(declarations(theme.css, '--ghost-type-family-mono')[0]).toBe(
      '"Fira Code", ui-monospace, monospace',
    )
  })

  it('leaves CSS byte-identical when omitted', () => {
    const input = { name: 'acme', primary: '#0f766e' }
    expect(defineTheme({ ...input, monoFamily: undefined }).css).toBe(
      defineTheme(input).css,
    )
    // Flagships omit monoFamily; the flagship suite above pins their CSS to
    // the checked-in sheets. The `mono` flagship is a palette, not a typeface.
    for (const input of FLAGSHIP_THEME_INPUTS) {
      expect(input).not.toHaveProperty('monoFamily')
    }
  })

  it('rejects the same values as fontFamily and names the input', () => {
    for (const bad of [
      'Fira Code; color: red',
      'Fira Code } body { color: red',
      '</style><script>',
      'Fira Code\nmonospace',
      '"Fira Code',
      'Fira /* x',
      'url(x)',
      'Fira, , monospace',
      '',
      'inherit',
      '123',
    ]) {
      expect(
        () => defineTheme({ name: 'acme', primary: 200, monoFamily: bad }),
        JSON.stringify(bad),
      ).toThrow(/^monoFamily /)
    }
    expect(() =>
      defineTheme({ name: 'acme', primary: 200, monoFamily: 42 } as never),
    ).toThrow(/monoFamily must be a string/)
    expect(() =>
      defineTheme({
        name: 'acme',
        primary: 200,
        monoFamily: 'a'.repeat(600),
      }),
    ).toThrow(/monoFamily must be at most/)
  })
})

describe('defineTheme ink', () => {
  const tokenValue = (theme: ReturnType<typeof defineTheme>, name: string) => {
    const token = theme.tokens.find((entry) => entry.name === name)
    if (!token) throw new Error(`Missing token ${name}`)
    return token.value
  }
  const inkTokens = ['surface.fg', 'text.default', 'border.focus']

  it('keeps the fixed ink and byte-identical CSS by default', () => {
    const input = { name: 'acme', primary: '#8a5a00', neutralTint: '#7a6a4f' }
    const plain = defineTheme(input)
    const fixed = defineTheme({ ...input, ink: 'fixed' })
    expect(fixed.css).toBe(plain.css)
    expect(fixed.paletteCss).toBe(plain.paletteCss)
    expect(tokenValue(plain, 'text.default')).toEqual({
      light: '#0f172a',
      dark: '#f8fafc',
    })
  })

  it('moves text and focus colors onto the neutral hue', () => {
    const theme = defineTheme({
      name: 'acme',
      primary: '#8a5a00',
      neutralTint: '#7a6a4f',
      ink: 'tinted',
    })
    for (const name of inkTokens) {
      for (const mode of ['light', 'dark'] as const) {
        const hex = tokenValue(theme, name)[mode]
        const [r = 0, , b = 0] = [1, 3, 5].map((index) =>
          Number.parseInt(hex.slice(index, index + 2), 16),
        )
        // Slate is bluer than it is red; a warm tint is the reverse.
        expect(r, `${name} ${mode} ${hex}`).toBeGreaterThan(b)
      }
    }
    expect(tokenValue(theme, 'focus.ring.color')).toEqual(
      tokenValue(theme, 'border.focus'),
    )
    expect(
      evaluateContrast(theme.tokens).filter((row) => !row.passesWcagAa),
    ).toEqual([])
  })

  it('drops the hue with neutralTint none', () => {
    const theme = defineTheme({
      name: 'acme',
      primary: '#8a5a00',
      neutralTint: 'none',
      ink: 'tinted',
    })
    for (const name of inkTokens) {
      for (const mode of ['light', 'dark'] as const) {
        expect(tokenValue(theme, name)[mode]).toMatch(/^#(..)\1\1$/)
      }
    }
  })

  it('rejects unknown flavors', () => {
    expect(() =>
      defineTheme({ name: 'acme', primary: 200, ink: 'warm' } as never),
    ).toThrow(/ink must be one of fixed, tinted/)
  })
})

describe('defineTheme overrides', () => {
  // The brand palette in docs/themes/define-theme.md. Keep the two in sync.
  const panel = { light: '#fffaf0', dark: '#211a11' }
  const input: DefineThemeInput = {
    name: 'harbor',
    primary: '#8a5a00',
    neutralTint: '#7a6a4f',
    ink: 'tinted',
    status: { info: '#5b6b3a' },
    overrides: {
      'surface.bg': { light: '#f7f1e6', dark: '#17120b' },
      'surface.subtle.bg': { light: '#f1e8d8', dark: '#1d160e' },
      'surface.muted.bg': { light: '#eadfca', dark: '#2c2318' },
      'elevation.1.bg': panel,
      'elevation.2.bg': panel,
      'elevation.3.bg': panel,
      'elevation.4.bg': panel,
      'elevation.5.bg': panel,
      'surface.fg': { light: '#2b2013', dark: '#f3e9d8' },
      'text.muted': { light: '#6a5a43', dark: '#bfae92' },
      'text.subtle': { light: '#75654c', dark: '#a89878' },
      'border.default': { light: '#ddd0b8', dark: '#3d3222' },
      'border.hairline': {
        light: 'rgb(43 32 19 / 0.16)',
        dark: 'rgb(243 233 216 / 0.16)',
      },
    },
  }
  const base = { name: 'acme', primary: '#0f766e' }
  const withOverrides = (overrides: unknown) => () =>
    defineTheme({ ...base, overrides } as DefineThemeInput)
  /** Failing pairs, apart from the fixed chart colors on an overridden surface. */
  const contrastFailures = (theme: ReturnType<typeof defineTheme>) =>
    evaluateContrast(theme.tokens).filter(
      (row) =>
        !row.passesWcagAa &&
        !(row.fg.startsWith('chart.series.') && row.bg.startsWith('surface.')),
    )

  it('uses the exact colors in both modes and passes the contrast gate', () => {
    const theme = defineTheme(input)
    for (const [name, value] of Object.entries(input.overrides ?? {})) {
      const token = theme.tokens.find((entry) => entry.name === name)
      if (name === 'border.hairline') {
        expect(token?.value).toEqual({ light: '#2b201329', dark: '#f3e9d829' })
        continue
      }
      expect(token?.value, name).toEqual(value)
    }
    // Aliases follow the token they read.
    const text = theme.tokens.find((entry) => entry.name === 'text.default')
    expect(text?.value).toEqual({ light: '#2b2013', dark: '#f3e9d8' })
    expect(new Set(declarations(theme.css, '--ghost-surface-bg'))).toEqual(
      new Set(['#f7f1e6', '#17120b', 'Canvas']),
    )
    expect(contrastFailures(theme)).toEqual([])
  })

  it('accepts a page color that the fixed chart colors do not fit', () => {
    const series = (theme: ReturnType<typeof defineTheme>) =>
      theme.tokens
        .filter((token) => token.name.startsWith('chart.series.'))
        .map((token) => token.value)
    const theme = defineTheme(input)
    expect(
      evaluateContrast(theme.tokens).some(
        (row) => row.fg.startsWith('chart.series.') && !row.passesWcagAa,
      ),
    ).toBe(true)
    expect(series(theme)).toHaveLength(4)
    expect(series(theme)).toEqual(series(defineTheme(base)))
  })

  it('leaves output byte-identical when omitted or empty', () => {
    const plain = defineTheme(base)
    for (const overrides of [undefined, {}]) {
      const theme = withOverrides(overrides)()
      expect(theme.css).toBe(plain.css)
      expect(theme.paletteCss).toBe(plain.paletteCss)
    }
  })

  it('does not change the input object', () => {
    const before = structuredClone(input)
    defineTheme(input)
    expect(input).toEqual(before)
  })

  it('re-picks generated text that an overridden surface makes unreadable', () => {
    const night = { light: '#17120b', dark: '#17120b' }
    const theme = defineTheme({
      ...base,
      overrides: {
        'surface.bg': night,
        'surface.subtle.bg': night,
        'surface.muted.bg': night,
        'border.focus': { light: '#e0a84a', dark: '#e0a84a' },
      },
    })
    expect(
      theme.tokens.find((token) => token.name === 'text.default')?.value.light,
    ).toBe('#ffffff')
    expect(contrastFailures(theme)).toEqual([])
  })

  it('throws instead of replacing an unreadable override, naming the pair', () => {
    expect(
      withOverrides({ 'text.muted': { light: '#b0a89a', dark: '#bfae92' } }),
    ).toThrow(DefineThemeError)
    expect(
      withOverrides({ 'text.muted': { light: '#b0a89a', dark: '#bfae92' } }),
    ).toThrow(/text\.muted #b0a89a on surface\.bg #ffffff \(light\) is 2\.36:1/)
    // Both sides overridden, and only on a recessed surface.
    expect(
      withOverrides({
        'text.muted': { light: '#666666', dark: '#cccccc' },
        'surface.muted.bg': { light: '#bbbbbb', dark: '#222222' },
      }),
    ).toThrow(/text\.muted #666666 on surface\.muted\.bg #bbbbbb \(light\)/)
  })

  it('checks the focus color against the page at 3:1', () => {
    expect(
      withOverrides({ 'border.focus': { light: '#ffeeaa', dark: '#ffeeaa' } }),
    ).toThrow(/border\.focus #ffeeaa on surface\.bg #ffffff \(light\).*3:1/)
    // A new page color can hide the generated focus color.
    expect(
      withOverrides({ 'surface.bg': { light: '#17120b', dark: '#17120b' } }),
    ).toThrow(/border\.focus #0f172a on surface\.bg #17120b \(light\)/)
  })

  it('sets the focus ring with border.focus', () => {
    const value = { light: '#8a5a00', dark: '#e0a84a' }
    const theme = withOverrides({ 'border.focus': value })()
    for (const name of ['border.focus', 'focus.ring.color']) {
      expect(
        theme.tokens.find((token) => token.name === name)?.value,
        name,
      ).toEqual(value)
    }
  })

  it('rejects unknown tokens and incomplete values, naming the token', () => {
    const white = { light: '#ffffff', dark: '#ffffff' }
    for (const token of ['surface.nope', 'status.info.bg', 'color.ink']) {
      expect(withOverrides({ [token]: white })).toThrow(
        new RegExp(`cannot set "${token.replaceAll('.', '\\.')}"`),
      )
    }
    const cases: [unknown, RegExp][] = [
      [{ light: '#ffffff' }, /"surface\.bg"\] is missing its dark color/],
      [{ dark: '#000000' }, /"surface\.bg"\] is missing its light color/],
      [{ ...white, print: '#fff' }, /"surface\.bg"\].*unknown key "print"/],
      ['#ffffff', /"surface\.bg"\] must be an object/],
      [null, /"surface\.bg"\] must be an object/],
      [{ light: 200, dark: '#000' }, /"surface\.bg"\]\.light must be a CSS/],
      [
        { light: 'var(--brand)', dark: '#000' },
        /"surface\.bg"\]\.light is not a parseable/,
      ],
      [
        { light: 'color(display-p3 0 1 0)', dark: '#000' },
        /"surface\.bg"\]\.light is outside the sRGB gamut/,
      ],
      [
        { light: '#ffffff', dark: 'rgb(0 0 0 / 0.5)' },
        /"surface\.bg"\]\.dark must be opaque/,
      ],
    ]
    for (const [value, message] of cases) {
      const run = withOverrides({ 'surface.bg': value })
      expect(run).toThrow(DefineThemeError)
      expect(run).toThrow(message)
    }
    expect(withOverrides([])).toThrow(/overrides must be an object/)
  })

  it('keeps form control borders at 3:1 on a page color the theme sets', () => {
    const rowsOf = (overrides: NonNullable<DefineThemeInput['overrides']>) =>
      evaluateContrast(defineTheme({ ...base, overrides }).tokens).filter(
        ({ fg }) => fg === 'control.border',
      )
    const surface = { light: '#dcdcdc', dark: '#2a2a2a' }
    const rows = rowsOf({ 'surface.bg': surface })
    expect(rows).toHaveLength(2)
    for (const { wcag } of rows) {
      expect(wcag).toBeGreaterThanOrEqual(3)
      // The quietest step that passes, not the strongest color there is.
      expect(wcag).toBeLessThan(5)
    }
  })

  it('uses a control.border override as written, also below 3:1', () => {
    for (const color of [
      { light: '#ddd0b8', dark: '#3d3222' },
      { light: '#0000001a', dark: '#ffffff1a' },
    ]) {
      const { tokens } = defineTheme({
        ...base,
        overrides: { 'control.border': color, 'surface.bg': panel },
      })
      expect(
        tokens.find(({ name }) => name === 'control.border')?.value,
      ).toMatchObject(color)
    }
  })

  describe('colored lines', () => {
    const hues = ['primary', 'success', 'warning', 'danger', 'info'] as const
    const valuesOf = (input: Omit<DefineThemeInput, 'name'>) =>
      new Map(
        defineTheme({ name: 'acme', ...input }).tokens.map((token) => [
          token.name,
          token.value,
        ]),
      )
    const lowestOf = (values: ReturnType<typeof valuesOf>, line: string) =>
      Math.min(
        ...(['light', 'dark'] as const).flatMap((mode) =>
          ['surface.bg', ...RAISED_SURFACES].map((surface) =>
            wcagContrastRatio(
              values.get(line)?.[mode] ?? '',
              values.get(surface)?.[mode] ?? '',
            ),
          ),
        ),
      )

    it('are 3:1 on the page and on raised surfaces, for light seeds too', () => {
      const seeds = ['#ffd400', '#fef3c7', '#f0b217', '#83c540', '#a5f3fc']
      for (const [index, primary] of seeds.entries()) {
        const seed = (offset: number) =>
          seeds[(index + offset) % seeds.length] ?? primary
        const values = valuesOf({
          primary,
          status: {
            success: seed(1),
            warning: seed(2),
            danger: seed(3),
            info: seed(4),
          },
        })
        for (const hue of hues) {
          expect(
            lowestOf(values, `border.${hue}`),
            `${hue} for ${primary}`,
          ).toBeGreaterThanOrEqual(3)
        }
      }
    })

    it('keep a color that is visible, and stay close to one that is not', () => {
      for (const seed of ['#1d4ed8', '#0f766e', '#be185d']) {
        expect(valuesOf({ primary: seed }).get('border.primary')?.light).toBe(
          seed,
        )
      }
      const values = valuesOf({ primary: '#ffd400' })
      expect(lowestOf(values, 'border.primary')).toBeLessThan(4)
      // The brand color itself is still in the theme.
      expect(values.get('color.primary.700')?.light).toBe('#ffd400')
    })

    it('use an override as written, also below 3:1', () => {
      const line = { light: '#ffd400', dark: '#3d3222' }
      expect(
        valuesOf({
          primary: '#ffd400',
          overrides: { 'border.primary': line },
        }).get('border.primary'),
      ).toEqual(line)
    })
  })

  describe('outline and ghost button text', () => {
    /** The same few hundred colors in every run. */
    function* brandColors(count: number) {
      let state = 20270101
      const channel = () => {
        state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff
        return ((state >> 16) & 0xff).toString(16).padStart(2, '0')
      }
      for (let index = 0; index < count; index += 1)
        yield `#${channel()}${channel()}${channel()}`
    }

    it('reads on every raised surface for a few hundred brand colors', () => {
      const unreadable = [...brandColors(300)].flatMap((primary) =>
        evaluateButtonTextContrast(
          defineTheme({ name: 'acme', primary }).tokens,
        )
          .filter(({ wcag }) => wcag < 4.5)
          .map(({ fg, bg, mode }) => `${primary}: ${fg} on ${bg} (${mode})`),
      )
      expect(unreadable).toEqual([])
    }, 30_000)

    it('uses another shade where only a dialog hides the generated one', () => {
      const { tokens } = defineTheme({ name: 'acme', primary: '#f403d9' })
      const rows = evaluateButtonTextContrast(tokens).filter(
        ({ fg }) => fg === 'action.primary.bg',
      )
      expect(rows).toHaveLength(10)
      expect(rows.every(({ passesWcagAa }) => passesWcagAa)).toBe(true)
    })

    it('fails with the pair where no shade reads on a surface of the theme', () => {
      let failure: unknown
      try {
        withOverrides({
          'elevation.4.bg': { light: '#ffffff', dark: '#6b7280' },
        })()
      } catch (error) {
        failure = error
      }
      expect(failure).toBeInstanceOf(DefineThemeError)
      expect((failure as DefineThemeError).failures).toContainEqual(
        expect.objectContaining({
          kind: 'contrast',
          token: 'action.primary.bg',
          against: 'elevation.4.bg',
          mode: 'dark',
          background: '#6b7280',
          needed: 4.5,
        }),
      )
      expect((failure as DefineThemeError).message).toMatch(
        /action\.primary\.bg #[\da-f]{6} as button text on elevation\.4\.bg #6b7280 \(dark\)/,
      )
    })
  })

  it('keeps paletteCss complete when both modes get the same button glow', () => {
    const theme = defineTheme({
      name: 'acme',
      primary: '#1d4ed8',
      status: { danger: 120 },
      motionIntensity: 0.3,
    })
    const glow = theme.tokens.find(
      (token) => token.name === 'action.danger.spotlight',
    )
    expect(glow?.value.light).toBe(glow?.value.dark)
    const cssVar = '--ghost-action-danger-spotlight'
    expect(declarations(theme.paletteCss, cssVar)).toEqual(
      declarations(theme.css, cssVar),
    )
  })

  it('keeps paletteCss complete when both modes share a color', () => {
    // border.focus and text are shared by the built-in palettes, which declare
    // them per mode. A palette that declared them once would inherit the
    // shared sheet's dark value.
    const theme = withOverrides({
      'border.focus': { light: '#0f7a70', dark: '#0f7a70' },
    })()
    expect(() => {
      checkPaletteSheet(theme.paletteCss)
    }).not.toThrow()
    for (const cssVar of ['--ghost-border-focus', '--ghost-focus-ring-color']) {
      expect(declarations(theme.paletteCss, cssVar), cssVar).toEqual(
        declarations(theme.css, cssVar),
      )
      expect(declarations(theme.css, cssVar).length).toBe(
        declarations(defineTheme(base).css, cssVar).length,
      )
    }
  })
})

const hash = (text: string) =>
  createHash('sha256').update(text).digest('hex').slice(0, 16)

describe('defineTheme output without the tokens of 0.11.0', () => {
  // Hashes of what 0.10.0 generated, except that the dark `elevation.4.bg` and
  // the dark `action.disabled` fill and border are darker since then. Update them
  // only for a change that is meant to reach every theme, and only after a diff of
  // the full output shows nothing else.
  it('differs from 0.10.0 only in the dark dialog surface and disabled colors', () => {
    const base = { name: 'acme', primary: '#0f766e' }
    const inputs: Record<string, DefineThemeInput> = {
      ...Object.fromEntries(
        FLAGSHIP_THEME_INPUTS.map((input) => [input.name, input]),
      ),
      primary: base,
      neutralTint: { ...base, neutralTint: 'none' },
      status: {
        ...base,
        status: {
          success: 150,
          warning: '#a16207',
          danger: 12,
          info: '#5b6b3a',
        },
      },
      roundness: { ...base, roundness: 0.25 },
      density: { ...base, density: 'spacious' },
      motionIntensity: { ...base, motionIntensity: 0.5 },
      elevation: { ...base, elevation: 'dramatic' },
      gradient: { ...base, gradient: 'aurora' },
      interactivity: { ...base, interactivity: 'none' },
      ink: { ...base, ink: 'tinted' },
      print: { ...base, print: 'light' },
      chartScaleHue: { ...base, chartScaleHue: 75 },
      overrides: {
        ...base,
        overrides: {
          'surface.bg': { light: '#f7f1e6', dark: '#17120b' },
          'border.focus': { light: '#0f7a70', dark: '#e0a84a' },
        },
      },
      fontFamily: { ...base, fontFamily: '"Inter", system-ui, sans-serif' },
      monoFamily: { ...base, monoFamily: '"JetBrains Mono", monospace' },
    }
    const hashes = Object.entries(inputs).map(([label, input]) => {
      const { css, paletteCss } = defineTheme(input)
      // The first line of paletteCss is a stamp with the package version.
      return `${label}: ${hash(css)} ${hash(paletteCss.replace(/^.*\n/, ''))}`
    })
    expect(hashes).toEqual([
      'calm: 997ba55e756cc054 2ce05fd8172f4c3e',
      'vibrant: bbb080b4dedd58df cfd7613e039f0eba',
      'mono: 3644f8d40cf28c64 c74b0ba654993763',
      'primary: 3f39045c7794cb25 00fa641152841413',
      'neutralTint: fa627a15795a7c06 fe4823ade507437c',
      'status: 2e9fca0dd8c0cef7 97e619b2ec460331',
      'roundness: 0fd7ad20d3686a0b 02c1770f9b3d8193',
      'density: 0f0ca3f269385b4d 7cd8a95cafd8f1e7',
      'motionIntensity: 1990c37ac06deaf5 83b5275e82f86a13',
      'elevation: 983d21affb01246f bd3c28cb50a6b52f',
      'gradient: 0c95c5c9e44bc8a8 c64c8462ddee734e',
      'interactivity: 3d59935e938fe89a 6a13398fcbc96936',
      'ink: 9e3eacf730cb449e 04477ba02e4b8f0d',
      'print: 4478b2781ba93ab9 3bbfb10bbc78ec2e',
      'chartScaleHue: 28a882655444c4ac 03cc95a9775afb0e',
      'overrides: c5c2e2563ddb218d 83a38fdb2bcbce95',
      'fontFamily: 3f41637ecc309e80 ca38a751414c66f5',
      'monoFamily: c96729deca6903de a6c763fb160b2806',
    ])
  })
})

/** A valid value at each limit, and values just outside or of a wrong kind. */
interface ValueCase {
  low: unknown
  high: unknown
  refused: unknown[]
}

function lengthCase(
  unit: string,
  low: number,
  high: number,
  step = 0.001,
): ValueCase {
  const at = (value: number) => `${String(Number(value.toFixed(4)))}${unit}`
  return {
    low: at(low),
    high: at(high),
    refused: [
      at(low - step),
      at(high + step),
      high,
      String(high),
      `${String(high)}pt`,
      `${at(low)} ${at(low)}`,
      [at(low)],
    ],
  }
}

function numberCase(low: number, high: number): ValueCase {
  return {
    low,
    high,
    refused: [low - 0.001, high + 0.001, String(high), Number.NaN, null],
  }
}

const easingCase: ValueCase = {
  low: [0, -1, 0, -1],
  high: [1, 2, 1, 2],
  refused: [
    [-0.001, 0, 0, 1],
    [0, 0, 1.001, 1],
    [0, -1.001, 0, 1],
    [0, 0, 0, 2.001],
    [0, 0, 1],
    [0, 0, 1, 1, 1],
    ['0', 0, 1, 1],
    'ease-in',
  ],
}

const springCase: ValueCase = {
  low: { stiffness: 20, damping: 8 },
  high: { stiffness: 2000, damping: 60, mass: 1 },
  refused: [
    { stiffness: 2001, damping: 60 },
    { stiffness: 0, damping: 10 },
    // Swings for longer than 2 seconds, and creeps for longer than that.
    { stiffness: 300, damping: 2 },
    { stiffness: 100, damping: 1000 },
    // Passes its rest position at 2 seconds, then swings on.
    { stiffness: 8, damping: 4.85 },
    { stiffness: 300, damping: 0 },
    { stiffness: 300 },
    { stiffness: '300', damping: 20 },
    { stiffness: 300, damping: 20, mass: 0 },
    { stiffness: 300, damping: 20, mass: null },
    { stiffness: 300, damping: 20, velocity: 1 },
    [300, 20],
    'spring',
  ],
}

const thumbCase = lengthCase('rem', 0.5, 1.5)
const thicknessCase = lengthCase('rem', 0.125, 1.5)

// Typed by the public interface, so an entry that only one of the two has fails
// the type check.
const valueCases: Record<keyof ThemeValueOverrides, ValueCase> = {
  'type.size.xs': lengthCase('rem', 0.625, 2),
  'type.size.sm': lengthCase('rem', 0.625, 2),
  'type.size.md': lengthCase('rem', 0.625, 2),
  'type.size.lg': lengthCase('rem', 0.625, 2),
  'type.size.xl': lengthCase('rem', 0.625, 6),
  'type.size.2xl': lengthCase('rem', 0.625, 6),
  'type.size.3xl': lengthCase('rem', 0.625, 6),
  'type.weight.regular': numberCase(100, 900),
  'type.weight.medium': numberCase(100, 900),
  'type.weight.semibold': numberCase(100, 900),
  'type.weight.bold': numberCase(100, 900),
  'action.label.weight': numberCase(100, 900),
  'type.letter.tight': lengthCase('em', -0.1, 0.25),
  'type.letter.normal': lengthCase('em', -0.1, 0.25),
  'type.letter.wide': lengthCase('em', -0.1, 0.25),
  'action.label.letter': lengthCase('em', -0.1, 0.25),
  'type.line.tight': numberCase(1, 2),
  'type.line.snug': numberCase(1, 2),
  'type.line.normal': numberCase(1, 2),
  'action.label.line': numberCase(1, 2),
  'type.feature.default': {
    low: { kern: 0 },
    high: { kern: 1, ss01: 99 },
    refused: [
      { kern: -1 },
      { kern: 100 },
      { kern: 0.5 },
      { kern: true },
      { kerning: 1 },
      { 'k"rn': 1 },
      ['kern'],
      new Map([['kern', 1]]),
      'normal',
    ],
  },
  'motion.easing.standard': easingCase,
  'motion.easing.decelerate': easingCase,
  'motion.easing.accelerate': easingCase,
  'motion.enter.easing': easingCase,
  'motion.exit.easing': easingCase,
  'motion.spring.gentle': springCase,
  'motion.spring.snappy': springCase,
  'motion.spring.bouncy': springCase,
  'interactive.leave.spring': springCase,
  'motion.translate': lengthCase('rem', 0, 2),
  'motion.scale': numberCase(0.9, 1),
  'motion.press.scale': numberCase(0.9, 1),
  'state.layer.hover': numberCase(0, 0.16),
  'state.layer.press': numberCase(0, 0.16),
  'state.layer.selected': numberCase(0, 0.16),
  'state.layer.dragged': numberCase(0, 0.16),
  'state.mix.soft': numberCase(0, 0.12),
  'state.mix.border': numberCase(0, 1),
  'track.thickness.sm': thicknessCase,
  'track.thickness.md': thicknessCase,
  'track.thickness.lg': thicknessCase,
  'track.thumb.sm': thumbCase,
  'track.thumb.md': thumbCase,
  'track.thumb.lg': thumbCase,
  'material.glass.blur': lengthCase('rem', 0, 4),
  'material.glass.saturate': numberCase(0, 3),
  'material.glass.noise.opacity': numberCase(0, 0.2),
  'material.grain.noise.opacity': numberCase(0, 0.2),
  'action.disabled.opacity': numberCase(0.3, 1),
  'action.spinner.opacity': numberCase(0, 1),
  'action.icon.size': lengthCase('em', 0.75, 2),
  'action.spinner.size': lengthCase('em', 0.75, 2),
  'action.spinner.width': lengthCase('px', 1, 4),
  'border.hairline.width': lengthCase('px', 0.5, 4),
  'focus.ring.width': lengthCase('px', 2, 6),
  'focus.ring.offset': lengthCase('px', 0, 6),
  'interactive.tilt.max': numberCase(0, 15),
  'interactive.magnetic.distance': lengthCase('px', 0, 16),
  'interactive.lens.size': lengthCase('rem', 1, 20),
  'space.inset.2xs': lengthCase('rem', 0, 1),
}
const valueTokens = Object.keys(valueCases)

const colorTokens = [
  'surface.bg',
  'surface.fg',
  'surface.subtle.bg',
  'surface.muted.bg',
  'surface.inverse.bg',
  'surface.inverse.fg',
  'elevation.1.bg',
  'elevation.2.bg',
  'elevation.3.bg',
  'elevation.4.bg',
  'elevation.5.bg',
  'text.default',
  'text.muted',
  'text.subtle',
  'text.inverse',
  'text.primary',
  'border.default',
  'border.muted',
  'border.strong',
  'border.hairline',
  'border.primary',
  'border.focus',
  'control.border',
] satisfies ThemeOverrideToken[]
const newColorTokens = [
  'chart.series.0',
  'chart.series.1',
  'chart.series.2',
  'chart.series.3',
  'material.glass.bg',
] satisfies ThemeOverrideToken[]

describe('defineTheme overrides for every variable', () => {
  const base = { name: 'acme', primary: '#0f766e' }
  const themeWith = (overrides: unknown) =>
    defineTheme({ ...base, overrides } as DefineThemeInput)
  const failuresOf = (input: unknown): readonly DefineThemeFailure[] => {
    try {
      defineTheme(input as DefineThemeInput)
    } catch (error) {
      if (error instanceof DefineThemeError) return error.failures
      throw error
    }
    throw new Error('defineTheme accepted the input')
  }
  const overrideFailures = (overrides: unknown) =>
    failuresOf({ ...base, overrides })
  const both = (color: string) => ({ light: color, dark: color })
  /** A track and its thumb limit each other, so a limit of one needs the other. */
  const partner = (token: string, value: unknown) => {
    const other = token.startsWith('track.thumb.')
      ? token.replace('thumb', 'thickness')
      : token.startsWith('track.thickness.')
        ? token.replace('thickness', 'thumb')
        : null
    if (!other) return {}
    return { [other]: value === '0.5rem' ? '0.125rem' : '1.5rem' }
  }

  it('places every public variable in one row of the list in ADR 0008', () => {
    // A new token fails here until the ADR and this list say how it is set.
    const rows: Record<string, (string | RegExp)[]> = {
      today: [
        ...colorTokens,
        'focus.ring.color',
        'type.family.sans',
        'type.family.mono',
        'action.label.family',
        'roundness.amount',
        'motion.intensity',
      ],
      exact: [
        ...valueTokens,
        ...newColorTokens,
        /^action\.(primary|neutral|danger)\.(bg|fg)$/,
      ],
      together: [
        // Seeds.
        /^action\.(primary|neutral|danger)\.(bg\.(hover|active)|border|gradient\.(from|to))$/,
        /^action\.(success|warning|info)\./,
        /^action\.disabled\.(bg|fg|border)$/,
        /^status\./,
        /^(text|border)\.(success|warning|danger|info)$/,
        /^elevation\.[1-5]\.border$/,
        /^material\.(solid\.bg|grain\.bg|glass\.border|glass\.fallback\.bg)$/,
        'elevation.0.bg',
        'focus.ring.contrast',
        'scrim',
        // Density.
        /^control\.size\./,
        /^space\.(gap|stack)\./,
        /^space\.inset\.(xs|sm|md|lg)$/,
        'action.gap',
        // Roundness and motionIntensity.
        /^radius\.(?!none$)/,
        'action.radius',
        /^motion\.duration\./,
        /\.duration$/,
        'motion.stagger',
        // Elevation, gradient, interactivity and chartScaleHue.
        /^elevation\.[1-5]\.(shadow|highlight)$/,
        'action.shadow',
        'action.highlight',
        /^gradient\./,
        /^interactive\.spotlight\./,
        /^action\.(primary|neutral|danger)\.spotlight$/,
        /^chart\.scale\.\d$/,
      ],
      protected: [
        'control.touch.min',
        'track.target',
        /^chart\.scale\.\d\.text$/,
        'action.label.size',
        'material.glass.noise',
        'material.grain.noise',
        'type.numeric.tabular',
        'type.numeric.proportional',
        'type.feature.tabular',
        'space.inset.scrollbar',
        'radius.none',
        'elevation.0.shadow',
        'elevation.0.border',
        'elevation.0.highlight',
        'action.shadow.press',
      ],
    }
    const names = defineTheme(base)
      .tokens.filter(
        (token) => token.tier === 'semantic' && token.cssDeclared !== false,
      )
      .map(({ name }) => name)
    const counts: Record<string, number> = {}
    const refused = both('#ffffff')
    for (const name of names) {
      const matches = Object.keys(rows).filter((row) =>
        rows[row]?.some((entry) =>
          typeof entry === 'string' ? entry === name : entry.test(name),
        ),
      )
      expect(matches, name).toHaveLength(1)
      const [row = ''] = matches
      counts[row] = (counts[row] ?? 0) + 1
      if (row === 'together' || row === 'protected') {
        expect(() => themeWith({ [name]: refused }), name).toThrow(
          `overrides cannot set "${name}"`,
        )
      }
    }
    expect(counts).toEqual({
      today: 29,
      exact: 72,
      together: 139,
      protected: 19,
    })
  })

  /** Tokens that move with another one. */
  const followers: Record<string, string[]> = {
    'motion.easing.decelerate': ['motion.enter.easing'],
    'motion.easing.accelerate': ['motion.exit.easing'],
    'motion.spring.gentle': ['motion.spring.gentle.duration'],
    'motion.spring.snappy': ['motion.spring.snappy.duration'],
    'motion.spring.bouncy': ['motion.spring.bouncy.duration'],
    'interactive.leave.spring': ['interactive.leave.spring.duration'],
  }

  it.each(valueTokens)(
    'takes %s at both limits, changing nothing else',
    (token) => {
      const plain = defineTheme(base)
      const { low, high } = valueCases[token as keyof ThemeValueOverrides]
      const changed = new Set<string>()
      for (const value of [low, high]) {
        const { tokens } = themeWith({
          [token]: value,
          ...partner(token, value),
        })
        tokens.forEach(({ name, value: { light, dark } }, index) => {
          const before = plain.tokens[index]?.value
          if (light !== before?.light || dark !== before.dark) changed.add(name)
        })
      }
      expect([...changed].sort()).toEqual(
        [
          token,
          ...Object.keys(partner(token, low)),
          ...(followers[token] ?? []),
        ].sort(),
      )
    },
  )

  it.each(valueTokens)('refuses %s outside its limits', (token) => {
    for (const value of valueCases[token as keyof ThemeValueOverrides]
      .refused) {
      expect(
        overrideFailures({ [token]: value }),
        JSON.stringify(value),
      ).toEqual([
        {
          kind: 'value',
          input: 'overrides',
          key: token,
          message: expect.stringMatching(
            /^overrides\[".*"\] must be /,
          ) as string,
        },
      ])
    }
  })

  it.each(valueTokens)('refuses CSS text in %s', (token) => {
    for (const text of [
      'url(https://example.com/a.png)',
      'var(--brand)',
      'calc(1rem + 1px)',
      '1rem;',
      '1rem; } body { color: red',
      '1rem */ body {}',
      '</style><script>',
      '"kern" 1',
      "'",
      '1rem\n',
      '1em\n',
      '1px\n',
      '',
    ]) {
      expect(
        overrideFailures({ [token]: text }).map((failure) =>
          failure.kind === 'value' ? failure.key : failure.token,
        ),
        JSON.stringify(text),
      ).toEqual([token])
    }
  })

  it('names the range that would pass', () => {
    expect(overrideFailures({ 'type.size.xl': '7rem' })[0]?.message).toBe(
      'overrides["type.size.xl"] must be a length from 0.625rem to 6rem',
    )
  })

  it('writes the parsed value into both sheets, for both modes', () => {
    const theme = themeWith({
      'type.size.xl': '01.50rem',
      'type.letter.tight': '-0em',
      'type.weight.bold': 650,
      'type.feature.default': { kern: 1, ss01: 2 },
      'motion.easing.decelerate': [0.1, 0, 0.2, 1.5],
      'motion.scale': 0.97,
      'state.layer.hover': 0.065,
      'border.hairline.width': '1.5px',
    })
    const expected: Record<string, string[]> = {
      '--ghost-type-size-xl': ['1.5rem'],
      '--ghost-type-letter-tight': ['0em'],
      '--ghost-type-weight-bold': ['650'],
      '--ghost-type-feature-default': ['"kern" 1, "ss01" 2'],
      '--ghost-motion-easing-decelerate': ['cubic-bezier(0.1, 0, 0.2, 1.5)'],
      // Entrances follow the easing they alias.
      '--ghost-motion-enter-easing': ['cubic-bezier(0.1, 0, 0.2, 1.5)'],
      '--ghost-motion-exit-easing': ['cubic-bezier(0.3, 0, 1, 1)'],
      // Reduced motion still wins, on the host and on nested modes.
      '--ghost-motion-scale': ['0.97', '1', '1'],
      '--ghost-state-layer-hover': ['0.065'],
      // At the default pixel density and at a high one.
      '--ghost-border-hairline-width': ['1.5px', '1.5px'],
    }
    for (const [cssVar, values] of Object.entries(expected)) {
      expect(declarations(theme.css, cssVar), cssVar).toEqual(values)
      if (cssVar === '--ghost-motion-exit-easing') continue
      expect(declarations(theme.paletteCss, cssVar), cssVar).toEqual(values)
    }
    expect(() => {
      checkPaletteSheet(theme.paletteCss)
    }).not.toThrow()
  })

  it('writes no features as normal', () => {
    const { css } = themeWith({ 'type.feature.default': {} })
    expect(declarations(css, '--ghost-type-feature-default')).toEqual([
      'normal',
    ])
  })

  it('gives a spring its own duration', () => {
    const theme = themeWith({
      'motion.spring.snappy': { stiffness: 420, damping: 30 },
    })
    const value = (name: string) =>
      theme.tokens.find((token) => token.name === name)?.value.light
    expect(value('motion.spring.snappy')).toMatch(/^linear\(0, .*, 1\)$/)
    expect(value('motion.spring.snappy.duration')).toMatch(/^\d+ms$/)
    expect(value('motion.spring.snappy.duration')).not.toBe(
      value('interactive.leave.spring.duration'),
    )
    // `mass` is 1 unless set.
    expect(
      themeWith({
        'motion.spring.snappy': { stiffness: 420, damping: 30, mass: 1 },
      }).css,
    ).toBe(theme.css)
  })

  it('keeps each thumb at least as large as its track', () => {
    expect(() =>
      themeWith({ 'track.thumb.md': '1.5rem', 'track.thickness.md': '1.5rem' }),
    ).not.toThrow()
    const keys = (overrides: unknown) =>
      overrideFailures(overrides).map((failure) =>
        failure.kind === 'value' ? [failure.key, failure.message] : [],
      )
    // Against the default size of the other one.
    expect(keys({ 'track.thickness.md': '1.25rem' })).toEqual([
      [
        'track.thickness.md',
        'overrides["track.thickness.md"] must be at most track.thumb.md, which is 1rem',
      ],
    ])
    expect(
      keys({ 'track.thumb.lg': '0.5rem', 'track.thickness.lg': '1rem' }),
    ).toEqual([
      [
        'track.thumb.lg',
        'overrides["track.thumb.lg"] must be at least track.thickness.lg, which is 1rem',
      ],
      [
        'track.thickness.lg',
        'overrides["track.thickness.lg"] must be at most track.thumb.lg, which is 0.5rem',
      ],
    ])
    // A refused size is reported once, not compared as well.
    expect(
      keys({ 'track.thumb.lg': '9rem', 'track.thickness.lg': '1.5rem' }),
    ).toHaveLength(1)
    expect(keys({ 'track.thickness.sm': '1.5rem' })).toHaveLength(1)
  })

  it('uses exact chart series colors that reach 3:1 on the page', () => {
    // 3.59:1 on white, and close to the built-in color of the next series.
    const orange = { light: '#e4572e', dark: '#c96f00' }
    const theme = themeWith({ 'chart.series.0': orange })
    expect(
      theme.tokens.find(({ name }) => name === 'chart.series.0')?.value,
    ).toEqual(orange)
    for (const css of [theme.css, theme.paletteCss]) {
      expect(declarations(css, '--ghost-chart-series-0')).toEqual(
        expect.arrayContaining(['#e4572e', '#c96f00']),
      )
    }
    expect(
      overrideFailures({
        'chart.series.1': { light: '#ffd166', dark: '#ffd166' },
      }),
    ).toMatchObject([
      { token: 'chart.series.1', against: 'surface.bg', needed: 3 },
      { token: 'chart.series.1', against: 'surface.muted.bg', needed: 3 },
    ])
    // Also on a page color that the theme sets.
    expect(
      overrideFailures({
        'surface.bg': { light: '#e8d9c0', dark: '#17120b' },
        'chart.series.0': orange,
      }),
    ).toMatchObject([{ token: 'chart.series.0', against: 'surface.bg' }])
  })

  it('checks body text on glass over the page', () => {
    const clear = { light: '#ffffff66', dark: 'rgb(0 0 0 / 0.4)' }
    const theme = themeWith({ 'material.glass.bg': clear })
    expect(
      theme.tokens.find(({ name }) => name === 'material.glass.bg')?.value,
    ).toEqual({ light: '#ffffff66', dark: '#00000066' })
    expect(
      overrideFailures({
        'material.glass.bg': { light: 'rgb(0 0 0 / 0.8)', dark: '#000000' },
      }),
    ).toEqual([
      {
        kind: 'contrast',
        token: 'surface.fg',
        against: 'material.glass.bg',
        mode: 'light',
        color: '#0f172a',
        // Black at 80% over a white page.
        background: '#333333',
        measured: expect.closeTo(1.41, 1) as number,
        needed: 4.5,
        message: expect.stringContaining('material.glass.bg #333333') as string,
      },
    ])
  })

  it('checks each text color on glass, in both modes', () => {
    const pairs = (overrides: unknown) =>
      overrideFailures(overrides).map((failure) =>
        failure.kind === 'contrast'
          ? [failure.token, failure.against, failure.mode]
          : failure.message,
      )
    expect(
      pairs({ 'material.glass.bg': { light: '#ffffff', dark: '#e8e8e8' } }),
    ).toEqual([['surface.fg', 'material.glass.bg', 'dark']])
    // `text.default` reads on the page, and only `surface.fg` reads on the glass.
    expect(
      pairs({
        'text.default': { light: '#666666', dark: '#eeeeee' },
        'material.glass.bg': { light: '#c0c0c0', dark: '#101010' },
      }),
    ).toEqual([['text.default', 'material.glass.bg', 'light']])
  })

  it('reads an alpha of none as transparent', () => {
    const none = both('rgb(255 255 255 / none)')
    expect(
      themeWith({ 'material.glass.bg': none }).tokens.find(
        ({ name }) => name === 'material.glass.bg',
      )?.value,
    ).toEqual(both('#ffffff00'))
    expect(overrideFailures({ 'surface.bg': none })).toHaveLength(2)
  })

  it('leaves text alone when only a series or the glass is set', () => {
    const input: DefineThemeInput = {
      name: 'acme',
      primary: 102,
      neutralTint: '#2f850d',
      ink: 'tinted',
    }
    const plain = defineTheme(input).tokens
    for (const overrides of [
      { 'chart.series.0': { light: '#8a5a00', dark: '#e0a84a' } },
      { 'material.glass.bg': { light: '#ffffffcc', dark: '#000000cc' } },
    ]) {
      const changed = defineTheme({ ...input, overrides })
        .tokens.filter(
          ({ value }, index) =>
            JSON.stringify(value) !== JSON.stringify(plain[index]?.value),
        )
        .map(({ name }) => name)
      expect(changed).toEqual(Object.keys(overrides))
    }
  })

  it('blames only pairs with a color that the theme sets', () => {
    // No text color reads on both this green and the generated white surfaces.
    const failures = failuresOf({
      name: 'acme',
      primary: '#a70b1d',
      neutralTint: '#61b171',
      overrides: { 'elevation.1.bg': { light: '#0b6c1b', dark: '#101010' } },
    })
    expect(
      failures.map((failure) =>
        failure.kind === 'contrast'
          ? [failure.token, failure.color, failure.against]
          : failure.message,
      ),
    ).toEqual([
      ['surface.fg', '#0f172a', 'elevation.1.bg'],
      // The color that the theme has without the override.
      ['text.muted', '#001003', 'elevation.1.bg'],
      // The text of outline and ghost buttons.
      ['action.primary.bg', '#a70b1d', 'elevation.1.bg'],
      ['action.neutral.bg', '#3c824c', 'elevation.1.bg'],
      ['action.danger.bg', '#b91c1c', 'elevation.1.bg'],
    ])
  })

  describe('exact button fills', () => {
    const tones = ['primary', 'neutral', 'danger'] as const
    const valuesOf = (theme: ReturnType<typeof defineTheme>) =>
      new Map(theme.tokens.map(({ name, value }) => [name, value]))
    const accentsOf = (css: string) =>
      Object.fromEntries(
        [...css.matchAll(/^ {4}(--_ghost-accent-\w+): (.*);$/gm)].map(
          ([, name = '', value = '']) => [name, value],
        ),
      )

    it('keeps every fill exact, with a readable label in each state', () => {
      const channels = ['00', '55', 'aa', 'ff']
      const fills = channels.flatMap((red) =>
        channels.flatMap((green) =>
          channels.map((blue) => `#${red}${green}${blue}`),
        ),
      )
      // Neither white nor the ink reads on these grays, only black.
      fills.push('#777777', '#7a7a7a')
      const labels = new Set<string>()
      for (let index = 0; index < fills.length; index += tones.length) {
        const overrides = Object.fromEntries(
          tones.map((tone, offset) => {
            const light = fills[(index + offset) % fills.length] ?? ''
            const dark = fills[(index + offset + 7) % fills.length] ?? ''
            return [`action.${tone}.bg`, { light, dark }]
          }),
        )
        const values = valuesOf(themeWith(overrides))
        for (const tone of tones) {
          for (const mode of ['light', 'dark'] as const) {
            const read = (part: string) =>
              values.get(`action.${tone}.${part}`)?.[mode] ?? ''
            const exact = overrides[`action.${tone}.bg`]?.[mode] ?? ''
            const label = read('fg')
            labels.add(label)
            for (const part of ['bg', 'border', 'gradient.from', 'gradient.to'])
              expect(read(part), part).toBe(exact)
            for (const part of ['bg', 'bg.hover', 'bg.active']) {
              expect(
                wcagContrastRatio(label, read(part)),
                `${label} on ${part} of ${exact}`,
              ).toBeGreaterThanOrEqual(4.5)
            }
          }
        }
      }
      expect([...labels].sort()).toEqual(['#000000', '#0f172a', '#ffffff'])
    })

    it('uses a readable color where the tone is not behind a label', () => {
      const generated = valuesOf(
        defineTheme({ name: 'acme', primary: '#f97316' }),
      ).get('action.primary.bg')
      const theme = defineTheme({
        name: 'acme',
        primary: '#f97316',
        overrides: { 'action.primary.bg': both('#f97316') },
      })
      const accents = {
        '--_ghost-accent-primary': `var(--_ghost-light, ${String(generated?.light)})var(--_ghost-dark, var(--ghost-action-primary-bg))`,
      }
      expect(accentsOf(theme.css)).toEqual(accents)
      expect(accentsOf(theme.paletteCss)).toEqual(accents)
      // It is not a token.
      expect(JSON.stringify(theme.tokens)).not.toContain('_ghost-accent')
      // Forced colors unset it, on the host and on a nested mode.
      for (const css of [theme.css, theme.paletteCss]) {
        expect(css.match(/--_ghost-accent-primary: initial;/g)).toHaveLength(2)
      }
    })

    it('needs no second color for a fill that is readable on the page', () => {
      const { css } = themeWith({
        'action.primary.bg': { light: '#1d4ed8', dark: '#93c5fd' },
        'action.neutral.fg': { light: '#ffffee', dark: '#000000' },
      })
      expect(css).not.toContain('--_ghost-accent')
      // A page color of the theme decides, not the built-in one.
      expect(
        accentsOf(
          themeWith({
            'action.primary.bg': { light: '#1d4ed8', dark: '#93c5fd' },
            'elevation.3.bg': { light: '#ffffff', dark: '#3a4150' },
          }).css,
        ),
      ).toEqual({})
      expect(
        Object.keys(
          accentsOf(
            themeWith({
              'action.primary.bg': { light: '#6b7280', dark: '#93c5fd' },
              'surface.bg': { light: '#f1ece0', dark: '#0b1120' },
            }).css,
          ),
        ),
      ).toEqual(['--_ghost-accent-primary'])
    })

    it('needs a second color for a fill that only dialogs hide', () => {
      const overrides = {
        'action.primary.bg': { light: '#1d4ed8', dark: '#dbeafe' },
        'elevation.4.bg': { light: '#ffffff', dark: '#4a5160' },
      }
      const fill = { light: '#1d4ed8', dark: '#7d9bd4' }
      expect(wcagContrastRatio(fill.dark, '#2a3038')).toBeGreaterThan(4.5)
      expect(wcagContrastRatio(fill.dark, '#4a5160')).toBeLessThan(4.5)
      expect(accentsOf(themeWith(overrides).css)).toEqual({})
      expect(
        Object.keys(
          accentsOf(themeWith({ ...overrides, 'action.primary.bg': fill }).css),
        ),
      ).toEqual(['--_ghost-accent-primary'])
    })

    it('says so when the second color is the one that is hard to read', () => {
      const [failure] = overrideFailures({
        'action.primary.bg': { light: '#1d4ed8', dark: '#dbeafe' },
        'elevation.4.bg': { light: '#ffffff', dark: '#6b7280' },
      })
      expect(failure).toMatchObject({
        token: 'action.primary.bg',
        against: 'elevation.4.bg',
      })
      expect(failure?.message).toMatch(
        /^#[\da-f]{6}, the button text for action\.primary\.bg #dbeafe, on elevation\.4\.bg #6b7280 \(dark\) is/,
      )
    })

    it('takes a label alone and changes nothing else', () => {
      const label = { light: '#fff7e6', dark: '#111111' }
      const plain = valuesOf(defineTheme(base))
      const changed = [
        ...valuesOf(themeWith({ 'action.danger.fg': label })),
      ].filter(
        ([name, value]) =>
          JSON.stringify(value) !== JSON.stringify(plain.get(name)),
      )
      expect(changed).toEqual([['action.danger.fg', label]])
    })

    it('refuses a label that is hard to read on the fill or its states', () => {
      expect(
        overrideFailures({
          'action.primary.bg': both('#f97316'),
          'action.primary.fg': { light: '#ffffff', dark: '#000000' },
        })[0],
      ).toMatchObject({
        kind: 'contrast',
        token: 'action.primary.fg',
        against: 'action.primary.bg',
        mode: 'light',
        color: '#ffffff',
        background: '#f97316',
        needed: 4.5,
      })
      // White reads on the generated fill of the light mode only.
      expect(
        overrideFailures({
          'action.primary.fg': { light: '#ffffff', dark: '#ffffff' },
        }).every(
          (failure) =>
            failure.kind === 'contrast' &&
            failure.token === 'action.primary.fg' &&
            failure.mode === 'dark',
        ),
      ).toBe(true)
      expect(
        overrideFailures({ 'action.danger.bg': both('rgb(0 0 0 / 0.5)') }),
      ).toHaveLength(2)
    })
  })

  it('reports every wrong part of one color entry', () => {
    expect(
      overrideFailures({
        'text.muted': { light: 'nope', dark: '#fffg', print: 'x', foo: 1 },
      }),
    ).toMatchObject([
      {
        key: 'text.muted',
        message: expect.stringContaining('"print"') as string,
      },
      {
        key: 'text.muted',
        message: expect.stringContaining('"foo"') as string,
      },
      { key: 'text.muted', mode: 'light' },
      { key: 'text.muted', mode: 'dark' },
    ])
  })

  it('reports every wrong value at once', () => {
    expect(
      failuresOf({
        name: 'Not Kebab',
        primary: 400,
        neutralTint: 'nope',
        status: { info: 'nope', danger: 900, success: 150 },
        density: 'cozy',
        roundness: 2,
        monoFamily: 'a; b',
        overrides: {
          'surface.bg': { light: 'nope' },
          'text.muted': { light: '#333333', dark: '#cccccc', print: '#000000' },
          'color.ink': both('#000000'),
          'type.size.md': '1px',
          'type.size.lg': '1rem',
        },
      }).map((failure) =>
        failure.kind === 'value'
          ? [failure.input, failure.key, failure.mode]
          : failure,
      ),
    ).toEqual([
      ['name', undefined, undefined],
      ['primary', undefined, undefined],
      ['neutralTint', undefined, undefined],
      ['status', 'danger', undefined],
      ['status', 'info', undefined],
      ['roundness', undefined, undefined],
      ['density', undefined, undefined],
      ['overrides', 'surface.bg', 'light'],
      ['overrides', 'surface.bg', 'dark'],
      ['overrides', 'text.muted', undefined],
      ['overrides', 'color.ink', undefined],
      ['overrides', 'type.size.md', undefined],
      ['monoFamily', undefined, undefined],
    ])
    expect(failuresOf(null)).toMatchObject([{ kind: 'value', input: '' }])
  })

  it('joins the messages of the failures', () => {
    const input = { ...base, primary: 400, roundness: 2 } as DefineThemeInput
    expect(() => defineTheme(input)).toThrow(
      failuresOf(input)
        .map(({ message }) => message)
        .join('; '),
    )
  })

  it('reports unreadable colors with both colors and ratios', () => {
    expect(
      overrideFailures({
        'text.muted': { light: '#b0a89a', dark: '#bfae92' },
      })[0],
    ).toEqual({
      kind: 'contrast',
      token: 'text.muted',
      against: 'surface.bg',
      mode: 'light',
      color: '#b0a89a',
      background: '#ffffff',
      measured: expect.closeTo(2.3559, 3) as number,
      needed: 4.5,
      message:
        'text.muted #b0a89a on surface.bg #ffffff (light) is 2.36:1, needs 4.5:1',
    })
  })

  it('names the token that the theme sets when several share a color', () => {
    const names = (overrides: unknown) =>
      overrideFailures(overrides).map((failure) =>
        failure.kind === 'contrast'
          ? `${failure.token} on ${failure.against} (${failure.mode})`
          : failure.message,
      )
    // Light raised surfaces share the white of the page, which is unset here.
    expect(
      names({ 'text.subtle': { light: '#999999', dark: '#cccccc' } }),
    ).toEqual(['text.subtle on surface.bg (light)'])
    // Here the menu has the color of the page, and only the menu is set.
    expect(
      names({
        'text.subtle': { light: '#999999', dark: '#cccccc' },
        'elevation.3.bg': { light: '#ffffff', dark: '#222222' },
      }),
    ).toEqual(['text.subtle on elevation.3.bg (light)'])
    // Two colors that are set are both reported, also when they are equal.
    expect(
      names({
        'text.muted': { light: '#999999', dark: '#cccccc' },
        'text.subtle': { light: '#999999', dark: '#cccccc' },
      }).filter((name) => name.includes('on surface.bg')),
    ).toEqual([
      'text.muted on surface.bg (light)',
      'text.subtle on surface.bg (light)',
    ])
    // The cause can be the surface. The colors on it are not set.
    expect(names({ 'surface.bg': both('#17120b') })).toContain(
      'border.focus on surface.bg (light)',
    )
  })

  it('has no failures for a sheet that fails checkPaletteSheet', () => {
    expect.assertions(1)
    try {
      checkPaletteSheet('/* no stamp */')
    } catch (error) {
      expect(error instanceof DefineThemeError && error.failures).toEqual([])
    }
  })
})

describe('defineTheme paletteCss', () => {
  const generated = resolve(process.cwd(), 'packages/themes/src/generated')

  function withoutStamp(css: string): string {
    return css.slice(css.indexOf('\n') + 1)
  }

  it('hashes the shipped shared sheet', async () => {
    const shared = await readFile(
      join(generated, 'palettes/shared.css'),
      'utf8',
    )
    expect(sharedSheetHash).toBe(sharedPaletteSheetHash(shared))
  })

  it('stamps paletteCss and leaves css unchanged', async () => {
    const acme = defineTheme({ name: 'acme', primary: '#0f766e' })
    const { version } = JSON.parse(
      await readFile(
        resolve(process.cwd(), 'packages/themes/package.json'),
        'utf8',
      ),
    ) as { version: string }
    expect(acme.paletteCss.split('\n')[0]).toBe(
      `/* ghostvue-shared-sheet: ${sharedSheetHash} (@ghostvue/themes ${version}) */`,
    )
    expect(readPaletteSheetStamp(acme.paletteCss)).toBe(sharedSheetHash)
    expect(acme.css).toContain('@layer ghostvue-theme {')
    expect(acme.css).not.toContain('ghostvue-theme.palette')
    expect(withoutStamp(acme.paletteCss)).toMatch(
      /^@layer ghostvue-theme\.shared, ghostvue-theme\.palette;\n/,
    )
    expect(acme.paletteCss).toContain("[data-ghost-theme='acme']")
    expect(acme.paletteCss.length).toBeLessThan(acme.css.length * 0.75)
  })

  it('matches the shipped difference sheet for each flagship', async () => {
    for (const input of FLAGSHIP_THEME_INPUTS) {
      expect(withoutStamp(defineTheme(input).paletteCss)).toBe(
        await readFile(join(generated, `palettes/${input.name}.css`), 'utf8'),
      )
    }
  })

  it('keeps a shared property the palette overrides in its difference sheet', async () => {
    const family = '"Inter", system-ui, sans-serif'
    const theme = defineTheme({
      name: 'orchid',
      primary: 280,
      fontFamily: family,
    })
    const shared = await readFile(
      join(generated, 'palettes/shared.css'),
      'utf8',
    )
    expect(declarations(shared, '--ghost-type-family-sans')).not.toContain(
      family,
    )
    expect(declarations(theme.paletteCss, '--ghost-type-family-sans')).toEqual(
      declarations(theme.css, '--ghost-type-family-sans'),
    )
    expect(
      declarations(theme.paletteCss, '--ghost-type-family-sans'),
    ).toContain(family)
  })

  it('accepts a sheet stamped with the shipped shared sheet', () => {
    const { paletteCss } = defineTheme({ name: 'acme', primary: '#0f766e' })
    expect(() => {
      checkPaletteSheet(paletteCss)
    }).not.toThrow()
  })

  it('rejects a sheet stamped for a different shared sheet, naming both hashes', () => {
    const { paletteCss } = defineTheme({ name: 'acme', primary: '#0f766e' })
    const stale = paletteCss.replace(sharedSheetHash, '0123456789abcdef')
    expect(() => {
      checkPaletteSheet(stale)
    }).toThrow(DefineThemeError)
    expect(() => {
      checkPaletteSheet(stale)
    }).toThrow(new RegExp(`0123456789abcdef.*${sharedSheetHash}`))
  })

  it('rejects a sheet without a stamp', () => {
    const theme = defineTheme({ name: 'acme', primary: '#0f766e' })
    expect(() => {
      checkPaletteSheet(withoutStamp(theme.paletteCss))
    }).toThrow(/no shared-sheet stamp \(expected [0-9a-f]{16}\)/)
    expect(() => {
      checkPaletteSheet(theme.css)
    }).toThrow(DefineThemeError)
  })

  it.each([
    ['success', '#f0b217'],
    ['warning', '#f0c16f'],
    ['danger', '#ce9554'],
    ['info', '#83c540'],
  ])(
    'makes a theme when a %s color gives both modes one border',
    (tone, color) => {
      // A theme that is dark in both modes. White hides these colors.
      const both = (hex: string) => ({ light: hex, dark: hex })
      const theme = defineTheme({
        name: 'acme',
        primary: '#1d4ed8',
        status: { [tone]: color },
        overrides: {
          'surface.bg': both('#0f172a'),
          'surface.subtle.bg': both('#161f33'),
          'surface.muted.bg': both('#1e293b'),
          'elevation.1.bg': both('#1b2435'),
          'elevation.2.bg': both('#1b2435'),
          'elevation.3.bg': both('#1b2435'),
          'elevation.4.bg': both('#1b2435'),
          'surface.fg': both('#f1f5f9'),
          'text.default': both('#f1f5f9'),
          'text.muted': both('#cbd5e1'),
          'text.subtle': both('#cbd5e1'),
          'border.focus': both('#93c5fd'),
        },
      })
      const border = theme.tokens.find(({ name }) => name === `border.${tone}`)
      expect(border?.value.light).toBe(border?.value.dark)
      const cssVar = `--ghost-border-${tone}`
      expect(declarations(theme.css, cssVar).length).toBeGreaterThan(0)
      expect(declarations(theme.paletteCss, cssVar)).toEqual(
        declarations(theme.css, cssVar),
      )
    },
  )
})

describe('define-theme CLI', () => {
  const cli = resolve(process.cwd(), 'packages/themes/scripts/define-theme.mjs')
  const mono = '"JetBrains Mono", ui-monospace, monospace'

  async function runCli(
    args: string[],
  ): Promise<{ code: number | null; css: string; stderr: string }> {
    const dir = await mkdtemp(join(tmpdir(), 'ghost-define-theme-'))
    const out = join(dir, 'theme.css')
    try {
      const result = spawnSync(
        process.execPath,
        [
          cli,
          '--name',
          'ledger',
          '--primary',
          '#0f766e',
          ...args,
          '--out',
          out,
        ],
        { encoding: 'utf8' },
      )
      const css = await readFile(out, 'utf8').catch(() => '')
      return { code: result.status, css, stderr: result.stderr }
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  }

  it('passes --mono-family through as monoFamily', async () => {
    const { code, css } = await runCli(['--mono-family', mono])
    expect(code).toBe(0)
    expect(css).toBe(
      defineTheme({ name: 'ledger', primary: '#0f766e', monoFamily: mono }).css,
    )
  })

  it('writes the same CSS as the API when --mono-family is omitted', async () => {
    const { code, css } = await runCli([])
    expect(code).toBe(0)
    expect(css).toBe(defineTheme({ name: 'ledger', primary: '#0f766e' }).css)
  })

  it('fails without writing a sheet for an invalid --mono-family', async () => {
    const { code, css, stderr } = await runCli([
      '--mono-family',
      'Fira; color: red',
    ])
    expect(code).not.toBe(0)
    expect(css).toBe('')
    expect(stderr).toMatch(/monoFamily entry/)
  })

  it('fails without writing a sheet when a flag value is missing', async () => {
    // runCli appends `--out <file>`, so a bare trailing flag is followed by it.
    const { code, css, stderr } = await runCli(['--mono-family'])
    expect(code).not.toBe(0)
    expect(css).toBe('')
    expect(stderr).toMatch(/Missing value for --mono-family/)
  })

  it('writes paletteCss with --palette-only', async () => {
    const { code, css } = await runCli(['--palette-only'])
    expect(code).toBe(0)
    expect(css).toBe(
      defineTheme({ name: 'ledger', primary: '#0f766e' }).paletteCss,
    )
  })

  it('checks stamps with --check and exits non-zero on a mismatch', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'ghost-define-check-'))
    try {
      const { paletteCss, css } = defineTheme({
        name: 'ledger',
        primary: '#0f766e',
      })
      const good = join(dir, 'good.css')
      const stale = join(dir, 'stale.css')
      const full = join(dir, 'full.css')
      await writeFile(good, paletteCss)
      await writeFile(
        stale,
        paletteCss.replace(sharedSheetHash, 'ffffffffffffffff'),
      )
      await writeFile(full, css)
      const check = (files: string[]) =>
        spawnSync(process.execPath, [cli, '--check', ...files], {
          encoding: 'utf8',
        })

      const ok = check([good])
      expect(ok.status).toBe(0)
      expect(ok.stdout).toContain(`ok ${good}`)

      const mismatch = check([good, stale, full])
      expect(mismatch.status).not.toBe(0)
      expect(mismatch.stderr).toContain(`mismatch ${stale}`)
      expect(mismatch.stderr).toContain('ffffffffffffffff')
      expect(mismatch.stderr).toContain(`mismatch ${full}`)
      expect(mismatch.stderr).not.toContain(`mismatch ${good}`)

      expect(check([]).status).not.toBe(0)
      expect(check([join(dir, 'missing.css')]).status).not.toBe(0)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('passes --ink and an --overrides file through', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'ghost-define-overrides-'))
    try {
      const overrides: ThemeOverrides = {
        'surface.bg': { light: '#f7f1e6', dark: '#17120b' },
        'chart.series.0': { light: '#8a5a00', dark: '#e0a84a' },
        'type.size.md': '1rem',
        'motion.easing.standard': [0.3, 0, 0.1, 1],
        'motion.spring.snappy': { stiffness: 420, damping: 30 },
      }
      const file = join(dir, 'colors.json')
      await writeFile(file, JSON.stringify(overrides))
      const { code, css } = await runCli([
        '--ink',
        'tinted',
        '--overrides',
        file,
      ])
      expect(code).toBe(0)
      expect(css).toBe(
        defineTheme({
          name: 'ledger',
          primary: '#0f766e',
          ink: 'tinted',
          overrides,
        }).css,
      )

      await writeFile(file, '{ not json')
      const invalid = await runCli(['--overrides', file])
      expect(invalid.code).not.toBe(0)
      expect(invalid.css).toBe('')
      expect(invalid.stderr).toContain(`Cannot read --overrides ${file}`)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('accepts a family value that starts with "--"', async () => {
    const family = '--custom, monospace'
    const { code, css } = await runCli(['--mono-family', family])
    expect(code).toBe(0)
    expect(css).toBe(
      defineTheme({ name: 'ledger', primary: '#0f766e', monoFamily: family })
        .css,
    )
  })
})

describe('defineTheme print', () => {
  const input = { name: 'acme', primary: 200 }
  const important = /--_ghost-(light|dark): [^;]* !important;/

  it('keeps the CSS byte-identical by default', () => {
    const plain = defineTheme(input)
    const mode = defineTheme({ ...input, print: 'mode' })
    expect(mode.css).toBe(plain.css)
    expect(mode.paletteCss).toBe(plain.paletteCss)
    expect(plain.css).not.toMatch(important)
  })

  it('writes the light switches into both outputs with light', () => {
    const theme = defineTheme({ ...input, print: 'light' })
    expect(theme.css).toMatch(important)
    expect(theme.paletteCss).toMatch(important)
    expect(() => {
      checkPaletteSheet(theme.paletteCss)
    }).not.toThrow()
  })

  it('rejects unknown values', () => {
    expect(() => defineTheme({ ...input, print: 'dark' } as never)).toThrow(
      /print must be one of mode, light/,
    )
  })

  it('writes the same CSS from the CLI option', async () => {
    const cli = resolve(
      process.cwd(),
      'packages/themes/scripts/define-theme.mjs',
    )
    const directory = await mkdtemp(join(tmpdir(), 'ghost-print-'))
    try {
      const out = join(directory, 'acme.css')
      const run = spawnSync(
        process.execPath,
        [
          cli,
          '--name',
          'acme',
          '--primary',
          '200',
          '--print',
          'light',
          '--out',
          out,
        ],
        { encoding: 'utf8' },
      )
      expect(run.status, run.stderr).toBe(0)
      expect(await readFile(out, 'utf8')).toBe(
        defineTheme({ ...input, print: 'light' }).css,
      )
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })
})

describe('defineTheme chartScaleHue', () => {
  const input = { name: 'acme', primary: 200 }

  // 30 hues in each test keep every test far below the time limit in CI.
  it.each(Array.from({ length: 12 }, (_, index) => index * 30))(
    'keeps the three heatmap rules from hue %i on',
    (first) => {
      for (let hue = first; hue < first + 30; hue += 1) {
        const { tokens } = defineTheme({ ...input, chartScaleHue: hue })
        const rows = evaluateContrast(tokens).filter(({ fg }) =>
          fg.startsWith('chart.scale.'),
        )
        expect(rows, String(hue)).toHaveLength(18)
        expect(
          rows.filter(({ passesWcagAa }) => !passesWcagAa),
          String(hue),
        ).toEqual([])
        expect(chartScaleOrderFailures(tokens), String(hue)).toEqual([])
      }
    },
  )

  it('changes the five shades and nothing else', () => {
    const plain = defineTheme(input).tokens
    const hued = defineTheme({ ...input, chartScaleHue: 75 }).tokens
    expect(
      hued
        .filter(
          ({ value }, index) =>
            JSON.stringify(value) !== JSON.stringify(plain[index]?.value),
        )
        .map(({ name }) => name),
    ).toEqual([0, 1, 2, 3, 4].map((level) => `chart.scale.${String(level)}`))
    expect(
      hued
        .filter(({ name }) => /^chart\.scale\.\d$/.test(name))
        .map(({ value }) => [value.light, value.dark]),
    ).toMatchInlineSnapshot(`
      [
        [
          "#f3e4d0",
          "#362307",
        ],
        [
          "#cfa976",
          "#6a4600",
        ],
        [
          "#b07700",
          "#9a6700",
        ],
        [
          "#7e5400",
          "#c8913b",
        ],
        [
          "#4f3200",
          "#e9c89b",
        ],
      ]
    `)
  })

  it('takes the hue of a color as it is written', () => {
    const byNumber = defineTheme({ ...input, chartScaleHue: 75 })
    for (const color of [
      'oklch(0.7 0.1 75)',
      // Outside sRGB: the nearest color inside has another hue.
      'oklch(0.7 0.3 75)',
      ' oklch(0.2 0.02 75) ',
    ]) {
      const byColor = defineTheme({ ...input, chartScaleHue: color })
      expect(byColor.css, color).toBe(byNumber.css)
      expect(byColor.paletteCss, color).toBe(byNumber.paletteCss)
    }
    expect(defineTheme({ ...input, chartScaleHue: 360 }).css).toBe(
      defineTheme({ ...input, chartScaleHue: 0 }).css,
    )
  })

  it('writes the shades into both outputs', () => {
    const theme = defineTheme({ ...input, chartScaleHue: 75 })
    const shade = theme.tokens.find(({ name }) => name === 'chart.scale.4')
    const light = String(shade?.value.light)
    expect(light).not.toBe(
      defineTheme(input).tokens.find(({ name }) => name === 'chart.scale.4')
        ?.value.light,
    )
    expect(theme.css).toContain(light)
    expect(theme.paletteCss).toContain(light)
    expect(() => {
      checkPaletteSheet(theme.paletteCss)
    }).not.toThrow()
  })

  it.each([
    ['#777777', /chartScaleHue needs a color with a hue/],
    ['oklch(0.7 0.019 75)', /nearly gray/],
    ['none', /chartScaleHue/],
    ['currentColor', /chartScaleHue/],
    [-1, /chartScaleHue must be between 0 and 360/],
    [361, /chartScaleHue must be between 0 and 360/],
    [Number.NaN, /chartScaleHue/],
    [null, /chartScaleHue must be a hue number or CSS color string/],
    [['75'], /chartScaleHue must be a hue number or CSS color string/],
  ])('rejects %j', (chartScaleHue, message) => {
    const call = () => defineTheme({ ...input, chartScaleHue } as never)
    expect(call).toThrow(DefineThemeError)
    expect(call).toThrow(message)
  })

  it.each(['75', '#8a5a00'])(
    'writes the same CSS from the CLI option %s',
    async (value) => {
      const directory = await mkdtemp(join(tmpdir(), 'ghost-scale-'))
      try {
        const out = join(directory, 'acme.css')
        const run = spawnSync(
          process.execPath,
          [
            resolve(process.cwd(), 'packages/themes/scripts/define-theme.mjs'),
            ...['--name', 'acme', '--primary', '200'],
            ...['--chart-scale-hue', value, '--out', out],
          ],
          { encoding: 'utf8' },
        )
        expect(run.status, run.stderr).toBe(0)
        expect(await readFile(out, 'utf8')).toBe(
          defineTheme({
            ...input,
            chartScaleHue: value === '75' ? 75 : value,
          }).css,
        )
      } finally {
        await rm(directory, { recursive: true, force: true })
      }
    },
  )
})
