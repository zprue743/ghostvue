/** @vitest-environment node */

import { spawnSync } from 'node:child_process'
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
  type DefineThemeInput,
} from '../../packages/themes/scripts/lib/define-theme.js'
import {
  chartScaleOrderFailures,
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
      const overrides = {
        'surface.bg': { light: '#f7f1e6', dark: '#17120b' },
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
