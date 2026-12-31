/**
 * Which hands-on reviews are out of date (`pnpm reviews:changed`).
 *
 * A review is one entry in a manifest's `accessibility.verification` under
 * `manual` or `assistiveTechnology`. It names the version or commit that was
 * tested. The report compares the files behind the component with that version.
 * It says what to look at again and decides nothing: a listed file may have
 * changed in a way nobody can hear, and no manifest status follows from it.
 */
import { execFileSync } from 'node:child_process'

import {
  loadRepositoryManifests,
  resolveVerification,
} from './accessibility-verification.js'
import { createSourceGraph } from './component-source-files.js'
import { readThemeStylesheets } from './theme-stylesheets.js'

/**
 * Version of the `--json` shape. Bump it when a field is removed, renamed, or
 * changes meaning; adding a field does not bump it.
 */
export const REVIEW_CHANGES_VERSION = 1

/**
 * Development warnings and their transport. Nearly every component imports
 * them, most releases add a warning, and a production build drops them.
 */
const DEVELOPMENT_ONLY = new Set([
  'packages/vue/src/dev-codes.ts',
  'packages/vue/src/ghost-diagnostic.ts',
  'packages/vue/src/xray-bridge.ts',
])

/**
 * Styles and tokens that every themed component uses. Listed once instead of
 * under each component, where they would hide the components that changed.
 */
const THEME_WIDE =
  /^packages\/themes\/(?:tokens\/.+|src\/(?:base|recipes)\.css)$/u

/** "NVDA 2026.1" and "NVDA 2026.2" are the same screen reader. */
const withoutVersion = (text = '') =>
  text
    .replace(/\s*\d.*$/u, '')
    .trim()
    .toLowerCase()

/**
 * The latest review per pairing, keyboard first. An earlier review of the same
 * pairing is history: the later one replaced it.
 */
function latestReviews(manifests) {
  const latest = new Map()
  for (const category of ['manual', 'assistiveTechnology'])
    for (const manifest of manifests) {
      const { status, evidence } = resolveVerification(manifest)[category]
      for (const { environment, revision, date, reviewer } of evidence) {
        const { assistiveTechnology, browser, platform } = environment
        const pairing =
          category === 'manual'
            ? 'Keyboard'
            : `${assistiveTechnology} + ${browser} (${platform})`
        const key =
          category === 'manual'
            ? category
            : [assistiveTechnology, browser, platform]
                .map(withoutVersion)
                .join('+')
        const known = latest.get(key)
        if (known && known.date > date) continue
        latest.set(key, { category, pairing, status, revision, date, reviewer })
      }
    }
  return [...latest.values()]
}

function stateOf(reviews) {
  if (reviews.length === 0) return 'not-reviewed'
  if (reviews.some(({ files }) => files !== null && files.length > 0))
    return 'changed'
  return reviews.some(({ files }) => files === null) ? 'unknown' : 'unchanged'
}

/**
 * Builds the report from loaded manifests, so tests can pass fixtures.
 *
 * @param {import('./review-changes.js').ReviewChangesInput} input
 * @returns {import('./review-changes.js').ReviewChangesReport}
 */
export function buildReviewChangesReport({ manifests, filesOf, changedSince }) {
  /** Manifests by root component: parts are reviewed with their root. */
  const families = new Map()
  for (const { manifest } of manifests) {
    const root = manifest.relations?.root ?? manifest.name
    families.set(root, [...(families.get(root) ?? []), manifest])
  }

  const revisions = new Set()
  const components = [...families]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([component, family]) => {
      const reviews = latestReviews(
        family.filter(({ name }) => name === component),
      )
      // Following imports is the slow part, and most need no answer.
      const files = reviews.length > 0 ? filesOf(component, family) : new Set()
      const compared = reviews.map((review) => {
        revisions.add(review.revision)
        const changed = changedSince(review.revision)
        return {
          ...review,
          files:
            changed?.filter(
              (file) => files.has(file) && !DEVELOPMENT_ONLY.has(file),
            ) ?? null,
        }
      })
      return { component, state: stateOf(compared), reviews: compared }
    })

  return {
    version: REVIEW_CHANGES_VERSION,
    components,
    themeWide: [...revisions].sort().map((revision) => ({
      revision,
      files:
        changedSince(revision)?.filter((file) => THEME_WIDE.test(file)) ?? null,
    })),
  }
}

/**
 * Files under `packages/` that differ from a version or commit, with
 * uncommitted changes. `null` when this checkout does not have that revision.
 *
 * @param {string} repositoryRoot
 * @returns {(revision: string) => string[] | null}
 */
