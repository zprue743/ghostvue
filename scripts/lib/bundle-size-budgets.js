/**
 * Storage and update rules for the bundle-size limits.
 *
 * Limits live in one file per component family under
 * `scripts/bundle-size-budgets/`, so pull requests for different components
 * edit different files. Entries that belong to no family (package entries,
 * stylesheets, palettes) live in `shared.json`.
 *
 * Every component adds to the {@link SHARED_TOTALS}. If each pull request
 * edited those limits directly they would conflict, and after a careless
 * conflict resolution only one of the raises would survive. A family file
 * therefore records what it adds in `sharedGrowth`, and the limit of a total
 * is its `shared.json` value plus every family's growth. Two raises merged
 * independently add up.
 */
import { existsSync } from 'node:fs'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { BUDGET_ROUNDING_BYTES, proposeBudget } from './bundle-size.js'

/** @typedef {import('./bundle-size-budgets.d.ts').BudgetFile} BudgetFile */
/** @typedef {import('./bundle-size-budgets.d.ts').BudgetFiles} BudgetFiles */

export const BUDGETS_DIRECTORY = 'scripts/bundle-size-budgets'
export const SHARED_BUDGETS = 'shared'

/** Entries that grow with every component, whose limits families add to. */
export const SHARED_TOTALS = [
  '@ghostvue/vue',
  '@ghostvue/vue/resolver',
  '@ghostvue/themes',
  '@ghostvue/themes/components',
  '@ghostvue/themes/default.css',
]

/**
 * Room `size:write` leaves under a shared total. Restoring the room a pull
 * request used, rather than only fitting under the limit, is what lets several
 * pull requests that each fit alone also fit together.
 */
export const SHARED_ROOM = 0.01

/** @param {number} limit */
export function sharedRoom(limit) {
  return (
    Math.ceil((limit * SHARED_ROOM) / BUDGET_ROUNDING_BYTES) *
    BUDGET_ROUNDING_BYTES
  )
}

/**
 * @param {string} name
 * @param {unknown} value
 * @returns {BudgetFile}
 */
