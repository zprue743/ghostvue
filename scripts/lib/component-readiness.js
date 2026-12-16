/**
 * Read-only report of each root component's evidence against the beta and
 * stable bar in docs/standards/component-stability.md
 * (`pnpm manifests:readiness`).
 *
 * The report never writes manifests and never sets `status`: promotion stays
 * a reviewed maintainer decision. Every gap comes from the same helpers
 * `pnpm manifests` runs (`statusGaps`, `verificationContractGaps`,
 * `stableAssistiveTechnologyGaps`), so
 * the highest status the report allows is exactly the highest status
 * `pnpm manifests` would accept today.
 *
 * A root component is the `component` named in a spec's frontmatter
 * (`docs/components/*-spec.md`). Its parts (the other `components` entries)
 * share the root's spec and are not listed separately.
 */
import { existsSync } from 'node:fs'
import { glob, readFile } from 'node:fs/promises'
import { basename, join, posix } from 'node:path'

import {
  loadRepositoryManifests,
  resolveVerification,
  stableAssistiveTechnologyGaps,
  verificationContractGaps,
} from './accessibility-verification.js'
import {
  declaredKeys,
  placeholderMembers,
  statusGaps,
  usagePageForSpec,
} from './component-status.js'
import { extractFrontmatter } from './component-specs.js'

/**
 * Version of the `--json` shape. Bump it when a field is removed, renamed, or
 * changes meaning; adding a field does not bump it.
 */
export const READINESS_REPORT_VERSION = 1

/** Requirements in the order the stability policy lists them. */
export const READINESS_REQUIREMENTS = Object.freeze([
  { requirement: 'spec', level: 'beta' },
  { requirement: 'usagePage', level: 'beta' },
  { requirement: 'examples', level: 'beta' },
  { requirement: 'descriptions', level: 'beta' },
  { requirement: 'automatedKeyboard', level: 'beta' },
  { requirement: 'manual', level: 'stable' },
  { requirement: 'assistiveTechnology', level: 'stable' },
])

/**
 * Reads spec frontmatter the way `loadApprovedSpecMetadata` does, but keeps
 * every status so the report can say how far an unapproved spec has come.
 * A spec whose frontmatter cannot be parsed is skipped; `pnpm specs:check`
 * reports it.
 *
 * @param {string} repositoryRoot
 */
export async function loadSpecFrontmatter(repositoryRoot) {
  const specsDir = join(repositoryRoot, 'docs/components')
  if (!existsSync(specsDir)) return []
  const files = []
  for await (const file of glob('*-spec.md', { cwd: specsDir })) {
    if (basename(file) === 'spec-template.md') continue
    files.push(file.replaceAll('\\', '/'))
  }
  files.sort()
  const specs = []
  for (const file of files) {
    let parsed
    try {
      parsed = extractFrontmatter(await readFile(join(specsDir, file), 'utf8'))
    } catch {
      continue
    }
    if (!parsed) continue
    specs.push({
      path: posix.join('docs/components', file),
      frontmatter: parsed.frontmatter,
    })
  }
  return specs
}

/**
 * Gaps between one manifest and the beta and stable bar, plus the highest
 * status that leaves no gap. `deprecated` is an exit state, not a level, so
 * it is never offered.
 *
 * `pathExists` answers for repository-relative paths: usage pages and the
 * browser test files that keyboard evidence references.
 */
