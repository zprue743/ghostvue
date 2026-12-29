import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { readThemeStylesheets } from '../../../scripts/lib/theme-stylesheets.js'
import {
  createRecipeLayers,
  layerBase,
  layerDefault,
} from './lib/recipe-layers.js'
import { sortStylesheet } from './lib/sorted-selectors.js'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const sourceDir = resolve(packageRoot, 'src')
const sourcePath = resolve(sourceDir, 'default.css')
const basePath = resolve(sourceDir, 'base.css')
const tokensPath = resolve(packageRoot, 'src/generated/tokens.css')
const manifestPath = resolve(packageRoot, 'src/generated/tokens.json')
const defineTypesPath = resolve(
  packageRoot,
  'scripts/lib/define-theme-public.d.ts',
)
const defineBrowserTypesPath = resolve(
  packageRoot,
  'scripts/lib/define-theme-browser-public.d.ts',
)
const outputCssPath = resolve(packageRoot, 'dist/default.css')
const outputBasePath = resolve(packageRoot, 'dist/base.css')
const outputRecipesDir = resolve(packageRoot, 'dist/recipes')
const outputTokensPath = resolve(packageRoot, 'dist/tokens.css')
const outputManifestPath = resolve(packageRoot, 'dist/tokens.json')
const outputDefineTypesPath = resolve(packageRoot, 'dist/define.d.ts')
const outputDefineBrowserTypesPath = resolve(
  packageRoot,
  'dist/define-browser.d.ts',
)
// Types-only entry `@ghostvue/themes/layout`: opt-in template types for
// `recipes/layout.css`. It lives outside `src/` so the package's own
// type-check, and every app that does not reference it, never loads it.
const layoutTypesPath = resolve(packageRoot, 'types/layout.d.ts')
const outputLayoutTypesPath = resolve(packageRoot, 'dist/layout.d.ts')
const flagshipNames = ['calm', 'vibrant', 'mono']

const localImport = /@import\s+['"](\.[^'"]+)['"]\s*;\s*/g

async function inlineLocalImports(css, fromDir) {
  let result = ''
  let lastIndex = 0
  for (const match of css.matchAll(localImport)) {
    result += css.slice(lastIndex, match.index)
    const importedPath = resolve(fromDir, match[1])
    const imported = await readFile(importedPath, 'utf8')
    result += await inlineLocalImports(imported, dirname(importedPath))
    lastIndex = (match.index ?? 0) + match[0].length
  }
  return `${result}${css.slice(lastIndex)}`
}

const sourceCss = await readFile(sourcePath, 'utf8')
if (!sourceCss.includes('./generated/tokens.css')) {
  throw new Error(
    'src/default.css must @import ./generated/tokens.css so source and playground builds load tokens',
  )
}

const concatenated = layerDefault(
  sortStylesheet(await inlineLocalImports(sourceCss, dirname(sourcePath))),
)

await mkdir(dirname(outputCssPath), { recursive: true })
// Concatenate so the published default.css is one file; source keeps @import.
await writeFile(outputCssPath, concatenated)

// Opt-in path (#386): the shared base and one file per component recipe, so
// an app can pair a single palette with only the recipes it renders. The
// recipe files are the same sources `default.css` concatenates, published
// as `@ghostvue/themes/recipes/<slug>.css` (`ghost-` prefix dropped), in layers
// that keep their order whichever file loads first (lib/recipe-layers.js).
await writeFile(
  outputBasePath,
  layerBase(
    sortStylesheet(
      await inlineLocalImports(await readFile(basePath, 'utf8'), sourceDir),
    ),
  ),
)
const { recipes } = await readThemeStylesheets(resolve(packageRoot, '../..'))
const layerRecipe = createRecipeLayers(recipes)
await mkdir(outputRecipesDir, { recursive: true })
for (const file of await readdir(sourceDir)) {
  const match = /^ghost-([\w-]+\.css)$/.exec(file)
  if (!match) continue
  const recipePath = resolve(sourceDir, file)
  await writeFile(
    resolve(outputRecipesDir, match[1]),
    layerRecipe(
      match[1].slice(0, -'.css'.length),
      sortStylesheet(
        await inlineLocalImports(await readFile(recipePath, 'utf8'), sourceDir),
      ),
    ),
  )
}
await copyFile(tokensPath, outputTokensPath)
await copyFile(manifestPath, outputManifestPath)

for (const name of flagshipNames) {
  await copyFile(
    resolve(packageRoot, `src/generated/${name}.css`),
    resolve(packageRoot, `dist/${name}.css`),
  )
}

// `@ghostvue/themes/palettes/*.css`: the shared palette sheet and one
// difference sheet per built-in palette, written by compile-tokens.mjs.
const palettesDir = resolve(packageRoot, 'src/generated/palettes')
const outputPalettesDir = resolve(packageRoot, 'dist/palettes')
await mkdir(outputPalettesDir, { recursive: true })
for (const file of await readdir(palettesDir)) {
  if (!file.endsWith('.css')) continue
  await copyFile(resolve(palettesDir, file), resolve(outputPalettesDir, file))
}

await copyFile(defineTypesPath, outputDefineTypesPath)
await copyFile(defineBrowserTypesPath, outputDefineBrowserTypesPath)
await copyFile(layoutTypesPath, outputLayoutTypesPath)
