/**
 * Copies the rules that the chart recipes have in common from one source file
 * into each recipe. The recipes stay plain stylesheets: an app can load any of
 * them alone, and the docs and the playground read them without a build.
 *
 * tests/integration/chart-recipe-parts.test.ts checks the copies.
 */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { format } from 'prettier'

const PARTS =
  /[ \t]*\/\* @part ([\w-]+) \*\/\n([\s\S]*?)[ \t]*\/\* @endpart \*\//gu
const ANY_CHART = /ghost-any-chart/gu

/** The source of the parts, next to the recipes. */
export const CHART_PARTS_FILE = 'chart-parts.css'

/**
 * @param {string} css
 * @returns {Map<string, string>}
 */
export function readChartParts(css) {
  /** @type {Map<string, string>} */
  const parts = new Map()
  for (const [, name = '', rules = ''] of css.matchAll(PARTS)) {
    if (parts.has(name)) throw new Error(`Two parts are named ${name}.`)
    parts.set(name, rules)
  }
  return parts
}

/**
 * @param {string} css a recipe
 * @param {string} name `ghost-line-chart`
 * @param {ReadonlyMap<string, string>} parts
 */
export function fillChartParts(css, name, parts) {
  const filled = css.replace(PARTS, (_, part) => {
    const rules = parts.get(part)
    if (rules === undefined) {
      throw new Error(`${name}.css has an unknown part ${part}.`)
    }
    return `/* @part ${part} */\n${rules.replace(ANY_CHART, name)}/* @endpart */`
  })
  return format(filled, { parser: 'css', singleQuote: true })
}

/**
 * Every recipe with parts, as it is and as it should be.
 *
 * @param {string} sourceDir `packages/themes/src`
 * @returns {Promise<{ file: string, actual: string, expected: string, parts: string[] }[]>}
 */
export async function readChartRecipes(sourceDir) {
  const parts = readChartParts(
    await readFile(join(sourceDir, CHART_PARTS_FILE), 'utf8'),
  )
  const recipes = []
  for (const file of (await readdir(sourceDir)).sort()) {
    if (!/^ghost-[\w-]+\.css$/u.test(file)) continue
    const actual = await readFile(join(sourceDir, file), 'utf8')
    const used = [...actual.matchAll(PARTS)].map(([, name = '']) => name)
    if (used.length === 0) continue
    const expected = await fillChartParts(
      actual,
      file.slice(0, -'.css'.length),
      parts,
    )
    recipes.push({ file, actual, expected, parts: used })
  }
  return recipes
}
