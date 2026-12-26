/** @vitest-environment node */

import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, describe, expect, it } from 'vitest'

import {
  BUDGETS_DIRECTORY,
  budgetFileFor,
  combineBudgets,
  readBudgetFiles,
  readExportFamilies,
  serializeBudgetFile,
  updateBudgetFiles,
  writeBudgetFiles,
  type BudgetFile,
} from '../../scripts/lib/bundle-size-budgets.js'

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url))
const VUE = '@ghostvue/vue'
const BUTTON = '@ghostvue/vue:GhostButton'
const BADGE = '@ghostvue/vue:GhostBadge'
const exportFamilies = new Map([
  ['GhostButton', 'button'],
  ['GhostBadge', 'badge'],
  ['GhostNew', 'new'],
  ['GhostCheckboxCard', 'checkbox-group'],
])

function budgetFiles(): Record<'shared' | 'button' | 'badge', BudgetFile> {
  return {
    shared: {
      limits: { [VUE]: 110_000 },
      sharedGrowth: {},
      sizes: { [VUE]: 100_000 },
    },
    button: {
      limits: { [BUTTON]: 720 },
      sharedGrowth: {},
    },
    badge: {
      limits: { [BADGE]: 2000 },
      sharedGrowth: {},
    },
  }
}

function measured(sizes: Record<string, number> = {}) {
  return Object.entries({
    [VUE]: 100_000,
    [BUTTON]: 700,
    [BADGE]: 400,
    ...sizes,
  }).map(([id, gzipBytes]) => ({ id, gzipBytes }))
}

const roots: string[] = []
async function writeRoot(files: Record<string, unknown>) {
  const root = await mkdtemp(join(tmpdir(), 'ghostvue-budgets-'))
  roots.push(root)
  await mkdir(join(root, BUDGETS_DIRECTORY), { recursive: true })
  for (const [name, value] of Object.entries(files)) {
    await writeFile(
      join(root, BUDGETS_DIRECTORY, `${name}.json`),
      JSON.stringify(value),
    )
  }
  return root
}
afterEach(async () => {
  for (const root of roots.splice(0)) await rm(root, { recursive: true })
})

describe('combining budget files', () => {
  it('adds the growth of every family to a shared total', () => {
    const files = budgetFiles()
    files.button = {
      ...files.button,
      sharedGrowth: { ...files.button.sharedGrowth, [VUE]: 300 },
    }
    files.badge = {
      ...files.badge,
      sharedGrowth: { ...files.badge.sharedGrowth, [VUE]: 500 },
    }
    expect(combineBudgets(files)[VUE]).toBe(110_800)
  })

  it('rejects an entry with a limit in two files', () => {
    const files = budgetFiles()
    files.badge = {
      ...files.badge,
      limits: { ...files.badge.limits, [BUTTON]: 9000 },
    }
    expect(() => combineBudgets(files)).toThrow(/both button\.json and badge/)
  })

  it.each([
    ['an unknown section', { limits: {}, note: {} }, /unknown section "note"/],
    [
      'a limit that is no number',
      { limits: { [BUTTON]: '9' } },
      /whole number/,
    ],
    ['a negative limit', { limits: { [BUTTON]: -1 } }, /whole number/],
    [
      'growth of an ordinary entry',
      { limits: {}, sharedGrowth: { [BADGE]: 100 } },
      /not a shared total/,
    ],
  ])('rejects %s', async (_, value, message) => {
    const root = await writeRoot({ button: value })
    await expect(readBudgetFiles(root)).rejects.toThrow(message)
  })
})

