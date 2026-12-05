/**
 * Logic behind the "Guarded paths" pull request check.
 *
 * Some files decide what every other change is checked against: CI workflows,
 * release policy, the scripts that implement checks, agent guidance, bundle
 * budgets and visual baselines. A pull request that edits them can loosen the
 * checks that judge it, so the check fails until the PR carries an approval
 * label for each tier it touches.
 *
 * Two tiers exist because the risk differs:
 * - `maintainer` paths change the gates themselves. Only a maintainer applies
 *   `guarded-change-approved`.
 * - `second-review` paths are measured outputs (budgets, baselines) that a
 *   reviewer other than the PR's author can confirm from posted evidence. They
 *   accept `second-review-approved` or the maintainer label.
 *
 * A helper module imported by a guarded script is guarded too: editing the
 * helper changes the check as surely as editing the script.
 * {@link collectGuardedImports} walks those imports on the base branch.
 *
 * The workflow runs on `pull_request_target` from the base branch and never
 * checks out PR code, so a PR cannot weaken the path list, the script, or the
 * workflow step that judges it.
 */

/**
 * @typedef {{
 *   id: 'maintainer' | 'second-review'
 *   labels: readonly string[]
 *   description: string
 *   patterns: readonly RegExp[]
 * }} GuardTier
 */

export const MAINTAINER_APPROVAL_LABEL = 'guarded-change-approved'
export const SECOND_REVIEW_LABEL = 'second-review-approved'

/** @type {readonly GuardTier[]} */
export const GUARD_TIERS = [
  {
    id: 'maintainer',
    labels: [MAINTAINER_APPROVAL_LABEL],
    description: 'CI, release policy, check scripts, and agent guidance',
    patterns: [
      /^\.github\//u,
      /^AGENTS\.md$/u,
      /^CLAUDE\.md$/u,
      /^docs\/agents\//u,
      /^docs\/contributing\/component-gate\.md$/u,
      /^scripts\/check-[^/]+\.mjs$/u,
      /^scripts\/ci-[^/]+\.mjs$/u,
      /^scripts\/(?:release|publish)-[^/]+\.mjs$/u,
      /^scripts\/(?:github-release|backport|coverage-policy|release-scope|security-lockfile-refresh|update-visual-baselines|verify-component|strict-templates-baseline)\.mjs$/u,
      /^scripts\/lib\/(?:guarded-paths-check|pr-changeset-check|ci-changed-paths|visual-baselines|release-scope[^/]*|release-dry-run|verify-component)\.[^/]+$/u,
    ],
  },
  {
    id: 'second-review',
    labels: [SECOND_REVIEW_LABEL, MAINTAINER_APPROVAL_LABEL],
    description: 'bundle-size budgets and visual baselines',
    patterns: [
      /^scripts\/bundle-size-budgets\.json$/u,
      /^tests\/e2e\/[^/]+-snapshots\//u,
    ],
  },
]

/**
 * @param {string} filePath
 * @returns {string}
 */
