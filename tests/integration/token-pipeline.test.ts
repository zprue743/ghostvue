/** @vitest-environment node */

import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

import { afterEach, describe, expect, it } from 'vitest'

import {
  compileTokenDocuments,
  computeSharedPaletteSheet,
  cssVariableName,
  forcedColorForToken,
  PALETTE_LAYER_ORDER,
  readPaletteSheetStamp,
  renderPaletteDifferenceSheet,
  SHARED_PALETTE_HOST,
  sharedPaletteSheetHash,
  stampPaletteSheet,
  themeHostSelector,
} from '../../packages/themes/scripts/lib/compile-tokens.js'
import { compileThemeTokens } from '../../packages/themes/scripts/lib/token-files.js'
import {
  builtInPaletteSheets,
  defineTheme,
  FLAGSHIP_THEME_INPUTS,
} from '../../packages/themes/scripts/lib/define-theme.js'
import {
  semanticTokens,
  tokens,
} from '../../packages/themes/src/generated/tokens'

/** A token value that differs by mode, as the sheets declare it. */
function switched(light: string, dark: string) {
  return `var(--_ghost-light, ${light})var(--_ghost-dark, ${dark})`
}

/** The mode switches, as declared inside a top-level rule of a sheet. */
const lightOn =
  '--_ghost-light: initial;\n    --_ghost-dark: var(--_ghost-off,);'
const darkOn =
  '--_ghost-light: var(--_ghost-off,);\n    --_ghost-dark: initial;'

const repositoryRoot = process.cwd()
const themesRoot = resolve(repositoryRoot, 'packages/themes')
const tokensDir = join(themesRoot, 'tokens')