describe('updating budget files', () => {
  it('changes only the family that fails', () => {
    const files = budgetFiles()
    const next = updateBudgetFiles({
      files,
      results: measured({ [BUTTON]: 1000 }),
      exportFamilies,
    })
    expect(next).toEqual({
      ...files,
      button: { limits: { [BUTTON]: 1100 }, sharedGrowth: {} },
    })
  })

  it('puts a new component in its own file and drops stale limits', () => {
    const results = measured({ '@ghostvue/vue:GhostNew': 500 }).filter(
      ({ id }) => id !== BADGE,
    )
    const next = updateBudgetFiles({
      files: budgetFiles(),
      results,
      exportFamilies,
    })
    expect(next['new']?.limits).toEqual({ '@ghostvue/vue:GhostNew': 600 })
    expect(next['badge']?.limits).toEqual({})
  })

  it('lowers loose limits only in the named family', () => {
    const next = updateBudgetFiles({
      files: budgetFiles(),
      results: measured(),
      exportFamilies,
      family: 'badge',
    })
    expect(next['badge']?.limits[BADGE]).toBe(500)
    // The rule would allow 800; a passing limit is never raised.
    expect(next['button']?.limits[BUTTON]).toBe(720)
  })

  it('never raises a shared total without a family to record it', () => {
    const next = updateBudgetFiles({
      files: budgetFiles(),
      results: measured({ [VUE]: 115_000 }),
      exportFamilies,
    })
    expect(combineBudgets(next)[VUE]).toBe(110_000)
  })

  it.each([
    ['exhausts the room', 9000, 8000],
    ['leaves room in each change', 6000, 6000],
  ])(
    'keeps the room under a shared total when combined growth %s',
    (_, buttonBytes, badgeBytes) => {
      const base = budgetFiles()
      const grow = (family: string, bytes: number) =>
        updateBudgetFiles({
          files: base,
          results: measured({ [VUE]: 100_000 + bytes }),
          exportFamilies,
          family,
        })
      // Each change alone fits under the old limit; their sum does not.
      expect(100_000 + buttonBytes + badgeBytes).toBeGreaterThan(110_000)
      const merged = {
        ...base,
        button: grow('button', buttonBytes)['button'] ?? base.button,
        badge: grow('badge', badgeBytes)['badge'] ?? base.badge,
      }
      const size = 100_000 + buttonBytes + badgeBytes
      expect(combineBudgets(merged)[VUE]).toBe(size + 10_000)

      // Growth already recorded is not recorded again.
      expect(
        updateBudgetFiles({
          files: merged,
          results: measured({ [VUE]: size }),
          exportFamilies,
          family: 'button',
        })['button'],
      ).toEqual(merged.button)
    },
  )

  it('tightens every limit and folds growth into shared.json', () => {
    const files = budgetFiles()
    files.button = {
      ...files.button,
      sharedGrowth: { ...files.button.sharedGrowth, [VUE]: 5000 },
    }
    const next = updateBudgetFiles({
      files,
      results: measured(),
      exportFamilies,
      tighten: true,
    })
    expect(next).toEqual({
      shared: {
        limits: { [VUE]: 101_000 },
        sharedGrowth: {},
        sizes: { [VUE]: 100_000 },
      },
      button: { limits: { [BUTTON]: 720 }, sharedGrowth: {} },
      badge: { limits: { [BADGE]: 500 }, sharedGrowth: {} },
    })
  })

  it('leaves a failing shared total for a family update to repair', () => {
    const files = budgetFiles()
    const results = measured({ [VUE]: 115_000 })
    const tightened = updateBudgetFiles({
      files,
      results,
      exportFamilies,
      tighten: true,
    })
    expect(tightened['shared']).toEqual(files.shared)

    const repaired = updateBudgetFiles({
      files: tightened,
      results,
      exportFamilies,
      family: 'button',
    })
    expect(combineBudgets(repaired)[VUE]).toBe(125_000)
  })

  it('writes only changed files and removes empty ones', async () => {
    const root = await writeRoot({})
    const files = budgetFiles()
    expect(await writeBudgetFiles(root, files)).toHaveLength(3)
    expect(await readBudgetFiles(root)).toEqual(files)
    files.badge = { limits: {}, sharedGrowth: {} }
    expect(await writeBudgetFiles(root, files)).toEqual([
      `${BUDGETS_DIRECTORY}/badge.json`,
    ])
    expect(await readdir(join(root, BUDGETS_DIRECTORY))).not.toContain(
      'badge.json',
    )
  })
})

describe('committed budget files', () => {
  it('keeps every limit in the file of the family that owns it', async () => {
    const files = await readBudgetFiles(repositoryRoot)
    const families = await readExportFamilies(repositoryRoot)
    expect(Object.keys(combineBudgets(files)).length).toBeGreaterThan(300)
    const misplaced = Object.entries(files).flatMap(([name, file]) =>
      Object.keys(file.limits)
        .filter((id) => budgetFileFor(id, families) !== name)
        .map((id) => `${id} is in ${name}.json`),
    )
    expect(misplaced).toEqual([])
  })

  it('puts a recipe for one part of a family in the family file', () => {
    expect(
      budgetFileFor(
        '@ghostvue/themes/recipes/checkbox-card.css',
        exportFamilies,
      ),
    ).toBe('checkbox-group')
  })

  it('serializes entries in a stable order', () => {
    expect(
      serializeBudgetFile({ limits: { b: 200, a: 100 }, sharedGrowth: {} }),
    ).toBe('{\n  "limits": {\n    "a": 100,\n    "b": 200\n  }\n}\n')
  })
})
