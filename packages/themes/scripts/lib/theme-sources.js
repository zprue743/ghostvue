/**
 * What `defineTheme` reads from the package: its token templates and version.
 * This is the Node version, which reads them from disk. The browser bundle
 * swaps in theme-sources.browser.js, which must export the same names.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

function resolveTokensDir() {
  for (const relative of ['tokens', '../../tokens']) {
    const dir = resolve(here, relative)
    if (existsSync(resolve(dir, 'seeds.json'))) {
      return dir
    }
  }
  throw new Error(
    'defineTheme token templates missing: expected dist/tokens (packed) or packages/themes/tokens (development)',
  )
}

const tokensDir = resolveTokensDir()

function readTemplate(file) {
  return JSON.parse(readFileSync(resolve(tokensDir, file), 'utf8'))
}

function readPackageVersion() {
  // dist/define.js (packed) or scripts/lib/theme-sources.js (development).
  for (const relative of ['../package.json', '../../package.json']) {
    const path = resolve(here, relative)
    if (!existsSync(path)) continue
    const manifest = JSON.parse(readFileSync(path, 'utf8'))
    if (manifest.name === '@ghostvue/themes') return manifest.version
  }
  throw new Error(
    'defineTheme could not find the @ghostvue/themes package.json',
  )
}

export const seedsTemplate = readTemplate('seeds.json')
export const primitivesTemplate = readTemplate('primitives.json')
export const semanticTemplate = readTemplate('semantic.json')
export const semanticDarkTemplate = readTemplate('semantic.dark.json')
export const semanticCompactTemplate = readTemplate('semantic.compact.json')
export const semanticSpaciousTemplate = readTemplate('semantic.spacious.json')
export const packageVersion = readPackageVersion()