function normalizePath(filePath) {
  return filePath.replaceAll('\\', '/').replace(/^\.\//u, '')
}

/**
 * Return the first tier whose patterns match the path, or null. Tiers are
 * ordered strictest first, so a path that matched both would need the
 * maintainer label.
 *
 * @param {string} filePath
 * @param {readonly GuardTier[]} [tiers]
 * @returns {GuardTier | null}
 */
export function matchGuardTier(filePath, tiers = GUARD_TIERS) {
  const path = normalizePath(filePath)
  return (
    tiers.find((tier) => tier.patterns.some((pattern) => pattern.test(path))) ??
    null
  )
}

const RELATIVE_IMPORT_PATTERN =
  /(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/gu

/**
 * Resolve a relative import specifier against the importing file's directory.
 *
 * @param {string} fromFile
 * @param {string} specifier
 * @returns {string}
 */
function resolveRelative(fromFile, specifier) {
  const parts = fromFile.split('/').slice(0, -1)
  for (const segment of specifier.split('/')) {
    if (segment === '..') parts.pop()
    else if (segment !== '.') parts.push(segment)
  }
  return parts.join('/')
}

/**
 * Collect every repository file reachable through relative imports from the
 * maintainer-tier scripts, plus each module's `.d.ts`/`.d.mts` declaration.
 * Only `scripts/` files are walked; imports that leave it are ignored.
 *
 * @param {{
 *   scriptPaths: readonly string[]
 *   readFile: (path: string) => string | null
 *   tiers?: readonly GuardTier[]
 * }} params
 * @returns {Set<string>}
 */
export function collectGuardedImports({
  scriptPaths,
  readFile,
  tiers = GUARD_TIERS,
}) {
  const entries = scriptPaths
    .map(normalizePath)
    .filter(
      (path) =>
        path.startsWith('scripts/') &&
        /\.(?:m?js)$/u.test(path) &&
        matchGuardTier(path, tiers)?.id === 'maintainer',
    )
  const seen = new Set(entries)
  const queue = [...entries]
  while (queue.length > 0) {
    const file = queue.pop()
    if (file === undefined) break
    const source = readFile(file)
    if (source === null) continue
    for (const match of source.matchAll(RELATIVE_IMPORT_PATTERN)) {
      const target = resolveRelative(file, match[1] ?? '')
      if (!target.startsWith('scripts/') || seen.has(target)) continue
      seen.add(target)
      queue.push(target)
    }
  }
  const guarded = new Set()
  for (const path of seen) {
    guarded.add(path)
    const declaration = path.replace(/\.(m?)js$/u, '.d.$1ts')
    if (declaration !== path) guarded.add(declaration)
  }
  return guarded
}

/**
 * @param {{
 *   files: readonly (string | { path: string })[]
 *   labels: readonly string[]
 *   tiers?: readonly GuardTier[]
 *   guardedImports?: ReadonlySet<string>
 * }} params
 * @returns {{
 *   status: 'pass' | 'fail'
 *   guarded: { tier: GuardTier['id']; labels: readonly string[]; description: string; paths: string[]; approved: boolean }[]
 * }}
 */
export function evaluateGuardedPaths({
  files,
  labels,
  tiers = GUARD_TIERS,
  guardedImports = new Set(),
}) {
  const labelSet = new Set(labels)
  const maintainerTier = tiers.find((tier) => tier.id === 'maintainer') ?? null
  /** @type {Map<GuardTier, string[]>} */
  const byTier = new Map()

  for (const entry of files) {
    const path = normalizePath(typeof entry === 'string' ? entry : entry.path)
    const tier =
      matchGuardTier(path, tiers) ??
      (guardedImports.has(path) ? maintainerTier : null)
    if (!tier) continue
    const paths = byTier.get(tier) ?? []
    paths.push(path)
    byTier.set(tier, paths)
  }

  const guarded = tiers
    .filter((tier) => byTier.has(tier))
    .map((tier) => ({
      tier: tier.id,
      labels: tier.labels,
      description: tier.description,
      paths: byTier.get(tier) ?? [],
      approved: tier.labels.some((label) => labelSet.has(label)),
    }))

  return {
    status: guarded.every((entry) => entry.approved) ? 'pass' : 'fail',
    guarded,
  }
}

/**
 * @param {ReturnType<typeof evaluateGuardedPaths>} result
 * @returns {string}
 */
export function formatGuardedPathsReport(result) {
  if (result.guarded.length === 0) return 'No guarded paths changed.'
  return result.guarded
    .map((entry) => {
      const state = entry.approved ? 'approved' : 'needs approval'
      const lines = [
        `${entry.tier} (${entry.description}): ${state}; accepted label: ${entry.labels.join(' or ')}`,
        ...entry.paths.map((path) => `  - ${path}`),
      ]
      return lines.join('\n')
    })
    .join('\n')
}
