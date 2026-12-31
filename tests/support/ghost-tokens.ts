/**
 * Which `--ghost-*` custom properties count as defined, for the Vitest checks
 * that theme recipes (`recipe-tokens.test.ts`) and docs examples
 * (`example-theme-tokens.test.ts`) read only properties that exist. Keeping
 * one definition means both checks agree on what a palette provides. Import it
 * directly (not from `index.ts`, which is Playwright-only).
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export const themesSrcDir = resolve(process.cwd(), 'packages/themes/src')
export const tokensCssPath = join(themesSrcDir, 'generated', 'tokens.css')

const manifestsDirs = ['packages/vue/manifests', 'packages/themes/manifests']
const packageSourceDirs = ['packages/vue/src', 'packages/themes/src']
const familyFilesDir = 'tests/support/runtime-properties'

const declarationPattern = /(--ghost-[a-z0-9-]+)\s*:/g
// Quoted names cover `setProperty('--ghost-x', …)` and inline style objects.
const quotedNamePattern = /['"`](--ghost-[a-z0-9-]+)['"`]/g
// Comments quote names too, without setting them.
const commentPattern = /\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm
// A recipe gives a palette token the text color of a highlighted row in forced
// colors, for the content an app puts there. The token stays the palette's.
const systemColorPattern =
  /--ghost-[a-z0-9-]+\s*:\s*(?:HighlightText|SelectedItemText|CanvasText)\s*;/g
const fallbackReadPattern = /var\(\s*(--ghost-[a-z0-9-]+)\s*,/g

function matchNames(source: string, patterns: RegExp[]): Set<string> {
  return new Set(
    patterns.flatMap((pattern) =>
      Array.from(source.matchAll(pattern), (match) => match[1] ?? ''),
    ),
  )
}

/** Properties a source file declares in CSS or sets by name from script. */
export function collectSetGhostProperties(source: string): Set<string> {
  return matchNames(source, [declarationPattern, quotedNamePattern])
}

function readJsonFiles(directory: string): unknown[] {
  return readdirSync(directory)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name): unknown =>
      JSON.parse(readFileSync(join(directory, name), 'utf8')),
    )
}

/** Authored vue and themes source, without comments and compiler output. */
export function readPackageSource(): string {
  return packageSourceDirs
    .flatMap((directory) =>
      readdirSync(directory, { recursive: true, encoding: 'utf8' })
        .filter(
          (name) =>
            /\.(css|ts|vue)$/.test(name) &&
            !name.endsWith('.test.ts') &&
            !name.startsWith('generated'),
        )
        .map((name) => readFileSync(join(directory, name), 'utf8')),
    )
    .join('\n')
    .replaceAll(commentPattern, '')
}

/**
 * Names in `styling.cssProperties` of the component manifests that a component
 * sets, or that a consumer may set because the read has a fallback. Manifests
 * also list compiler tokens. Those are read bare and set nowhere, so they stay
 * out and a recipe that reads a removed token still fails.
 */
export function collectManifestProperties(): Set<string> {
  const source = readPackageSource().replaceAll(systemColorPattern, '')
  const owned = new Set([
    ...collectSetGhostProperties(source),
    ...matchNames(source, [fallbackReadPattern]),
  ])
  const manifests = manifestsDirs.flatMap((directory) =>
    readJsonFiles(directory),
  ) as { styling: { cssProperties: { name: string }[] } }[]
  return new Set(
    manifests
      .flatMap(({ styling }) => styling.cssProperties)
      .map(({ name }) => name)
      .filter((name) => owned.has(name)),
  )
}

/**
 * The properties the manifests cannot vouch for, from one file per family in
 * `tests/support/runtime-properties`: no manifest lists them, or a recipe
 * reads them without a fallback on purpose. Each has a note on who sets it.
 */
export function collectFamilyProperties(): Set<string> {
  const families = readJsonFiles(familyFilesDir) as Record<string, string>[]
  return new Set(families.flatMap((family) => Object.keys(family)))
}

/**
 * CSS custom properties a component or a consumer sets, rather than the
 * design-token compiler. Components declare them in their own manifest, so
 * parallel component changes do not meet in this file.
 */
export const RUNTIME_GHOST_VARS = new Set([
  ...collectManifestProperties(),
  ...collectFamilyProperties(),
])

/** Every `--ghost-*` property the design-token compiler declares. */
export function collectEmittedTokens(): Set<string> {
  const css = readFileSync(tokensCssPath, 'utf8')
  const emitted = new Set<string>()
  for (const match of css.matchAll(/(--ghost-[a-z0-9-]+)\s*:/g)) {
    const token = match[1]
    if (token) {
      emitted.add(token)
    }
  }
  return emitted
}
