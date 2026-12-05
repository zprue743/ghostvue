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
 * The workflow runs this file from the base branch, so a PR cannot weaken the
 * path list it is judged by.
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

/**
 * @param {{
 *   files: readonly (string | { path: string })[]
 *   labels: readonly string[]
 *   tiers?: readonly GuardTier[]
 * }} params
 * @returns {{
 *   status: 'pass' | 'fail'
 *   guarded: { tier: GuardTier['id']; labels: readonly string[]; description: string; paths: string[]; approved: boolean }[]
 * }}
 */
export function evaluateGuardedPaths({ files, labels, tiers = GUARD_TIERS }) {
  const labelSet = new Set(labels)
  /** @type {Map<GuardTier, string[]>} */
  const byTier = new Map()

  for (const entry of files) {
    const path = normalizePath(typeof entry === 'string' ? entry : entry.path)
    const tier = matchGuardTier(path, tiers)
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