function evaluateManifest(manifest, pathExists) {
  const gaps = statusGaps(manifest, 'stable', { docExists: pathExists })
  // Verification-contract errors (an unmapped declared key, evidence that
  // names another component) fail `pnpm manifests` at any status, so they
  // block beta even when they sit in a stable-only review category.
  for (const { category, message } of verificationContractGaps(manifest, {
    specExists: pathExists,
  }))
    gaps.push({ requirement: category, level: 'beta', message })
  // The NVDA and VoiceOver coverage check only adds detail once the review
  // itself is `passed`; before that, `statusGaps` already reports the review.
  if (resolveVerification(manifest).assistiveTechnology.status === 'passed') {
    for (const message of stableAssistiveTechnologyGaps(manifest))
      gaps.push({
        requirement: 'assistiveTechnology',
        level: 'stable',
        message,
      })
  }
  // Beta gaps first, each level in the order the checks report them.
  const ordered = [
    ...gaps.filter((gap) => gap.level === 'beta'),
    ...gaps.filter((gap) => gap.level === 'stable'),
  ]
  const betaBlocked = ordered.some((gap) => gap.level === 'beta')
  const allowedStatus = betaBlocked
    ? 'experimental'
    : ordered.length > 0
      ? 'beta'
      : 'stable'
  return {
    allowedStatus,
    gaps: ordered.map(({ requirement, level, message }) => ({
      requirement,
      level,
      message,
    })),
  }
}

/**
 * Builds the report from already loaded specs and manifests, so tests can
 * pass fixtures without touching the checkout.
 *
 * @param {{
 *   specs: readonly { path: string, frontmatter: Record<string, unknown> }[],
 *   manifests: readonly { file: string, manifest: Record<string, any> }[],
 *   docExists: (path: string) => boolean,
 * }} input `docExists` answers for any repository-relative path, including
 *   the browser test files keyboard evidence references.
 */
export function buildReadinessReport({ specs, manifests, docExists }) {
  // The first manifest with a name wins, so `@ghostvue/vue` (listed first in
  // MANIFEST_PACKAGES) describes a component that also has a themed wrapper.
  const manifestByName = new Map()
  for (const entry of manifests) {
    const name = entry.manifest?.name
    if (typeof name === 'string' && !manifestByName.has(name))
      manifestByName.set(name, entry)
  }

  const claimed = new Set()
  const roots = new Map()
  for (const { path, frontmatter } of specs) {
    for (const name of Array.isArray(frontmatter.components)
      ? frontmatter.components
      : [])
      if (typeof name === 'string') claimed.add(name)
    const root = frontmatter.component
    // `pnpm specs:check` rejects two specs claiming one component; keep the
    // first so the report still runs on a checkout that fails that check.
    if (typeof root !== 'string' || roots.has(root)) continue
    claimed.add(root)
    roots.set(root, {
      path,
      status:
        typeof frontmatter.specStatus === 'string'
          ? frontmatter.specStatus
          : null,
    })
  }

  const components = [...roots.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, spec]) => {
      const entry = manifestByName.get(name)
      const usagePath = usagePageForSpec(spec.path)
      const usagePage = { path: usagePath, exists: docExists(usagePath) }
      if (!entry) {
        return {
          component: name,
          package: null,
          manifest: null,
          status: null,
          allowedStatus: null,
          spec,
          usagePage,
          examples: null,
          placeholderDescriptions: null,
          keyboard: null,
          verification: null,
          requirements: null,
          gaps: [],
        }
      }
      const { manifest, file } = entry
      const verification = resolveVerification(manifest)
      const { allowedStatus, gaps } = evaluateManifest(manifest, docExists)
      const failing = new Set(gaps.map((gap) => gap.requirement))
      return {
        component: name,
        package: typeof manifest.package === 'string' ? manifest.package : null,
        manifest: file,
        status: typeof manifest.status === 'string' ? manifest.status : null,
        allowedStatus,
        spec,
        usagePage,
        examples: Array.isArray(manifest.examples)
          ? manifest.examples.length
          : 0,
        placeholderDescriptions: placeholderMembers(manifest),
        keyboard: { declared: declaredKeys(manifest) },
        verification: {
          automatedKeyboard: verification.automatedKeyboard.status,
          manual: verification.manual.status,
          assistiveTechnology: verification.assistiveTechnology.status,
        },
        // `pnpm manifests` checks the usage page only once the spec is
        // approved, so an unapproved spec reports the page from its own
        // path instead of reading as met.
        requirements: Object.fromEntries(
          READINESS_REQUIREMENTS.map(({ requirement }) => [
            requirement,
            requirement === 'usagePage'
              ? usagePage.exists && !failing.has(requirement)
              : !failing.has(requirement),
          ]),
        ),
        gaps,
      }
    })

  const unclaimedManifests = [...manifestByName.values()]
    .filter(({ manifest }) => !claimed.has(manifest.name))
    .map(({ file }) => file)
    .sort()

  const count = (predicate) => components.filter(predicate).length
  const withManifest = components.filter((entry) => entry.manifest !== null)
  const met = Object.fromEntries(
    READINESS_REQUIREMENTS.map(({ requirement }) => [
      requirement,
      withManifest.filter((entry) => entry.requirements?.[requirement]).length,
    ]),
  )
  return {
    version: READINESS_REPORT_VERSION,
    components,
    unclaimedManifests,
    totals: {
      components: components.length,
      withManifest: withManifest.length,
      approvedSpec: count((entry) => entry.spec.status === 'approved'),
      allowsBeta: count(
        (entry) =>
          entry.allowedStatus === 'beta' || entry.allowedStatus === 'stable',
      ),
      allowsStable: count((entry) => entry.allowedStatus === 'stable'),
      requirementsMet: met,
    },
  }
}

