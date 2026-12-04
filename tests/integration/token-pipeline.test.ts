/** @vitest-environment node */

import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import {
  compileThemeTokens,
  compileTokenDocuments,
  cssVariableName,
} from '../../packages/themes/scripts/lib/compile-tokens.js'
import {
  semanticTokens,
  tokens,
} from '../../packages/themes/src/generated/tokens'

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
    expect(compiled.css).toContain('--ghost-action-primary-bg: #1d4ed8;')
    expect(compiled.css).toContain('--ghost-action-primary-bg: #60a5fa;')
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

  it('scopes inherited ancestor mode to nested theme hosts without explicit mode', () => {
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

    expect(compiled.css).toContain(
      "@scope ([data-ghost-mode='light']) to ([data-ghost-mode]) {",
    )
    expect(compiled.css).toContain(
      "@scope ([data-ghost-mode='dark']) to ([data-ghost-mode]) {",
    )
    expect(compiled.css).toContain(
      ":where(:where([data-ghost-theme='calm']):not([data-ghost-mode]))",
    )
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
    expect(compiled.css).toContain(
      `@scope ([data-ghost-mode]) to ([data-ghost-mode]) {\n      :where(${host}:not([data-ghost-mode])) {`,
    )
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
    // The host rule stays unscoped; the descendant branch is scoped, so it
    // cannot match a nested host of another theme.
    expect(compiled.css).toContain(
      `  :where(${host}:where([data-ghost-mode='light'])) {\n    color-scheme: light;`,
    )
    expect(compiled.css).toContain(
      `  ${nearestHostScope}\n    :where([data-ghost-mode='light']) {\n      color-scheme: light;\n      --ghost-action-primary-bg: #006c7e;`,
    )
    expect(compiled.css).toContain(
      `  ${nearestHostScope}\n    :where([data-ghost-density='compact']) {\n      --ghost-space-inset-md: 0.75rem;`,
    )
    // No unscoped descendant combinator from the host remains.
    expect(compiled.css).not.toMatch(
      /\n {2}[^@\n]*:where\(\[data-ghost-theme='calm'\]\) :where\(\[data-ghost-(mode|density)/,
    )
    // Mode-invariant tokens are declared once on the host. Mode rules hold
    // only what changes between light and dark, so a nested mode element
    // inherits the host's density instead of resetting it.
    expect(compiled.css).toContain(
      `  ${host} {\n    --_ghost-progress-intensity-baseline: 1;\n    --ghost-space-inset-md: 1rem;\n  }`,
    )
    expect(compiled.css).toContain(
      `  ${nearestHostScope}\n    :where([data-ghost-mode='dark']) {\n      color-scheme: dark;\n      --ghost-action-primary-bg: #00b6d4;\n    }`,
    )
    // Nothing invariant reaches the inherited-mode blocks, so nested hosts
    // under a forced mode need no density restatement.
    expect(compiled.css).not.toContain(
      ":not([data-ghost-mode]):where([data-ghost-density='compact'])",
    )
  })

  it('keeps tokens that vary by mode in the mode rules and restates their density', () => {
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
    expect(compiled.css).toContain(
      `  :where(${host}:where([data-ghost-mode='dark'])) {\n    color-scheme: dark;\n    --ghost-space-inset-md: 1.25rem;`,
    )
    // A nested host under a forced mode restates its density after the
    // inherited-mode blocks, in the same scope.
    const inheritedDensity = `  @scope ([data-ghost-mode]) to ([data-ghost-mode]) {\n    :where(${host}:not([data-ghost-mode]):where([data-ghost-density='compact'])) {\n      --ghost-space-inset-md: 0.75rem;`
    expect(compiled.css).toContain(inheritedDensity)
    expect(compiled.css.indexOf(inheritedDensity)).toBeGreaterThan(
      compiled.css.indexOf(
        "@scope ([data-ghost-mode='dark']) to ([data-ghost-mode]) {",
      ),
    )
  })
})