export function createChangeReader(repositoryRoot) {
  const git = (/** @type {string[]} */ args) =>
    execFileSync('git', args, {
      cwd: repositoryRoot,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
  const read = (/** @type {string} */ revision) => {
    // Releases are tagged v<version>; a SHA never has a dot.
    const name = revision.includes('.')
      ? `refs/tags/v${revision}`
      : `${revision}`
    let commit
    try {
      commit = git(['rev-parse', '--verify', '--quiet', `${name}^{commit}`])
    } catch {
      return null
    }
    return git([
      'diff',
      '--name-only',
      // A renamed file is found under its new name.
      '--no-renames',
      '-z',
      commit.trim(),
      '--',
      'packages',
    ])
      .split('\0')
      .filter(Boolean)
  }
  /** @type {Map<string, string[] | null>} */
  const known = new Map()
  return (revision) => {
    if (!known.has(revision)) known.set(revision, read(revision))
    return known.get(revision) ?? null
  }
}

/**
 * Repository paths of the stylesheets of each component family, with the ones
 * they build on.
 *
 * @param {string} repositoryRoot
 * @returns {Promise<Map<string, string[]>>}
 */
async function readFamilyStylesheets(repositoryRoot) {
  const { recipes } = await readThemeStylesheets(repositoryRoot)
  const families = new Map()
  for (const { family, specifier, requires } of recipes) {
    const files = [specifier, ...requires.map((entry) => entry.specifier)]
      .filter((entry) => entry.includes('/recipes/'))
      .map((entry) =>
        entry.replace(
          '@ghostvue/themes/recipes/',
          'packages/themes/src/ghost-',
        ),
      )
    families.set(family, [...(families.get(family) ?? []), ...files])
  }
  return families
}

/**
 * Finds the files behind a component: parts, themed wrappers, shared modules
 * and stylesheets.
 *
 * @param {string} repositoryRoot
 * @returns {Promise<import('./review-changes.js').ReviewChangesInput['filesOf']>}
 */
export async function createComponentFileReader(repositoryRoot) {
  const stylesheets = await readFamilyStylesheets(repositoryRoot)
  const graph = createSourceGraph(repositoryRoot)
  return (component, family) => {
    const names = [...new Set(family.map(({ name }) => name))]
    const files = new Set([
      ...graph.filesOf('@ghostvue/vue', names),
      ...graph.filesOf('@ghostvue/themes', names),
    ])
    // Without its source, a component would always read as unchanged.
    if (files.size === 0)
      throw new Error(`No package exports ${component} or its parts`)
    for (const { relations } of family)
      for (const file of stylesheets.get(relations?.family) ?? [])
        files.add(file)
    return files
  }
}

/** @param {string} repositoryRoot */
export async function readReviewChanges(repositoryRoot) {
  return buildReviewChangesReport({
    manifests: await loadRepositoryManifests(repositoryRoot),
    filesOf: await createComponentFileReader(repositoryRoot),
    changedSince: createChangeReader(repositoryRoot),
  })
}

/** From how many components on a changed file gets a line of its own. */
const WIDELY_SHARED = 5

/** Changed files behind many components: one diff to read instead of many. */
function widelyShared(components) {
  const counts = new Map()
  for (const { reviews } of components)
    for (const file of new Set(reviews.flatMap(({ files }) => files ?? [])))
      counts.set(file, (counts.get(file) ?? 0) + 1)
  return [...counts]
    .filter(([, count]) => count >= WIDELY_SHARED)
    .sort(([, left], [, right]) => right - left)
}

/** @param {string[]} files */
const indented = (files) => files.map((file) => `      ${file}`)

/**
 * Plain text for people reading a terminal.
 *
 * @param {import('./review-changes.js').ReviewChangesReport} report
 */
export function formatReviewChangesReport({ components, themeWide }) {
  const inState = (state) => components.filter((entry) => entry.state === state)
  const names = (state) => inState(state).map(({ component }) => component)
  const lines = []
  const section = (title, content) => {
    if (content.length > 0) lines.push(title, ...content, '')
  }

  section(
    'Changed since the review:',
    inState('changed').flatMap(({ component, reviews }) => {
      /** Reviews of one version share their file list. */
      const byRevision = Map.groupBy(
        reviews.filter(({ files }) => files === null || files.length > 0),
        ({ revision }) => revision,
      )
      return [
        `  ${component}`,
        ...[...byRevision].flatMap(([revision, group]) => [
          `    ${revision}: ${group.map(({ pairing }) => pairing).join(', ')}`,
          ...indented(
            group[0]?.files ?? ['(this checkout does not have that version)'],
          ),
        ]),
      ]
    }),
  )
  section(
    'Read these diffs first, they are behind many of them:',
    widelyShared(components).map(
      ([file, count]) => `  ${file} (${String(count)} components)`,
    ),
  )
  section(
    'Styles and tokens of every themed component, changed since:',
    themeWide
      .filter(({ files }) => files !== null && files.length > 0)
      .flatMap(({ revision, files }) => [
        `    ${revision}`,
        ...indented(files),
      ]),
  )
  section(
    'Cannot compare, the tested version is not in this checkout (try `git fetch --tags`):',
    inState('unknown').map(
      ({ component, reviews }) =>
        `  ${component}: ${[
          ...new Set(
            reviews
              .filter(({ files }) => files === null)
              .map(({ revision }) => revision),
          ),
        ].join(', ')}`,
    ),
  )
  section(
    'Not changed since the review:',
    names('unchanged').map((name) => `  ${name}`),
  )
  const count = (state) => String(inState(state).length)
  lines.push(
    `${String(components.length)} components: ${count('changed')} changed since the review, ${count('unchanged')} not changed, ${count('unknown')} cannot be compared, ${count('not-reviewed')} never reviewed.`,
    'A listed file may have changed in a way nobody can notice: read its diff before testing again.',
  )
  return `${lines.join('\n')}\n`
}