describe('token pipeline', () => {
  const tempDirs: string[] = []

  afterEach(async () => {
    await Promise.all(
      tempDirs
        .splice(0)
        .map((dir) => rm(dir, { recursive: true, force: true })),
    )
  })

  it('maps role.part.state names to --ghost-<role>-<part>-<state>', () => {
    expect(cssVariableName('scrim')).toBe('--ghost-scrim')
    expect(cssVariableName('action.primary.bg')).toBe(
      '--ghost-action-primary-bg',
    )
    expect(cssVariableName('action.primary.bg.hover')).toBe(
      '--ghost-action-primary-bg-hover',
    )
    expect(cssVariableName('control.size.sm.padding.block')).toBe(
      '--ghost-control-size-sm-padding-block',
    )
  })

  it('compiles the standalone scrim semantic token', () => {
    const compiled = compileTokenDocuments([
      {
        file: 'semantic.json',
        tier: 'semantic',
        tree: { scrim: { $type: 'color', $value: '#000000' } },
      },
    ])

    expect(compiled.tokens).toHaveLength(1)
    expect(compiled.tokens[0]).toMatchObject({
      name: 'scrim',
      cssVar: '--ghost-scrim',
      tier: 'semantic',
    })
    expect(compiled.css).toContain('--ghost-scrim: #000000;')
    expect(compiled.css).toContain('--ghost-scrim: transparent;')
  })

  it.each(['canvas', 'overlay'])(
    'rejects the undotted token %s outside the standalone allowlist',
    (name) => {
      expect(() =>
        compileTokenDocuments([
          {
            file: 'semantic.json',
            tier: 'semantic',
            tree: { [name]: { $type: 'color', $value: '#ffffff' } },
          },
        ]),
      ).toThrow(/not dotted role.part/)
    },
  )

  it('snapshots compiled CSS, TypeScript, JSON, and docs outputs', async () => {
    const compiled = await compileThemeTokens(tokensDir)

    expect(compiled.css).toBe(
      await readFile(join(themesRoot, 'src/generated/tokens.css'), 'utf8'),
    )
    expect(compiled.typescript).toBe(
      await readFile(join(themesRoot, 'src/generated/tokens.ts'), 'utf8'),
    )
    expect(compiled.manifestJson).toBe(
      await readFile(join(themesRoot, 'src/generated/tokens.json'), 'utf8'),
    )
    expect(compiled.docsMarkdown).toBe(
      await readFile(resolve(repositoryRoot, 'docs/themes/tokens.md'), 'utf8'),
    )
    expect(compiled.css).toContain(
      `--ghost-action-primary-bg: ${switched('#1d4ed8', '#60a5fa')};`,
    )
    expect(compiled.css).toContain("[data-ghost-mode='dark']")
    expect(compiled.css).toContain('.ghost-theme:not([data-ghost-theme])')
    expect(compiled.css).not.toMatch(
      /:where\(\.ghost-theme, \.ghost-themed-scope/,
    )
    // Unset mode follows the system only on screen; print stays light and
    // flattens shadow tokens (docs/themes/default.md#print).
    expect(compiled.css).toContain(
      '@media screen and (prefers-color-scheme: dark)',
    )
    expect(compiled.css).toContain('@media print')
    expect(compiled.css).toContain(
      '--ghost-elevation-3-shadow: 0px 0px 0px 0px transparent;',
    )
    expect(compiled.css).toContain('forced-colors: active')
    expect(compiled.css).toContain('--ghost-surface-bg: Canvas;')
    expect(compiled.css).toContain('--ghost-scrim: transparent;')
    expect(compiled.css).toContain('--ghost-action-primary-bg: ButtonFace;')
    expect(compiled.css).toContain('--ghost-elevation-2-shadow:')
    expect(compiled.css).toContain('linear-gradient(135deg in oklch')
    expect(compiled.css).toContain('min-resolution: 2dppx')
    expect(compiled.css).toContain('--ghost-border-hairline-width: 0.5px;')
    expect(compiled.css).toContain('--ghost-elevation-5-bg: Canvas;')
    expect(compiled.css).toContain(
      '--ghost-motion-duration-fast: calc(120ms * var(--ghost-motion-intensity, 1) / var(--_ghost-progress-update-baseline, 1));',
    )
    expect(compiled.css).toContain(
      '--ghost-motion-easing-standard: cubic-bezier(',
    )
    expect(compiled.css).toContain('--ghost-motion-spring-gentle: linear(')
    expect(compiled.css).toContain('prefers-reduced-motion: reduce')
    expect(compiled.css).toContain(
      '--ghost-motion-duration-fast: calc(80ms * var(--ghost-motion-intensity, 1) / var(--_ghost-progress-update-baseline, 1));',
    )
    expect(compiled.css).toContain('--ghost-motion-translate: 0px;')
    expect(compiled.css).toContain(' :where(*)')
    expect(compiled.css).toContain("[data-ghost-density='compact']")
    expect(compiled.css).toContain("[data-ghost-density='comfortable']")
    expect(compiled.css).toContain("[data-ghost-density='spacious']")
    expect(compiled.css).toContain('pointer: coarse')
    expect(compiled.css).toContain(
      '--ghost-radius-md: calc(0.375rem * var(--ghost-roundness, 1));',
    )
    expect(compiled.css).toContain(
      '--ghost-radius-lg: calc(0.5rem * var(--ghost-roundness, 1));',
    )
    expect(compiled.css).toContain('--ghost-roundness: 1;')
    expect(compiled.css).toContain('--ghost-type-family-sans:')
    expect(compiled.css).toContain('--ghost-state-layer-hover:')
    expect(compiled.css).toContain('--ghost-gradient-action-primary:')
    expect(compiled.css).toContain('--ghost-action-disabled-bg:')
    expect(compiled.css).toContain('--ghost-motion-press-scale:')
    expect(compiled.css).toContain('clamp(')
    expect(compiled.docsMarkdown).toContain('role="img"')
    expect(compiled.docsMarkdown).toContain('primary (light-tuned)')
    expect(compiled.rampsJson).toBe(
      await readFile(join(themesRoot, 'tokens/generated/ramps.json'), 'utf8'),
    )
    expect(compiled.manifest.tokens.length).toBeGreaterThan(0)
  })

  it('exports every semantic token, and only those, as semanticTokens', () => {
    const semanticNames = Object.values(tokens)
      .filter((token) => token.tier === 'semantic')
      .map((token) => token.name)
    expect(Object.keys(semanticTokens)).toEqual(semanticNames)
    expect(semanticTokens).not.toHaveProperty(['color.primary.700'])
    for (const token of Object.values(semanticTokens)) {
      // Same objects as `tokens`, so the two exports cannot drift apart.
      expect(token).toBe(tokens[token.name])
      expect(token.cssVar).toBe(cssVariableName(token.name))
    }
  })

  it('documents a token that the stylesheets leave to the app', async () => {
    const name = 'interactive.spotlight.color'
    const compiled = await compileThemeTokens(tokensDir)
    const sheets = [
      compiled.css,
      ...FLAGSHIP_THEME_INPUTS.map((input) => defineTheme(input).css),
      ...Object.values(builtInPaletteSheets().differences),
      builtInPaletteSheets().shared,
    ]
    for (const css of sheets) {
      expect(css).not.toContain('--ghost-interactive-spotlight-color')
    }
    expect(tokens[name].cssDeclared).toBe(false)
    expect(tokens[name].cssVar).toBe('--ghost-interactive-spotlight-color')
    expect(
      compiled.manifest.tokens.find((token) => token.name === name),
    ).toMatchObject({ cssDeclared: false })
    expect(
      compiled.docsMarkdown
        .split('\n')
        .find((line) => line.includes(`\`${name}\``)),
    ).toContain('Not declared by the stylesheets.')
    expect(
      compiled.tokens.filter((token) => token.cssDeclared === false),
    ).toHaveLength(1)
  })

  it('exports typed semantic constants with resolved light and dark values', () => {
    expect(tokens.scrim.cssVar).toBe('--ghost-scrim')
    expect(tokens.scrim.tier).toBe('semantic')
    expect(tokens.scrim.type).toBe('color')
    expect(tokens.scrim.value).toEqual({
      light: 'color-mix(in srgb, #070b11 60%, transparent)',
      dark: 'color-mix(in srgb, #0c0d0f 60%, transparent)',
    })
    expect(tokens['action.primary.bg'].cssVar).toBe('--ghost-action-primary-bg')
    expect(tokens['action.primary.bg'].value.light).toBe('#1d4ed8')
    expect(tokens['action.primary.bg'].value.dark).toBe('#60a5fa')
    expect(tokens['text.default'].cssVar).toBe('--ghost-text-default')
    expect(tokens['color.primary.700'].tier).toBe('primitive')
    expect(tokens['color.primary.700']).not.toHaveProperty('cssVar')
    expect(tokens['color.primary.dark.400'].value.light).toBe('#60a5fa')
    expect(tokens['motion.intensity'].cssVar).toBe('--ghost-motion-intensity')
    expect(tokens['motion.intensity'].value.light).toBe('1')
    expect(tokens['motion.duration.fast'].value.light).toBe('120ms')
    expect(tokens['motion.duration.fast'].reducedMotion).toBe('80ms')
    expect(tokens['action.duration'].value.light).toBe('120ms')
    expect(tokens['motion.easing.decelerate'].value.light).toBe(
      'cubic-bezier(0, 0, 0, 1)',
    )
    expect(
      tokens['motion.spring.gentle'].value.light.startsWith('linear('),
    ).toBe(true)
    expect(tokens['roundness.amount'].cssVar).toBe('--ghost-roundness')
    expect(tokens['control.size.sm.min'].value.light).toBe('2rem')
    expect(tokens['control.size.sm.min'].density).toEqual({
      compact: '1.75rem',
      spacious: '2.25rem',
    })
    expect(tokens['control.size.md.min'].value.light).toBe('2.25rem')
    expect(tokens['control.size.md.min'].density).toEqual({
      compact: '2rem',
      spacious: '2.5rem',
    })
    expect(tokens['control.size.md.min'].touchMin).toBe('2.75rem')
    expect(tokens['control.size.lg.min'].value.light).toBe('2.5rem')
    expect(tokens['control.size.lg.min'].density).toEqual({
      compact: '2.25rem',
      spacious: '2.75rem',
    })
    expect(tokens['control.size.sm.font'].value.light).toBe('0.8125rem')
    expect(tokens['control.size.sm.font'].density).toEqual({
      compact: '0.75rem',
      spacious: '0.8125rem',
    })
    expect(tokens['control.size.md.font'].value.light).toBe('0.875rem')
    expect(tokens['control.size.md.font'].density).toEqual({
      compact: '0.8125rem',
      spacious: '0.9375rem',
    })
    expect(tokens['control.size.lg.font'].value.light).toBe('0.9375rem')
    expect(tokens['control.size.lg.font'].density).toEqual({
      compact: '0.875rem',
      spacious: '1rem',
    })
    expect(tokens['control.size.sm.padding.block'].value.light).toBe('0.25rem')
    expect(tokens['control.size.sm.padding.inline'].value.light).toBe(
      '0.625rem',
    )
    expect(tokens['control.size.md.padding.block'].value.light).toBe('0.375rem')
    expect(tokens['control.size.md.padding.inline'].value.light).toBe('0.75rem')
    expect(tokens['control.size.lg.padding.block'].value.light).toBe('0.5rem')
    expect(tokens['control.size.lg.padding.inline'].value.light).toBe('1rem')
    expect(tokens['action.label.weight'].value.light).toBe('500')
    expect(tokens['focus.ring.width'].value.light).toBe('2px')
    expect(tokens['focus.ring.offset'].value.light).toBe('2px')
    expect(tokens['radius.md'].value.light).toBe('0.375rem')
    expect(tokens['radius.lg'].value.light).toBe('0.5rem')
    expect(tokens['action.shadow'].value.light).toBe(
      tokens['elevation.1.shadow'].value.light,
    )
    expect(tokens['action.primary.gradient.from'].value.light).toBe(
      tokens['action.primary.bg'].value.light,
    )
    expect(tokens['action.primary.gradient.to'].value.light).toBe(
      tokens['action.primary.bg'].value.light,
    )
    expect(tokens['type.family.sans'].cssVar).toBe('--ghost-type-family-sans')
    expect(tokens['type.numeric.tabular'].value.light).toBe('tabular-nums')
  })

  it('nests rest-state tokens with hover/active children', () => {
    const compiled = compileTokenDocuments([
      {
        file: 'primitives.json',
        tier: 'primitive',
        tree: {
          color: {
            blue: {
              700: { $type: 'color', $value: '#1d4ed8' },
              800: { $type: 'color', $value: '#1e40af' },
            },
          },
        },
      },
      {
        file: 'semantic.json',
        tier: 'semantic',
        tree: {
          action: {
            primary: {
              bg: {
                $type: 'color',
                $value: '{color.blue.700}',
                hover: { $type: 'color', $value: '{color.blue.800}' },
              },
            },
          },
        },
      },
    ])

    const names = compiled.tokens.map((token) => token.name)
    expect(names).toContain('action.primary.bg')
    expect(names).toContain('action.primary.bg.hover')
    expect(
      compiled.tokens.find((token) => token.name === 'action.primary.bg.hover')
        ?.cssVar,
    ).toBe('--ghost-action-primary-bg-hover')
  })

  it('rejects cyclic aliases, unknown aliases, and primitive-to-semantic aliases', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'ghost-tokens-'))
    tempDirs.push(dir)

    await writeFile(
      join(dir, 'primitives.json'),
      JSON.stringify({
        color: {
          a: { $type: 'color', $value: '{color.b}' },
          b: { $type: 'color', $value: '{color.a}' },
        },
      }),
    )
    await writeFile(join(dir, 'semantic.json'), '{}')
    await writeFile(join(dir, 'semantic.dark.json'), '{}')
    await writeFile(join(dir, 'semantic.compact.json'), '{}')
    await writeFile(join(dir, 'semantic.spacious.json'), '{}')

    await expect(compileThemeTokens(dir)).rejects.toThrow(/Cyclic token alias/)

    await writeFile(
      join(dir, 'primitives.json'),
      JSON.stringify({
        color: {
          a: { $type: 'color', $value: '{color.missing}' },
        },
      }),
    )
    await expect(compileThemeTokens(dir)).rejects.toThrow(/Unknown token/)

    await writeFile(
      join(dir, 'primitives.json'),
      JSON.stringify({
        color: {
          seed: { $type: 'color', $value: '{action.primary.bg}' },
        },
      }),
    )
    await writeFile(
      join(dir, 'semantic.json'),
      JSON.stringify({
        action: {
          primary: {
            bg: { $type: 'color', $value: '#1d4ed8' },
          },
        },
      }),
    )
    await expect(compileThemeTokens(dir)).rejects.toThrow(
      /may not alias semantic token/,
    )
  })

  it('rejects a dark overlay that does not match a semantic base token', () => {
    expect(() =>
      compileTokenDocuments([
        {
          file: 'semantic.json',
          tier: 'semantic',
          tree: {
            action: {
              primary: {
                bg: { $type: 'color', $value: '#1d4ed8' },
              },
            },
          },
        },
        {
          file: 'semantic.dark.json',
          tier: 'semantic',
          overlayMode: 'dark',
          tree: {
            action: {
              primary: {
                fg: { $type: 'color', $value: '#0f172a' },
              },
            },
          },
        },
      ]),
    ).toThrow(/has no base token/)
  })

  it('lets a nested theme host without a mode inherit its ancestor mode', () => {
    const compiled = compileTokenDocuments(
      [
        {
          file: 'semantic.json',
          tier: 'semantic',
          tree: {
            action: {
              primary: {
                bg: { $type: 'color', $value: '#006c7e' },
              },
            },
          },
        },
        {
          file: 'semantic.dark.json',
          tier: 'semantic',
          overlayMode: 'dark',
          tree: {
            action: {
              primary: {
                bg: { $type: 'color', $value: '#00b6d4' },
              },
            },
          },
        },
      ],
      { themeName: 'calm' },
    )

    // The switches sit on any element with a mode, inside a theme host or
    // not, and inherit; the host resolves its tokens against them.
    expect(compiled.css).toContain(
      `  :where([data-ghost-mode='light']) {\n    ${lightOn}\n  }`,
    )
    expect(compiled.css).toContain(
      `  :where([data-ghost-mode='dark']) {\n    ${darkOn}\n  }`,
    )
    expect(compiled.css).toContain(
      `  :where(:where([data-ghost-theme='calm'])) {\n    color-scheme: ${switched('light', 'dark')};\n    --ghost-action-primary-bg: ${switched('#006c7e', '#00b6d4')};\n  }`,
    )
    // Without a mode on the host or above it, the system preference decides,
    // on screen only.
    const systemHost =
      ":where(:where([data-ghost-theme='calm']):not([data-ghost-mode]):not(:where([data-ghost-mode] *)))"
    expect(compiled.css).toContain(`  ${systemHost} {\n    ${lightOn}\n  }`)
    expect(compiled.css).toContain(
      `  @media screen and (prefers-color-scheme: dark) {\n    ${systemHost} {\n      ${darkOn.replaceAll('\n', '\n  ')}\n    }\n  }`,
    )
  })

  it('keeps GrayText for disabled parts, not for muted text, in forced colors', () => {
    const forced = (name: string) =>
      forcedColorForToken({
        name,
        tier: 'semantic',
        type: 'color',
      } as Parameters<typeof forcedColorForToken>[0])

    expect(forced('text.muted')).toBe('CanvasText')
    expect(forced('text.subtle')).toBe('CanvasText')
    // defineTheme writes its sheet through the same compiler.
    const { css } = defineTheme({ name: 'muted', primary: '#0f766e' })
    expect(css).toContain('--ghost-text-muted: CanvasText;')
    expect(css).not.toMatch(/--ghost-[\w-]+: GrayText;/)
  })

  it('targets nested mode hosts for reduced-motion and forced-colors overrides', () => {
    const compiled = compileTokenDocuments(
      [
        {
          file: 'semantic.json',
          tier: 'semantic',
          tree: {
            surface: {
              bg: { $type: 'color', $value: '#ffffff' },
            },
            motion: {
              translate: {
                $type: 'dimension',
                $value: '4px',
                $extensions: { ghostvue: { reducedMotion: '0px' } },
              },
              duration: {
                fast: {
                  $type: 'duration',
                  $value: '120ms',
                  $extensions: { ghostvue: { reducedMotion: '80ms' } },
                },
              },
            },
          },
        },
        {
          file: 'semantic.dark.json',
          tier: 'semantic',
          overlayMode: 'dark',
          tree: {
            surface: {
              bg: { $type: 'color', $value: '#0f172a' },
            },
          },
        },
      ],
      { themeName: 'calm' },
    )

    const host = ":where([data-ghost-theme='calm'])"
    const nearestHostScope = `@scope (${host}) to (.ghost-theme, [data-ghost-theme]) {`
    expect(compiled.css).toContain(
      `:where(${host}:not([data-ghost-mode]):not(:where([data-ghost-mode] *)))`,
    )
    expect(compiled.css).toContain(
      `@media (prefers-reduced-motion: reduce) {\n    :where(${host}) {`,
    )
    expect(compiled.css).toContain(
      `${nearestHostScope}\n      :where([data-ghost-mode]) {\n        --ghost-motion-translate: 0px;`,
    )
    expect(compiled.css).toContain(`${nearestHostScope}\n      :where(*) {`)
    expect(compiled.css).toContain(
      `@media (forced-colors: active) {\n    :where(${host}) {`,
    )
    expect(compiled.css).toContain(
      `${nearestHostScope}\n      :where([data-ghost-mode]) {\n        --ghost-surface-bg: Canvas;`,
    )
    // The unscoped host rules above reach a nested host under a forced mode
    // too, so nothing restates them for it.
    expect(compiled.css).not.toContain('@scope ([data-ghost-mode')
  })

  it('stops descendant mode and density rules at the nearest theme host', () => {
    const compiled = compileTokenDocuments(
      [
        {
          file: 'semantic.json',
          tier: 'semantic',
          tree: {
            action: { primary: { bg: { $type: 'color', $value: '#006c7e' } } },
            space: {
              inset: { md: { $type: 'dimension', $value: '1rem' } },
            },
          },
        },
        {
          file: 'semantic.dark.json',
          tier: 'semantic',
          overlayMode: 'dark',
          tree: {
            action: { primary: { bg: { $type: 'color', $value: '#00b6d4' } } },
          },
        },
        {
          file: 'semantic.compact.json',
          tier: 'semantic',
          overlayDensity: 'compact',
          tree: {
            space: {
              inset: { md: { $type: 'dimension', $value: '0.75rem' } },
            },
          },
        },
      ],
      { themeName: 'calm' },
    )

    const host = ":where([data-ghost-theme='calm'])"
    const nearestHostScope = `@scope (${host}) to (.ghost-theme, [data-ghost-theme]) {`
    const modeVarying = [
      `color-scheme: ${switched('light', 'dark')};`,
      `--ghost-action-primary-bg: ${switched('#006c7e', '#00b6d4')};`,
    ]
    // The host rule stays unscoped; the descendant branch is scoped, so it
    // cannot match a nested host of another theme.
    expect(compiled.css).toContain(
      `  :where(${host}) {\n    ${modeVarying.join('\n    ')}\n  }`,
    )
    expect(compiled.css).toContain(
      `  ${nearestHostScope}\n    :where([data-ghost-mode]) {\n      ${modeVarying.join('\n      ')}\n    }\n  }`,
    )
    expect(compiled.css).toContain(
      `  ${nearestHostScope}\n    :where([data-ghost-density='compact']) {\n      --ghost-space-inset-md: 0.75rem;`,
    )
    // No unscoped descendant combinator from the host remains.
    expect(compiled.css).not.toMatch(
      /\n {2}[^@\n]*:where\(\[data-ghost-theme='calm'\]\) :where\(\[data-ghost-(mode|density)/,
    )
    // Mode-invariant tokens are declared on the host only, so a nested mode
    // element inherits the host's density instead of resetting it.
    expect(compiled.css).toContain(
      `  ${host} {\n    --_ghost-progress-intensity-baseline: 1;\n    --ghost-space-inset-md: 1rem;\n  }`,
    )
  })

  it('lets density override tokens that vary by mode', () => {
    const compiled = compileTokenDocuments(
      [
        {
          file: 'semantic.json',
          tier: 'semantic',
          tree: {
            space: {
              inset: { md: { $type: 'dimension', $value: '1rem' } },
            },
          },
        },
        {
          file: 'semantic.dark.json',
          tier: 'semantic',
          overlayMode: 'dark',
          tree: {
            space: {
              inset: { md: { $type: 'dimension', $value: '1.25rem' } },
            },
          },
        },
        {
          file: 'semantic.compact.json',
          tier: 'semantic',
          overlayDensity: 'compact',
          tree: {
            space: {
              inset: { md: { $type: 'dimension', $value: '0.75rem' } },
            },
          },
        },
      ],
      { themeName: 'calm' },
    )

    const host = ":where([data-ghost-theme='calm'])"
    expect(compiled.css).toContain(
      `  ${host} {\n    --_ghost-progress-intensity-baseline: 1;\n  }`,
    )
    const varying = `--ghost-space-inset-md: ${switched('1rem', '1.25rem')};`
    expect(compiled.css).toContain(
      `  :where(${host}) {\n    color-scheme: ${switched('light', 'dark')};\n    ${varying}`,
    )
    // Same specificity, so the density rule has to come later in source.
    const density = `  :where(${host}:where([data-ghost-density='compact'])) {\n    --ghost-space-inset-md: 0.75rem;`
    expect(compiled.css).toContain(density)
    expect(compiled.css.indexOf(density)).toBeGreaterThan(
      compiled.css.lastIndexOf(varying),
    )
  })
})

