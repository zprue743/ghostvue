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
 * A PR that changes `.github/workflows/**` must also be up to date with its
 * base branch. Workflow files are shared YAML that the repository's own tests
 * check as a whole (for example, one pinned version per action across
 * workflows), so a workflow change that passed CI on an old merge base can
 * still break the base branch once merged next to newer workflow edits.
 * Requiring every PR to be up to date would also prevent this but costs a full
 * CI run per merge; only workflow PRs carry this risk. The approval label does
 * not waive it: the maintainer label says the change is wanted, not that its
 * checks ran against current code.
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
 * Paths whose changes must be checked against the current base branch tip.
 * See the module comment for why only workflows are held to this.
 */
export const UP_TO_DATE_PATTERN = /^\.github\/workflows\//u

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
 * Return the changed paths that require the PR to be up to date with its base
 * branch. The caller asks the API how far behind the PR is only when this is
 * non-empty, so other PRs never depend on that request.
 *
 * @param {readonly (string | { path: string })[]} files
 * @returns {string[]}
 */
export function pathsRequiringUpToDateBase(files) {
  return files
    .map((entry) =>
      normalizePath(typeof entry === 'string' ? entry : entry.path),
    )
    .filter((path) => UP_TO_DATE_PATTERN.test(path))
}

/**
 * Count the base branch commits the PR head does not contain, using the
 * compare API (`behind_by` of `base...head`). The job never checks out the
 * PR, so asking the API avoids fetching history. `baseRef` should be the base
 * branch name rather than a recorded SHA, so the count is against the branch
 * tip at the time the check runs.
 *
 * Throws on any API failure: the caller fails the check rather than passing a
 * workflow PR whose freshness is unknown.
 *
 * @param {{
 *   repository: string
 *   baseRef: string
 *   headSha: string
 *   token: string
 *   apiUrl?: string
 *   fetchImpl?: typeof fetch
 * }} params
 * @returns {Promise<number>}
 */
export async function fetchCommitsBehindBase({
  repository,
  baseRef,
  headSha,
  token,
  apiUrl = 'https://api.github.com',
  fetchImpl = globalThis.fetch,
}) {
  const baseUrl = apiUrl.replace(/\/+$/u, '')
  // Branch names keep their slashes, as the compare endpoint expects
  // `release/1.x...sha`; other reserved characters are escaped.
  const encodeRef = (/** @type {string} */ ref) =>
    encodeURIComponent(ref).replaceAll('%2F', '/')
  const range = `${encodeRef(baseRef)}...${encodeRef(headSha)}`
  // per_page=1 keeps the commit list small; `behind_by` covers the whole range.
  const response = await fetchImpl(
    `${baseUrl}/repos/${repository}/compare/${range}?per_page=1`,
    {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'User-Agent': 'ghostvue-guarded-paths-check',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    },
  )
  if (!response.ok) {
    throw new Error(
      `Comparing ${baseRef}...${headSha} failed with HTTP ${response.status}`,
    )
  }
  /** @type {{ behind_by?: unknown }} */
  const data = await response.json()
  const behindBy = data.behind_by
  if (
    typeof behindBy !== 'number' ||
    !Number.isInteger(behindBy) ||
    behindBy < 0
  ) {
    throw new Error(
      `Comparing ${baseRef}...${headSha} returned no usable behind_by count`,
    )
  }
  return behindBy
}

/**
 * Judge a PR's changed files against the approval labels and, for workflow
 * changes, against how far the PR is behind its base branch.
 *
 * `commitsBehindBase` is the result of {@link fetchCommitsBehindBase}. Leave
 * it undefined only when {@link pathsRequiringUpToDateBase} is empty; a
 * workflow change evaluated without it fails, because its freshness is
 * unknown.
 *
 * @param {{
 *   files: readonly (string | { path: string })[]
 *   labels: readonly string[]
 *   tiers?: readonly GuardTier[]
 *   guardedImports?: ReadonlySet<string>
 *   commitsBehindBase?: number
 *   baseRef?: string
 * }} params
 * @returns {{
 *   status: 'pass' | 'fail'
 *   guarded: { tier: GuardTier['id']; labels: readonly string[]; description: string; paths: string[]; approved: boolean }[]
 *   outdated: { baseRef: string; commitsBehind: number | null; paths: string[] } | null
 * }}
 */
export function evaluateGuardedPaths({
  files,
  labels,
  tiers = GUARD_TIERS,
  guardedImports = new Set(),
  commitsBehindBase,
  baseRef = 'master',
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

  const upToDatePaths = pathsRequiringUpToDateBase(files)
  const outdated =
    upToDatePaths.length > 0 &&
    (commitsBehindBase === undefined || commitsBehindBase > 0)
      ? {
          baseRef,
          commitsBehind: commitsBehindBase ?? null,
          paths: upToDatePaths,
        }
      : null

  return {
    status:
      outdated === null && guarded.every((entry) => entry.approved)
        ? 'pass'
        : 'fail',
    guarded,
    outdated,
  }
}

/**
 * @param {ReturnType<typeof evaluateGuardedPaths>} result
 * @returns {string}
 */
export function formatGuardedPathsReport(result) {
  /** @type {string[]} */
  const sections = []
  const { outdated } = result
  if (outdated) {
    const distance =
      outdated.commitsBehind === null
        ? `may be behind ${outdated.baseRef}`
        : `is ${outdated.commitsBehind} commit${outdated.commitsBehind === 1 ? '' : 's'} behind ${outdated.baseRef}`
    sections.push(
      [
        `Out of date: this PR changes workflow files and ${distance}. Update the branch with ${outdated.baseRef} (merge or rebase) and push, so CI runs against the current workflows. An approval label does not waive this.`,
        ...outdated.paths.map((path) => `  - ${path}`),
      ].join('\n'),
    )
  }
  if (result.guarded.length === 0) {
    sections.push('No guarded paths changed.')
    return sections.join('\n')
  }
  const tiers = result.guarded
    .map((entry) => {
      const state = entry.approved ? 'approved' : 'needs approval'
      const lines = [
        `${entry.tier} (${entry.description}): ${state}; accepted label: ${entry.labels.join(' or ')}`,
        ...entry.paths.map((path) => `  - ${path}`),
      ]
      return lines.join('\n')
    })
    .join('\n')
  sections.push(tiers)
  return sections.join('\n')
}