/**
 * Loads specs and manifests from the checkout and builds the report.
 *
 * @param {string} repositoryRoot
 */
export async function readComponentReadiness(repositoryRoot) {
  return buildReadinessReport({
    specs: await loadSpecFrontmatter(repositoryRoot),
    manifests: await loadRepositoryManifests(repositoryRoot),
    docExists: (path) => existsSync(join(repositoryRoot, path)),
  })
}

const yesNo = (value) => (value ? 'yes' : 'no')

/** Plain-text table plus totals, for people reading a terminal. */
export function formatReadinessReport(report) {
  const header = [
    'Component',
    'Spec',
    'Usage',
    'Examples',
    'Placeholders',
    'Keys',
    'Auto keyboard',
    'Manual',
    'AT',
    'Status',
    'Allows',
  ]
  const rows = report.components.map((entry) => [
    entry.component,
    entry.spec.status ?? 'unknown',
    yesNo(entry.usagePage.exists),
    entry.examples === null ? '-' : String(entry.examples),
    entry.placeholderDescriptions === null
      ? '-'
      : String(entry.placeholderDescriptions.length),
    entry.keyboard === null ? '-' : String(entry.keyboard.declared.length),
    entry.verification?.automatedKeyboard ?? '-',
    entry.verification?.manual ?? '-',
    entry.verification?.assistiveTechnology ?? '-',
    entry.status ?? 'no manifest',
    entry.allowedStatus ?? '-',
  ])
  const widths = header.map((title, column) =>
    Math.max(title.length, ...rows.map((row) => row[column].length)),
  )
  const line = (cells) =>
    cells
      .map((cell, column) => cell.padEnd(widths[column]))
      .join('  ')
      .trimEnd()
  const { totals } = report
  const lines = [
    line(header),
    line(widths.map((width) => '-'.repeat(width))),
    ...rows.map(line),
    '',
    `${String(totals.components)} root components, ${String(totals.withManifest)} with a manifest, ${String(totals.approvedSpec)} with an approved spec.`,
    `Evidence allows beta for ${String(totals.allowsBeta)} and stable for ${String(totals.allowsStable)}.`,
    `Requirements met: ${READINESS_REQUIREMENTS.map(({ requirement }) => `${requirement} ${String(totals.requirementsMet[requirement])}`).join(', ')}.`,
  ]
  if (report.unclaimedManifests.length > 0)
    lines.push(
      `Manifests no spec claims: ${report.unclaimedManifests.join(', ')}.`,
    )
  lines.push(
    'Run with --json for each component’s gap messages. The report never changes a status; see docs/standards/component-stability.md.',
  )
  return `${lines.join('\n')}\n`
}
