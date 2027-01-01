/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { oklchOf } from '../../packages/themes/scripts/lib/generate-ramps.js'

import { compileTokenDocuments } from '../../packages/themes/scripts/lib/compile-tokens.js'
import { compileThemeTokens } from '../../packages/themes/scripts/lib/token-files.js'
import {
  chartScaleOrderFailures,
  contrastPairs,
  evaluateContrast,
  evaluateMenuDangerContrast,
  evaluatePlainContrast,
  evaluateRaisedPlainContrast,
  evaluateSoftContrast,
  evaluateSolidContrast,
  extractGradientStopColors,
  mixOklab,
  PLAIN_SURFACES,
  PLAIN_STATE_TEXT_TONE_SHARE,
  SOFT_TEXT_TONE_SHARE,
  uploadTonePairs,
} from '../../packages/themes/scripts/lib/contrast.js'
import {
  applyContrastAdjustments,
  defineTheme,
  FLAGSHIP_THEME_INPUTS,
} from '../../packages/themes/scripts/lib/define-theme.js'
import {
  BUTTON_SPOTLIGHT_TONES,
  measureButtonSpotlight,
  pickButtonSpotlight,
} from '../../packages/themes/scripts/lib/button-spotlight.js'
import { wcagContrastRatio } from '../support/wcag-contrast'

const tokensDir = resolve(process.cwd(), 'packages/themes/tokens')

describe('disabled fill', () => {
  // A disabled field must not be the brightest box of a form. The dark fill used
  // to be 2.2:1 against the page, the light one is 1.4:1.
  const inputs = [
    ...FLAGSHIP_THEME_INPUTS,
    { name: 'acme', primary: '#0f766e' },
    { name: 'tinted', primary: '#e11d48', neutralTint: 1 },
  ]

  it.each([
    {
      name: 'default',
      load: async () => (await compileThemeTokens(tokensDir)).tokens,
    },
    ...inputs.map((input) => ({
      name: input.name,
      load: () => Promise.resolve(defineTheme(input).tokens),
    })),
  ])('stays close to every surface in $name', async ({ load }) => {
    const all = await load()
    for (const mode of ['light', 'dark'] as const) {
      const read = (token: string) =>
        all.find((entry) => entry.name === token)?.value[mode] ?? ''
      const fill = read('action.disabled.bg')
      for (const surface of [
        'surface.bg',
        'surface.subtle.bg',
        'elevation.1.bg',
        'elevation.4.bg',
      ]) {
        expect(
          wcagContrastRatio(fill, read(surface)),
          `${mode}, ${surface}`,
        ).toBeLessThan(1.6)
      }
      expect(
        wcagContrastRatio(read('action.disabled.fg'), fill),
        mode,
      ).toBeGreaterThanOrEqual(4.5)
      // The fill of a read-only field is close to this one. Its border is not.
      const border = (token: string) =>
        wcagContrastRatio(read(token), read('surface.bg'))
      expect(border('control.border'), mode).toBeGreaterThan(
        border('action.disabled.border') * 1.3,
      )
    }
  })
})