function parseBudgetFile(name, value) {
  const file = `${BUDGETS_DIRECTORY}/${name}.json`
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${file}: expected an object with "limits"`)
  }
  for (const [section, entries] of Object.entries(value)) {
    if (section !== 'limits' && section !== 'sharedGrowth') {
      throw new Error(`${file}: unknown section "${section}"`)
    }
    if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
      throw new Error(`${file}: "${section}" must be an object`)
    }
    for (const [id, bytes] of Object.entries(entries)) {
      if (!Number.isInteger(bytes) || bytes <= 0) {
        throw new Error(`${file}: "${id}" must be a positive whole number`)
      }
      if (section === 'sharedGrowth' && !SHARED_TOTALS.includes(id)) {
        throw new Error(`${file}: "${id}" is not a shared total`)
      }
    }
  }
  const { limits = {}, sharedGrowth = {} } =
    /** @type {Partial<BudgetFile>} */ (value)
  if (name === SHARED_BUDGETS && Object.keys(sharedGrowth).length > 0) {
    throw new Error(`${file}: change the limit instead of adding sharedGrowth`)
  }
  return { limits, sharedGrowth }
}

/**
 * @param {string} repositoryRoot
 * @returns {Promise<BudgetFiles>}
 */
export async function readBudgetFiles(repositoryRoot) {
  const directory = join(repositoryRoot, BUDGETS_DIRECTORY)
  /** @type {BudgetFiles} */
  const files = {}
  for (const entry of (await readdir(directory)).sort()) {
    if (!entry.endsWith('.json')) continue
    const name = entry.slice(0, -'.json'.length)
    files[name] = parseBudgetFile(
      name,
      JSON.parse(await readFile(join(directory, entry), 'utf8')),
    )
  }
  return files
}

/**
 * Combine the files into one limit per entry. An entry listed twice throws:
 * silently picking one would let a second file loosen the first.
 *
 * @param {BudgetFiles} files
 * @returns {Record<string, number>}
 */
export function combineBudgets(files) {
  /** @type {Record<string, number>} */
  const limits = {}
  /** @type {Record<string, string>} */
  const owners = {}
  for (const [name, file] of Object.entries(files)) {
    for (const [id, bytes] of Object.entries(file.limits)) {
      if (id in limits) {
        throw new Error(
          `"${id}" has a limit in both ${owners[id]}.json and ${name}.json`,
        )
      }
      limits[id] = bytes
      owners[id] = name
    }
  }
  for (const [name, file] of Object.entries(files)) {
    for (const [id, bytes] of Object.entries(file.sharedGrowth)) {
      const limit = limits[id]
      if (limit === undefined) {
        throw new Error(`${name}.json adds to "${id}", which has no limit`)
      }
      limits[id] = limit + bytes
    }
  }
  return limits
}

/**
 * Map every exported component name to its family, taken from the package
 * registries that already decide which family exports what.
 *
 * @param {string} repositoryRoot
 * @returns {Promise<Map<string, string>>}
 */
export async function readExportFamilies(repositoryRoot) {
  const families = new Map()
  for (const pkg of ['vue', 'themes']) {
    const directory = join(repositoryRoot, 'packages', pkg, 'registry')
    if (!existsSync(directory)) continue
    for (const entry of (await readdir(directory)).sort()) {
      if (!entry.endsWith('.registry.json')) continue
      const registry = JSON.parse(
        await readFile(join(directory, entry), 'utf8'),
      )
      const barrel = [
        ...(registry.vueBarrel ?? []),
        ...(registry.themesBarrel ?? []),
      ].join('\n')
      for (const [name] of barrel.matchAll(/\b[A-Za-z]\w+\b/g)) {
        if (!families.has(name)) families.set(name, registry.slug)
      }
    }
  }
  return families
}

/**
 * Name the file an entry without a limit belongs in.
 *
 * @param {string} id
 * @param {ReadonlyMap<string, string>} exportFamilies
 */
export function budgetFileFor(id, exportFamilies) {
  const recipe = /\/recipes\/(.+)\.css$/.exec(id)
  if (recipe?.[1]) {
    // A recipe for one part of a family (`checkbox-card`) joins that family.
    const part = recipe[1].replace(/(?:^|-)(\w)/g, (_, letter) =>
      letter.toUpperCase(),
    )
    return exportFamilies.get(`Ghost${part}`) ?? recipe[1]
  }
  const name = id.split(':')[1]
  return (name && exportFamilies.get(name)) || SHARED_BUDGETS
}

/**
 * Update the limit files from measurements, touching only what the change
 * needs so that unrelated families keep their files.
 *
 * - Entries over their limit or without one get measured size plus headroom,
 *   and limits without a fixture are removed.
 * - `family` names the component being worked on. Its limits are also lowered
 *   when they are looser than the rule (a scaffold's provisional limits), and
 *   it records the growth of any shared total left with too little room.
 * - `tighten` lowers every limit looser than the rule and folds the recorded
 *   growth back into `shared.json`. It edits many files, so it is meant for a
 *   quiet moment such as before a release. It never raises a passing limit.
 *
 * @param {{
 *   files: BudgetFiles
 *   results: readonly { id: string, gzipBytes: number }[]
 *   exportFamilies: ReadonlyMap<string, string>
 *   family?: string
 *   tighten?: boolean
 * }} options
 * @returns {BudgetFiles}
 */
export function updateBudgetFiles({
  files,
  results,
  exportFamilies,
  family,
  tighten = false,
}) {
  const measured = new Map(
    results.map((result) => [result.id, result.gzipBytes]),
  )
  /** @param {Record<string, number>} entries */
  const withFixture = (entries) =>
    Object.fromEntries(
      Object.entries(entries).filter(([id]) => measured.has(id)),
    )
  /** @type {BudgetFiles} */
  const next = Object.fromEntries(
    Object.entries(files).map(([name, file]) => [
      name,
      {
        limits: withFixture(file.limits),
        sharedGrowth: withFixture(file.sharedGrowth),
      },
    ]),
  )
  /** @param {string} name */
  const fileNamed = (name) => (next[name] ??= { limits: {}, sharedGrowth: {} })
  for (const [name, file] of Object.entries(next)) {
    for (const [id, limit] of Object.entries(file.limits)) {
      if (SHARED_TOTALS.includes(id)) continue
      const gzipBytes = measured.get(id) ?? 0
      const proposed = proposeBudget(gzipBytes)
      const lower = tighten || name === family
      if (gzipBytes > limit || (lower && proposed < limit)) {
        file.limits[id] = proposed
      }
    }
  }

  const known = combineBudgets(next)
  for (const { id, gzipBytes } of results) {
    if (id in known) continue
    fileNamed(budgetFileFor(id, exportFamilies)).limits[id] =
      SHARED_TOTALS.includes(id)
        ? gzipBytes + sharedRoom(gzipBytes)
        : proposeBudget(gzipBytes)
  }

  const limits = combineBudgets(next)
  for (const id of SHARED_TOTALS) {
    const gzipBytes = measured.get(id)
    const limit = limits[id]
    if (gzipBytes === undefined || limit === undefined) continue
    const wanted =
      Math.ceil(gzipBytes / BUDGET_ROUNDING_BYTES) * BUDGET_ROUNDING_BYTES +
      sharedRoom(gzipBytes)
    if (tighten) {
      fileNamed(SHARED_BUDGETS).limits[id] = Math.min(limit, wanted)
    } else if (family && wanted > limit) {
      const { sharedGrowth } = fileNamed(family)
      sharedGrowth[id] = (sharedGrowth[id] ?? 0) + wanted - limit
    }
  }
  if (tighten) for (const file of Object.values(next)) file.sharedGrowth = {}
  return next
}

/** @param {Record<string, number>} entries */
function sortEntries(entries) {
  return Object.fromEntries(
    Object.entries(entries).sort(([a], [b]) => (a < b ? -1 : 1)),
  )
}

/** @param {BudgetFile} file */
export function serializeBudgetFile({ limits, sharedGrowth }) {
  const value = {
    limits: sortEntries(limits),
    ...(Object.keys(sharedGrowth).length > 0
      ? { sharedGrowth: sortEntries(sharedGrowth) }
      : {}),
  }
  return `${JSON.stringify(value, null, 2)}\n`
}

/**
 * Write the files whose content changed and remove the ones left empty.
 *
 * @param {string} repositoryRoot
 * @param {BudgetFiles} files
 * @returns {Promise<string[]>} Repository paths written or removed.
 */
export async function writeBudgetFiles(repositoryRoot, files) {
  await mkdir(join(repositoryRoot, BUDGETS_DIRECTORY), { recursive: true })
  const changed = []
  for (const [name, file] of Object.entries(files)) {
    const path = `${BUDGETS_DIRECTORY}/${name}.json`
    const target = join(repositoryRoot, path)
    const current = existsSync(target) ? await readFile(target, 'utf8') : null
    const empty =
      Object.keys(file.limits).length === 0 &&
      Object.keys(file.sharedGrowth).length === 0
    const content = empty ? null : serializeBudgetFile(file)
    if (content === current) continue
    if (content === null) await rm(target)
    else await writeFile(target, content)
    changed.push(path)
  }
  return changed
}