/** `property: value` lines of a sheet, ignoring rule structure. */
function declaredProperties(css: string): Set<string> {
  return new Set(
    [...css.matchAll(/^\s*(--[\w-]+|color-scheme): /gm)].map(
      (match) => match[1] ?? '',
    ),
  )
}

/** A tiny two-token sheet so split cases stay readable. */
function miniPalette(name: string, accent: string, width = '2px') {
  return {
    name,
    css: compileTokenDocuments(
      [
        {
          file: 'semantic.json',
          tier: 'semantic',
          tree: {
            accent: { fg: { $type: 'color', $value: accent } },
            focus: { ring: { width: { $type: 'dimension', $value: width } } },
          },
        },
      ],
      { themeName: name },
    ).css,
  }
}

describe('shared palette sheet', () => {
  const sheets = builtInPaletteSheets()
  const fullPalettes = Object.entries(sheets.full).map(([name, css]) => ({
    name,
    css,
  }))
  const generatedPalettes = resolve(themesRoot, 'src/generated/palettes')

  it('writes the shared and difference sheets the build computes and leaves full sheets alone', async () => {
    expect(await readFile(join(generatedPalettes, 'shared.css'), 'utf8')).toBe(
      sheets.shared,
    )
    for (const [name, css] of Object.entries(sheets.differences)) {
      expect(
        await readFile(join(generatedPalettes, `${name}.css`), 'utf8'),
      ).toBe(css)
    }
    // The split reads the shipped full sheets; it must not change them.
    expect(sheets.full['default']).toBe(
      await readFile(join(themesRoot, 'src/generated/tokens.css'), 'utf8'),
    )
    for (const name of ['calm', 'vibrant', 'mono']) {
      expect(sheets.full[name]).toBe(
        await readFile(join(themesRoot, `src/generated/${name}.css`), 'utf8'),
      )
    }
  })

  it('starts every split sheet with the layer order statement, as base.css does', async () => {
    expect(sheets.shared.startsWith(`${PALETTE_LAYER_ORDER}\n`)).toBe(true)
    expect(sheets.shared).toContain('@layer ghostvue-theme.shared {')
    for (const css of Object.values(sheets.differences)) {
      expect(css.startsWith(`${PALETTE_LAYER_ORDER}\n`)).toBe(true)
      expect(css).toContain('@layer ghostvue-theme.palette {')
      expect(css).not.toContain('@layer ghostvue-theme {')
    }
    const base = await readFile(join(themesRoot, 'src/base.css'), 'utf8')
    const firstRule = base.replace(/\/\*[\s\S]*?\*\//g, '').trim()
    expect(firstRule.startsWith(PALETTE_LAYER_ORDER)).toBe(true)
  })

  it('shares a property only when every built-in palette declares it identically', () => {
    const shared = declaredProperties(sheets.shared)
    // Identical everywhere: focus, type, status.
    expect(shared).toContain('--ghost-focus-ring-width')
    expect(shared).toContain('--ghost-type-family-sans')
    expect(shared).toContain('color-scheme')
    // Brand colors differ per palette; calm's compact unset-density rule
    // makes the density tokens differ; the progress baseline follows motion.
    for (const property of [
      '--ghost-action-primary-bg',
      '--ghost-control-size-md-min',
      '--_ghost-progress-intensity-baseline',
    ]) {
      expect(shared).not.toContain(property)
    }
    for (const [name, css] of Object.entries(sheets.differences)) {
      const own = declaredProperties(css)
      // A property lives in exactly one of the two sheets for a palette.
      for (const property of shared) expect(own, name).not.toContain(property)
      expect(
        new Set([...own, ...shared]),
        `${name} split covers its full sheet`,
      ).toEqual(declaredProperties(sheets.full[name] ?? ''))
    }
    expect(sheets.shared).toContain(`${SHARED_PALETTE_HOST} {`)
    expect(sheets.shared).not.toContain('data-ghost-theme=')
    expect(sheets.differences['calm']).toContain(
      `${themeHostSelector('calm')} {`,
    )
  })

  it('keeps the rule layout, so one palette splits into a shared sheet equal to its full sheet', () => {
    const [full] = fullPalettes
    if (!full) throw new Error('no built-in palettes')
    const model = computeSharedPaletteSheet([full])
    const fullBody = full.css
      .slice(full.css.indexOf('@layer ghostvue-theme {'))
      .replace('@layer ghostvue-theme {', '@layer ghostvue-theme.shared {')
      .replaceAll(themeHostSelector(full.name), SHARED_PALETTE_HOST)
    expect(model.css.endsWith(fullBody)).toBe(true)
    expect(renderPaletteDifferenceSheet(model, full)).toContain(
      '@layer ghostvue-theme.palette {\n\n}',
    )
  })

  it('keeps every declaration of a shared property that a palette sets differently', () => {
    const model = computeSharedPaletteSheet([
      miniPalette('one', '#111111'),
      miniPalette('two', '#222222'),
    ])
    expect(declaredProperties(model.css)).toEqual(
      new Set([
        '--_ghost-dark',
        '--_ghost-light',
        '--_ghost-progress-intensity-baseline',
        '--ghost-focus-ring-width',
        'color-scheme',
      ]),
    )
    const wide = renderPaletteDifferenceSheet(
      model,
      miniPalette('wide', '#333333', '3px'),
    )
    expect(declaredProperties(wide)).toContain('--ghost-focus-ring-width')
    expect(wide).toContain('--ghost-focus-ring-width: 3px;')
    const same = renderPaletteDifferenceSheet(
      model,
      miniPalette('same', '#333333'),
    )
    expect(declaredProperties(same)).toEqual(new Set(['--ghost-accent-fg']))
  })

  it('throws instead of leaking a shared declaration the palette lacks', () => {
    const calm = sheets.full['calm'] ?? ''
    const line = '    --ghost-focus-ring-width: 2px;\n'
    expect(calm).toContain(line)
    const model = computeSharedPaletteSheet(fullPalettes)
    expect(() =>
      renderPaletteDifferenceSheet(model, {
        name: 'calm',
        css: calm.replace(line, ''),
      }),
    ).toThrow(/does not declare --ghost-focus-ring-width in .*<host>/)
  })

  it('stamps difference sheets with the shared sheet content hash', () => {
    const hash = sharedPaletteSheetHash(sheets.shared)
    expect(hash).toBe(
      createHash('sha256').update(sheets.shared).digest('hex').slice(0, 16),
    )
    expect(hash).toMatch(/^[0-9a-f]{16}$/)
    expect(sharedPaletteSheetHash(`${sheets.shared} `)).not.toBe(hash)

    const stamped = stampPaletteSheet(
      sheets.differences['calm'] ?? '',
      hash,
      '1.2.3',
    )
    expect(stamped.split('\n')[0]).toBe(
      `/* ghostvue-shared-sheet: ${hash} (@ghostvue/themes 1.2.3) */`,
    )
    expect(stamped.slice(stamped.indexOf('\n') + 1)).toBe(
      sheets.differences['calm'],
    )
    expect(readPaletteSheetStamp(stamped)).toBe(hash)
    expect(readPaletteSheetStamp(sheets.differences['calm'] ?? '')).toBeNull()
    // Only a leading stamp counts; one buried in a concatenation does not.
    expect(readPaletteSheetStamp(`/* other */\n${stamped}`)).toBeNull()
  })
})

describe('palette sheet size', () => {
  const sheets = builtInPaletteSheets()

  /*
   * Bytes of the generated sheets, unminified and gzipped, about 2% above
   * the measured size. `pnpm size` holds the minified, gzipped exports to
   * their own budgets. Gzip hides repeated rules well (a sheet that repeats
   * each palette for every mode rule was 48% larger here but only 15% larger
   * gzipped), so the raw size is what catches that coming back.
   */
  const FULL_LIMIT = { raw: 79_200, gzip: 7_870 }
  const DIFFERENCE_LIMIT = { raw: 44_200, gzip: 3_590 }
  const SHARED_LIMIT = { raw: 36_600, gzip: 4_560 }

  function size(css: string) {
    return {
      raw: Buffer.byteLength(css),
      gzip: gzipSync(css, { level: 9 }).length,
    }
  }

  it.each([
    ...Object.entries(sheets.full).map(
      ([name, css]) => [`${name}.css`, css, FULL_LIMIT] as const,
    ),
    ...Object.entries(sheets.differences).map(
      ([name, css]) => [`palettes/${name}.css`, css, DIFFERENCE_LIMIT] as const,
    ),
    ['palettes/shared.css', sheets.shared, SHARED_LIMIT] as const,
  ])('keeps %s within its raw and gzipped limits', (_name, css, limit) => {
    const measured = size(css)
    expect(measured.raw).toBeLessThanOrEqual(limit.raw)
    expect(measured.gzip).toBeLessThanOrEqual(limit.gzip)
  })
})
