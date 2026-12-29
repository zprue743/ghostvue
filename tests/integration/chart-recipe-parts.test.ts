/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { expect, it } from 'vitest'

import {
  fillChartParts,
  readChartParts,
  readChartRecipes,
} from '../../scripts/lib/chart-recipe-parts.js'

/*
 * The chart recipes share rules as copies of `chart-parts.css`, so that each
 * file works alone (docs/components/line-chart-spec.md#chart-recipes-shared).
 */
const recipes = await readChartRecipes(
  resolve(process.cwd(), 'packages/themes/src'),
)

it('every copy of a shared part is the same as its source', () => {
  expect(recipes.map(({ file }) => file)).toEqual([
    'ghost-bar-chart.css',
    'ghost-bullet-chart.css',
    'ghost-combo-chart.css',
    'ghost-heatmap.css',
    'ghost-line-chart.css',
    'ghost-pie-chart.css',
    'ghost-scatter-chart.css',
  ])
  for (const { file, actual, expected } of recipes) {
    expect(actual, `Run pnpm chart-recipes:write for ${file}`).toBe(expected)
  }
})

it('at least two recipes use each part', async () => {
  const source = readChartParts(
    await readFile(
      resolve(process.cwd(), 'packages/themes/src/chart-parts.css'),
      'utf8',
    ),
  )
  for (const name of source.keys()) {
    const users = recipes.filter(({ parts }) => parts.includes(name))
    expect(users.length, name).toBeGreaterThan(1)
  }
})

it('refuses a part that the source does not have', () => {
  expect(() =>
    fillChartParts('/* @part gone */\n/* @endpart */', 'ghost-x', new Map()),
  ).toThrow('ghost-x.css has an unknown part gone.')
})
