/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

// @ts-expect-error -- no hand-written declarations
import { readThemesCoverage as readCoverage } from '../../scripts/lib/component-registries.js'
import {
  buildThemesCoverageTable,
  findThemesCoverageViolations,
  themesCoverage,
  type ThemesCoverageFamily,
} from '../../scripts/lib/themes-coverage.js'
import * as themed from '../../packages/themes/src/index'
import * as headless from '../../packages/vue/src/index'

// @ts-expect-error -- no hand-written declarations
import { packedCoverageProblems as findPackedProblems } from '../../scripts/themes-components-packed-smoke.mjs'

const packedCoverageProblems = findPackedProblems as (
  coverage: readonly { name: string; category: string }[],
  actual: Record<string, 'wrapped' | 'shared' | 'not exported'>,
) => string[]
const repositoryRoot = process.cwd()
const readThemesCoverage = readCoverage as (
  repositoryRoot: string,
) => Promise<ThemesCoverageFamily[]>

const family = (
  slug: string,
  overrides: Partial<ThemesCoverageFamily> = {},
): ThemesCoverageFamily => ({
  slug,
  label: slug,
  components: [],
  themedExports: [],
  directReExports: [],
  shared: [],
  ...overrides,
})

const table = family('table', {
  link: '/components/table',
  components: ['GhostTable', 'GhostTableRow'],
  themedExports: ['GhostTable', 'GhostTableRow'],
  shared: ['GhostTableRow'],
})
const form = family('form', {
  components: ['GhostForm'],
  themedExports: ['GhostForm'],
  shared: ['GhostForm'],
})
const board = family('board', {
  link: '/components/board',
  components: ['GhostBoard'],
  optInRecipe: '@ghostvue/themes/recipes/board.css',
})
const portal = family('portal', {
  components: ['GhostPortal'],
  headlessOnlyReason: 'Teleports content.',
})

describe('themes coverage', () => {
  it('puts every component in one category', () => {
    expect(
      themesCoverage([table, form, board, portal]).map(({ name, category }) => [
        name,
        category,
      ]),
    ).toEqual([
      ['GhostTable', 'wrapped'],
      ['GhostTableRow', 'shared'],
      ['GhostForm', 'shared'],
      ['GhostBoard', 'recipe-only'],
      ['GhostPortal', 'headless-only'],
    ])
    expect(findThemesCoverageViolations([table, form, board, portal])).toEqual(
      [],
    )
  })

  it('names a component without a category, and what to add where', () => {
    expect(
      findThemesCoverageViolations([
        family('meter', { components: ['GhostMeter'] }),
      ]),
    ).toEqual([
      'packages/vue/registry/meter.registry.json: GhostMeter has no themes category. Export it from themesBarrel (wrapped, or shared when it is also in themes.shared), list ghost-meter.css in themesOptInCssRecipes (recipe only), or explain why it has no theme in themes.headlessOnlyReason (headless only).',
    ])
  })

  it('names a part that a wrapped family forgets to export', () => {
    expect(
      findThemesCoverageViolations([
        { ...table, themedExports: ['GhostTable'], shared: [] },
      ]),
    ).toEqual([
      'packages/vue/registry/table.registry.json: @ghostvue/themes exports other parts of this family but not GhostTableRow. Add it to themesBarrel.',
    ])
  })

  it('rejects a reason that no longer applies', () => {
    expect(
      findThemesCoverageViolations([
        { ...form, headlessOnlyReason: 'No styles.' },
        { ...board, headlessOnlyReason: 'No recipe yet.' },
      ]),
    ).toEqual([
      'packages/vue/registry/form.registry.json: themes.headlessOnlyReason is set, but @ghostvue/themes exports GhostForm. Remove the reason.',
      'packages/vue/registry/board.registry.json: themes.headlessOnlyReason is set, but the family has an opt-in recipe. Remove the reason.',
    ])
  })

  it('rejects shared names that do not match the exports', () => {
    expect(
      findThemesCoverageViolations([
        { ...form, themedExports: [], headlessOnlyReason: 'No styles.' },
        { ...table, shared: [], directReExports: ['GhostTableRow'] },
      ]),
    ).toEqual([
      'packages/vue/registry/form.registry.json: themes.shared lists GhostForm, which @ghostvue/themes does not export.',
      'packages/vue/registry/table.registry.json: themesBarrel re-exports GhostTableRow from @ghostvue/vue. List it in themes.shared.',
    ])
  })

  it('writes one row per family, those outside @ghostvue/themes first', () => {
    const rows = buildThemesCoverageTable([table, form, board, portal])
      .split('\n')
      .slice(2)
    expect(rows).toEqual([
      '| portal | Headless only | `@ghostvue/vue` | Teleports content. |',
      '| [board](/components/board) | Recipe only | `@ghostvue/vue` | Add `@ghostvue/themes/recipes/board.css`, see [theme recipe](/components/board#theme-recipe). |',
      '| form | Shared | `@ghostvue/themes` | |',
      '| [table](/components/table) | Wrapped | `@ghostvue/themes` | Shared: `GhostTableRow` |',
    ])
  })
})