describe('semantic contrast gate', () => {
  it('pairs every text token with the canvas and every *.fg with matching *.bg', () => {
    const pairs = contrastPairs([
      { name: 'surface.bg', tier: 'semantic', type: 'color' },
      { name: 'surface.fg', tier: 'semantic', type: 'color' },
      { name: 'text.default', tier: 'semantic', type: 'color' },
      { name: 'text.muted', tier: 'semantic', type: 'color' },
      { name: 'action.primary.bg', tier: 'semantic', type: 'color' },
      { name: 'action.primary.bg.hover', tier: 'semantic', type: 'color' },
      { name: 'action.primary.fg', tier: 'semantic', type: 'color' },
      { name: 'action.radius', tier: 'semantic', type: 'dimension' },
    ])

    expect(pairs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ fg: 'text.default', bg: 'surface.bg' }),
        expect.objectContaining({ fg: 'text.muted', bg: 'surface.bg' }),
        expect.objectContaining({
          fg: 'action.primary.fg',
          bg: 'action.primary.bg',
        }),
        expect.objectContaining({
          fg: 'action.primary.fg',
          bg: 'action.primary.bg.hover',
        }),
        expect.objectContaining({ fg: 'surface.fg', bg: 'surface.bg' }),
      ]),
    )
    expect(pairs.some((pair) => pair.fg === 'action.radius')).toBe(false)
  })

  it('pairs action foreground with each gradient end stop', () => {
    const pairs = contrastPairs([
      { name: 'action.primary.fg', tier: 'semantic', type: 'color' },
      { name: 'action.primary.bg', tier: 'semantic', type: 'color' },
      { name: 'action.primary.gradient.from', tier: 'semantic', type: 'color' },
      { name: 'action.primary.gradient.to', tier: 'semantic', type: 'color' },
    ])

    expect(pairs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fg: 'action.primary.fg',
          bg: 'action.primary.gradient.from',
          reason: 'fg/gradient stop',
        }),
        expect.objectContaining({
          fg: 'action.primary.fg',
          bg: 'action.primary.gradient.to',
          reason: 'fg/gradient stop',
        }),
      ]),
    )
  })

  it('pairs canvas text with each elevation fill and glass fallback', () => {
    const pairs = contrastPairs([
      { name: 'surface.fg', tier: 'semantic', type: 'color' },
      { name: 'text.default', tier: 'semantic', type: 'color' },
      { name: 'text.muted', tier: 'semantic', type: 'color' },
      { name: 'text.subtle', tier: 'semantic', type: 'color' },
      { name: 'elevation.2.bg', tier: 'semantic', type: 'color' },
      { name: 'material.glass.fallback.bg', tier: 'semantic', type: 'color' },
      { name: 'material.solid.bg', tier: 'semantic', type: 'color' },
    ])

    expect(pairs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fg: 'text.default',
          bg: 'elevation.2.bg',
        }),
        expect.objectContaining({
          fg: 'text.subtle',
          bg: 'elevation.2.bg',
        }),
        expect.objectContaining({
          fg: 'text.default',
          bg: 'material.glass.fallback.bg',
        }),
      ]),
    )
  })

  it('fails WCAG AA when a semantic text/background pair is identical', () => {
    const compiled = compileTokenDocuments([
      {
        file: 'semantic.json',
        tier: 'semantic',
        tree: {
          surface: {
            bg: { $type: 'color', $value: '#ffffff' },
            fg: { $type: 'color', $value: '#ffffff' },
          },
          text: {
            default: { $type: 'color', $value: '#ffffff' },
          },
        },
      },
    ])

    const results = evaluateContrast(compiled.tokens)
    expect(results.length).toBeGreaterThan(0)
    expect(results.every((result) => result.passesWcagAa)).toBe(false)
    expect(results.every((result) => typeof result.apca === 'number')).toBe(
      true,
    )
  })

  it('requires WCAG 2 AA for the compiled catalog and reports APCA as numbers', async () => {
    const compiled = await compileThemeTokens(tokensDir)
    const results = evaluateContrast(compiled.tokens)

    expect(results.length).toBeGreaterThan(0)
    const failures = results.filter((result) => !result.passesWcagAa)
    expect(failures, JSON.stringify(failures, null, 2)).toEqual([])
    expect(results.every((result) => Number.isFinite(result.apca))).toBe(true)
  })

  it('holds chart series to text contrast on the canvas and 3:1 between neighbors', () => {
    const seriesPairs = contrastPairs(
      [
        'surface.bg',
        'surface.muted.bg',
        'chart.series.0',
        'chart.series.1',
        'chart.series.2',
      ].map((name) => ({ name, tier: 'semantic', type: 'color' })),
    ).map(({ fg, bg, minimum }) => `${fg} on ${bg} ${String(minimum)}`)

    expect(seriesPairs).toEqual([
      'chart.series.0 on chart.series.1 3',
      'chart.series.0 on surface.bg 4.5',
      'chart.series.0 on surface.muted.bg 3',
      'chart.series.1 on chart.series.2 3',
      'chart.series.1 on surface.bg 4.5',
      'chart.series.1 on surface.muted.bg 3',
      'chart.series.2 on chart.series.0 3',
      'chart.series.2 on surface.bg 4.5',
      'chart.series.2 on surface.muted.bg 3',
    ])
  })

  it('gives every palette the same four series colors', async () => {
    const compiled = await compileThemeTokens(tokensDir)
    const seriesOf = (tokens: typeof compiled.tokens) =>
      tokens
        .filter((token) => token.name.startsWith('chart.series.'))
        .map((token) => [token.cssVar, token.value])

    const expected = seriesOf(compiled.tokens)
    expect(expected.map(([cssVar]) => cssVar)).toEqual([
      '--ghost-chart-series-0',
      '--ghost-chart-series-1',
      '--ghost-chart-series-2',
      '--ghost-chart-series-3',
    ])
    for (const input of FLAGSHIP_THEME_INPUTS) {
      expect(seriesOf(defineTheme(input).tokens), input.name).toEqual(expected)
    }
  })

  describe('heatmap shades', () => {
    const scaleOf = (tokens: { name: string; value: unknown }[]) =>
      tokens
        .filter((token) => token.name.startsWith('chart.scale.'))
        .map(({ name, value }) => [name, value])
    /** The tokens with other values for one level. */
    const change = async (
      name: string,
      value: { light?: string; dark?: string },
    ) =>
      (await compileThemeTokens(tokensDir)).tokens.map((token) =>
        token.name === name
          ? { ...token, value: { ...token.value, ...value } }
          : token,
      )

    it('need readable text on each level and steps that can be seen', async () => {
      const { tokens } = await compileThemeTokens(tokensDir)
      const rows = evaluateContrast(tokens).filter(({ fg }) =>
        fg.startsWith('chart.scale.'),
      )
      expect(
        [
          ...new Set(
            rows.map(
              ({ fg, bg, minimum }) => `${fg} on ${bg} ${String(minimum)}`,
            ),
          ),
        ].sort(),
      ).toEqual([
        'chart.scale.0.text on chart.scale.0 4.5',
        'chart.scale.1 on chart.scale.0 1.7',
        'chart.scale.1.text on chart.scale.1 4.5',
        'chart.scale.2 on chart.scale.1 1.7',
        'chart.scale.2.text on chart.scale.2 4.5',
        'chart.scale.3 on chart.scale.2 1.7',
        'chart.scale.3.text on chart.scale.3 4.5',
        'chart.scale.4 on chart.scale.3 1.7',
        'chart.scale.4.text on chart.scale.4 4.5',
      ])
      expect(rows).toHaveLength(18)
      expect(rows.filter(({ passesWcagAa }) => !passesWcagAa)).toEqual([])
      expect(chartScaleOrderFailures(tokens)).toEqual([])
    })

    it('are the same in every palette', async () => {
      const expected = scaleOf((await compileThemeTokens(tokensDir)).tokens)
      expect(expected).toHaveLength(10)
      for (const input of FLAGSHIP_THEME_INPUTS)
        expect(scaleOf(defineTheme(input).tokens), input.name).toEqual(expected)
    })

    it('fail when two neighbors look alike', async () => {
      const tokens = await change('chart.scale.1', { light: '#c4dcf5' })
      expect(
        evaluateContrast(tokens)
          .filter(({ passesWcagAa }) => !passesWcagAa)
          .map(({ fg, bg, mode }) => `${fg} on ${bg} ${mode}`),
      ).toEqual(['chart.scale.1 on chart.scale.0 light'])
    })

    it('fail when a level turns the order around', async () => {
      // Far enough from both neighbors, so only the order is wrong.
      const tokens = await change('chart.scale.3', { light: '#d7e8fa' })
      expect(chartScaleOrderFailures(tokens)).toEqual([
        'chart.scale.3 (light) must be darker than chart.scale.2, as in the levels before it',
      ])
    })

    it('are reported and not replaced when their text cannot be read', async () => {
      const tokens = await change('chart.scale.4.text', { dark: '#ffffff' })
      expect(() => applyContrastAdjustments(tokens)).toThrow(
        /chart\.scale\.4\.text #ffffff on chart\.scale\.4 #\w+ \(dark\)/,
      )
    })

    it('give way to the text in forced colors', async () => {
      const { css } = await compileThemeTokens(tokensDir)
      const forced = css.slice(css.indexOf('@media (forced-colors: active)'))
      expect(forced).toContain('--ghost-chart-scale-4: Canvas;')
      expect(forced).toContain('--ghost-chart-scale-4-text: CanvasText;')
    })
  })

  it('reports a failing series color instead of replacing it', async () => {
    const { tokens } = await compileThemeTokens(tokensDir)
    const failing = tokens.map((token) =>
      token.name === 'chart.series.1'
        ? { ...token, value: { ...token.value, light: '#ffd9a8' } }
        : token,
    )

    expect(() => applyContrastAdjustments(failing)).toThrow(
      /chart\.series\.1 #\w+ on surface\.bg #\w+ \(light\)/,
    )
  })

  it('validates rendered gradient stops against action foregrounds', () => {
    expect(
      extractGradientStopColors(
        'linear-gradient(165deg in oklch, #facc15 0%, #b49200 100%)',
      ),
    ).toEqual(['#facc15', '#b49200'])

    const results = evaluateContrast([
      {
        name: 'action.primary.fg',
        tier: 'semantic',
        type: 'color',
        value: { light: '#ffffff', dark: '#0f172a' },
      },
      {
        name: 'action.primary.gradient.from',
        tier: 'semantic',
        type: 'color',
        value: { light: '#725b00', dark: '#fde047' },
      },
      {
        name: 'action.primary.gradient.to',
        tier: 'semantic',
        type: 'color',
        value: { light: '#3e3000', dark: '#fef08a' },
      },
      {
        name: 'gradient.action.primary',
        tier: 'semantic',
        type: 'gradient',
        value: {
          light: 'linear-gradient(165deg in oklch, #facc15 0%, #b49200 100%)',
          dark: 'linear-gradient(165deg in oklch, #fde047 0%, #fef08a 100%)',
        },
      },
    ])

    const lightFailures = results.filter(
      (row) => row.mode === 'light' && !row.passesWcagAa,
    )
    expect(lightFailures).toHaveLength(2)
    expect(lightFailures.map((row) => row.bgValue)).toEqual([
      '#facc15',
      '#b49200',
    ])
  })

  // ADR 0009, "Amendment: glow on solid buttons".
  it.each([
    'default',
    ...FLAGSHIP_THEME_INPUTS.map((input) => input.name),
    'custom gradient',
    'custom slow motion',
  ])(
    'keeps the glow of a solid button visible and its label readable: %s',
    async (name) => {
      const custom = { name: 'acme', primary: '#0f766e' }
      const input =
        name === 'custom gradient'
          ? {
              ...custom,
              gradient: 'aurora' as const,
              interactivity: 'expressive' as const,
            }
          : name === 'custom slow motion'
            ? { ...custom, primary: '#facc15', motionIntensity: 0.5 }
            : FLAGSHIP_THEME_INPUTS.find((theme) => theme.name === name)
      const { tokens } = input
        ? defineTheme(input)
        : await compileThemeTokens(tokensDir)
      for (const mode of ['light', 'dark'] as const) {
        for (const tone of BUTTON_SPOTLIGHT_TONES) {
          const where = `${tone}, ${mode}`
          const color = tokens.find(
            (token) => token.name === `action.${tone}.spotlight`,
          )?.value[mode]
          // The authored default follows the same rule as defineTheme.
          expect(color, where).toBe(pickButtonSpotlight(tokens, tone, mode))
          const ratios = measureButtonSpotlight(tokens, tone, mode, color ?? '')
          expect(ratios.label, where).toBeGreaterThanOrEqual(4.5)
          expect(ratios.fill, where).toBeGreaterThanOrEqual(1.1)
        }
      }
    },
  )

  it('keeps the label readable when the glow is too weak or too strong to see both', () => {
    const { tokens } = defineTheme({ name: 'acme', primary: '#0f766e' })
    const withOpacity = (opacity: string) =>
      tokens.map((token) =>
        token.name === 'interactive.spotlight.opacity'
          ? { ...token, value: { light: opacity, dark: opacity } }
          : token,
      )
    for (const opacity of ['0', '0.02', '1']) {
      const changed = withOpacity(opacity)
      for (const mode of ['light', 'dark'] as const) {
        for (const tone of BUTTON_SPOTLIGHT_TONES) {
          const color = pickButtonSpotlight(changed, tone, mode)
          expect(
            measureButtonSpotlight(changed, tone, mode, color).label,
            `${tone}, ${mode}, ${opacity}`,
          ).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })

  it('keeps default and muted text readable at the peak of a Spotlight on every elevation', async () => {
    const channels = (hex: string) =>
      [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
    const seeds = ['#000000', '#0f766e', '#15803d', '#0000ff', '#facc15']
    const themes = [
      {
        name: 'default',
        tokens: (await compileThemeTokens(tokensDir)).tokens,
      },
      ...FLAGSHIP_THEME_INPUTS.map((input) => ({
        name: input.name,
        tokens: defineTheme(input).tokens,
      })),
      ...seeds.flatMap((primary) =>
        (['fixed', 'tinted'] as const).map((ink) => ({
          name: `expressive ${primary}, ${ink}`,
          tokens: defineTheme({
            name: 'acme',
            primary,
            ink,
            interactivity: 'expressive',
          }).tokens,
        })),
      ),
    ]
    for (const { name, tokens } of themes) {
      for (const mode of ['light', 'dark'] as const) {
        const read = (token: string) =>
          tokens.find((entry) => entry.name === token)?.value[mode] ?? ''
        // Without the motion intensity, which an app can raise to 1.
        const peak = Number(read('interactive.spotlight.opacity'))
        const glow = channels(read('action.primary.bg'))
        for (const elevation of [0, 1, 2, 3, 4, 5]) {
          const surface = channels(read(`elevation.${String(elevation)}.bg`))
          const painted = surface
            .map((channel, index) =>
              Math.round(channel * (1 - peak) + (glow[index] ?? 0) * peak)
                .toString(16)
                .padStart(2, '0'),
            )
            .join('')
          for (const text of ['text.default', 'text.muted']) {
            expect(
              wcagContrastRatio(read(text), `#${painted}`),
              `${name}, ${mode}, elevation ${String(elevation)}, ${text}`,
            ).toBeGreaterThanOrEqual(4.5)
          }
        }
      }
    }
  })

  it('maintains a distinct, monotonic dark surface and elevation hierarchy', async () => {
    const compiled = await compileThemeTokens(tokensDir)
    const byName = new Map(
      compiled.tokens.map((token) => [token.name, token.value.dark]),
    )

    const darkRoles = [
      'surface.bg',
      'surface.subtle.bg',
      'elevation.1.bg',
      'elevation.2.bg',
      'elevation.3.bg',
      'elevation.4.bg',
      'elevation.5.bg',
    ] as const

    const hexes = darkRoles.map((role) => {
      const value = byName.get(role) ?? ''
      expect(value, `${role} should exist`).toMatch(/^#[0-9a-f]{6}$/i)
      return value
    })

    const mutedBg = byName.get('surface.muted.bg') ?? ''
    expect(mutedBg, 'surface.muted.bg should exist').toMatch(/^#[0-9a-f]{6}$/i)

    // Preview stage, muted wells, and resting cards must be distinct surfaces.
    expect(byName.get('elevation.1.bg')).not.toBe(
      byName.get('surface.subtle.bg'),
    )
    expect(byName.get('elevation.1.bg')).not.toBe(byName.get('surface.bg'))
    expect(byName.get('elevation.3.bg')).not.toBe(mutedBg)
    // Skeleton fill (surface.muted.bg) must stay lighter than its shimmer (surface.subtle.bg).
    expect(oklchOf(mutedBg).l).toBeGreaterThan(
      oklchOf(byName.get('surface.subtle.bg') ?? '').l,
    )

    const lightnesses = hexes.map((hex) => oklchOf(hex).l)
    for (let index = 1; index < lightnesses.length; index += 1) {
      const currentRole = darkRoles[index] ?? ''
      const previousRole = darkRoles[index - 1] ?? ''
      const currentL = lightnesses[index] ?? 0
      const previousL = lightnesses[index - 1] ?? 0
      expect(
        currentL,
        `${currentRole} should be lighter than ${previousRole}`,
      ).toBeGreaterThan(previousL)
    }
  })

  it('holds the form control border to 3:1 on the canvas in every shipped palette and mode', async () => {
    const pair = { fg: 'control.border', bg: 'surface.bg' }
    const catalogs = [
      (await compileThemeTokens(tokensDir)).tokens,
      ...FLAGSHIP_THEME_INPUTS.map((input) => defineTheme(input).tokens),
    ]
    for (const tokens of catalogs) {
      const rows = evaluateContrast(tokens).filter(
        ({ fg, bg }) => fg === pair.fg && bg === pair.bg,
      )
      expect(rows.map(({ mode }) => mode)).toEqual(['light', 'dark'])
      for (const row of rows) {
        expect(row.passesWcagAa).toBe(true)
        expect(row.wcag).toBeGreaterThanOrEqual(3)
      }
      const quiet = tokens.map((token) =>
        token.name === 'control.border'
          ? { ...token, value: { light: '#bcc4d1', dark: '#464b50' } }
          : token,
      )
      expect(
        evaluateContrast(quiet)
          .filter(({ fg }) => fg === pair.fg)
          .map(({ passesWcagAa }) => passesWcagAa),
      ).toEqual([false, false])
    }
  })

  it('holds the tones of an upload item to text and edge contrast in every shipped palette and mode', async () => {
    expect(
      uploadTonePairs().map(
        ({ fg, bg, minimum }) => `${fg} on ${bg} ${String(minimum)}`,
      ),
    ).toEqual([
      'status.success.fg on surface.bg 4.5',
      'border.success on surface.bg 3',
      'status.warning.fg on surface.bg 4.5',
      'border.warning on surface.bg 3',
      'status.danger.fg on surface.bg 4.5',
      'border.danger on surface.bg 3',
    ])
    for (const tokens of [
      (await compileThemeTokens(tokensDir)).tokens,
      ...FLAGSHIP_THEME_INPUTS.map((input) => defineTheme(input).tokens),
    ]) {
      const rows = evaluateContrast(tokens, uploadTonePairs())
      expect(rows).toHaveLength(12)
      expect(rows.filter(({ passesWcagAa }) => !passesWcagAa)).toEqual([])
    }
  })

  it('meets 3:1 non-text contrast for the unchecked Switch in both modes and for the dark Slider track across all themes', async () => {
    const switchCss = readFileSync(
      resolve(process.cwd(), 'packages/themes/src/ghost-switch.css'),
      'utf8',
    )
    const sliderCss = readFileSync(
      resolve(process.cwd(), 'packages/themes/src/ghost-slider.css'),
      'utf8',
    )
    const switchTrackVar =
      /--_ghost-switch-track:\s*var\((--ghost-[a-z0-9-]+)\)/.exec(
        switchCss,
      )?.[1]
    const switchThumbVar =
      /--_ghost-switch-thumb:\s*var\((--ghost-[a-z0-9-]+)\)/.exec(
        switchCss,
      )?.[1]
    const sliderTrackVar =
      /--_ghost-slider-track:\s*var\((--ghost-[a-z0-9-]+)\)/.exec(
        sliderCss,
      )?.[1]
    expect(switchTrackVar).toBeTruthy()
    expect(switchThumbVar).toBeTruthy()
    expect(sliderTrackVar).toBeTruthy()

    const defaultCompiled = await compileThemeTokens(tokensDir)
    const catalogs = [
      { name: 'default', tokens: defaultCompiled.tokens },
      ...FLAGSHIP_THEME_INPUTS.map((input) => ({
        name: input.name,
        tokens: defineTheme(input).tokens,
      })),
    ]

    for (const catalog of catalogs) {
      const valuesFor = (mode: 'light' | 'dark') =>
        new Map(
          catalog.tokens.map((token) => [token.cssVar, token.value[mode]]),
        )
      for (const mode of ['light', 'dark'] as const) {
        const values = valuesFor(mode)
        const track = values.get(switchTrackVar ?? '') ?? ''
        // The page around the track, and the thumb inside it.
        for (const adjacentVar of ['--ghost-surface-bg', switchThumbVar]) {
          const adjacent = values.get(adjacentVar ?? '') ?? ''
          expect(track).toMatch(/^#[0-9a-f]{6}$/i)
          expect(adjacent).toMatch(/^#[0-9a-f]{6}$/i)
          expect(
            wcagContrastRatio(track, adjacent),
            `${catalog.name} ${mode} unchecked Switch track vs ${String(adjacentVar)}`,
          ).toBeGreaterThanOrEqual(3)
        }
      }

      const byCssVar = valuesFor('dark')
      const surfaceBg = byCssVar.get('--ghost-surface-bg') ?? ''
      const sliderTrack = byCssVar.get(sliderTrackVar ?? '') ?? ''

      expect(surfaceBg).toMatch(/^#[0-9a-f]{6}$/i)
      expect(sliderTrack).toMatch(/^#[0-9a-f]{6}$/i)

      expect(
        wcagContrastRatio(sliderTrack, surfaceBg),
        `${catalog.name} Slider track vs surface.bg`,
      ).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('composed Button and Badge contrast', () => {
  const brand = (primary: string) =>
    defineTheme({ name: 'brand', primary }).tokens

  it('meets WCAG 2 AA in every state on the shipped palettes and three brand colors', async () => {
    const catalogs = [
      (await compileThemeTokens(tokensDir)).tokens,
      ...FLAGSHIP_THEME_INPUTS.map((input) => defineTheme(input).tokens),
      brand('#0f766e'),
      brand('#767676'),
      brand('#e11d48'),
    ]

    for (const tokens of catalogs) {
      for (const evaluate of [evaluateSoftContrast, evaluatePlainContrast]) {
        const results = evaluate(tokens)
        // Three tones, five states, two modes.
        expect(results).toHaveLength(30)
        expect(results.filter((result) => !result.passesWcagAa)).toEqual([])
      }
      const raised = evaluateRaisedPlainContrast(tokens)
      // Four surfaces, three tones, four states, two modes.
      expect(raised).toHaveLength(96)
      expect(raised.filter((result) => !result.passesWcagAa)).toEqual([])
    }
  })

  it('keeps the label of a solid button readable in every state on the shipped palettes', async () => {
    const catalogs = [
      (await compileThemeTokens(tokensDir)).tokens,
      ...FLAGSHIP_THEME_INPUTS.map((input) => defineTheme(input).tokens),
    ]
    for (const tokens of catalogs) {
      const results = evaluateSolidContrast(tokens)
      // Three tones, four states, two modes.
      expect(results).toHaveLength(24)
      expect(results.filter((result) => !result.passesWcagAa)).toEqual([])
    }
  })

  it('finds a solid button that passes at rest and fails on press', () => {
    const tokens = brand('#767676')
    expect(evaluateContrast(tokens).every((row) => row.passesWcagAa)).toBe(true)
    const failing = (theme: typeof tokens) =>
      evaluateSolidContrast(theme)
        .filter((result) => !result.passesWcagAa)
        .map(({ mode, bg }) => `${mode} ${bg}`)
    expect(failing(tokens)).toEqual([
      'light solid primary fill (hover)',
      'light solid primary fill (selected)',
      'light solid primary fill (pressed)',
    ])

    // Without a gradient, all of the fill is as light as its lightest part.
    const pressed = (gradient: 'none' | 'subtle') =>
      evaluateSolidContrast(
        defineTheme({ name: 'brand', primary: '#767676', gradient }).tokens,
      ).find(({ bg, mode }) => mode === 'light' && bg.includes('pressed'))
    expect(pressed('none')?.bgValue).toBe('#868686')
    expect(pressed('none')?.wcag).toBeLessThan(pressed('subtle')?.wcag ?? 0)
  })

  it('names the state and colors that failed while every token pair passed', () => {
    const tokens = brand('#0f766e')
    expect(evaluateContrast(tokens).every((row) => row.passesWcagAa)).toBe(true)

    // The tone on its own as the text color, as the recipes had it.
    const failures = evaluateSoftContrast(tokens, 1).filter(
      (result) =>
        !result.passesWcagAa &&
        result.mode === 'light' &&
        result.fg === 'soft primary text',
    )
    expect(failures.map((result) => result.bg)).toEqual([
      'soft primary fill (hover)',
      'soft primary fill (selected)',
      'soft primary fill (pressed)',
      'soft primary fill (dragged)',
    ])
    expect(failures[0]?.fgValue).toBe('#0f766e')
    expect(failures[0]?.wcag).toBeCloseTo(4.17, 1)
  })

  it('finds outline and ghost text that only a dialog makes hard to read', async () => {
    const { tokens } = await compileThemeTokens(tokensDir)
    // The dark dialog surface before it was made darker for this text.
    const lighter = tokens.map((token) =>
      token.name === 'elevation.4.bg'
        ? { ...token, value: { ...token.value, dark: '#323840' } }
        : token,
    )
    expect(
      evaluatePlainContrast(lighter).every((row) => row.passesWcagAa),
    ).toBe(true)
    const failures = evaluateRaisedPlainContrast(lighter).filter(
      (result) => !result.passesWcagAa,
    )
    expect(failures.map(({ mode, fg, bg }) => [mode, fg, bg])).toEqual([
      [
        'dark',
        'outline and ghost danger text',
        'outline and ghost danger fill (rest) over elevation.4.bg',
      ],
    ])
    expect(failures[0]?.wcag).toBeCloseTo(4.28, 1)
  })

  it('reports outline and ghost text that keeps the plain tone on hover', () => {
    const failing = (primary: string) =>
      evaluatePlainContrast(brand(primary), 1)
        .filter(
          (result) =>
            !result.passesWcagAa &&
            result.mode === 'light' &&
            result.fg === 'outline and ghost primary text',
        )
        .map((result) => /\((\w+)\)/.exec(result.bg)?.[1])

    // The plain tone passes at rest, where the recipe still uses it.
    const states = ['hover', 'selected', 'pressed', 'dragged']
    expect(failing('#767676')).toEqual(states)
    expect(failing('#e11d48')).toEqual(states)
    expect(failing('#0f766e')).toEqual(['dragged'])
  })

  it('keeps a danger menu item readable where the plain danger text is not', () => {
    const tokens = brand('#0f766e')
    const failing = (results: ReturnType<typeof evaluateMenuDangerContrast>) =>
      results
        .filter((result) => !result.passesWcagAa)
        .map(({ mode, bg }) => `${mode} ${bg}`)

    expect(evaluateMenuDangerContrast(tokens)).toHaveLength(4)
    expect(failing(evaluateMenuDangerContrast(tokens))).toEqual([])
    expect(failing(evaluateMenuDangerContrast(tokens, 'text.danger'))).toEqual([
      'dark menu surface (hover)',
    ])
    expect(failing(evaluateMenuDangerContrast(tokens, 'text.muted'))).toEqual(
      [],
    )
  })

  it('keeps text and edges visible on a control under the mouse', async () => {
    const catalogs = [
      { name: 'default', tokens: (await compileThemeTokens(tokensDir)).tokens },
      ...FLAGSHIP_THEME_INPUTS.map((input) => ({
        name: input.name,
        tokens: defineTheme(input).tokens,
      })),
    ]
    expect(catalogs).toHaveLength(4)
    for (const { name, tokens } of catalogs) {
      for (const mode of ['light', 'dark'] as const) {
        const read = (token: string) =>
          String(tokens.find((entry) => entry.name === token)?.value[mode])
        const share = Number(read('state.layer.hover'))
        const expectRatio = (fg: string, bg: string, least: number) => {
          expect(
            wcagContrastRatio(fg, bg),
            `${name}, ${mode}: ${fg} on ${bg}`,
          ).toBeGreaterThanOrEqual(least)
        }

        for (const surface of PLAIN_SURFACES) {
          // Toggle items, segments, accordion and collapsible triggers.
          const text = read('surface.fg')
          expectRatio(text, mixOklab(text, share, read(surface)), 4.5)
          // Links in prose.
          expectRatio(read('action.primary.bg.hover'), read(surface), 4.5)
        }
        // The ring and dot of a radio, and the edge of a slider thumb.
        for (const tone of [
          'action.primary.bg',
          'action.primary.border',
          'action.neutral.bg',
          'action.danger.bg',
          'border.danger',
        ]) {
          const edge = read(tone)
          expectRatio(edge, mixOklab(edge, share, read('surface.bg')), 3)
        }
      }
    }
  })

  it('checks the share of the tone that both recipes use', () => {
    for (const recipe of ['button', 'badge']) {
      const css = readFileSync(
        resolve(process.cwd(), `packages/themes/src/ghost-${recipe}.css`),
        'utf8',
      )
      const share = new RegExp(
        `--_ghost-${recipe}-color: color-mix\\(\\s*in oklab,\\s*` +
          `var\\(--_ghost-${recipe}-accent, var\\(--_ghost-${recipe}-tone-color\\)\\) (\\d+)%,\\s*` +
          'var\\(--ghost-surface-fg\\)',
      ).exec(css)?.[1]
      expect(Number(share) / 100).toBe(SOFT_TEXT_TONE_SHARE)
    }
  })

  it('checks the share that outline and ghost buttons use outside rest', () => {
    const css = readFileSync(
      resolve(process.cwd(), 'packages/themes/src/ghost-button.css'),
      'utf8',
    )
    const share = new RegExp(
      '--_ghost-inline-alert-button-color,\\s*color-mix\\(\\s*in oklab,\\s*' +
        'var\\(--_ghost-button-accent, var\\(--_ghost-button-tone-color\\)\\) (\\d+)%,\\s*' +
        'var\\(--ghost-surface-fg\\)',
    ).exec(css)?.[1]
    expect(Number(share) / 100).toBe(PLAIN_STATE_TEXT_TONE_SHARE)
  })
})
