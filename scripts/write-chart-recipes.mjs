/**
 * Writes the shared rules of `packages/themes/src/chart-parts.css` into the
 * chart recipes. Run it after changing that file: `pnpm chart-recipes:write`.
 */
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { readChartRecipes } from './lib/chart-recipe-parts.js'

const sourceDir = fileURLToPath(
  new URL('../packages/themes/src/', import.meta.url),
)
for (const { file, actual, expected } of await readChartRecipes(sourceDir)) {
  if (actual === expected) continue
  await writeFile(`${sourceDir}${file}`, expected)
  console.log(`Wrote packages/themes/src/${file}`)
}
