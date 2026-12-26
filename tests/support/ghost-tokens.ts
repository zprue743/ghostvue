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
const familyFilesDir = 'tests/support/runtime-properties'

function readJsonFiles(directory: string): unknown[] {
  return readdirSync(directory)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name): unknown =>
      JSON.parse(readFileSync(join(directory, name), 'utf8')),
    )
}

/** `styling.cssProperties` of every component manifest, by name. */
export function collectManifestProperties(): Set<string> {
  const manifests = manifestsDirs.flatMap(readJsonFiles) as {
    styling: { cssProperties: { name: string }[] }
  }[]
  return new Set(
    manifests.flatMap(({ styling }) =>
      styling.cssProperties.map(({ name }) => name),
    ),
  )
}

/**
 * Properties that no manifest lists, from one file per family in
 * `tests/support/runtime-properties`. Each name has a note on who sets it.
 */
export function collectFamilyProperties(): Set<string> {
  const families = readJsonFiles(familyFilesDir) as Record<string, string>[]
  return new Set(families.flatMap((family) => Object.keys(family)))
}

/**
 * CSS custom properties a component sets at runtime or a consumer sets, rather
 * than emitted by the design-token compiler. Components declare them in their
 * own manifest, so parallel component changes do not meet in this file.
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