describe('workspace coverage', () => {
  it('states the category that the exported objects have', async () => {
    const families = await readThemesCoverage(repositoryRoot)
    expect(findThemesCoverageViolations(families)).toEqual([])

    const coverage = themesCoverage(families)
    expect(coverage.map(({ name }) => name).sort()).toEqual(
      Object.keys(headless)
        .filter((name) => /^Ghost[A-Z]/.test(name))
        .sort(),
    )
    const stated = Object.fromEntries(
      coverage.map(({ name, category }) => [
        name,
        category === 'recipe-only' || category === 'headless-only'
          ? 'not exported'
          : category,
      ]),
    )
    const actual = Object.fromEntries(
      coverage.map(({ name }) => {
        const themedExport: unknown = Reflect.get(themed, name)
        if (!themedExport) return [name, 'not exported']
        return [
          name,
          themedExport === Reflect.get(headless, name) ? 'shared' : 'wrapped',
        ]
      }),
    )
    expect(stated).toEqual(actual)
  }, 30_000)

  it('shares the parts that a themed app needs around themed components', () => {
    for (const name of [
      'GhostDataTableViewport',
      'GhostForm',
      'GhostTableBody',
      'GhostTableCaption',
      'GhostTableCell',
      'GhostTableFoot',
      'GhostTableHead',
      'GhostTableHeaderCell',
      'GhostTableRow',
      'GhostTooltipProvider',
      'dataTableSpacerKeys',
      'useGhostForm',
    ] as const) {
      expect(Reflect.get(themed, name), name).toBe(headless[name])
    }
    // Keys and composables for custom markup stay in `@ghostvue/vue`.
    expect(themed).not.toHaveProperty('ghostTooltipProviderContextKey')
    expect(themed).not.toHaveProperty('ghostFormContextKey')
    expect(themed).not.toHaveProperty('useGhostTableRow')
  })
})

describe('packed coverage', () => {
  it('names a component whose published object differs from its category', () => {
    expect(
      packedCoverageProblems(
        [
          { name: 'GhostTableCell', category: 'shared' },
          { name: 'GhostTableFoot', category: 'shared' },
          { name: 'GhostBoard', category: 'recipe-only' },
        ],
        {
          GhostTableCell: 'wrapped',
          GhostTableFoot: 'not exported',
          GhostBoard: 'not exported',
          GhostNew: 'not exported',
        },
      ),
    ).toEqual([
      'GhostTableCell: the registry says shared, the packed packages say wrapped',
      'GhostTableFoot: the registry says shared, the packed packages say not exported',
      'GhostNew: the registry says nothing, the packed packages say not exported',
    ])
  })
})
